import test from 'node:test'
import assert from 'node:assert/strict'
import { atlas } from '../generators/map/atlas.mjs'
import { scenarios } from '../generators/maps.mjs'
import { sha256 } from '../tools/files.mjs'
import { matchPlan } from '../tools/match.mjs'
import { childEnv, parseArgs, notices, runPlan } from '../tools/trial.mjs'

test('per-army observation is optional and can occur between bounded options',async()=>{
  const paths=['installed','fresh']
  const base=parseArgs(paths)
  assert.ok(!('measure' in base))
  const lead=['--lead-ms','0'],timeout=['--timeout-seconds','7200'],mark='--outcomes'
  assert.deepEqual(parseArgs([...paths,mark]),{...base,measure:true})
  for(const suffix of [[mark,...timeout,...lead],[...lead,mark,...timeout],[...timeout,...lead,mark]]){
    assert.deepEqual(parseArgs([...paths,...suffix]),{...base,measure:true,timeoutSeconds:7200,leadMs:0})
  }
  for(const suffix of [[mark,mark],[mark,...lead,mark],[mark,'1'],['--lead-ms',mark,'0'],[mark,'plan'],
    ['--timeout-seconds',mark],['--outcome'],[mark,'--lead-ms']]){
    assert.throws(()=>parseArgs([...paths,...suffix]))
  }
  assert.throws(()=>parseArgs([paths[0],mark,paths[1]]))
  for(const measure of [null,1,'true',{}])await assert.rejects(runPlan({measure}),/measure/)
})

test('a lead reduction is an optional and bounded server parameter',()=>{
  const paths=['installed','fresh']
  const original=parseArgs(paths)
  assert.equal(original.leadMs,undefined)
  for (const n of [0,20,40,150]) {
    const parsed=parseArgs([...paths,'--lead-ms',String(n)])
    assert.deepEqual(parsed,{...original,leadMs:n})
  }
  for (const bad of ['-1','0.1',' 0','+1','01','151','1e2','NaN','']) {
    assert.throws(()=>parseArgs([...paths,'--lead-ms',bad]))
  }
  for(const suffix of [['--lead-ms'],['--other','1'],['--lead-ms','0','--lead-ms','20'],['--lead-ms','40','plan']]) {
    assert.throws(()=>parseArgs([...paths,...suffix]))
  }
})

test('the per-process watchdog remains outside the match and accepts either option order',()=>{
  const paths=['installed','new']
  const original=parseArgs(paths)
  assert.equal(original.timeoutSeconds,900)
  for(const n of [1,900,3600,7200]) {
    const option=['--timeout-seconds',String(n)]
    const lead=['--lead-ms','0']
    assert.deepEqual(parseArgs([...paths,...option]),{...original,timeoutSeconds:n})
    for(const options of [[...lead,...option],[...option,...lead]]) {
      assert.deepEqual(parseArgs([...paths,...options]),{...original,leadMs:0,timeoutSeconds:n})
    }
  }
  for(const bad of ['1e3','0','1.5','-2','NaN',' 5','+6','7201','01','']) {
    assert.throws(()=>parseArgs([...paths,'--timeout-seconds',bad]))
  }
  const pair=['--timeout-seconds','3600']
  for(const extra of [['--timeout-seconds'],[...pair,...pair],[...pair,'plan'],[...pair,'--time','2']]) {
    assert.throws(()=>parseArgs([...paths,...extra]))
  }
})
test('programmatic watchdog values are checked before loading generators or writing files',async()=>{
  for(const timeoutSeconds of [null,0,-1,1.5,7201,'900',NaN,Infinity]) {
    await assert.rejects(runPlan({timeoutSeconds}),/timeout/)
  }
})

test('T07 uses the same ordered input, numeric army keys and the 33 typed defaults', () => {
  const [{ request, match }] = matchPlan([{}],scenarios)
  assert.equal(sha256(match),'0d2b0274e5f3fb8f2b3a1a0bf05feab144117a2c9302182b35cef29790ca3e23')
  assert.equal(request.map,'/maps/relay_plain.v0001/relay_plain.scmap')
  assert.equal(request.options.AllowObservers,false)
  assert.equal(request.options.UnitCap,'1000')
  assert.equal(Object.keys(request.options).length,33)
  assert.equal(request.matchSha256,sha256(match))
  assert.equal(request.focus,-1)
  assert.deepEqual(request.players,[
    {army:1,name:'Test1',faction:1,personality:'rushcheat',team:2},
    {army:2,name:'Test2',faction:3,personality:'easy',team:3},
  ])
})

test('every field capacity, changed team, blocked scenario and typed overrides', () => {
  const plan = scenarios.map(s=>({scenario:s.id,seed:91,limit:550}))
  assert.deepEqual(matchPlan(plan,scenarios).map(x=>x.request.players.length),[2,3,4,5,6,7,8,...atlas.map(item=>item.slots)])
  const players = [{faction:2,personality:'tech',team:3},{faction:4,personality:'turtlecheat',team:1}]
  const [{request,match}] = matchPlan([{ ...plan[5],players, options:{Share:'FullShare',AllowObservers:true} }],scenarios)
  assert.equal(request.players.length,2)
  assert.equal(request.options.Share,'FullShare')
  assert.equal(request.options.AllowObservers,true)
  assert.match(match.toString(),/MatchSeed=91\nMatchConfig=/)
  assert.match(match.toString(),/\["AIPersonality"\]="turtlecheat",\["Faction"\]=4,\["Team"\]=1/)
  assert.throws(()=>matchPlan([{scenario:'scmp_012'}],scenarios))
})

test('untrusted text cannot supply code, destinations, paths, roster metadata or coerced settings', () => {
  const seat = {team:1,faction:1,personality:'easy'}
  const pair = x=>({players:[seat,{...seat,...x}]})
  for (const item of [null,'',[],{name:'other'},{seed:0},{seed:1.5},{limit:-2},{seed:2147483648},
    {players:[seat]},{players:[seat,seat,seat]},pair({team:0}),pair({faction:5}),pair({name:'number'}),
    pair({personality:'easy"\nquit()'}),{options:{AllowObservers:'false'}},{options:{UnitCap:1000}},
    {options:{ScenarioFile:'/maps/other'}},{options:{constructor:'test'}},{options:null},
    JSON.parse('{"__proto__":{}}'),{scenario:'../relay_plain'}]) {
    assert.throws(()=>matchPlan([item],scenarios),JSON.stringify(item))
  }
  for(const item of [[],null,{},[{},null]]) assert.throws(()=>matchPlan(item,scenarios))
})

test('native log warnings remain visible and hard errors fail the run', () => {
  const log = "warning: Fault running lua script: Game object has been discarded\r\nwarning: Fault in file X\n"
  assert.deepEqual(notices(log),{discardedObject:1,otherFault:1})
  assert.throws(()=>notices(log+'error: bad game data'))
  assert.throws(()=>notices('FATAL: no simulation'))
})

test('model, AI and replay diagnostics preserve the number of warning lines',()=>{
  const lines=['Could not load mesh for projectile','Fault running event, misses bone "A"',
    'Fault running OnMotionHorzEventChange, bone "Contrail_Right" not found',
    'Bone name "Torpedo" unknown','Fault running AI: GetThreatAtPosition received nil',
    'Beat 200 checksum does not match','preferences not found']
  assert.deepEqual(notices(lines.map(row=>'warning: '+row).join('\n')),
    {missingMesh:1,selector:3,aiFault:1,checksum:1,otherWarning:1})
})

test('AI exceptions use only the trace belonging to that warning',()=>{
  const warning='warning: Fault running lua script: index expected but got nil'
  const trace="  stack traceback:\n  [C]: in function `GetThreatAtPosition'"
  const log=[warning,trace,warning,'info: normal operation',trace,'warning: another warning'].join('\r\n')
  assert.deepEqual(notices(log),{aiFault:1,otherFault:1,otherWarning:1})
  assert.throws(()=>notices(warning+'\n  error: failure'))
})

test('trial inputs and child profiles are explicit and isolated', () => {
  for(const args of [[],['one'],['one','two','three','four']]) assert.throws(()=>parseArgs(args))
  const env = childEnv('C:\\fresh\\child',{ SCFA_DATA:'old', scfa_debug:'1', LOCALAPPDATA:'x', Path:'y' })
  assert.equal(env.Path,'y')
  assert.equal(env.SCFA_DATA,undefined)
  assert.equal(env.scfa_debug,undefined)
  assert.match(env.LOCALAPPDATA,/fresh[\\/]child[\\/]local$/)
  assert.match(env.SCFA_ONLINE_VAULT,/fresh[\\/]child[\\/]vault$/)
})

test('a local installation is an explicit boolean choice independent of lead and outcome options',async()=>{
  const base=['--edition','sim-100','Flight 100','fresh output']
  const options=parseArgs(base)
  assert.equal(Object.hasOwn(options,'localLauncher'),false)
  const on={...options,localLauncher:true,leadMs:0,measure:true}
  for(const flags of [
    ['--local-launcher','--lead-ms','0','--outcomes'],
    ['--outcomes','--local-launcher','--lead-ms','0'],
    ['--lead-ms','0','--outcomes','--local-launcher']
  ]){
    assert.deepEqual(parseArgs([...base,...flags]),on)
  }
  for(const flags of [['--local-launcher','true'],['--local-launcher','--outcomes','--local-launcher']]){
    assert.throws(()=>parseArgs([...base,...flags]))
  }
  for(const localLauncher of [1,'true',null,{}])await assert.rejects(runPlan({localLauncher}),/local launcher/)
})

test('native writer and reader do not inherit a different Windows home or cache',()=>{
  const parent={Home:'A',userprofile:'B',homedrive:'C',HOMEPATH:'D',Scfa_Cache:'E',TEMP:'F',Path:'G'}
  const writer=childEnv('writer',parent),reader=childEnv('reader',parent)
  assert.deepEqual(Object.keys(parent).map(k=>parent[k]),['A','B','C','D','E','F','G'])
  for(const o of [writer,reader]){
    for(const k of ['Home','userprofile','homedrive','HOMEPATH','Scfa_Cache'])assert(!Object.hasOwn(o,k))
    assert.equal(o.USERPROFILE,o.HOME)
    assert.equal(o.Path,'G')
  }
  for(const k of ['HOME','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP','SCFA_ONLINE_VAULT']){
    assert(writer[k].startsWith('writer'))
    assert(reader[k].startsWith('reader'))
  }
})
