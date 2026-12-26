import assert from 'node:assert/strict'
import test from 'node:test'
import { join } from 'node:path'
import { compare, recording, serverResult } from '../tools/atlas-evidence.mjs'
import { parseArgs, summarize } from '../tools/atlas-trials.mjs'
import { sha256 } from '../tools/files.mjs'
import { matrixPlan, matrixSize } from '../tools/matrix.mjs'
import { checkLaunch } from '../spec/reference/fixtures/T66/report.mjs'

const [base,flag,ai] = matrixPlan(['matrix-base','matrix-s12-1','matrix-ai-techcheat'])

test('only a leading mode selects a matrix and only 265 cases have full matrix scope',()=>{
  const paths = ['installed','output','d'.repeat(64)]
  assert.equal(parseArgs(['--matrix',...paths]).trials.length,matrixSize)
  assert.equal(parseArgs(paths).trials.length,54)
  for (const args of [
    [...paths,'--matrix'], ['--duel',...paths,'--matrix'], ['--matrix',...paths,'--duel'],
    ['--matrix','--duel',...paths], ['--matrix',...paths,'A12'], [...paths,base.label],
    ['--matrix',...paths,base.label,base.label], ['--matrix','input','out','invalid']
  ]) assert.throws(()=>parseArgs(args))
  for (const invalid of [null,{},'matrix-base',[undefined],new Array(1)]) assert.throws(()=>matrixPlan(invalid))
  const rows = Array.from({length:54},(_,i)=>({case:String(i),slots:2,warnings:{},passed:false}))
  assert.equal(summarize(rows,false,matrixSize).scope,'subset')
  assert.equal(summarize(rows).scope,'full')
})

test('matrix launch receipts require the exact worker, cap, flags and isolated environment',()=>{
  const dir = join('trial','server')
  const context = {base:'trial',toolDir:'tools1',root:'installed',role:'server',limit:575}
  const {SystemRoot,windir} = process.env
  const launch = {exe:join('tools1','server_x64.exe'),
    command:['--match',join('trial','match.lua'),'--out',join('trial','result'),'--speed','10','--stop-beat','575',
      '/init',join('installed','init.lua'),'/prefs',join(dir,'empty.prefs'),'/nosound','/nosteam','/notelemetry',
      '/nobugreport','--digests',join(dir,'checks.txt'),'--state-digests',join(dir,'states.txt')],
    env:{SystemRoot,windir,USERPROFILE:dir,TEMP:dir,TMP:dir,LOCALAPPDATA:join(dir,'local'),APPDATA:join(dir,'app'),
      SCFA_ONLINE_VAULT:join(dir,'vault')}}
  checkLaunch(launch,context)
  for (const mutate of [
    r=>r.exe=join('tools2','server_x64.exe'),r=>r.command[7]='75',r=>r.command.push('--duel'),
    r=>r.env.TEMP='shared',r=>r.env.SCFA_OTHER='1',r=>delete r.env.APPDATA
  ]) {
    const row = structuredClone(launch)
    mutate(row)
    assert.throws(()=>checkLaunch(row,context))
  }
})

const bytes = (...parts)=>Buffer.concat(parts)
const z = text=>Buffer.from(text+'\0')
function number(n,float=false) {
  const b = Buffer.alloc(4)
  if (float) b.writeFloatLE(n)
  else b.writeInt32LE(n)
  return b
}
function scr(value) {
  if (typeof value==='number') return bytes(Buffer.of(0),number(value,true))
  if (typeof value==='string') return bytes(Buffer.of(1),z(value))
  if (typeof value==='boolean') return Buffer.of(3,Number(value))
  const parts = Object.entries(value).flatMap(([k,v])=>[scr(/^\d+$/.test(k)?Number(k):k),scr(v)])
  return bytes(Buffer.of(4),...parts,Buffer.of(5))
}
function blob(value) {
  const data = scr(value)
  return bytes(number(data.length),data)
}
const digest = i=>i.toString(16).padStart(32,'0')
function wire(trial,edit=()=>{}) {
  const {request,profile} = trial
  const {map,scenarioFile,players,options,limit} = request
  const stem = map.slice(0,-6)
  const scenario = {
    name:profile.title,description:profile.description,preview:'',type:'skirmish',starts:true,map_version:1,
    size:{1:profile.side,2:profile.side},reclaim:{1:0,2:0},norushradius:profile.rush,
    map,save:stem+'_save.lua',script:stem+'_script.lua',
    Configurations:{standard:{teams:{1:{name:'FFA',armies:{1:'ARMY_1',2:'ARMY_2'}}},customprops:{}}},
    Options:{...options,ScenarioFile:scenarioFile,
      ScfaSimFixes:'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'}
  }
  const armies = players.map(p=>({
    PlayerName:p.name,ArmyName:'ARMY_'+p.army,Team:p.team,Faction:p.faction,StartSpot:p.army,
    PlayerColor:p.army,ArmyColor:p.army,AIPersonality:p.personality,Ready:true,Human:false,Civilian:false,
    MEAN:1500,DEV:500,PL:1000,NG:100,DIV:'',Country:'',Clan:'',BadMap:false
  }))
  const reports = Array.from({length:Math.ceil((limit+1)/50)},(_,i)=>({beat:i*50,at:i*50}))
  const data = {armies,scenario,reports,flag:Number(options.CheatsEnabled==='true')}
  edit(data)
  const select = Buffer.of(1,4,0,0)
  const frames = [select]
  for (let beat=0;beat<=limit;beat++) {
    if (beat===data.reselect) frames.push(select)
    for (const r of reports.filter(r=>r.at===beat)) {
      frames.push(bytes(Buffer.of(3,23,0),Buffer.from(digest(r.beat),'hex'),number(r.beat)))
    }
    frames.push(bytes(Buffer.of(0,7,0),number(beat===data.double?2:1)))
  }
  const raw = bytes(z('Supreme Commander v1.50.3840'),z('\r\n'),Buffer.from('Replay v1.9\r\n'),
    z(map),z('\r\n\x1a'),blob({}),blob(scenario),Buffer.of(1),z('server'),number(-1),Buffer.of(data.flag,armies.length),
    ...armies.flatMap(a=>[blob(a),Buffer.of(255)]),number(9821),...frames)
  return [raw,{bytes:raw.length,sha256:sha256(raw)}]
}

test('the typed matrix flag retains exactly its ordinary header diagnostic',()=>{
  const raw = wire(flag)
  const measured = recording(flag,...raw)
  assert.equal(measured.issues.length,1)
  assert.equal(measured.issues[0].message,'cheats enabled')
  assert.equal(measured.issues[0].code,'UNSUPPORTED')
  assert.deepEqual(recording({...flag,label:'different'},...raw),measured)
  assert.throws(()=>recording({...flag,mode:undefined},...raw),/cheats enabled/)
  assert.throws(()=>recording(base,...raw))
  assert.throws(()=>recording(flag,...wire(flag,r=>r.flag=0)))
  assert.throws(()=>recording(flag,...wire(flag,r=>r.scenario.Options.CheatsEnabled=true)))
  const invalid = structuredClone(flag)
  invalid.request.options.CheatsEnabled=true
  assert.throws(()=>recording(invalid,...raw))
  assert.throws(()=>recording(flag,...wire(flag,r=>r.armies[0].Faction=2)))
  assert.throws(()=>recording(flag,...wire(flag,r=>r.reselect=20)))
})

test('instant assist requires the matching extra fix and both scenario diagnostics in matrix mode',()=>{
  const [assist] = matrixPlan(['matrix-s21-1'])
  const addFix = r=>r.scenario.Options.ScfaSimFixes+=',InstantAssist'
  const raw = wire(assist,addFix)
  const {issues} = recording(assist,...raw)
  assert.deepEqual(issues.map(r=>r.message),['FafInstantAssist','simulation fixes conflict with producer or version'])
  assert.equal(issues[0].offset,issues[1].offset)
  assert.throws(()=>recording({...assist,mode:undefined},...raw),/FafInstantAssist/)
  assert.throws(()=>recording(assist,...wire(assist)))
  assert.throws(()=>recording(assist,...wire(assist,r=>r.scenario.Options.ScfaSimFixes+=',Other')))
  assert.throws(()=>recording(base,...wire(base,addFix)))
  const combined = structuredClone(assist)
  combined.request.options.CheatsEnabled='true'
  assert.deepEqual(recording(combined,...wire(combined,addFix)).issues.map(r=>r.message),
    ['FafInstantAssist','simulation fixes conflict with producer or version','cheats enabled'])
  combined.request.options.FafInstantAssist=true
  assert.throws(()=>recording(combined,...raw))
})

test('the 575-beat cap requires unit advances, all twelve reports and a maximum lag of 127',()=>{
  const late = at=>wire(ai,({reports})=>{
    reports[1].at=at
    reports[2].at=at
    reports[3].at=at
  })
  const stream = recording(ai,...late(177))
  assert.equal(stream.reports.length,12)
  assert.equal(stream.reports.at(-1).beat,550)
  assert.throws(()=>recording(ai,...late(178)))
  for (const mutate of [
    r=>r.reports.pop(),r=>r.reports[0].at=1,r=>r.reports[4].beat=150,
    r=>r.reports.push({beat:550,at:551}),r=>r.double=12
  ]) assert.throws(()=>recording(ai,...wire(ai,mutate)))
})

test('the full AI interval includes state 575 and the computed check at 550',()=>{
  const stream = recording(ai,...wire(ai))
  const players = ai.request.players.map(({army,name,team})=>({army,name,team,human:false,result:''}))
  const server = {name:ai.profile.title,map:ai.request.map,ended:false,error:'',stoppedBy:'--stop-beat',players,
    beats:576,lastBeat:575}
  assert.equal(serverResult(ai,server).lastBeat,575)
  assert.throws(()=>serverResult(ai,{...server,beats:76,lastBeat:75}))
  const states = n=>Array.from({length:n},(_,i)=>i+' '+digest(i).slice(16)).join('\n')
  const checks = stream.reports.map(r=>r.beat+' '+r.digest).join('\n')
  const live = {states:states(576),checks}
  const reader = {states:states(579),checks,stdout:'[headless] loaded in 1s: 2 armies, focus -1\n'+
    '[headless] beats=579 last-beat=578 game-over=True desync-reports=0 digests=12 load=1s play=1s\n'+
    '[headless] VERDICT ended=False mismatches=0 crash=False\n'}
  assert.deepEqual(compare(ai,stream,live,reader),{states:576,checks:12,extraStates:3,extraChecks:0})
  assert.throws(()=>compare(ai,stream,live,{...reader,states:reader.states.replace(digest(575).slice(16),'f'.repeat(16))}),/575/)
  assert.throws(()=>compare(ai,stream,live,{...reader,checks:checks.replace(digest(550),digest(0))}),/550/)
  assert.throws(()=>compare(ai,stream,{...live,states:states(575)},reader))
})
