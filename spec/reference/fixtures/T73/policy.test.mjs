import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {ceiling,combined,differences,flag,placement,schedule,requireReceipt} from './policy.mjs'
import {launch,projectApi} from './support.mjs'
import {options} from './run.mjs'

const project=resolve(process.env.T73_PROJECT??join(import.meta.dirname,'../../../..'))
const api=await projectApi(project)
const {scenarios}=await import(pathToFileURL(join(project,'generators/maps.mjs')))
const fixture=join(project,'spec/reference/fixtures/T69')
const meta=JSON.parse(readFileSync(join(fixture,'summary.json'),'utf8'))
const scope=Array.from({length:8},(_,i)=>schedule(api,String(i+1),scenarios))

test('only the exact reviewed tool and object set may be staged',()=>{
  assert.throws(()=>requireReceipt(meta.tool,[]),/0 !== 864/)
  for (const key of Object.keys(meta.tool))
    assert.throws(()=>requireReceipt({...meta.tool,[key]:null},[]),/T69 build changed/)
})

test('full-capacity generation locks all match hashes, schedules, slots and limits',()=>{
  const cases=scope.flatMap(batch=>batch.cases)
  assert.equal(cases.length,54)
  assert.equal(new Set(cases.map(t=>t.profile.case)).size,54)
  assert.equal(cases.reduce((n,t)=>n+t.request.players.length,0),277)
  assert.deepEqual(scope.map(b=>b.timeoutSeconds),[21600,7200,7200,7200,7200,7200,7200,7200])
  assert.equal(cases[0].profile.case,'A29')
  assert.equal(cases[0].request.limit,112000)
  for (const label of ['lead1','lead2','0','9','01']) assert.throws(()=>schedule(api,label,scenarios))
  assert.throws(()=>schedule({...api,atlasManifest:()=>meta.commandPins[0].manifest},'1',scenarios))
  assert.throws(()=>schedule({...api,batchPlan:s=>({...api.batchPlan(s),leadMs:25})},'1',scenarios))
  assert.throws(()=>schedule({...api,matchPlan:(p,s)=>api.matchPlan(p,s).reverse()},'1',scenarios))
})

test('no implicit run, alternative edition, binary substitution or extra native argument',()=>{
  const valid=['C:/project','C:/provider','C:/build','C:/out','2',flag]
  assert.equal(options(valid).group,'2')
  for (const args of [[],valid.slice(0,-1),[...valid,'--lead-ms','25'],[...valid,'--listen'],
    [...valid,'--binary=alternate'],['//host/root',...valid.slice(1)],[...valid.slice(0,4),'lead1',flag]]) {
    assert.throws(()=>options(args))
  }
  for (const {request} of scope.flatMap(b=>b.cases)) {
    const make=(role,gated)=>launch('test','provider','tools',request,role,gated)
    assert.deepEqual(make('reader',true),make('reader',false))
    const next=make('server',true)
    assert.equal(next.args.filter(s=>s===flag).length,1)
    assert.deepEqual({...next,args:next.args.filter(s=>s!==flag)},make('server',false))
    assert.equal(next.args.includes('--lead-ms'),false)
    assert.equal(next.args.includes('--listen'),false)
  }
})

function model(end=49,n=end+1) {
  const records=[{name:'SetCommandSource',source:0}],reports=[],samples=[]
  for (let i=0;i<n;i++) {
    if (i%50===0 && i<=end) {
      const digest=String(i+1).padStart(32,'0')
      const r={name:'VerifyChecksum',source:0,priorAdvances:i,beat:i,digest}
      reports.push(r)
      records.push(r)
      samples.push(i+' '+digest)
    }
    records.push({name:'Advance',source:0,priorAdvances:i,delta:1})
  }
  const stream={records,reports,counts:{SetCommandSource:1,Advance:n,VerifyChecksum:reports.length},
    issues:[],stream:{selected:[0]},closure:{finalAdvance:true,endGame:false},
    header:{sources:[{id:0,name:'server',timeoutBudget:-1}]}}
  const live=samples.join('\n')+'\n'
  const reader=live+(end+2>=ceiling(end)?ceiling(end)+' '+'8'.repeat(32)+'\n':'')
  return {stream,live,reader,end,stdout:'[2000-01-01 00:00:00] T69 closure beat '+end+' wait 0\r\n'}
}
const evaluate=s=>placement(s.stdout,s.end,s.stream,s.live,s.reader)

test('all check residues admit both endpoints and exclude the first excess advance',()=>{
  for (let end=1;end<=150;end++) {
    const bound=end+(50-end%50)
    for (const n of [end+1,bound]) assert.equal(evaluate(model(end,n)).advances,n)
    for (const n of [end,bound+1]) assert.throws(()=>evaluate(model(end,n)))
  }
})
const changes={
  'missing marker':s=>s.stdout='',
  'extra marker':s=>s.stdout+=s.stdout,
  'stale marker':s=>s.stdout=s.stdout.replace('beat 99','beat 98'),
  'fabricated suffix':s=>s.stdout=s.stdout.trimEnd()+'0',
  'bad pending bit':s=>s.stdout=s.stdout.replace('wait 0','wait 2'),
  'source reselected':s=>s.stream.stream.selected.push(0),
  'changed source':s=>s.stream.reports[1].source=1,
  'incorrect source header':s=>s.stream.header.sources[0].name='other',
  'nonunit advance':s=>s.stream.records[2].delta=2,
  'trailing opcode':s=>s.stream.records.at(-1).name='Resume',
  'missing final advance':s=>s.stream.closure.finalAdvance=false,
  'missing startup report':s=>s.stream.reports.shift(),
  'missing check':s=>s.stream.reports.pop(),
  'excess check':s=>s.stream.reports.push(s.stream.reports[1]),
  'wrong beat':s=>s.stream.reports[1].beat=51,
  'same digest at wrong position':s=>s.stream.reports[1].priorAdvances=51,
  'moved genuine report':s=>{
    const data=s.stream.records
    const i=data.indexOf(s.stream.reports[1])
    data[i].priorAdvances++
    data.splice(i+1,0,data.splice(i,1)[0])
  },
  'changed check':s=>s.stream.reports[1].digest='a'.repeat(32),
  'live mismatch':s=>s.live=s.live.replace('50 ','51 '),
  'reader mismatch':s=>s.reader=s.reader.replace('50 ','51 '),
  'reader tail as live':s=>s.live=s.reader,
}
for (const [name,apply] of Object.entries(changes)) test('reject '+name,()=>{
  const state=model(99)
  apply(state)
  assert.throws(()=>evaluate(state),{name:'AssertionError'})
})

test('a missed criterion and partial or reordered batches never become a combined success',()=>{
  const labels=['001','002']
  const pass=()=>labels.map(label=>({label,passed:true}))
  for (const i of [0,1,2]) {
    const series=[pass(),pass(),pass()]
    assert.equal(combined(...series,labels),true)
    series[i][0].passed=false
    assert.equal(combined(...series,labels),false)
    series[i]=pass().reverse()
    assert.equal(combined(...series,labels),false)
    series[i].pop()
    assert.equal(combined(...series,labels),false)
  }
  assert.equal(combined([],[],[],[]),false)
})

test('lane comparison keeps the actual common differences and unmatched rows',()=>{
  assert.deepEqual(differences(['a','b','c','d'],['a','B','C']),{common:3,count:2,first:1,left:1,right:0})
  assert.deepEqual(differences([],['x']),{common:0,count:0,first:null,left:0,right:1})
})

test('ordinary strict evaluation and the extra placement criterion stay independent',async()=>{
  const {assess}=await import('./support.mjs')
  const {manifestSha256}=await import('./policy.mjs')
  const {request}=api.matchPlan([{scenario:'relay_plain'}],scenarios)[0]
  const item={request,label:'001',profile:{order:['ARMY_1','ARMY_2']}}
  const sample=model(99)
  const {stream}=sample
  const sha256='1'.repeat(64)
  const identity={...request,manifestSha256,replaySha256:sha256}
  const opts={...request.options,ScenarioFile:request.scenarioFile,
    ScfaSimFixes:'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'}
  const armies=request.players.map((p,i)=>({id:i,sources:[],setup:{Human:false,Civilian:false,
    PlayerName:p.name,ArmyName:item.profile.order[i],StartSpot:p.army,Team:p.team,
    Faction:p.faction,AIPersonality:p.personality}}))
  Object.assign(stream.header,{version:api.json(project,'spec/reference/fixtures/T01/settings').revision,
    cheats:0,mods:{},seed:request.seed,terrain:request.map,scenario:{map:request.map,Options:opts},armies})
  Object.assign(stream,{producer:'local',container:{encoding:'raw',size:1,sha256},orders:[]})
  Object.assign(stream.stream,{sha256,size:1,delta:100,advances:{1:100}})
  stream.closure.profile='advance-eof'
  const ctx={root:'root',toolDir:'tools',gated:true}
  const result={map:request.map,error:'',stoppedBy:'',ended:true,beats:100,lastBeat:99,
    players:request.players.map((p,i)=>({...p,human:false,result:i?'victory 10':'defeat -10'})),
    stats:request.players.map(p=>({name:p.name,type:'AI',faction:p.faction,general:{built:{count:4}}}))}
  const states=Array.from({length:102},(_,i)=>i+' '+'a'.repeat(16))
  const live={result,states:states.slice(0,100).join('\n'),digests:sample.live}
  const reader={states:states.join('\n'),digests:sample.reader}
  const playback=['[headless] loaded in 1.5s: 2 armies, focus -1','[headless] GAME-ENDED beat 99',
    '[headless] beats=102 last-beat=101 game-over=True desync-reports=0 digests=3 load=1.5s play=12.3s',
    '[headless] VERDICT ended=True mismatches=0 crash=False'].join('\n')
  const base='abstract-test'
  const virtual={...api,
    text(dir,file) {
      const server=dir.endsWith('server')
      if (file==='stdout.txt') return server?sample.stdout:playback
      if (file==='state.txt') return (server?live:reader).states
      if (file==='digests.txt') return (server?live:reader).digests
      return ''
    },
    json(dir,name) {
      if (name==='diagnostic') return {manifestSha256,replaySha256:sha256,
        ...api.diagnosePlayback(live,reader,stream),logs:{server:{},reader:{}}}
      if (name==='process') return {status:0,signal:null,elapsedMs:1}
      if (name==='launch') return launch(base,ctx.root,ctx.toolDir,request,dir.endsWith('server')?'server':'reader',true)
      if (name==='result') return result
      assert.fail(name)
    },
    auditAccess:()=>({}),auditRegistry:()=>({}),access:()=>({commanders:['a','b']}),roles:()=>['a','b'],fileMatches:()=>{},
  }
  const evaluate=()=>{
    const {verdict,barrier}=assess(virtual,ctx,item,base,{identity,pin:{sha256},stream})
    return [verdict.passed,barrier.passed]
  }
  assert.deepEqual(evaluate(),[true,true])
  stream.reports[1].priorAdvances=51
  const i=stream.records.indexOf(stream.reports[1])
  stream.records.splice(i+1,0,stream.records.splice(i,1)[0])
  assert.deepEqual(evaluate(),[true,false])
  stream.records.splice(i+1,1)
  stream.reports.pop()
  stream.counts.VerifyChecksum--
  assert.deepEqual(evaluate(),[false,false])
})
