import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import test from 'node:test'
import { operationCoverage, workRoots } from '../tools/differential/batches.mjs'

test('reference roots match candidate batches positionally without fallback',()=>{
  const a=resolve('a'), b=resolve('b')
  assert.deepEqual(workRoots(['a'],2),[a,a])
  assert.deepEqual(workRoots(['b','a','b'],3),[b,a,b])
  for (const [args,n] of [[undefined,1],[[],2],[['a'],0],[['a','b'],1],[['a','b'],3],[['a',' '],2]])
    assert.throws(()=>workRoots(args,n))
})

test('a match never hides an observed operation failure or credits an alias',()=>{
  const first={id:'a',mechanics:['damage','weapons','intel'],blocked:[],exercises:[
    {case:'one',mechanic:'weapons',state:'matched'},
    {case:'one',mechanic:'weapons',state:'matched'},
    {case:'two',mechanic:'weapons',state:'different'},
    {case:'one',mechanic:'damage',state:'matched'},
    {case:'one',mechanic:'intel',state:'unobserved'},
    {case:'two',mechanic:'attachment',state:'matched'}
  ]}
  const alias={...first,id:'b',exercises:[]}
  const absent={...alias,id:'c',blocked:['unresolved model']}
  const {counts,pairs,totals}=operationCoverage([first,alias,absent])
  assert.deepEqual(counts,{matched:1,different:1,blocked:3,untested:4})
  assert.equal(pairs.length,Object.values(counts).reduce((a,b)=>a+b))
  assert.deepEqual(totals.weapons,{matched:0,different:1,blocked:1,untested:1})
  assert.deepEqual(pairs[1],{id:'a',mechanic:'weapons',state:'different',matched:['one'],different:['two'],reasons:[]})
  assert(!Object.hasOwn(totals,'attachment'))
  assert.deepEqual(pairs.at(-1).reasons,['unresolved model'])
})
