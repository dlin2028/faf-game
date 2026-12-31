import test from 'node:test'
import assert from 'node:assert/strict'
import { generatedName, generatedTerrain, generatedScenario, syrtisPins, syrtis114Pins, threeFields } from '../tools/neroxis-field.mjs'
import { validateScenarios } from '../tools/runtime.mjs'
import { matchPlan } from '../tools/match.mjs'
import { scenarios } from '../generators/maps.mjs'
import { diagnosePlayback, relayPair, validateRelay, validateLive, validateTrial, validateTransfer, validateSyrtisTransfer, verifyResultBoundary } from '../tools/evidence.mjs'
import pins from '../spec/reproduction/pins.json' with { type:'json' }
import { sha256 } from '../tools/files.mjs'
import { readReplay } from '../tools/replay.mjs'
import { blob as encodedTable } from './helpers/encode.mjs'
import catalog from '../spec/reference/fixtures/T01/settings.json' with { type: 'json' }

function int(value) {
  const bytes = Buffer.alloc(4)
  bytes.writeInt32LE(value)
  return bytes
}

function scr(value) {
  if (typeof value === 'string') return [1, ...Buffer.from(value), 0]
  if (typeof value === 'boolean') return [3, Number(value)]
  if (typeof value === 'number') {
    const bytes = Buffer.alloc(4)
    bytes.writeFloatLE(value)
    return [0, ...bytes]
  }
  return [4, ...Object.entries(value).flatMap(([k, v]) => [...scr(k), ...scr(v)]), 5]
}

function blob(table) {
  const bytes = scr(table)
  return [...int(bytes.length), ...bytes]
}

function recorded(request, extra, prior, {declared,assigned,raw,standard,civilians=[]}={}) {
  const { map, players, seed } = request
  const Options = {
    ...request.options, ScenarioFile: request.scenarioFile,
    ScfaSimFixes: 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair',
  }
  const armies = players.flatMap(p => [...blob({
    Human: false, Civilian: false, PlayerName: p.name, StartSpot: p.army, ArmyName: assigned?.[p.army-1] ?? 'ARMY_' + p.army,
    Team: p.team, Faction: p.faction, AIPersonality: p.personality,
  }), 255])
  const scenario = standard || declared
    ? encodedTable({map,Options,Configurations:{standard:standard ?? {teams:new Map([[1,{armies:declared}]])}}})
    : blob({map,Options})
  const advance = [0, 7, 0, 1, 0, 0, 0]
  const bytes = Buffer.from([
    ...Buffer.from('Supreme Commander v1.50.3840\0\r\n\0Replay v1.9\r\n' + map + '\0\r\n\x1a\0'),
    ...blob({}), ...scenario, 1, ...Buffer.from('server\0'), ...int(-1), 0,
    players.length + civilians.length, ...armies, ...civilians.flatMap(army => [...blob(army), 255]), ...int(seed),
    1, 4, 0, 0,
    3, 23, 0, ...Buffer.alloc(16, 0xaa), ...int(0),
    ...Array(prior ?? 0).fill(advance).flat(),
    ...(prior === null ? [] : [3, 23, 0, ...Buffer.alloc(16, 0xcc), ...int(50)]),
    ...Array(99 + extra - (prior ?? 0)).fill(advance).flat(),
  ])
  return raw ? bytes : readReplay(bytes, { profile: 'advance-eof' })
}

function trial(extra = 3, prior = 51) {
  const request = {
    profile: 'local-v1', seed: -91, focus: -1, limit: 130,
    map: '/maps/field.v0007/field.scmap', scenarioFile: '/maps/field.v0007/field_scenario.lua',
    manifestSha256: '1'.repeat(64), matchSha256: '2'.repeat(64),
    players: [
      { army: 1, name: 'North', team: 2, faction: 4, personality: 'adaptive' },
      { army: 2, name: 'South', team: 3, faction: 1, personality: 'medium' },
    ],
    options: Object.fromEntries(catalog.options.map(o => [o.key, o.default])),
  }
  const recording = recorded(request, extra, prior)
  request.replaySha256 = recording.stream.sha256
  const result = {
    map: request.map, ended: true, error: '', stoppedBy: '', lastBeat: 98, beats: 99,
    players: [
      { army: 1, name: 'North', team: 2, human: false, result: 'defeat -10' },
      { army: 2, name: 'South', team: 3, human: false, result: 'victory 10' },
    ],
    stats: [
      { name: 'South', type: 'AI', faction: 1, general: { built: { count: 6 } } },
      { name: 'North', type: 'AI', faction: 4, general: { built: { count: 2 } } },
    ],
  }
  const digests = '0 ' + 'a'.repeat(32) + '\r\n50\t' + 'c'.repeat(32)
  const states = Array.from({ length: 101 }, (_, beat) => beat + ' ' + beat.toString(16).padStart(16, 'f'))
  const live = {
    request: structuredClone(request), status: 0, result,
    digests, states: states.slice(0, 99).join('\n') + '\n',
  }
  const playback = {
    request: structuredClone(request), status: 0, stderr: '0 errors\n[headless] desync-reports=0\n',
    digests: digests.toUpperCase() + '\r\n100 ' + 'e'.repeat(32) + '\r\n', states: states.join('\r\n'),
    stdout: [
      'Other log mentions VERDICT and GAME-ENDED',
      '[headless] loaded in 1.5s: 2 armies, focus -1',
      '[headless] GAME-ENDED beat 98',
      '[headless] beats=101 last-beat=100 game-over=True desync-reports=0 digests=3 load=1.5s play=11.2s',
      '[headless] VERDICT ended=True mismatches=0 crash=False',
    ].join('\r\n'),
  }
  return { request, live, playback, recording }
}

function validate({ request, live, playback, recording }) {
  return validateTrial(request, live, playback, recording)
}

function generatedTrial(field = threeFields[0]) {
  const sample = trial()
  const { request, live, playback } = sample
  request.scenarioFile = field.scenarioFile
  request.map = field.scenarioFile.replace(/_scenario\.lua$/,'.scmap')
  const armies = new Map(Array.from({length:field.slots},(_,i) => [i+1, 'ARMY_' + (i+1)]))
  const standard = {
    teams: new Map([[1, { name:'FFA', armies }]]),
    customprops: { ExtraArmies:'ARMY_17 NEUTRAL_CIVILIAN' },
  }
  const civilians = ['ARMY_17','NEUTRAL_CIVILIAN'].map(ArmyName => ({
    ArmyName, Civilian:true, StartSpot:1, ArmyColor:1, PlayerColor:1, AIPersonality:'',
    Team:1, Faction:5, PlayerName:'civilian', Human:false, Ready:false,
  }))
  sample.recording = recorded(request, 3, 51, { standard, civilians })
  request.replaySha256 = sample.recording.stream.sha256
  live.request = structuredClone(request)
  live.result.map = request.map
  playback.request = structuredClone(request)
  playback.stdout = playback.stdout.replace('2 armies', '4 armies')
  return sample
}

test('T534 transfers only the two distinct Syrtis profiles, changing no match or replay identity', () => {
  const check = ({ request, live, playback, recording }) => validateSyrtisTransfer(request, live, playback, recording)
  const { player, independent } = syrtisPins
  for (const [source, target] of [[player, independent], [independent, player]]) {
    const trial = generatedTrial()
    trial.request.manifestSha256 = trial.live.request.manifestSha256 = source
    trial.playback.request.manifestSha256 = target
    const { sourceManifest, targetManifest } = check(trial)
    assert.deepEqual([sourceManifest, targetManifest], [source, target])
    for (const mutate of [
      r => r.request.map = '/maps/field.v0007/field.scmap',
      r => r.request.manifestSha256 = 'f'.repeat(64),
      r => r.playback.request.manifestSha256 = source,
      r => r.playback.request.seed++,
      r => r.playback.request.matchSha256 = '0'.repeat(64),
      r => r.playback.request.replaySha256 = 'e'.repeat(64),
      r => r.playback.states = r.playback.states.replace('0 f', '0 a'),
      r => r.live.request.manifestSha256 = target,
    ]) {
      const changed = structuredClone(trial)
      mutate(changed)
      assert.throws(() => check(changed))
    }
  }
})

test('T555 recognizes both exchange directions on exactly the three registered fields', () => {
  const check = ({request,live,playback,recording}) => validateSyrtisTransfer(request,live,playback,recording)
  const { player, independent } = syrtis114Pins
  for (const field of threeFields) for (const [from,to] of [[player,independent],[independent,player]]) {
    const sample = generatedTrial(field)
    sample.request.manifestSha256 = sample.live.request.manifestSha256 = from
    sample.playback.request.manifestSha256 = to
    const result = check(sample)
    assert.deepEqual([result.sourceManifest,result.targetManifest],[from,to])
    for (const change of [
      v => v.playback.request.manifestSha256 = syrtisPins.player,
      v => v.playback.request.manifestSha256 = from,
      v => v.request.map = v.request.map.toUpperCase(),
      v => v.request.map = '/maps/unregistered/unregistered.scmap',
      v => v.recording.reports.pop(),
      v => v.recording.reports.at(-1).source++,
      v => v.live.states = v.live.states.replace('0 f','0 a'),
      v => v.playback.request.replaySha256 = '9'.repeat(64),
    ]) {
      const altered = structuredClone(sample)
      change(altered)
      assert.throws(() => check(altered))
    }
    if (field !== threeFields[0]) {
      sample.request.manifestSha256 = sample.live.request.manifestSha256 = syrtisPins.player
      sample.playback.request.manifestSha256 = syrtisPins.independent
      assert.throws(() => check(sample), /Unexpected Syrtis writer/)
    }
  }
})

test('T531 checks civilian seats in the reader and only active AI armies in the result', () => {
  const result = validate(generatedTrial())
  assert.equal(result.winner, 3)
  assert.deepEqual(result.built, [2,6])
  for (const change of [
    q => q.recording.header.armies.pop(),
    q => q.recording.header.armies[2].sources.push(0),
    q => q.recording.header.armies[2].id++,
    q => q.recording.header.armies[2].setup.OwnerID = '22',
    q => q.recording.header.armies[3].setup.Civilian = false,
    q => q.recording.header.armies[3].setup.ArmyName = 'ARMY_17',
    q => q.recording.header.scenario.Configurations.standard.customprops.ExtraArmies = 'NEUTRAL_CIVILIAN ARMY_17',
    q => q.recording.header.scenario.Configurations.standard.teams[1].armies[4] = 'ARMY_5',
    q => q.playback.stdout = q.playback.stdout.replace('4 armies', '2 armies'),
    q => q.live.result.players.push({ army:3, name:'civilian', human:false, team:1, result:'draw 0' }),
  ]) {
    const sample = generatedTrial()
    change(sample)
    assert.throws(() => validate(sample))
  }
})

test('T531 accepts the registered dotted map name only at the matching version, path and capacity', () => {
  const fields = [scenarios[0], { id:generatedName, title:'Syrtis Plateau', slots:4, scenarioFile:generatedScenario }]
  assert.deepEqual(validateScenarios(fields), fields)
  for (const invalid of [
    {id:generatedName.toUpperCase()}, {id:generatedName.replace('1.23.0','1.22.0')},
    {id:'syrtis_plateau'}, {slots:2}, {slots:5}, {title:'Plateau'},
    {scenarioFile:generatedScenario.replace(generatedName,generatedName+'.v0001')},
    {scenarioFile:generatedScenario.replaceAll('1.23.0','1.23.1')},
  ]) assert.throws(() => validateScenarios([fields[0], {...fields[1], ...invalid}]))
  const extra = trial()
  extra.recording.header.armies.push(generatedTrial().recording.header.armies[2])
  assert.throws(() => validate(extra), /army count/)
})

test('reciprocal playback keeps the two independently authenticated launch identities distinct',()=>{
  for (const [producer,reader] of [[pins.production,pins.reproduction],[pins.reproduction,pins.production]]) {
    const sample=trial()
    const {request,live,playback,recording}=sample
    request.manifestSha256=live.request.manifestSha256=producer
    playback.request.manifestSha256=reader
    const result=validateTransfer(request,live,playback,recording)
    assert.equal(result.states,99)
    assert.equal(result.sourceManifest,producer)
    assert.equal(result.targetManifest,reader)
    assert.throws(()=>validate(sample),/launch identity/)
    for(const mutate of [
      q=>q.playback.request.manifestSha256=producer,
      q=>q.playback.request.manifestSha256='a'.repeat(64),
      q=>q.request.manifestSha256=q.live.request.manifestSha256='a'.repeat(64),
      q=>q.playback.request.replaySha256='a'.repeat(64),
      q=>q.playback.request.players[0].team=3,
      q=>q.playback.request.seed++,
      q=>q.playback.request.options.UnitCap=127,
      q=>q.playback.request.map='/maps/another.map',
      q=>q.live.request.manifestSha256=reader,
      q=>q.playback.digests=q.playback.digests.replace('A','F'),
      q=>q.playback.states=q.playback.states.replace('f','0')
    ]) {
      const v=structuredClone(sample)
      mutate(v)
      assert.throws(()=>validateTransfer(v.request,v.live,v.playback,v.recording))
    }
  }
})

function boundary(extra=-1, prior=51, change=bytes=>bytes) {
  const {request,live,playback} = trial(extra,prior)
  const bytes = change(recorded(request,extra,prior,{raw:true}))
  const capture = {bytes:bytes.length,sha256:sha256(bytes)}
  Object.assign(request,{profile:'standalone-3840',replaySha256:capture.sha256})
  Object.assign(live,{request:structuredClone(request),stdout:'',stderr:''})
  playback.request = structuredClone(request)
  return {request,live,playback,bytes,capture}
}

function inspectBoundary({request,live,playback,bytes,capture}) {
  return verifyResultBoundary(request,live,playback,bytes,capture)
}

test('a trusted E-advance observation leaves both strict contracts intact',()=>{
  const t = boundary()
  const recording = readReplay(t.bytes,{profile:'advance-eof'})
  assert.throws(()=>validateLive(t.request,t.live,recording),/Advance count/)
  assert.throws(()=>validate({...t,recording}),/Advance count/)
  assert.deepEqual(inspectBoundary(t),{
    kind:'result-boundary', lastBeat:98, winner:3, built:[2,6], advances:98, states:99,
    replayStates:101, samples:2, replaySamples:3, reports:2, source:0, sameBeatReports:1
  })
  const strict = boundary(0)
  assert.equal(validate({...strict,recording:readReplay(strict.bytes,{profile:'advance-eof'})}).advances,99)
  assert.throws(()=>inspectBoundary(strict),/boundary/)
})

test('ownership, byte closure and every transition are mandatory at the boundary',()=>{
  for (const alter of [
    t=>delete t.capture,
    t=>t.capture.bytes--,
    t=>t.capture.sha256='0'.repeat(64),
    t=>t.request.replaySha256='1'.repeat(64),
    t=>t.bytes[t.bytes.length-7]^=1,
    t=>t.bytes=t.bytes.subarray(0,-7),
    t=>{for(const r of [t.request,t.live.request,t.playback.request])r.profile='local-v1'},
    t=>t.playback.request.matchSha256='9'.repeat(64),
    t=>delete t.live.stdout,
    t=>delete t.playback.stderr,
  ]) {
    const t=boundary()
    alter(t)
    assert.throws(()=>inspectBoundary(t))
  }
  assert.throws(()=>inspectBoundary(boundary(-2)),/boundary/)
  assert.throws(()=>inspectBoundary(boundary(-1,null)),/VerifyChecksum/)
  assert.throws(()=>inspectBoundary(boundary(-1,51,b=>b.subarray(0,-1))))
  assert.throws(()=>inspectBoundary(boundary(-1,51,b=>Buffer.concat([b.subarray(0,-7),Buffer.from([1,4,0,0]),b.subarray(-7)]))))
  assert.throws(()=>inspectBoundary(boundary(-1,51,b=>Buffer.concat([b.subarray(0,-7),Buffer.from([0,7,0,0,0,0,0])]))))
  const withPause=boundary(-1,51,b=>Buffer.concat([b.subarray(0,-7),Buffer.from([4,3,0,5,3,0]),b.subarray(-7)]))
  assert.throws(()=>inspectBoundary(withPause),/Unexpected command/)
  const changedReport=boundary(-1,51,b=>{
    b[b.length-47*7-20] ^= 1
    return b
  })
  assert.throws(()=>inspectBoundary(changedReport),/VerifyChecksum at beat 50/)
  const cut=boundary(0)
  cut.bytes=cut.bytes.subarray(0,-7)
  assert.throws(()=>inspectBoundary(cut),/receipt/)
})

test('result-boundary comparisons cover game end and the entire live interval',()=>{
  for (const alter of [
    t=>t.live.result.ended=false,
    t=>t.live.result.stoppedBy='--stop-beat',
    t=>t.live.result.stats[1].general.built.count=1,
    t=>t.live.result.players[1].result='draw 0',
    t=>t.live.status=1,
    t=>t.playback.signal='SIGTERM',
    t=>t.playback.stdout=t.playback.stdout.replace('beat 98','beat 97'),
    t=>t.playback.stdout=t.playback.stdout.replace('beats=101','beats=100'),
    t=>t.playback.stdout=t.playback.stdout.replace('mismatches=0','mismatches=1'),
    t=>t.live.digests=t.live.digests.replace('c','d'),
    t=>t.playback.digests=t.playback.digests.replace('C','D'),
    t=>t.playback.states=t.playback.states.replace(/^98 .+$/m,'98 '+'0'.repeat(16)),
    t=>t.playback.states=t.playback.states.split('\r\n').slice(0,-1).join('\n')
  ]) {
    const t=boundary()
    alter(t)
    assert.throws(()=>inspectBoundary(t))
  }
  const scheduled=boundary(1)
  Object.assign(scheduled.live.result,{beats:101,lastBeat:100})
  assert.throws(()=>inspectBoundary(scheduled),/boundary/)
})

test('diagnostics keep reader shutdown samples separate from verified live play',()=>{
  const {live,playback,recording}=trial()
  const d=diagnosePlayback(live,playback,recording)
  assert.deepEqual(d.states,{live:99,tail:2,differences:0,first:null})
  assert.deepEqual(d.checks,{live:2,tail:1,differences:0,first:null})
  assert.deepEqual(d.reports,{total:2,covered:2,missing:[],extra:[],duplicate:[],
    outOfOrder:[],different:[],wrongSource:[],badTiming:[]})
  playback.states=playback.states.replace(/^28 .+$/m,'28 0000000000000000')
  playback.digests=playback.digests.replace('C'.repeat(32),'1'.repeat(32))
  const bad=diagnosePlayback(live,playback,recording)
  assert.deepEqual(bad.states,{live:99,tail:2,differences:1,first:28})
  assert.deepEqual(bad.checks,{live:2,tail:1,differences:1,first:50})
  assert.deepEqual(bad.reports,d.reports)
  assert.throws(()=>diagnosePlayback(live,{...playback,states:playback.states.slice(11)},recording))
  assert.throws(()=>diagnosePlayback(live,{...playback,digests:live.digests},recording))
})

function capped(prior=51) {
  const t=trial(0,prior)
  const {request,live,playback}=t
  for (const q of [request,live.request,playback.request]) q.limit=98
  Object.assign(live.result,{ended:false,stoppedBy:'--stop-beat',stats:null})
  for (const army of live.result.players) army.result=''
  playback.states+='\r\n101 ffffffffffffff65'
  playback.stdout=playback.stdout
    .replace('[headless] GAME-ENDED beat 98\r\n','')
    .replace('beats=101 last-beat=100','beats=102 last-beat=101')
    .replace('ended=True','ended=False')
  return t
}

test('a capped game with an EOF tail can be measured but cannot pass',()=>{
  const t=capped()
  const d=diagnosePlayback(t.live,t.playback,t.recording)
  assert.equal(d.stopped,true)
  assert.deepEqual(d.states,{live:99,tail:3,differences:0,first:null})
  assert.deepEqual(d.checks,{live:2,tail:1,differences:0,first:null})
  assert.equal(d.reports.covered,2)
  assert.throws(()=>validate(t),/Stopped server/)
  const partial=capped(null)
  assert.deepEqual(diagnosePlayback(partial.live,partial.playback,partial.recording).reports.missing,[50])
})

test('the capped game diagnostic requires a consistent launch and end of stream',()=>{
  for (const change of [
    t=>t.live.result.stoppedBy='timeout',
    t=>t.live.result.lastBeat=97,
    t=>t.live.result.map='unknown',
    t=>t.live.request.limit=97,
    t=>t.live.result.error='failure',
    t=>t.live.status=1,
    t=>t.recording.stream.delta++,
    t=>t.playback.status=1,
    t=>t.playback.stdout+='\n[headless] GAME-ENDED beat 98',
    t=>t.playback.stdout=t.playback.stdout.replace('focus -1','focus 1'),
    t=>t.playback.stdout=t.playback.stdout.replace('2 armies','3 armies'),
    t=>t.playback.stdout=t.playback.stdout.replace('ended=False','ended=True'),
    t=>t.playback.stdout=t.playback.stdout.replace('beats=102','beats=101'),
    t=>t.playback.states=t.playback.states.replace(/\r\n101 .+$/,''),
    t=>t.playback.states=t.playback.states.replace(/\r\n101 /,'\r\n102 '),
  ]) {
    const t=capped()
    change(t)
    assert.throws(()=>diagnosePlayback(t.live,t.playback,t.recording))
  }
})

test('report omissions and spurious records stay visible without shifting later beats',()=>{
  const t=trial()
  const {live,playback,recording}=t
  const [a,b]=recording.reports
  const inspect=reports=>diagnosePlayback(live,playback,{reports}).reports
  const missing=inspect([b])
  assert.deepEqual(missing.missing,[0])
  assert.equal(missing.covered,1)
  assert.deepEqual(missing.different,[])
  const repeat=inspect([a,a,{...b,beat:100,priorAdvances:101}])
  assert.deepEqual(repeat.duplicate,[0])
  assert.deepEqual(repeat.missing,[50])
  assert.deepEqual(repeat.extra,[100])
  assert.equal(repeat.covered,0)
  const wrong=inspect([{...b,source:1,priorAdvances:49,digest:a.digest},{...a,priorAdvances:2}])
  assert.deepEqual(wrong.outOfOrder,[0])
  assert.deepEqual(wrong.wrongSource,[50])
  assert.deepEqual(wrong.badTiming,[50,0])
  assert.deepEqual(wrong.different,[50])
  assert.equal(wrong.covered,0)
  assert.deepEqual(inspect([a,{...b,priorAdvances:177}]).badTiming,[])
  const lag=inspect([a,{...b,priorAdvances:178}])
  assert.deepEqual(lag.badTiming,[50])
  assert.throws(()=>validate({...t,recording:{...recording,reports:[a,a]}}))
})

function reject(change, reason = Error) {
  const inputs = trial()
  change(inputs)
  assert.throws(() => validate(inputs), reason, String(change))
}

test('a fresh AI-only recording can have no issued orders and two shutdown packets', () => {
  const inputs = trial()
  const { request, live, recording } = inputs
  const result = { beats: 99, lastBeat: 98, winner: 3, built: [2, 6], advances: 102, extraAdvances: 3,
    commands: 0, samples: 2, states: 99, sameBeatReports: 1 }
  assert.deepEqual(validateLive(request, live, recording), result)
  assert.deepEqual(validate(inputs), { ...result, replayBeats: 101, replayStates: 101, replaySamples: 3 })
  assert.throws(() => validateTrial(request, live, null, recording))
  const required = { ...request, requireCommands: true }
  assert.throws(() => validateLive(required, { ...live, request: required }, recording), /gameplay commands/)
})

test('every comparison requires the same complete launch identity and unfocused view', () => {
  for (const key of ['seed', 'focus', 'map', 'scenarioFile', 'profile', 'manifestSha256', 'matchSha256',
    'replaySha256', 'limit', 'players', 'options']) {
    for (const side of ['live', 'playback']) reject(data => { delete data[side].request[key] })
  }
  for (const change of [
    r => { r.focus = 0 }, r => { r.seed = 0.2 }, r => { r.limit = 98 }, r => { r.profile = '' },
    r => { r.players[1].army = 1 }, r => { r.players[1].name = 'North' },
    r => { r.manifestSha256 = 'unknown' }, r => { r.matchSha256 = '' }, r => { r.replaySha256 = 'f'.repeat(64) },
    r => { delete r.options.Share }, r => { r.options.Timeouts = 3 }, r => { r.options.AllowObservers = 'false' },
  ]) reject(({ request, live, playback }) => [request, live.request, playback.request].forEach(change))
})

test('abnormal exits, recorded errors and desyncs invalidate success', () => {
  for (const side of ['live', 'playback']) {
    for (const fields of [
      { status: 1 }, { status: null }, { status: '0' }, { signal: 'SIGTERM' }, { timedOut: true },
      { error: 'bad input' }, { stderr: 'error: setup failed' }, { stderr: '[headless] DESYNC at 1' },
      { stderr: '[headless] desync-reports=2' }, { stderr: '2 errors' }, { stderr: '[server] setup failure' },
    ]) reject(data => Object.assign(data[side], fields))
  }
  reject(({ playback }) => { playback.stdout += '\n[headless] ERROR: no input' })
})

test('a victory needs a natural end, valid final tokens, a winning side and a defeated opponent', () => {
  for (const fields of [
    { error: 'failure' }, { error: undefined }, { stoppedBy: '--stop-beat' }, { ended: 1 },
    { map: 'field' }, { beats: 98 }, { lastBeat: 99 }, { beats: 1, lastBeat: -1 },
  ]) reject(({ live }) => Object.assign(live.result, fields))
  for (const fields of [
    { name: 'North' }, { human: true }, { human: undefined }, { team: 2 }, { army: 1 },
    { result: 'victory' }, { result: 'defeat -10' },
  ]) reject(({ live }) => Object.assign(live.result.players[1], fields))
  reject(({ live }) => { live.result.players[0].result = 'victory 10' })
  reject(({ live }) => { live.result.players[1].result = 'draw 0' }, /Draw/)
  reject(({ live }) => { live.result.players[1].result = '' }, /Unresolved/)
  reject(({ live }) => live.result.players.pop())
})

test('only actual AI construction per army qualifies', () => {
  for (const count of [1, 0, -5, 2.5, '55', undefined]) {
    reject(({ live }) => { live.result.stats[0].general.built.count = count })
  }
  for (const fields of [{ general: {} }, { name: 'North' }, { type: 'Human' }, { faction: 4 }]) {
    reject(({ live }) => Object.assign(live.result.stats[0], fields))
  }
  reject(({ live }) => live.result.stats.pop())
})

test('each digest and published-state lane starts at 0 and covers the exact schedule', () => {
  for (const side of ['live', 'playback']) {
    for (const lane of ['digests', 'states']) {
      for (const edit of [
        () => '', s => ' ' + s, s => '0' + s, s => s.replace(/^0/, '1'),
        s => s.replace(/^0 \w/, '0 '), s => s.replace(/^0 \w/, '0 !'),
        s => s.replace('\n', '\n\n'), s => s.replace('\n', ' extra\n'),
        s => s.slice(s.indexOf('\n') + 1), s => s.trimEnd().slice(0, s.trimEnd().lastIndexOf('\n')),
        s => s + '\n\n', s => s + '\n' + s, s => s.split('\n').reverse().join('\n'),
      ]) reject(data => { data[side][lane] = edit(data[side][lane]) })
    }
  }
  reject(({ live }) => { live.digests = live.digests.replace('50', '49') }, /digest at beat 50/)
  reject(({ playback }) => { playback.digests = playback.digests.replace('100 ', '101 ') }, /digest at beat 100/)
  reject(({ playback }) => { playback.states = playback.states.replace('100 ', '101 ') }, /state at beat 100/)
})

test('report the first mismatch across lanes and embedded checksum reports', () => {
  reject(({ playback }) => {
    playback.digests = playback.digests.replace('C', 'B')
    playback.states = playback.states.replace('3 f', '3 a')
  }, /state differs at beat 3/)
  reject(({ playback }) => { playback.digests = playback.digests.replace('C', 'B') }, /digest differs at beat 50/)
  reject(({ live }) => { live.states = live.states.replace('98 f', '98 a') }, /state differs at beat 98/)
  reject(({ recording }) => { recording.reports[0].digest = 'e'.repeat(32) }, /VerifyChecksum at beat 0/)
  assert.throws(() => validate(trial(3, null)), /VerifyChecksum at beat 50/)
})

test('each native headless end, summary and verdict must be unique, exact and consistent', () => {
  for (const index of [1, 2, 3, 4]) {
    reject(({ playback: p }) => { p.stdout += '\n' + p.stdout.split('\r\n')[index] })
    reject(({ playback: p }) => { p.stdout = p.stdout.replace(p.stdout.split('\r\n')[index], '') })
  }
  for (const [old, value] of [
    ['[headless]', '[check]'], ['2 armies','3 armies'], ['focus -1','focus 0'],
    ['loaded in 1.5s','loaded in -2s'], ['beat 98', 'beat 99'], ['beats=101', 'beats=99'],
    ['last-beat=100', 'last-beat=101'], ['game-over=True', 'game-over=False'],
    ['desync-reports=0', 'desync-reports=1'], ['digests=3', 'digests=2'],
    ['load=1.5s', ''], ['play=11.2s', 'play=NaNs'], ['ended=True', 'ended=False'],
    ['mismatches=0', 'mismatches=1'], ['crash=False', 'crash=True'], ['crash=False', 'crash=False extra'],
  ]) reject(({ playback: p }) => { p.stdout = p.stdout.replace(old, value) })
})

test('the raw local replay must match the request, roster, settings and AI control', () => {
  for (const change of [
    r => { r.producer = 'peer' }, r => { r.container.encoding = 'zstd' }, r => { r.issues.push({}) },
    r => { r.closure.profile = 'canonical' }, r => { r.header.version = 3839 }, r => { r.header.cheats = true },
    r => { r.header.seed++ }, r => { r.header.terrain = 'other' }, r => { r.header.mods = { extra: 'x' } },
    r => { r.header.scenario.Options.Timeouts = 3 }, r => { r.header.scenario.Options.ScenarioFile = 'other' },
    r => { delete r.header.scenario.Options.ScfaSimFixes }, r => { r.header.scenario.Options.Extra = true },
    r => { r.header.sources[0].name = 'observer' }, r => { r.stream.selected = [255] },
    r => r.header.armies.reverse(), r => r.header.armies[0].sources.push(0), r => r.header.armies.pop(),
    r => { r.stream.delta++ }, r => { r.stream.advances[1]-- }, r => { r.reports[1].source = 1 },
    r => { r.reports[0].priorAdvances++ },
  ]) reject(({ recording }) => change(recording))
  for (const key of ['PlayerName', 'Human', 'StartSpot', 'ArmyName', 'Faction', 'Team', 'Civilian', 'AIPersonality']) {
    reject(({ recording }) => { delete recording.header.armies[0].setup[key] })
  }
})

test('the server may send at most 98 unit Advances beyond live coverage', () => {
  for (const extra of [0, 98]) assert.equal(validate(trial(extra)).extraAdvances, extra)
  for (const extra of [-1, 99]) assert.throws(() => validate(trial(extra)), /Advance/)
})

test('verify every recorded digest even when published at its own beat', () => {
  const same = trial(3, 50)
  assert.equal(validate(same).sameBeatReports, 2)
  same.recording.reports[1].digest = 'a'.repeat(32)
  assert.throws(() => validate(same), /VerifyChecksum at beat 50/)
  assert.equal(validate(trial(98, 177)).sameBeatReports, 1)
  for (const prior of [49, 178, 179]) assert.throws(() => validate(trial(98, prior)), /VerifyChecksum at beat 50/)
})

test('full-game verifier distinguishes declared map labels from numeric start slots',()=>{
  const labels=Array.from({length:8},(_,i)=>'ARMY_'+(8-i))
  const slots=list=>new Map(list.map((name,i)=>[i+1,name]))
  function run(declared,assigned=labels) {
    const t=trial()
    const stem='/maps/evening_locks.v0001/evening_locks'
    Object.assign(t.request,{profile:'standalone-3840',map:stem+'.scmap',scenarioFile:stem+'_scenario.lua'})
    t.recording=recorded(t.request,3,51,{declared,assigned})
    t.request.replaySha256=t.recording.stream.sha256
    t.live.request=structuredClone(t.request)
    t.playback.request=structuredClone(t.request)
    t.live.result.map=t.request.map
    return validate(t)
  }
  run(slots(labels))
  for(const input of [slots(labels.toReversed()),slots(labels.slice(0,7)),slots([...labels.slice(0,7),labels[0]]),
    Object.fromEntries(slots(labels)),undefined]) assert.throws(()=>run(input),/Declared/)
  assert.throws(()=>run(slots(labels),labels.toReversed()),/setup/)
  assert.throws(()=>run(slots(labels),[labels[0],labels[0]]),/setup/)
})

test('Local Relay Plain pairs keep assignment and replay checks separate from historical reproductions',()=>{
  const writer='fd9aa90dd17672f08323cd62acd3b6efe7547c71ba333ef1ebe20561aa491641',reader='305ab14b540f425bd291553395c1ae81d6ae7c6444d5e39865b034693fb8f6e2'
  assert.throws(()=>relayPair(pins.production))
  assert.throws(()=>relayPair(pins.reproduction))
  for (const [source,target] of [[writer,reader],[reader,writer]]) {
    const {live,playback}=trial()
    const [{request}]=matchPlan([{}],scenarios)
    request.manifestSha256=source
    const recording=recorded(request,3,51)
    request.replaySha256=recording.stream.sha256
    live.request=structuredClone(request)
    playback.request={...structuredClone(request),manifestSha256:target}
    live.result.map=request.map
    for (const p of request.players) {
      const row=live.result.players.find(r=>r.army===p.army)
      const stat=live.result.stats.find(s=>s.name===row.name)
      Object.assign(stat,{name:p.name,faction:p.faction})
      Object.assign(row,{name:p.name,team:p.team})
    }
    const result=validateRelay(request,live,playback,recording)
    assert.equal(result.states,99)
    assert.equal(result.sourceManifest,source)
    assert.equal(result.targetManifest,target)
    assert.throws(()=>validateTransfer(request,live,playback,recording),/provider pair/)
    for (const change of [
      q=>q.request.matchSha256='9'.repeat(64),
      q=>q.live.request.manifestSha256=target,
      q=>q.playback.request.manifestSha256=source,
      q=>q.playback.request.players[1].team++,
      q=>q.playback.request.replaySha256='0'.repeat(64),
      q=>q.playback.states=q.playback.states.replace('f','e'),
      q=>q.recording.reports.pop()
    ]) {
      const q=structuredClone({request,live,playback,recording})
      change(q)
      assert.throws(()=>validateRelay(q.request,q.live,q.playback,q.recording))
    }
  }
})
