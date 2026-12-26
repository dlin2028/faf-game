import assert from 'node:assert/strict'
import test from 'node:test'
import {cases, scenario, limitFor} from './plan.mjs'

test('calibrate once per ordinary output and change only the arrival method for instant trials', () => {
  const controls = cases.filter(c => !c.B && !c.C)
  assert.deepEqual(controls.map(c=>c.A).sort(), ['ueb0102','ueb1106','ueb1201','ueb4202'])
  assert.ok(controls.every(c=>c.mode==='order' && limitFor(c)===3000))
  assert.equal(new Set(cases.map(c=>c.name)).size, cases.length)
  for (const [w,A,B,C] of [
    [1,'ueb1106',['ueb1202',-2,0],['ueb4201',-1,2]],
    [2,'ueb0102',['ueb2104',2,5]],
    [4,'ueb4202',['ueb4202',6,0]],
    [5,'ueb1201',['ueb4202',2,6]],
    [11,'ueb1201',['ueb4202',2,-6]]
  ]) {
    const [order,repeat,instant] = ['order','repeat','instant'].map(k=>cases.find(c=>c.name==='w'+w+'-'+k))
    for (const c of [order,repeat,instant]) assert.deepEqual([c.A,c.B,c.C],[A,B,C])
    assert.equal(scenario(order.name,395),scenario(repeat.name,395))
    assert.equal(limitFor(instant),95)
    assert.equal(limitFor(order,245),345)
    assert.equal(limitFor(order,246),395)
    assert.throws(()=>limitFor(order))
  }
})

test('the gap moves away from A and keeps the storage B-C relation', () => {
  assert.deepEqual(cases.filter(c=>c.name.endsWith('-gap')).map(c=>c.B.slice(1)),[
    [-4,2],[2,7],[8,0],[2,8],[2,-8]
  ])
  assert.deepEqual(cases.find(c=>c.name==='w1-gap').C,['ueb4201',-3,4])
  assert.deepEqual(cases.find(c=>c.name==='w1-c').C,['ueb4201',-1,2])
  assert.equal(cases.find(c=>c.name==='w1-c').B,undefined)
  assert.throws(()=>scenario('unknown',95))
})
