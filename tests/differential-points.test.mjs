import assert from 'node:assert/strict'
import test from 'node:test'
import { pointCoverage } from '../tools/differential/point-coverage.mjs'

const roster = ['one','two','unknown'].map(id=>({
  id,model:id==='unknown'?'-':'shared',scaleBits:'3f800000'
}))
const paths = new Map([['shared@3f800000',[
  {chain:[0]}, {chain:[0,1],cause:'shared@3f800000#1'},
]]])
const observation = (id,key,values,live=true)=>({
  job:{id},live,events:{points:{[key]:values}}
})
const ok = {rows:6,different:0,first:null}
const first = {tick:13,stage:'point',field:'x',reference:'0',candidate:'1'}
const changed = {rows:4,different:1,first}
const point = (id,values,live)=>observation(id,'one/1',values,live)

test('T383 retains all point observations separately from live and model status',()=>{
  const {points,summary} = pointCoverage(roster,paths,[
    point('pass',ok,false),point('failure',changed,true),
    observation('empty','two/0',{rows:0,different:0}),
    observation('control','one/0',ok)
  ])
  assert.deepEqual(points.map(p=>[p.id,p.slot,p.state]),[
    ['one',0,'matched'],['one',1,'different'],
    ['two',0,'unobserved'],['two',1,'unobserved']
  ])
  assert.deepEqual(points[1].chain,[0,1])
  assert.equal(points[1].firstAncestor,points[3].firstAncestor)
  assert.deepEqual(points[1].cases.map(r=>[r.case,r.state,r.live]),
    [['pass','matched',false],['failure','different',true]])
  assert.deepEqual(points[1].cases[1].first,first)
  assert.deepEqual(summary,{
    slots:{matched:1,different:1,unobserved:2},
    comparisons:{matched:2,different:1,unobserved:1},
    owners:1,withoutLayout:1,rows:16,differentRows:1,differentOnLiveMatch:1
  })
})

test('T383 keeps the ordered evidence for a missing point marker',()=>{
  const missing = {...first,field:'presence',candidate:null}
  const {points} = pointCoverage(roster,paths,[point('short',{...changed,first:missing},false)])
  assert.equal(points[1].state,'different')
  assert.deepEqual(points[1].cases[0].first,missing)
  assert.equal(points[1].cases[0].live,false)
})

test('T383 rejects inconsistent, duplicate and unregistered observations',()=>{
  const check = (...rows)=>()=>pointCoverage(roster,paths,rows)
  assert.throws(check(point('x',ok),point('x',changed)),/duplicate/)
  for (const key of ['unknown/1','other/0','one/01','one/2','one/-1'])
    assert.throws(check(observation('x',key,ok)),/unknown attachment/)
  for (const pair of [[-1,0],[1,2],[4,-1],[NaN,0],[1,.5]])
    assert.throws(check(point('x',{rows:pair[0],different:pair[1]})),/counts/)
  for (const sample of [{...ok,first},{...changed,first:null},
    {...changed,first:{...first,tick:-1}}])
    assert.throws(check(point('x',sample)),/first unequal/)
})
