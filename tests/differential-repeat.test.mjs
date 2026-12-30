import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { familyCases, writeCases } from '../tools/differential/cases.mjs'
import { batchPlan, progress, repeat } from '../tools/differential/repeat.mjs'

const before='1'.repeat(64),after='2'.repeat(64)
const spec={name:'pilot',cases:'jobs',priorBatch:'prior',work:'work'}
const batch={...spec,currentBatch:'current'}
const plan=(...batches)=>({before,batches})

test('Batch paths move with the plan, and reruns never reuse a candidate output',()=>{
  const root=join(tmpdir(),'moved')
  const [a]=batchPlan(plan(spec),root,after,true)
  assert.equal(a.work,join(root,'work'))
  const [b]=batchPlan(plan(batch),root,after,false)
  assert.equal(b.currentBatch,join(root,'current'))
  assert.throws(()=>batchPlan(plan(batch),root,after,true),/fields/)
  assert.throws(()=>batchPlan(plan(spec),root,after,false),/fields/)
  assert.throws(()=>batchPlan(plan({...spec,layer:'overlay'}),root,after,true),/fields/)
  assert.throws(()=>batchPlan(plan(spec,spec),root,after,true),/duplicate batch/)
  assert.throws(()=>batchPlan(plan(spec),root,before,true),/same installation/)
  assert.throws(()=>batchPlan(plan({...spec,name:'../elsewhere'}),root,after,true))
})

test('A recovered observation can accompany an unchanged state or a regression',()=>{
  const first={tick:31,stage:'point',slot:4}
  const rows=[
    {id:'pilot-a',neutral:true,live:'matched',ordered:'matched',strict:'different'},
    {id:'pilot-p',neutral:true,live:'matched',ordered:'recovered',strict:'different',before:{firstEvent:first}},
    {id:'other-a',neutral:false,live:'regressed',ordered:'recovered',strict:'regressed',after:{firstLive:first}}
  ]
  const todo={name:'remaining',ids:['last-a','last-p']}
  const r=progress(before,after,[{name:'pilot'},todo],[{name:'pilot',delta:{rows}}])
  assert.deepEqual(r.incomplete,[todo])
  assert.equal(r.totals.incomplete,2)
  assert.equal(r.totals.jobs,3)
  assert.equal(r.totals.nonNeutral,1)
  assert.deepEqual(r.totals.live,{matched:2,regressed:1,recovered:0,different:0})
  assert.equal(r.totals.ordered.recovered,2)
  assert.equal(r.totals.strict.different,2)
  assert.deepEqual(r.rows[1].before.firstEvent,first)
  assert.deepEqual(r.rows[2].after.firstLive,first)
})

test('Wrong or incomplete private receipts cannot turn missing observations into a pass',async t=>{
  const root=mkdtempSync(join(tmpdir(),'paired-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const options=familyCases('staticPilot')
  writeCases(join(root,'jobs'),options)
  const path=join(root,'plan.json')
  const config={plan:path,kit:join(root,'kit'),pin:after,out:join(root,'delta')}
  writeFileSync(path,JSON.stringify(plan(batch,{...batch,name:'duplicate'})))
  await assert.rejects(repeat(config),/duplicate trial/)
  writeFileSync(path,JSON.stringify(plan(batch)))
  mkdirSync(join(root,'prior'))
  const receipt=join(root,'prior','verified.json')
  for(const [i,sample] of [{pin:after},{pin:before,overlay:'unverified'},
    {pin:before,overlay:null,engine:'0'.repeat(40)}].entries()){
    const out=config.out+i
    writeFileSync(receipt,JSON.stringify(sample))
    await assert.rejects(repeat({...config,out}),e=>{
      assert.match(e.message,/Unfinished batch pilot/)
      assert.match(e.cause.message,[/manifest/,/installed batch/,/batch engine/][i])
      return true
    })
    const r=JSON.parse(readFileSync(join(out,'incomplete.json')))
    assert.deepEqual(r.incomplete,[{name:'pilot',ids:options.map(c=>c.id)}])
    assert.equal(r.rows.length,0)
    assert.equal(r.totals.incomplete,4)
    await assert.rejects(repeat({...config,out}),/EEXIST/)
  }
})

test('T477 a verified current batch can lack a prior score only when declared',()=>{
  const root=join(tmpdir(),'first-comparison')
  const extra={name:'entry',cases:'cases',work:'workspace',firstRun:true}
  const next={...extra,currentBatch:'installed'}
  const [a,b]=batchPlan(plan(batch,next),root,after,false)
  assert.equal(a.priorBatch,join(root,'prior'))
  assert.equal(b.priorBatch,undefined)
  assert.equal(b.firstRun,true)
  assert.equal(b.currentBatch,join(root,'installed'))
  assert.equal(batchPlan(plan(spec,extra),root,after,true)[1].currentBatch,undefined)
  for(const bad of [{...next,firstRun:1},{...next,firstRun:false},{...next,priorBatch:'prior'},
    {...next,name:'pilot'},{...extra},{...next,layer:'diag'}])
    assert.throws(()=>batchPlan(plan(batch,bad),root,after,false))
  assert.throws(()=>batchPlan(plan(next),root,after,false),/prior installation/)
  const first={id:'previously-blocked',before:null,neutral:true,live:'new',ordered:'new',strict:'new'}
  const known={id:'already-measured',before:{},neutral:true,live:'matched',ordered:'recovered',strict:'different'}
  const completed=[{name:'pilot',delta:{rows:[known]}},{name:'entry',delta:{rows:[first]}}]
  const {totals}=progress(before,after,[a,b],completed)
  assert.equal(totals.jobs,2)
  assert.equal(totals.new,1)
  assert.deepEqual(totals.live,{matched:1,recovered:0,regressed:0,different:0,new:1})
  assert.equal(totals.ordered.recovered,1)
  assert.equal(totals.strict.different,1)
  first.ordered='recovered'
  assert.throws(()=>progress(before,after,[a,b],completed),/inconsistent first run/)
})
