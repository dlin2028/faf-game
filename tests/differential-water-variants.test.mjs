import assert from 'node:assert/strict'
import test from 'node:test'
import { generate, table } from '../tools/differential/cases.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { planVariants } from '../tools/differential/water-variants.mjs'

const pin='a'.repeat(64)
const declarations=table(new URL('../spec/v2/attachments/actions.tsv',import.meta.url))
// Synthetic reports isolate evidence rules. The test does not assign real clips to a prelude.
function batch(group='271',prelude) {
  const actions=declarations.map(({id,clip:path,group})=>{
    const root=['272','344','345','102'].includes(group)
    return {id,path,group,read:'group-only',pathRead:'-',timing:'exact',differing:+root,
      groups:root?[{slot:0,comparison:'different'}]:[],referenceReads:[],candidateReads:[]}
  })
  const action=actions.find(t=>t.group===group)
  const trials=[false,true].map(probe=>{
    const id='trial-'+(prelude??0)+'-'+(probe?'p':'a')
    const {job}=generate({id,kind:'sink',water:true,unit:action.id,seed:395,probe,field:'beach',prelude})
    action.referenceReads.push(id)
    action.candidateReads.push(id)
    return {job,candidate:pin,overlay:null,reads:{reference:[{path:action.path,provider:'units.scd',reads:'1'}],
      candidate:[{path:action.path,provider:'content',reads:1}]},events:{water:{gone:'226'},callbacks:{SeabedWatcher:{rows:1}}}}
  })
  const pairs=[{ordinary:trials[0].job.id,probe:trials[1].job.id,sameLiveBehavior:true}]
  return {actions,report:{trials,pairs},coverage:{pin,ids:675,actions:{entries:actions.length}}}
}
const decision=(plan,id)=>plan.selection.decisions.find(d=>d.unit===id)
const action=(plan,g)=>plan.selection.decisions.flatMap(d=>d.actions).find(t=>t.group===g)

test('T395 ranks alternate death paths by role and mismatched moving root, with stable slices',()=>{
  const base=batch(), all=planVariants([base],{batches:42})
  const {totals}=all.selection
  assert.deepEqual([totals.naval,totals.actions,totals.water,totals.paired],[42,95,83,1])
  assert.deepEqual(['269','270','271','272','273','174'].map(g=>action(all,g).scope),
    ['land','fallback','water','water','other','water'])
  assert.equal(decision(all,'xsb3202').state,'no-water-declaration')
  assert.deepEqual(all.cases.slice(0,6).map(t=>t.unit),['urs0201','urs0201','xrs0205','xrs0205','uas0201','uas0201'])
  assert.deepEqual(planVariants([base],{offset:1,batches:2}).cases,all.cases.slice(2,6))
  assert.notDeepEqual(planVariants([base],{seed:396,batches:42}).cases.map(t=>t.unit),all.cases.map(t=>t.unit))
  const jobs=all.cases.map(generate)
  assert.equal(new Set(jobs.map(t=>t.job.digest)).size,jobs.length)
  assert.deepEqual(jobs.slice(0,4).map(({job:j})=>[j.x,j.z,j.at,j.probe]),
    [[142,164,19,false],[142,164,19,true],[110,164,24,false],[110,164,24,true]])
})

test('Only one identical death path in all four traces earns a paired read',()=>{
  const input=batch()
  const stray=input.actions.find(t=>t.group==='344')
  stray.referenceReads=stray.candidateReads=['trial-0-a','trial-0-p']
  for(const trial of input.report.trials)for(const reads of Object.values(trial.reads))
    reads.push({...reads[0],path:stray.path})
  const result=planVariants([input])
  assert.equal(action(result,'271').state,'paired-read')
  assert.equal(action(result,'272').state,'unobserved')
  assert.equal(action(result,'344').state,'unobserved')
  for(const change of [
    b=>b.report.pairs[0].sameLiveBehavior=false,
    b=>b.report.trials[1].events.callbacks={},
    b=>b.report.trials[1].reads.candidate[0].reads=0,
    b=>b.report.trials[1].reads.candidate[0].provider='units.scd',
    b=>b.report.trials[0].reads.reference[0].path='/units/urs0201/urs0201_lod0.scm',
    b=>b.actions.find(t=>t.group==='271').candidateReads=['-'],
    b=>{
      const alt=b.actions.find(t=>t.group==='272')
      alt.candidateReads=['trial-0-p']
      b.report.trials[1].reads.candidate.push({path:alt.path,provider:'content',reads:1})
    },
  ]) {
    const b=batch()
    change(b)
    const report=planVariants([b])
    assert.equal(action(report,'271').state,'partial')
    assert.equal(report.selection.pairs[0].group,null)
  }
})

test('Feedback rotates tried preludes, closes observed branches and retains exhausted gaps',()=>{
  const trials=[batch(),batch('271',1)]
  const next=planVariants(trials)
  assert.equal(generate(next.cases[0]).job.z,156)
  assert.equal(next.cases[0].prelude,2)
  const hit=planVariants([...trials,batch('272',2)])
  assert.equal(decision(hit,'urs0201').state,'no-pending')
  assert.equal(hit.cases[0].unit,'xrs0205')
  const dry=planVariants([...trials,batch('271',2),batch('271',3)])
  assert.equal(decision(dry,'urs0201').state,'exhausted')
  assert.equal(action(dry,'272').state,'unobserved')
  const more=planVariants([...trials,batch('271',2),batch('271',3)],{scouts:8})
  assert.equal(more.selection.scouts,8)
  assert.equal(decision(more,'urs0201').prelude,4)
  assert.deepEqual(more.cases.slice(0,2).map(c=>generate(c).job.z),[192,192])
})

test('A second positive death path blocks isolation even when the action index missed it',()=>{
  const b=batch()
  const alt=b.actions.find(a=>a.group==='272')
  b.report.trials[1].reads.candidate.push({path:alt.path,provider:'content',reads:'1'})
  const report=planVariants([b])
  assert.equal(report.selection.pairs[0].group,null)
  assert.equal(action(report,'271').state,'partial')
  assert.deepEqual(report.selection.conflicts,[{job:'trial-0-p',side:'candidate',path:alt.path,
    provider:'content',reason:'unindexed-read'}])
})

test('Incomplete ship runs do not exhaust a prelude or collide with existing IDs',()=>{
  const fresh=planVariants([batch()]).cases[0]
  const incomplete=[1,2,3].map(n=>{
    const b=batch('271',n)
    b.report.pairs=[]
    b.report.trials.pop()
    return b
  })
  const single=incomplete[0].report.trials[0]
  single.job=generate(fresh).job
  const report=planVariants(incomplete)
  assert.equal(decision(report,'urs0201').prelude,1)
  assert.equal(report.selection.incomplete.length,3)
  const pair=report.cases.slice(0,2)
  assert(pair.every(c=>c.unit==='urs0201' && c.prelude===1))
  assert.notEqual(pair[0].id,single.job.id)
  assert.equal(generate(pair[0]).script,generate(fresh).script)
  assert.deepEqual(pair,planVariants(incomplete).cases.slice(0,2))
})

test('Common prelude events enforce kill order and keep earlier ship scripts intact',()=>{
  const inputs=planVariants([batch()]).cases
  for(let prelude=1;prelude<=16;prelude++)for(const input of inputs) {
    const {job,script}=generate({...input,prelude})
    assert(script.indexOf('scout:Kill()')<script.indexOf('unit:Kill()'))
    assert(!generate({...input,prelude:undefined}).script.includes('scout'))
    assert.equal(job.z,[164,156,176,192][(prelude-1)%4])
    const row=(tick,marker)=>({tick:String(tick),marker})
    const xyz=[job.x,12,job.z].join('|')
    const events=[row(5,'spawn|1|'+job.unit+'|Water|'+xyz+'|12|7'),
      ...Array.from({length:prelude},(_,i)=>row(6,'prelude|'+(i+2)+'|uel0101|Land|'+(96+16*(i%8))+'|16|'+(i<8?'64':'80'))),
      row(job.at,'kill|1|Water|'+xyz),row(320,'gone|1'),row(449,'end')]
    assert.equal(compareEvents(job,events,events).different,0)
    if(prelude>8){
      const misplaced=events.with(9,row(6,'prelude|10|uel0101|Land|96|16|64'))
      assert.throws(()=>compareEvents(job,misplaced,misplaced))
    }
    const numbered=id=>events.with(1,row(6,'prelude|'+id+'|uel0101|Land|96|16|64'))
    const shifted=numbered(prelude+3)
    assert.equal(compareEvents(job,shifted,shifted).different,0)
    assert.equal(compareEvents(job,events,shifted).first.field,'entity')
    for(const id of ['0','1','-1','2.5','two','4294967296',...(prelude>1?['3']:[])])
      assert.throws(()=>compareEvents(job,numbered(id),numbered(id)))
    assert.throws(()=>compareEvents(job,events.toSpliced(1,1),events))
    if(prelude>1)assert.throws(()=>compareEvents(job,events.with(1,events[2]),events))
  }
  for(const prelude of [0,1.5,17,'1'])assert.throws(()=>generate({...inputs[0],prelude}))
  assert.throws(()=>generate({...inputs[0],unit:'drl0204',field:'flat'}))
})

test('Reject stale or contradictory jobs and invalid slices',()=>{
  for(const options of [{seed:3840},{seed:-1},{seed:2**32},{offset:-1},{batches:0},{scouts:0},{scouts:1.2},{scouts:17}])
    assert.throws(()=>planVariants([batch()],options))
  for(const change of [
    b=>b.coverage.pin='b'.repeat(64),
    b=>b.report.trials[0].overlay='layer',
    b=>b.report.trials[0].job.digest='wrong',
    b=>b.actions.find(t=>t.group==='271').path='wrong',
  ]) {
    const b=batch()
    change(b)
    assert.throws(()=>planVariants([b]))
  }
  assert.throws(()=>planVariants([batch(),batch()]))
})

test('Reproduce the four installed T395 windows including failures',()=>{
  const rows=table(new URL('../spec/reference/fixtures/T395/sim-94.tsv',import.meta.url))
  assert.equal(new Set(rows.map(r=>r.id)).size,62)
  const totals=Object.groupBy(rows,r=>r.series)
  assert.deepEqual(Object.values(totals).map(r=>r.length),[4,12,22,24])
  for(const r of rows) {
    const {job}=generate({id:r.id,kind:'sink',water:true,unit:r.actor,seed:395,
      field:'beach',prelude:+r.prelude,probe:r.id.endsWith('-p')})
    assert.equal(job.digest,r.script,r.id)
    assert.equal(job.at,+r.at)
  }
  const sum=k=>rows.reduce((n,r)=>n+Number(r[k]),0)
  assert.deepEqual(['states','checks','stateDiff','native','missing','live','ordered','strict'].map(sum),
    [27962,620,9938,216,0,20,19,0])
})
