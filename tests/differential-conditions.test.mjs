import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { family } from '../tools/differential/report.mjs'

function conditions(...names) {
  const jobs=names.flatMap(name=>familyCases(name).map(c=>generate(c).job))
  const pairs=Map.groupBy(jobs,family)
  assert.equal(pairs.size*2,jobs.length)
  for(const [key,[control,probe,...rest]]of pairs){
    assert.equal(rest.length,0)
    assert.equal(control.probe,false)
    assert.equal(probe.probe,true)
    assert.notEqual(control.digest,probe.digest)
    assert.equal(family({...control,probe:true,digest:probe.digest}),key)
  }
  const backward=Map.groupBy([...jobs].reverse(),family)
  for(const [key,items]of pairs)assert.deepEqual(backward.get(key),[...items].reverse())
  return jobs
}

test('T649 preserves the two storm seeds even with identical case scripts',()=>{
  const [a,p,b,q]=conditions('storm')
  assert.equal(a.digest,b.digest)
  assert.equal(p.digest,q.digest)
  assert.notEqual(family(a),family(b))
})

test('T649 separates tower placement ticks and the generated crossing',()=>{
  const [early,,late,,shore]=conditions('rear','shore')
  assert.equal(early.field,late.field)
  assert.notEqual(early.field,shore.field)
  assert.equal(new Set([early,late,shore].map(family)).size,3)
})

test('T649 groups by kill time and match seed, preserving repeated scripts',()=>{
  const jobs=conditions('shoreDeath','shoreSeed','shoreEarlySeed','shoreLate')
  const ordinary=jobs.filter(t=>!t.probe)
  assert.equal(new Set(ordinary.map(t=>t.digest)).size,2)
  assert.equal(new Set(ordinary.map(family)).size,5)
})
