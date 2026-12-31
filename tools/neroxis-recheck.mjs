import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { check120 } from '../spec/reproduction/syrtis.mjs'
import { auditAccess, auditRegistry } from './access.mjs'
import { table } from './differential/tables.mjs'
import { checkedFile, fileMatches, freshDirectory, hashFile } from './files.mjs'
import { fingerprints, launch, stage } from './headless-match.mjs'
import { syrtis120Pins } from './neroxis-field.mjs'
import { verify120 } from './neroxis-library.mjs'
import { readReplayResults } from './replay/outcomes.mjs'
import { checkDiagnostics, checkGeneration, checkMounts } from './replay/reader.mjs'
import { fieldIdentity, readRecording } from './replay/selection.mjs'

const fixture = file => new URL('../spec/reference/fixtures/T602/'+file,import.meta.url)
const changes = table(new URL('../spec/reproduction/sim-120-changes.tsv',import.meta.url))
const receipts = table(fixture('trials.tsv')).flatMap(({case:name})=>{
  const data = JSON.parse(readFileSync(fixture(name+'.json')))
  return [['reference','refSelf'],['player','playerOnRef']].map(([source,route])=>
    ({name,source,field:data.field,writer:data[source],expected:data.readers[route]}))
})
const required = {
  'state.txt':'stateSHA256','checks.txt':'checkSHA256','lanes.csv':'lanesSHA256',
  'sync.bin':'syncSHA256','blueprint.txt':'registrySHA256'
}

export function writerReceipt(pin) {
  const hits = receipts.filter(({writer:{replay}})=>pin.sha256===replay.sha256 && pin.bytes===replay.bytes)
  assert.equal(hits.length,1,'Expected one unchanged T602 recording')
  return hits[0]
}

export function verifyCommands({writer,field,expected},recording) {
  assert.deepEqual(recording.file,writer.replay)
  assert.equal(recording.file.sha256,expected.recording)
  assert.equal(recording.version,3840)
  assert.equal(recording.seed,writer.seed)
  assert.equal(recording.terrain,'/maps/'+field+'/'+field+'.scmap')
  assert.deepEqual(recording.playerArmies,writer.players.map(p=>p.army))
  assert.equal(recording.header.sha256,writer.rawHeaderSHA256)
  assert.equal(recording.commands.sha256,writer.rawCommandRegionSHA256)
  assert.equal(recording.orders,0)
  assert.equal(recording.closure,'Advance')
  assert.equal(recording.advances,writer.advances)
  assert.equal(recording.advances-writer.end,writer.advancesBeyondEnd)
}

export function verifyRecheck({writer,expected},files,reports,checks,results,faults) {
  for(const [path,key] of Object.entries(required))assert.equal(files[path]?.sha256,expected[key],path)
  assert.equal(reports.length,writer.stored)
  const rows = checks.trimEnd().split(/\r?\n/)
  assert.equal(rows.length,writer.stored)
  for(const [i,r] of reports.entries()){
    assert.equal(r.source,writer.source)
    assert.equal(r.beat,i*50)
    assert.equal(rows[i],r.beat+' '+r.digest)
  }
  assert.equal(writer.ended,true)
  assert.equal(writer.stoppedBy,'')
  assert.deepEqual(results,expected.sync)
  assert.deepEqual(results.players.map(p=>[p.army,p.result]),writer.players.map(p=>[p.army,p.result]))
  assert.equal(results.totalDesyncs,0)
  assert.deepEqual(results.missing,[])
  assert.equal(results.lastBeat,writer.end)
  assert.equal(results.readerBeats,writer.end+3)
  assert.equal(faults,expected.scriptFaults)
}

export function boardingCounters(lanes) {
  const [header,...data] = lanes.trimEnd().split(/\r?\n/)
  const fields = header.split(',')
  assert.equal(fields[0],'beat')
  return [[12250,'decals_add',576],[12290,'decals_remove',561]].map(([tick,key,count])=>{
    const row = data[tick].split(',')
    assert.equal(row[0],String(tick))
    assert.equal(row[fields.indexOf(key)],String(count),key)
    return count
  })
}

export async function recheckRoster(root,replay,dir,review=false) {
  const pin = hashFile(replay)
  const match = writerReceipt(pin)
  const {name,source,writer,expected} = match
  const {recording,header,reports} = readRecording(readFileSync(replay),'local')
  verifyCommands(match,recording)
  const file = checkedFile(root,'manifest.json')
  const manifest = hashFile(file)
  const kit = Object.keys(syrtis120Pins).find(k=>syrtis120Pins[k]===manifest.sha256)
  assert(kit,'Expected T615 Player or Independent')
  const verify = kit==='player' ? verify120 : check120
  verify(root)
  const installed = JSON.parse(readFileSync(file))
  fieldIdentity(installed,header)
  if(!review)freshDirectory(dir,[root])
  const toolDir = review ? join(dir,'tools') : stage(dir)
  const exe = hashFile(checkedFile(toolDir,'headless_x64.exe')).sha256
  assert.equal(exe,expected.exeSHA256)
  try {
    const trial = launch({root,toolDir,review},dir,'reader',{pin,replay},3600)
    assert.equal(trial.status,0)
    checkDiagnostics(trial.stdout,trial.stderr)
    checkMounts(trial.game,root,trial.local)
    auditRegistry(trial.blueprint)
    const text = path=>readFileSync(checkedFile(trial.cwd,path),'utf8')
    const access = text('disk.txt')
    checkGeneration(auditAccess(access,{root,replay,manifest:installed,toolDir,local:trial.local,map:recording.terrain}))
    const files = fingerprints(trial.cwd)
    const results = await readReplayResults(checkedFile(trial.cwd,'sync.bin'),checkedFile(trial.cwd,'lanes.csv'),
      {end:writer.end,readerBeats:writer.end+3,armies:writer.players.map(p=>p.army)})
    const faults = trial.game.split(/\r?\n/).filter(line=>line.startsWith('warning: Fault running lua script')).length
    verifyRecheck(match,files,reports,trial.digests,results,faults)
    const counters = name==='fourteen' ? boardingCounters(text('lanes.csv')) : []
    const requests = access.toLowerCase().split(/\r?\n/)
    const reads = Object.fromEntries(changes.map(({path})=>{
      const request = 'read '+join(root,path).toLowerCase()
      return [path,requests.filter(line=>line===request).length]
    }))
    return {name,source,kit,manifest:manifest.sha256,exe,init:hashFile(checkedFile(root,'init.lua')).sha256,
      replay:pin.sha256,advances:recording.advances,checks:reports.length,results,faults,counters,reads,files}
  } finally {
    fileMatches(replay,pin)
    fileMatches(file,manifest)
    verify(root)
  }
}

if(import.meta.main){
  const [kit,tape,out,mode,...extra]=process.argv.slice(2)
  assert(kit && tape && out && (mode===undefined || mode==='--review') && !extra.length,
    'Use KIT TAPE OUT [--review]')
  const receipt=await recheckRoster(resolve(kit),resolve(tape),resolve(out),mode==='--review')
  console.log(JSON.stringify(receipt))
}
