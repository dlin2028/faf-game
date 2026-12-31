import assert from 'node:assert/strict'
import { lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { validateLive } from './evidence.mjs'
import { checkedFile, fileMatches, freshDirectory, hashFile, sha256 } from './files.mjs'
import { runHeadlessReader, runHeadlessWriter, stage } from './headless-match.mjs'
import { compareInventory, compareLiveRows } from './independent-exchange.mjs'
import { generatedPlan } from './neroxis-ai.mjs'
import { generatedName, syrtisPins } from './neroxis-field.mjs'
import { recheck } from './package.mjs'
import { inputList, mountFile } from './runtime.mjs'

const roles = ['player','independent']
const extraFiles = [
  'Maps.cmd','Maps.ps1','Maps.xaml','NOTICE.md','Play.cmd','Play.ps1','Recordings.ps1',
  'Recordings.xaml','Skirmish.ps1','Skirmish.xaml','SkirmishPlan.ps1','content/field/session.lua',
  'fields.json','skirmish.json',
]

function installation(root, name) {
  const manifestSha256 = syrtisPins[name]
  const manifest = recheck(root, manifestSha256)
  for (const { path } of [...manifest.files, {path:'manifest.json'}]) {
    assert.equal(lstatSync(join(root,path)).nlink, 1, 'Shared installation file ' + path)
  }
  assert(readFileSync(checkedFile(root,'init.lua')).equals(mountFile()), 'Unexpected mounts')
  const packages = inputList().filter(p => p.source === 'faf').map(p => p.path)
  return { root, name, manifest, manifestSha256, packages }
}

export function compareSyrtis(player, independent) {
  assert.equal(independent.revision, 'reproduction-sim-108-syrtis')
  assert.equal(independent.scenarios.length, 62)
  assert.equal(independent.scenarios.at(-1).id, generatedName)
  const inputs = compareInventory(player, independent)
  assert.deepEqual(inputs, { generated:6418, bytes:2729275552, runtime:191, additional:extraFiles })
  return inputs
}

function orderStream(recording) {
  const { records, counts } = recording
  assert.deepEqual(Object.keys(counts).sort(), ['Advance','SetCommandSource','VerifyChecksum'])
  assert.equal(counts.SetCommandSource, 1)
  assert.equal(records[0].name, 'SetCommandSource')
  for (const command of records.slice(1)) {
    assert.equal(command.source, 0)
    if (command.name === 'Advance') assert.equal(command.delta, 1)
  }
  return recording.reports.map(({beat,source,digest}) => [beat,source,digest])
}

export function compareSyrtisWriters(a, b) {
  const states = compareLiveRows(a.live.states,b.live.states,1)
  const checks = compareLiveRows(a.live.digests,b.live.digests,50)
  const left = orderStream(a.stream), right = orderStream(b.stream)
  const shared = Math.min(left.length,right.length)
  const changed = []
  for (let n=0; n<shared; n++) {
    const first = a.stream.reports[n].priorAdvances, second = b.stream.reports[n].priorAdvances
    if (first !== second) changed.push({beat:left[n][0], player:first, independent:second})
  }
  assert.deepEqual(left,right,'Report content differs')
  assert.deepEqual(a.live.result.players,b.live.result.players,'Terminal results differ')
  assert.equal(a.live.result.lastBeat,b.live.result.lastBeat,'Game end differs')
  const advances = [a,b].map(writer => writer.stream.counts.Advance)
  return { states, checks, advances, reportPlacement:changed }
}

function compareNativeFiles(writers,comparison) {
  const [a,b] = writers.map(writer => readFileSync(writer.replay))
  const [left,right] = writers.map(writer => writer.stream.stream.header)
  assert.equal(left,right)
  assert(a.subarray(0,left).equals(b.subarray(0,right)), 'Writer headers differ')
  const unequal = a.subarray(0,Math.min(a.length,b.length)).findIndex((byte,i) => byte !== b[i])
  const firstByte = unequal >= 0 ? unequal : a.length === b.length ? null : Math.min(a.length,b.length)
  const first = comparison.reportPlacement[0]
  if (first) {
    const positions = writers.map(w => w.stream.reports.find(r => r.beat === first.beat).offset)
    assert.equal(firstByte, Math.min(...positions), 'Unexplained command difference')
  } else {
    assert.equal(firstByte, a.length === b.length ? null : Math.min(a.length,b.length))
  }
  assert.equal(a.length-b.length, 7 * (comparison.advances[0]-comparison.advances[1]))
  return { header:left, headerSHA256:sha256(a.subarray(0,left)), firstByte }
}

// Omit private mount paths and process context. Retain evidence per launch.
export function screenSyrtis(receipt) {
  const {variant,inputs,writers,readers,comparison,native} = receipt
  const screened = {variant,inputs,comparison,native,writers:{},readers:{}}
  for (const name of roles) {
    const {server,serverMounts,capture,identity,verified} = writers[name]
    const {manifestSha256,matchSha256} = identity
    screened.writers[name] = {status:server.status,mounts:serverMounts.count,manifestSha256,matchSha256,capture,verified}
    for (const target of roles) {
      const id = name+'-to-'+target
      const {reader,mounts,access,registry,logs,verified,outcomes,trace,diagnostic,passed} = readers[id]
      assert.equal(passed,true)
      const {sourceManifest=syrtisPins[name],targetManifest=syrtisPins[target],replayStates,replaySamples} = verified
      screened.readers[id] = {
        status:reader.status, mounts:mounts.length, sourceManifest, targetManifest, replayStates, replaySamples,
        access, registry, logs, outcomes, trace, diagnostic,
      }
    }
  }
  return screened
}

function paths(root, role, review) {
  const dir = join(root,role)
  return review ? dir : freshDirectory(dir)
}

function verifyInputs(writer, reference) {
  const {live, identity, stream} = writer
  const verified = validateLive(identity,live,stream)
  assert.equal(verified.lastBeat,reference.end)
  assert.equal(sha256(live.states),reference.stateSHA256,'States differ from T531')
  assert.equal(sha256(live.digests),reference.checkSHA256,'Checks differ from T531')
  return verified
}

function trace(readerDir) {
  const result = {}
  for (const file of ['state.txt','checks.txt','sync.bin','lanes.csv','blueprint.txt']) {
    result[file] = hashFile(checkedFile(join(readerDir,'reader'),file))
  }
  return result
}

export async function exchange(player, independent, output, variant, review=false) {
  assert(['default','norush'].includes(variant),'Unknown Syrtis case')
  const prior = new URL('../spec/reference/fixtures/T531/'+variant+'.json',import.meta.url)
  const {reference,readers:{refSelf}} = JSON.parse(readFileSync(prior))
  const kits = [installation(player,'player'),installation(independent,'independent')]
  const inputs = compareSyrtis(kits[0].manifest,kits[1].manifest)
  const plans = kits.map(kit => generatedPlan(kit.manifest,variant))
  assert.deepEqual(plans[0],plans[1],'Launch requests differ')
  if (!review) freshDirectory(output,[player,independent])
  const receipts = {variant,inputs,writers:{},readers:{}}
  const writers = []
  for (const [i,kit] of kits.entries()) {
    const dir = paths(output,kit.name,review)
    kit.toolDir = review ? join(dir,'tools') : stage(dir)
    kit.review = review
    const row = receipts.writers[kit.name] = {}
    const writer = runHeadlessWriter(kit,dir,plans[i],row)
    writers.push(writer)
    row.identity = writer.identity
    row.verified = verifyInputs(writer,reference)
    console.log('Writer',kit.name,variant,row.verified.lastBeat,row.capture.sha256)
  }
  receipts.comparison = compareSyrtisWriters(...writers)
  receipts.native = compareNativeFiles(writers,receipts.comparison)
  const {states,checks} = receipts.comparison
  assert.equal(states.differences+checks.differences,0,JSON.stringify({states,checks}))
  for (const [i,writer] of writers.entries()) {
    for (const reader of kits) {
      const name = roles[i]+'-to-'+reader.name
      const dir = paths(output,name,review)
      const row = receipts.readers[name] = {}
      await runHeadlessReader(reader,dir,writer,row)
      row.trace = trace(dir)
      console.log('Reader',name,row.verified.replayStates,row.verified.replaySamples)
    }
  }
  const [first,...rest] = Object.values(receipts.readers)
  for (const [file,key] of [['state.txt','state'],['checks.txt','check'],['sync.bin','sync'],['lanes.csv','lanes']]) {
    assert.equal(first.trace[file].sha256,refSelf[key+'SHA256'],file+' differs from T531')
  }
  for (const reader of rest) {
    assert.deepEqual(reader.outcomes,first.outcomes,'Ordered outcomes differ')
    assert.deepEqual(reader.trace,first.trace,'Reader streams differ')
  }
  for (const writer of writers) fileMatches(writer.replay,writer.pin)
  for (const kit of kits) recheck(kit.root,kit.manifestSha256)
  if (!review) writeFileSync(join(output,'exchange.json'),JSON.stringify(receipts,null,2)+'\n',{flag:'wx'})
  return receipts
}

if (import.meta.main) {
  const [player,independent,output,variant,mode,...extra] = process.argv.slice(2)
  assert(player && independent && output && variant && !extra.length && (!mode || mode==='--review'),
    'Use <Player> <Independent> <new directory> <default|norush> [--review]')
  const result = await exchange(resolve(player),resolve(independent),resolve(output),variant,mode==='--review')
  const {comparison,inputs} = result
  if (!mode) writeFileSync(join(output,'screened.json'),JSON.stringify(screenSyrtis(result),null,2)+'\n',{flag:'wx'})
  console.log('Compared',inputs.generated+inputs.runtime,'files,',comparison.states.production,'states,',
    comparison.checks.production,'checks,',comparison.reportPlacement.length,'different report positions')
}
