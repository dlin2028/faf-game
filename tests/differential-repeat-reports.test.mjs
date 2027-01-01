import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import assert from 'node:assert/strict'
import { compareRepeat, reportSchedule, repeatReports } from '../tools/differential/repeat-reports.mjs'

test('native repeats preserve omissions and reject invalid report values, beats and order',()=>{
  const reports=[0,50,100].map((beat,i)=>({beat,digest:String(i).repeat(32),priorAdvances:i?beat+2:0}))
  const checks=reports.map(r=>r.beat+' '+r.digest)
  const prior=reportSchedule(100,checks,reports.slice(0,1))
  const fresh=reportSchedule(100,checks,reports)
  assert.deepEqual(prior.map(r=>r.advance),[0,null,null])
  assert.deepEqual(fresh.map(r=>r.advance),[0,52,102])
  assert.deepEqual(reportSchedule(99,checks,reports),fresh.slice(0,2))
  for(const delta of [{beat:45},{beat:100},{digest:'a'.repeat(32)},{priorAdvances:49}])
    assert.throws(()=>reportSchedule(100,checks,reports.with(1,{...reports[1],...delta})))
  assert.throws(()=>reportSchedule(100,checks,reports.toReversed()))
  assert.throws(()=>reportSchedule(100,checks,[...reports,reports.at(-1)]))
  assert.throws(()=>reportSchedule(100,checks.slice(0,2),reports))
  assert.throws(()=>repeatReports(null,null,null,null,'one'))
})

test('a repeat requires matching inputs, live streams, observations and outcomes',()=>{
  const word='0'.repeat(16)
  const state=Array.from({length:8},(_,i)=>i+' '+word)
  const views=state.map((_,i)=>[i,...Array(6).fill(0),...Array(7).fill(word)].join(' '))
  const job={id:'walk-test',kind:'walk',actors:[{id:'uel0301',x:1,z:2,orders:[]}],cap:7,probe:false}
  const prior={inputs:{seed:3,files:{field:'flat'}},job,results:{unresolved:[1,2]},
    data:{state,views,entries:[],checks:['0 '+word+word]},
    markers:[{tick:'5',marker:'spawn|1|uel0301|1|16|2'},{tick:'6',marker:'end'}]}
  const repeat=structuredClone(prior)
  repeat.data.state.push('8 '+word)
  repeat.data.views.push(views[7].replace(/^7 /,'8 '))
  const ok=compareRepeat(prior,repeat)
  assert.equal(ok.state,8)
  assert.equal(ok.later.state,8)
  for(const mutate of [
    t=>{t.job.digest='changed'},
    t=>{t.inputs.seed++},
    t=>{t.inputs.files.field='hill'},
    t=>{t.results.unresolved.pop()},
    t=>{t.data.state[5]='5 '+'1'.repeat(16)},
    t=>{t.markers[0].marker='spawn|2|uel0301|1|16|2'}
  ]){
    const other=structuredClone(repeat)
    mutate(other)
    assert.throws(()=>compareRepeat(prior,other))
  }
})

const fixture=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))

test('T710 keeps each recorded omission and checks its independently recorded counterpart',()=>{
  const original=new Map(fixture('T684/recordings').map(r=>[r.id,r]))
  const missing=[...original.values()].flatMap(r=>r.missing==='-'?[]:
    r.missing.split(',').map(beat=>[r.id,beat]))
  const trials=fixture('T710/trials'),positions=fixture('T710/reports')
  assert.deepEqual(positions.map(r=>[r.id,r.beat]),missing)
  assert.equal(positions.length,15)
  const groups=Map.groupBy(trials,r=>r.batch)
  assert.equal(groups.size,13)
  for(const members of groups.values()){
    assert.equal(members.length,2)
    const [ordinary,probe]=members
    assert.match(ordinary.id,/-a$/)
    assert.equal(probe.id,ordinary.id.slice(0,-1)+'p')
    assert(positions.some(r=>members.some(m=>m.id===r.id)))
  }
  const counts=rows=>['states','views','entries','events','checks','earlier','stored','strictNow']
    .map(k=>rows.reduce((n,r)=>n+Number(r[k]),0))
  assert.deepEqual(counts(trials),[10026,10026,180954,77905,222,207,222,2])
  assert.equal(trials.filter(r=>r.later!=='-').length,25)
  const partial=fixture('T710/partial')
  assert.deepEqual(counts(partial),[1904,1904,17516,13070,42,40,39,0])
  for(const r of [...trials,...partial]){
    const p=original.get(r.id)
    assert.deepEqual([r.batch,r.script,r.earlierTape,r.earlier,r.cap,r.strictBefore],
      [p.batch,p.scriptSHA256,p.replaySHA256,p.stored,p.cap,p.strict])
    for(const k of ['repeatTape','manifest','inputs'])assert.match(r[k],/^[0-9a-f]{64}$/)
    assert(+r.stored<=+r.checks)
    if(r.later!=='-')for(const change of r.later.split(',')){
      const [stream,tick]=change.split('/')
      assert(['state','views','entries','checks'].includes(stream)&&+tick>+r.cap)
    }
  }
  for(const r of positions){
    const trial=trials.find(t=>t.id===r.id)
    assert.notEqual(trial.repeatTape,trial.earlierTape)
    assert.equal(+r.beat+(+r.delay),+r.advance)
    assert(+r.delay>=0&&+r.advance<+trial.advancesNow)
    assert.match(r.value,/^[0-9a-f]{32}$/)
  }
})
