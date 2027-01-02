import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { setImmediate } from 'node:timers/promises'
import { withStableKit } from './differential/stable-kit.mjs'
import { check120, check124, check129, check132 } from '../spec/reproduction/syrtis.mjs'
import { auditAccess, auditRegistry } from './access.mjs'
import { table } from './differential/tables.mjs'
import { checkedFile, fileMatches, freshDirectory, hashFile } from './files.mjs'
import { fingerprints, launch, stage } from './headless-match.mjs'
import { syrtis120Pins, syrtis124Pins, syrtis129Pins, syrtis132Pins } from './neroxis-field.mjs'
import { verify120, verify124, verify129, verify132 } from './neroxis-library.mjs'
import { reportWindow } from './neroxis-timing.mjs'
import { rosterPlan } from './neroxis-rosters.mjs'
import { notices } from './trial.mjs'
import { readReplayResults } from './replay/outcomes.mjs'
import { checkDiagnostics, checkGeneration, checkMounts } from './replay/reader.mjs'
import { fieldIdentity, readRecording } from './replay/selection.mjs'

const fixture = (suite,file) => new URL('../spec/reference/fixtures/'+suite+'/'+file,import.meta.url)
const profiles = [
  {pins:syrtis120Pins, player:verify120, independent:check120, editions:[120]},
  {pins:syrtis124Pins, player:verify124, independent:check124, editions:[121,122,123,124]},
  {pins:syrtis129Pins, player:verify129, independent:check129, editions:[125,126,127,128,129]},
  {pins:syrtis132Pins, player:verify132, independent:check132, editions:[130,131,132]},
]

export function readerProfile(digest) {
  for (const {pins,editions,...checks} of profiles) {
    const kit = Object.keys(pins).find(name=>pins[name]===digest)
    if (!kit) continue
    const paths = new Set()
    for (const n of editions) {
      const changes = table(new URL('../spec/reproduction/sim-'+n+'-changes.tsv',import.meta.url))
      for (const {path} of changes) paths.add(path)
    }
    return {kit,verify:checks[kit],paths:[...paths]}
  }
  throw Error('Expected a verified T615, T635, T677 or T744 installation')
}
const cases = [
  ...table(fixture('T602','trials.tsv')).map(row=>['T602',row.case]),
  ['T531','default'],['T531','norush'],['T537','ffa'],['T537','rematch'],
  ['T541','five'],['T541','sixseed'],['T541','open'],['T548','seven'],['T548','eight']
]
const receipts = cases.flatMap(([suite,name])=>{
  const data = JSON.parse(readFileSync(fixture(suite,name+'.json')))
  return [['reference','refSelf'],['player','playerOnRef']].map(([source,route])=>
    ({suite,name,source,field:data.field,writer:data[source],expected:data.readers[route]}))
})
const required = {
  'state.txt':'stateSHA256','checks.txt':'checkSHA256','lanes.csv':'lanesSHA256',
  'sync.bin':'syncSHA256','blueprint.txt':'registrySHA256'
}

function completeRepeats(suite, serverSuite, source) {
  const servers = table(fixture(serverSuite,'servers.tsv'))
  const repeats = JSON.parse(readFileSync(fixture(suite,'writers.json')))
  assert.deepEqual(repeats.map(r=>[r.variant,r.suite]),[['teams',537],['six',539]])
  assert.deepEqual(servers.map(s=>s.name),repeats.map(r=>r.variant))
  return repeats.map((r,i)=>{
    const name = r.variant
    const liveSuite = 'T'+r.suite
    const prior = JSON.parse(readFileSync(fixture(liveSuite,name+'.json')))
    const baseline = prior[source]
    const reader = source === 'player' ? prior.readers.playerOnRef : prior.readers.refSelf
    const s = servers[i]
    assert.deepEqual([s.replay,+s.status,s.ended,s.stoppedBy,+s.end,+s.states,+s.checks],
      [r.replay.sha256,0,'true','-',r.end,r.states,r.checks])
    assert.deepEqual([prior.field,baseline.seed,baseline.matchSHA256,baseline.end,baseline.players],
      [r.field,r.seed,r.matchSHA256,r.end,r.players])
    assert.deepEqual(r.header,{bytes:baseline.rawHeaderBytes,sha256:baseline.rawHeaderSHA256})
    assert.equal(r.commands.bytes+r.header.bytes,r.replay.bytes)
    assert.notEqual(r.replay.sha256,baseline.replay.sha256)
    if (source === 'reference') {
      assert.equal(r.initSHA256,baseline.initSHA256)
      assert.equal(r.trace['blueprint.txt'].sha256,reader.registrySHA256)
    }
    assert.equal(r.writer,baseline.exeSHA256)
    assert.equal(r.reader,reader.exeSHA256)
    assert.equal(r.serverState,baseline.stateSHA256)
    assert.equal(r.serverChecks,baseline.checkSHA256)
    assert.deepEqual(r.faults.server,baseline.faults)
    assert.equal(r.states,r.end+1)
    assert.equal(r.readerStates,r.states+2)
    assert.equal(r.checks,Math.floor(r.end/50)+1)
    for (const k of ['state.txt','checks.txt','lanes.csv','sync.bin']) assert(Object.hasOwn(r.trace,k))
    assert.deepEqual(r.timings,reader.sync.players)
    assert.deepEqual(r.faults.reader,reader.faults)
    for (const [path,identity] of Object.entries(r.trace)) assert.equal(identity.sha256,reader[required[path]])
    assert(r.timing.complete && r.timing.stored===r.checks)
    assert.equal(r.extraAdvances,r.advances-r.states)
    const writer = {
      status:+s.status,ended:s.ended==='true',stoppedBy:s.stoppedBy==='-'?'':s.stoppedBy,
      options:baseline.options,source:baseline.source,armies:baseline.armies,fixes:baseline.fixes,
      players:r.players,replay:r.replay,seed:r.seed,matchSHA256:r.matchSHA256,
      rawHeaderBytes:r.header.bytes,rawHeaderSHA256:r.header.sha256,rawCommandRegionSHA256:r.commands.sha256,
      advances:r.advances,advancesBeyondEnd:r.advances-r.end,end:r.end,serverStates:r.states,
      serverChecks:r.checks,stored:r.timing.stored
    }
    const expected = { ...reader, recording:r.replay.sha256 }
    return { suite,liveSuite,name,source,field:r.field,writer,expected,timing:r.timing }
  })
}
receipts.push(...completeRepeats('T634','T756','player'))
receipts.push(...completeRepeats('T795','T795','reference'))

export function writerReceipt(pin) {
  const hits = receipts.filter(({writer:{replay}})=>pin.sha256===replay.sha256 && pin.bytes===replay.bytes)
  assert.equal(hits.length,1,'Expected one unchanged admitted recording')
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

function checkRepeat({name,suite,source,liveSuite,writer,timing},reports) {
  assert.equal(source,suite === 'T634' ? 'player' : 'reference')
  assert.equal(liveSuite,name === 'teams' ? 'T537' : 'T539')
  const rows = table(fixture(suite,name+'.tsv'))
  assert.equal(reports.length,rows.length)
  const checks = table(fixture(liveSuite,name+'-live.tsv')).filter(r=>+r.beat%50===0)
    .map(r=>({beat:+r.beat,digest:r.reference_check}))
  const window = reportWindow({end:writer.end,advances:writer.advances,
    header:writer.rawHeaderBytes,bytes:writer.replay.bytes,checks,reports})
  assert.deepEqual(window,timing)
  for (const [i,r] of reports.entries()) {
    const row = rows[i]
    assert.deepEqual([r.source,r.beat,r.digest,r.offset,r.priorAdvances,writer.advances-r.priorAdvances],
      [+row.source,+row.beat,row.digest,+row.offset,+row.priorAdvances,+row.subsequentAdvances],
      'Repeat report at '+r.beat)
  }
}

export function verifySmallInputs(match,installed,header,reports) {
  const {suite,name,source,writer} = match
  assert.equal(rosterPlan(installed,name).request.matchSha256,writer.matchSHA256)
  assert.deepEqual({...header.scenario.Options},writer.options)
  assert.equal(header.scenario.Options.ScfaSimFixes,writer.fixes)
  assert.equal(writer.source,0)
  assert.equal(header.sources[0].id,writer.source)
  assert.deepEqual(header.armies.map(({id,setup:a,sources})=>
    [id,a.ArmyName,a.PlayerName,a.Team,a.Faction,a.StartSpot,a.Civilian,a.AIPersonality,sources]),
    writer.armies.map(a=>[a.id,a.name,a.player,a.team,a.faction,a.start,a.civilian,a.personality,a.sources]))
  if (suite==='T634' || suite==='T795') return checkRepeat(match,reports)
  const rows = table(fixture(suite,name+'-reports.tsv'))
  assert.equal(rows.length,Math.floor(writer.end/50)+1)
  assert.equal(reports.length,rows.length)
  for (const [i,row] of rows.entries()) {
    const {source:owner,beat,digest,priorAdvances,offset} = reports[i]
    assert.deepEqual([owner,beat,digest,priorAdvances,offset],
      [writer.source,+row.beat,row[source],+row[source+'_prior_advances'],+row[source+'_offset']],
      'Native report at '+row.beat)
  }
}

export function verifySmallStates({suite,liveSuite=suite,name,writer,expected},states,checks) {
  const live = table(fixture(liveSuite,name+'-live.tsv'))
  assert.equal(live.length,writer.end+1)
  assert.equal(expected.shutdown.length,2)
  const actual = states.trimEnd().split(/\r?\n/)
  const computed = checks.trimEnd().split(/\r?\n/)
  for (const [beat,row] of live.entries()) {
    assert.equal(+row.beat,beat)
    assert.equal(row.reference_state,row.player_state)
    assert.equal(row.reference_check,row.player_check)
    assert.equal(actual[beat],beat+' '+row.reference_state,'State at '+beat)
    if (beat%50===0) assert.equal(computed[beat/50],beat+' '+row.reference_check,'Check at '+beat)
  }
  for (const [i,row] of expected.shutdown.entries()) {
    const beat = live.length+i
    assert.equal(row.beat,beat)
    assert.equal(actual[beat],beat+' '+row.state,'Shutdown state at '+beat)
    if (beat%50===0) assert.equal(computed[beat/50],beat+' '+row.check,'Shutdown check at '+beat)
  }
  assert.equal(actual.length,live.length+2)
  assert.equal(computed.length,Math.floor((writer.end+2)/50)+1)
}

export function verifyRecheck({suite,writer,expected},files,reports,checks,results,faults) {
  for(const [path,key] of Object.entries(required))assert.equal(files[path]?.sha256,expected[key],path)
  assert.equal(reports.length,writer.stored)
  const rows = checks.trimEnd().split(/\r?\n/)
  const tail = expected.shutdown.filter(row=>row.check!==null)
  assert.equal(rows.length,writer.stored+tail.length)
  for(const [i,{beat,check}] of tail.entries()) {
    assert(beat>writer.end && beat<=writer.end+2 && beat%50===0)
    assert.equal(rows[writer.stored+i],beat+' '+check)
  }
  for(const [i,r] of reports.entries()){
    assert.equal(r.source,writer.source)
    assert.equal(r.beat,i*50)
    assert.equal(rows[i],r.beat+' '+r.digest)
  }
  assert.equal(writer.status,0)
  assert.equal(writer.serverStates,writer.end+1)
  assert.equal(writer.stored,Math.floor(writer.end/50)+1)
  if (suite!=='T531' && suite!=='T537') {
    assert.equal(writer.ended,true)
    assert.equal(writer.stoppedBy,'')
  }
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

function installation(root) {
  const file = checkedFile(root,'manifest.json')
  const manifest = hashFile(file)
  const {kit,verify,paths} = readerProfile(manifest.sha256)
  function check() {
    fileMatches(file,manifest)
    verify(root)
    fileMatches(file,manifest)
  }
  return {root,kit,file,manifest,paths,check}
}

function tape(replay) {
  const pin = hashFile(replay)
  return {replay,pin,match:writerReceipt(pin)}
}

async function readMember({root,kit,file,manifest,paths},{replay,pin,match},dir,review,staged) {
  fileMatches(file,manifest)
  fileMatches(replay,pin)
  const {name,source,writer,expected} = match
  const {recording,header,reports} = readRecording(readFileSync(replay),'local')
  verifyCommands(match,recording)
  const installed = JSON.parse(readFileSync(file))
  fieldIdentity(installed,header)
  const small = match.suite!=='T602'
  if (small) verifySmallInputs(match,installed,header,reports)
  if(!review)freshDirectory(dir,[root])
  const toolDir = staged ?? (review ? join(dir,'tools') : stage(dir))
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
    if (small) verifySmallStates(match,trial.states,trial.digests)
    const files = fingerprints(trial.cwd)
    const results = await readReplayResults(checkedFile(trial.cwd,'sync.bin'),checkedFile(trial.cwd,'lanes.csv'),
      {end:writer.end,readerBeats:writer.end+3,armies:writer.players.map(p=>p.army)})
    const faults = trial.game.split(/\r?\n/).filter(line=>line.startsWith('warning: Fault running lua script')).length
    verifyRecheck(match,files,reports,trial.digests,results,faults)
    const detail = {}
    if (small) {
      detail.warnings = notices(trial.game)
      detail.readerChecks = trial.digests.trimEnd().split(/\r?\n/).length
      assert.deepEqual(detail.warnings,expected.faults)
    }
    const counters = name==='fourteen' ? boardingCounters(text('lanes.csv')) : []
    const requests = access.toLowerCase().split(/\r?\n/)
    const reads = Object.fromEntries(paths.map(path=>{
      const request = 'read '+join(root,path).toLowerCase()
      return [path,requests.filter(line=>line===request).length]
    }))
    return {name,source,kit,manifest:manifest.sha256,exe,init:hashFile(checkedFile(root,'init.lua')).sha256,
      replay:pin.sha256,advances:recording.advances,checks:reports.length,results,faults,counters,reads,files,...detail}
  } finally {
    fileMatches(replay,pin)
    fileMatches(file,manifest)
  }
}

export async function recheckRoster(root,replay,dir,review=false,staged) {
  const task = tape(replay)
  const profile = installation(root)
  profile.check()
  try {
    return await readMember(profile,task,dir,review,staged)
  } finally {
    profile.check()
  }
}

export function rosterGroupNames(pins) {
  assert(pins.length>=2,'Expected at least two recordings')
  const names = pins.map(pin=>{
    const {name,source} = writerReceipt(pin)
    return name+'-'+source
  })
  assert.equal(new Set(names).size,names.length,'Duplicate roster recording')
  return names
}

export async function recheckRosterGroup(root,replays,dir,review=false) {
  const tasks = replays.map(tape)
  const names = rosterGroupNames(tasks.map(t=>t.pin))
  const profile = installation(root)
  const check = () => {
    profile.check()
    for (const {replay,pin} of tasks) fileMatches(replay,pin)
  }
  return withStableKit(root,check,async (_,stable)=>{
    const tools = review ? join(dir,'tools') : stage(freshDirectory(dir,[root]))
    const results = []
    for (const [i,task] of tasks.entries()) {
      stable()
      results.push(await readMember(profile,task,join(dir,names[i]),review,tools))
      await setImmediate()
    }
    return results
  })
}

if(import.meta.main){
  const args=process.argv.slice(2)
  if(args[0]==='--grouped'){
    const [,kit,out,...files]=args
    const review=files.at(-1)==='--review'
    if(review)files.pop()
    assert(kit && out && files.length>=2 && files.every(p=>!p.startsWith('--')),
      'Use --grouped KIT OUT TAPE TAPE... [--review]')
    const result=await recheckRosterGroup(resolve(kit),files.map(p=>resolve(p)),resolve(out),review)
    console.log(JSON.stringify(result))
  }else{
    const [kit,tape,out,mode,...extra]=args
    assert(kit && tape && out && (mode===undefined || mode==='--review') && !extra.length,
      'Use KIT TAPE OUT [--review]')
    const receipt=await recheckRoster(resolve(kit),resolve(tape),resolve(out),mode==='--review')
    console.log(JSON.stringify(receipt))
  }
}
