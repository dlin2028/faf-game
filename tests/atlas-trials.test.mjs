import assert from 'node:assert/strict'
import test from 'node:test'
import { sha256 } from '../tools/files.mjs'
import { plan, serverResult, recording, compare, warnings, access, roles, t02, referenceCases } from '../tools/atlas-evidence.mjs'
import { summarize } from '../tools/atlas-trials.mjs'
import { inputList, prop, readTable } from '../tools/runtime.mjs'
import settings from '../spec/reference/fixtures/T01/settings.json' with { type: 'json' }

const [locks] = plan(['A51'])
const order = ['ARMY_8','ARMY_7','ARMY_6','ARMY_5','ARMY_4','ARMY_3','ARMY_2','ARMY_1']
const stem = '/maps/evening_locks.v0001/evening_locks'
const slots = [1,2,3,4,5,6,7,8]
const controls = slots.map(i => ({
  army: i, team: i % 2 ? 2 : 3, name: 'Test' + i, human: false, result: ''
}))

test('54 local scenarios at capacity, with a label-only subset and distinct seed and layout', () => {
  const cases = plan()
  assert.equal(cases.length, 54)
  assert.equal(new Set(cases.map(t => t.request.map)).size, 54)
  assert.equal(cases.reduce((n,t) => n + t.request.players.length, 0), 277)
  assert.deepEqual(plan(['A12','A51']).map(t => t.request.players.length), [2,8])
  for (const ids of [['A00'], ['A55'], ['A51','A51'], ['evening_locks'], ['SCMP_001'], ['../A12']]) {
    assert.throws(() => plan(ids))
  }
  assert.equal(locks.request.seed, 9821)
  assert.equal(locks.request.limit, 75)
  assert.equal(locks.request.map, stem + '.scmap')
  assert.deepEqual(locks.profile.order, order)
  assert.deepEqual(locks.request.players.map(r => r.faction), [1,2,3,4,1,2,3,4])
  assert.deepEqual(locks.request.players.map(r => r.army), slots)
  assert.equal(locks.request.matchSha256, sha256(locks.match))
  assert.match(String(locks.match), /\[1\]=\{\["PlayerName"\]="Test1".*?\["StartSpot"\]=1,/)
})

function result() {
  const stats = slots.map((n,i) => ({ name: 'Test' + n, type: 'AI', faction: i % 4 + 1 }))
  return { name: 'Evening Locks', map: stem + '.scmap', ended: false, lastBeat: 75, beats: 76,
    error: '', stoppedBy: '--stop-beat', players: structuredClone(controls), stats }
}

test('the native stop must be explicit, complete, and unresolved for all players', () => {
  serverResult(locks, result())
  assert.equal(serverResult(locks,{ ...result(), stats:[] }).stats,0)
  for (const edit of [
    r => { r.map = 'other' }, r => { r.ended = true }, r => { r.stoppedBy = '' },
    r => { r.beats-- }, r => { r.lastBeat-- }, r => { r.error = 'failure' },
    r => r.players.pop(), r => r.players.reverse(), r => { r.players[0].result = 'victory 10' },
    r => { r.players[7].human = true }, r => { r.stats[0].type = 'Human' }, r => { r.stats[0].faction = 3 },
    r => { r.stats = {} }, r => { r.stats.pop() }
  ]) {
    const value = result()
    edit(value)
    assert.throws(() => serverResult(locks, value))
  }
})

function number(n, float = false) {
  const b = Buffer.alloc(4)
  if (float) b.writeFloatLE(n)
  else b.writeInt32LE(n)
  return b
}
const bytes = (...parts) => Buffer.concat(parts)
const z = s => Buffer.from(s + '\0')
function scr(value) {
  if (typeof value === 'string') return bytes(Buffer.of(1), z(value))
  if (typeof value === 'number') return bytes(Buffer.of(0), number(value,true))
  if (typeof value === 'boolean') return Buffer.of(3, Number(value))
  const items = Object.entries(value).flatMap(([k,v]) => [scr(/^\d+$/.test(k) ? Number(k) : k), scr(v)])
  return bytes(Buffer.of(4), ...items, Buffer.of(5))
}
function blob(value) {
  const body = scr(value)
  return bytes(number(body.length), body)
}

const checks = ['a'.repeat(32), 'b'.repeat(32)]
function fixture(change = () => {}) {
  const defaults = Object.fromEntries(settings.options.map(({key,default:d}) => [key,d]))
  const scenario = {
    name: 'Evening Locks', description: locks.profile.description, preview: '', type: 'skirmish', starts: true,
    map_version: 1, size: {1:2048,2:2048}, reclaim: {1:0,2:0}, norushradius: 175,
    map: stem + '.scmap', save: stem + '_save.lua', script: stem + '_script.lua',
    Configurations: {standard: {teams: {1: {name:'FFA', armies:Object.fromEntries(slots.map(n=>[n,order[n-1]]))}}, customprops:{}}},
    Options: { ...defaults, ScenarioFile: stem + '_scenario.lua',
      ScfaSimFixes: 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair' }
  }
  const armies = controls.map(({army,name,team},i) => ({
    PlayerName: name, ArmyName: order[i], Team: team, Faction: i % 4 + 1, StartSpot: army,
    PlayerColor: army, ArmyColor: army, AIPersonality: i % 2 ? 'adaptive' : 'easy',
    Ready:true, Human:false, Civilian:false, MEAN:1500, DEV:500, PL:1000, NG:100, DIV:'', Country:'', Clan:'', BadMap:false
  }))
  const report = i => bytes(Buffer.of(3,23,0), Buffer.from(checks[i], 'hex'), number(i*50))
  const advance = bytes(Buffer.of(0,7,0), number(1))
  const frames = [Buffer.of(1,4,0,0), report(0), ...Array(52).fill(advance), report(1), ...Array(24).fill(advance)]
  change(scenario, armies, frames)
  const raw = bytes(z('Supreme Commander v1.50.3840'), z('\r\n'), Buffer.from('Replay v1.9\r\n'),
    z(stem + '.scmap'), z('\r\n\x1a'), blob({}), blob(scenario), Buffer.of(1), z('server'), number(-1),
    Buffer.of(0,armies.length), ...armies.flatMap(a => [blob(a),Buffer.of(255)]), number(9821), ...frames)
  return [raw, {bytes:raw.length, sha256:sha256(raw)}]
}

test('the raw replay must independently preserve slot order, controls, paths, typed options and closure', () => {
  assert.deepEqual(recording(locks,...fixture()).order, order)
  const [raw,pin] = fixture()
  assert.throws(() => recording(locks,raw,{ ...pin, sha256:'0'.repeat(64) }))
  for (const edit of [
    s => { s.Options.AllowObservers = 'false' }, s => { s.Options.ScenarioFile = '/maps/other.lua' },
    s => { s.Configurations.standard.teams[1].armies[1] = 'ARMY_1' }, s => { s.script = stem + '_save.lua' },
    (s,a) => { a[0].ArmyName = 'ARMY_1' }, (s,a) => { a[0].StartSpot = 8 }, (s,a) => { a[2].Faction = 1 },
    (s,a) => { a[4].OwnerID = '1' }, (s,a) => { a[5].AIPersonality = 'easy' }, (s,a) => a.pop(),
    (s,a,f) => f.pop(), (s,a,f) => f.splice(54,1), (s,a,f) => f.push(Buffer.of(23,3,0)),
    (s,a,f) => f.splice(2,0,Buffer.of(4,3,0))
  ]) assert.throws(() => recording(locks,...fixture(edit)), String(edit))
})

function lanes(beats) {
  return {
    states: Array.from({length:beats},(_,i) => i + ' ' + i.toString(16).padStart(16,'0')).join('\n'),
    checks: checks.map((v,i) => i*50 + ' ' + v).join('\n'),
    stdout: '[headless] loaded in 1.2s: 8 armies, focus -1\n' +
      '[headless] beats=79 last-beat=78 game-over=True desync-reports=0 digests=2 load=1.2s play=0.6s\n' +
      '[headless] VERDICT ended=False mismatches=0 crash=False\n'
  }
}

test('all 76 live states and both checks match independently of reader shutdown packets', () => {
  const stream = recording(locks,...fixture())
  const live = lanes(76)
  const reader = lanes(79)
  const row = compare(locks,stream,live,reader)
  assert.deepEqual([row.states,row.checks,row.extraStates], [76,2,3])
  const altered = s => s.replace('75 000000000000004b','75 000000000000004a')
  assert.throws(() => compare(locks,stream,live,{ ...reader, states:altered(reader.states) }), /beat 75/)
  assert.throws(() => compare(locks,stream,live,{ ...reader, states:lanes(78).states }))
  assert.throws(() => compare(locks,stream,lanes(75),reader))
  assert.throws(() => compare(locks,stream,lanes(77),reader))
  assert.throws(() => compare(locks,stream,{ ...live, states:live.states.replace('\n1 ','\n0 ') },reader))
  for (const value of checks) {
    const bad = live.checks.replace(value, 'c'.repeat(32))
    assert.throws(() => compare(locks,stream,{ ...live, checks:bad },{ ...reader, checks:bad }), /VerifyChecksum/)
    assert.throws(() => compare(locks,stream,live,{ ...reader, checks:bad }), /beat (0|50)/)
  }
  for (const [a,b] of [['focus -1','focus 0'],['8 armies','7 armies'],['ended=False','ended=True'],
    ['mismatches=0','mismatches=1'],['crash=False','crash=True'],['desync-reports=0','desync-reports=1']]) {
    assert.throws(() => compare(locks,stream,live,{ ...reader, stdout:reader.stdout.replace(a,b) }))
  }
})

test('count warnings and reject failures even beside a passing native verdict', () => {
  assert.deepEqual(warnings("warning: GetPreference'\nwarning: unusual\n"), {preferences:1,otherWarning:1})
  for (const line of ['error: missing map', '[headless] setup failed', 'mismatches=1', '1 desync', 'crash=True']) {
    assert.throws(() => warnings(lanes(79).stdout + line))
  }
})

test('native army creation and AI archetypes retain the slot order independently', () => {
  const log = order.flatMap((id,i) => [
    'debug: Detected an AI with skirmish systems: '+id+', enabling AI functionality',
    'info: CreateArmy group '+id,
    'info: *AI DEBUG: ARMY \t'+(i+1)+'\t: Initiating Archetype using Role'+(i+1)
  ]).join('\r\n')
  assert.deepEqual(roles(log,locks),slots.map(n=>'Role'+n))
  assert.throws(() => roles(log.replace('group ARMY_8','group ARMY_1'),locks))
  assert.throws(() => roles(log.replace('systems: ARMY_1','systems: ARMY_7'),locks))
  assert.throws(() => roles(log.replace('Role8',''),locks))
})

test('require all participating commander reads and reject another installed world', () => {
  const root = 'C:\\example'
  const toolDir = 'D:\\tools'
  const replay = 'D:\\run\\game.scfareplay'
  const local = 'D:\\run\\local'
  const packages = inputList().filter(row => row.source === 'faf')
  const commanders = ['uel0001','ual0001','url0001','xsl0001']
  const models = commanders.map(id => 'content/units/' + id + '/' + id + '_lod0.scm')
  const other = 'content/maps/lichen_court.v0001/lichen_court.scmap'
  const required = ['init.lua', 'content/'+prop, 'content/'+stem.slice(1)+'.scmap',
    'content'+stem+'_save.lua', 'content'+stem+'_script.lua', ...models]
  const installed = path => root + '\\' + path.replaceAll('/','\\')
  const files = [...packages, ...[...required,'content'+stem+'_scenario.lua',other]
    .map(path => ({path,source:models.includes(path) ? 'models' : 'maps'}))]
  const manifest = {files,scenarios:[{scenarioFile:stem+'_scenario.lua'}]}
  const context = {root,toolDir,replay,local,manifest}
  const trace = [replay,toolDir+'\\scfa-lua.nx2\\manifest.txt',
    local+'\\scfa-re\\scfa-aaaaaaaaaaaaaaaa\\scfa.nx2\\lua\\init.lua',
    ...packages.map(r=>installed(r.path+'/item')), ...required.map(installed)]
    .map(path=>'read '+path).join('\n')
  assert.deepEqual(access(trace,context,locks).commanders,commanders)
  assert.throws(() => access(trace.replace('read '+installed(models[3]),'stat '+installed(models[3])),context,locks),
    /Missing commander model xsl0001/)
  assert.throws(() => access(trace+'\nopen '+installed(other),context,locks), /another map/)
})

test('a later failure cannot count as a pass or erase earlier warnings', () => {
  const rows = [
    {case:'A12',slots:2,passed:true,coverage:{states:76,checks:2},warnings:{server:{preferences:1}}},
    {case:'A51',slots:8,passed:false,coverage:{states:76,checks:2},warnings:{server:{preferences:1},reader:{otherFault:1}}}
  ]
  assert.deepEqual(summarize(rows),{
    scope:'subset',passed:false,requested:{cases:2,slots:10},matched:{cases:1,slots:2,states:76,checks:2},
    warnings:{server:{preferences:2},reader:{otherFault:1}}, failures:['A51']
  })
})

test('T02 uses exactly two occupied slots, even on the eight-seat reversed field', () => {
  const trials = plan([],true)
  assert.equal(trials.length,54)
  assert(trials.every(t=>t.request.players.length===2 && t.request.seed===9821 && t.request.limit===75))
  const duel = trials.find(t=>t.profile.case==='A51')
  assert.equal(duel.request.scenarioFile,stem+'_scenario.lua')
  assert.deepEqual(duel.request.players,[
    {army:1,name:'Test1',faction:1,team:2,personality:'easy'},
    {army:2,name:'Test2',faction:2,team:3,personality:'adaptive'}
  ])
  const clip = fixture((s,a)=>a.splice(2))
  assert.deepEqual(recording(duel,...clip).order,['ARMY_8','ARMY_7'])
  assert.throws(()=>recording(duel,...fixture()))
  assert.throws(()=>recording(duel,...fixture((s,a)=>{
    a.splice(2)
    s.Configurations.standard.teams[1].armies={1:'ARMY_8',2:'ARMY_7'}
  })))
})

test('T02 requires complete distinct source keys, recorded checks, and ordered samples', () => {
  const starts = readTable('fixtures/T02/starts')
  const states = readTable('fixtures/T02/states')
  assert.throws(()=>referenceCases(starts.slice(1),states))
  assert.throws(()=>referenceCases(starts.with(0,starts[1]),states))
  assert.throws(()=>referenceCases(starts.with(0,{...starts[0],beat50:'broken'}),states))
  assert.throws(()=>referenceCases(starts,states.with(1,states[2])))
  assert.throws(()=>referenceCases(starts,states.slice(0,-1)))
})

test('T02 differences are separate from native failures and later matches still count', () => {
  const [trial] = plan(['A12'],true)
  const samples = readTable('fixtures/T02/states').filter(s=>s.scenario==='SCMP_012')
  const states = samples.map(s=>s.beat+' '+s.state_digest).join('\n')
  const checks = '0 ebbdf7577758ae7bc9a86cf15132d8fc\n50 104aa469a3c8d40aaf00b86126fdd32a'
  const match = t02(trial,{states,checks})
  assert.equal(match.source,'SCMP_012')
  assert.equal(match.checks.matched,2)
  assert.equal(match.states.matched,76)
  const altered = t02(trial,{
    states:states.replace('dbbbef49f2f60a87','1111111111111111'),
    checks:checks.replace('104aa469a3c8d40aaf00b86126fdd32a','a'.repeat(32))
  })
  assert.deepEqual(altered.states.first,{index:1,expected:'dbbbef49f2f60a87',actual:'1111111111111111'})
  assert.equal(altered.states.matched,75)
  assert.equal(altered.checks.first.index,50)
  assert.equal(altered.checks.matched,1)
  const row = {case:'A12',slots:2,warnings:{},passed:true,coverage:{states:76,checks:2},t02:altered}
  const summary = summarize([row],true)
  assert.equal(summary.passed,true)
  assert.equal(summary.t02.identicalCases,0)
  assert.deepEqual(summary.t02.states.firstDifferences,{'1':1})
  assert.deepEqual(summary.t02.checks.firstDifferences,{'50':1})
  assert.equal(summarize([{...row,t02:match}],true).t02.identicalCases,1)
  const failed = summarize([{...row,passed:false}],true)
  assert.equal(failed.passed,false)
  assert.equal(failed.t02.compared,0)
  assert.throws(()=>t02(locks,{states,checks}))
})
