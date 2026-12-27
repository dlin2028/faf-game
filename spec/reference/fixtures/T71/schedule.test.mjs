import assert from 'node:assert/strict'
import test from 'node:test'
import {seriesPlan} from '../T52/verify.mjs'
import batches from '../T52/batches.json' with {type:'json'}

test('the new series has the original 54 cases, limits and order, with sim-26 as its sole comparison',()=>{
  const first=seriesPlan(26)
  const current=seriesPlan(30)
  assert.equal(first.prior,11)
  assert.equal(current.prior,26)
  assert.deepEqual(current.schedule,first.schedule)
  assert.equal(current.schedule.length,54)
  const ids=current.schedule.map(r=>Number(r.case.slice(1)))
  assert.deepEqual(ids,batches.flat())
  assert.equal(new Set(ids).size,54)
  for(const [i,record] of current.schedule.entries()){
    const n=ids[i]
    assert.equal(record.limit,n===29?'112000':'28000')
    assert.equal(record.watchdog,n===29?'21600':'7200')
    assert.equal(batches[+record.group-1][+record.label-1],n)
  }
})

test('the smaller comparison sets retain their own scope and unknown editions fail',()=>{
  for(const [edition,prior,cases] of [[27,26,['A09']],[28,27,['A09']],[29,26,['A30','A14']]]){
    const plan=seriesPlan(edition)
    assert.equal(plan.prior,prior)
    assert.deepEqual(plan.schedule.map(r=>r.case),cases)
  }
  for(const invalid of [25,31,'30',null,undefined,29.5])assert.throws(()=>seriesPlan(invalid))
})
