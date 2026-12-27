import test from 'node:test'
import assert from 'node:assert/strict'
import {compare,conclusion} from './compare.mjs'

const example=()=>({
  status:'verified',strict:true,outcomes:true,combined:true,placement:true,deliveryFailure:false,boundary:false,
  states:{differences:0},checks:{differences:0},registry:{registrations:5334},
  logs:{server:{preferences:1},reader:{}},builds:[12,21],end:50,winner:[3],roles:['first','second'],
  terminal:[{army:1,beat:40,result:'defeat -10'},{army:2,beat:50,result:'victory 10'}],
  rows:{states:['0 a','1 b'],digests:['0 aaa','50 bbb'],tail_states:['51 a','52 b'],tail_digests:[]}
})

test('unverified attempts keep their own place and cannot credit an improvement',()=>{
  const broken={status:'unverified',strict:false}
  for (const sides of [[broken,example()],[example(),broken]]) {
    assert.deepEqual(conclusion(...sides),{review:'incomplete'})
  }
})

test('compare terminal reports without editing or crediting old evidence',()=>{
  const baseline={...example(),strict:false,combined:false,deliveryFailure:true}
  const after=example()
  const before=structuredClone(baseline)
  const row=conclusion(baseline,after)
  assert.deepEqual(baseline,before)
  assert.equal(row.strict,'improved')
  assert.equal(row.review,'candidate-matched')
  baseline.deliveryFailure=false
  assert.equal(conclusion(baseline,after).review,'requires-review')
  baseline.boundary=true
  assert.equal(conclusion(baseline,after).review,'candidate-matched')
  baseline.states.differences=1
  assert.equal(conclusion(baseline,after).review,'requires-review')
})

test('all strict transitions remain separate from live agreement and outcome success',()=>{
  const good=example(),bad={...example(),combined:false,strict:false}
  assert.equal(compare(good,good).strict,'retained-success')
  assert.equal(compare(bad,bad).strict,'retained-rejection')
  assert.equal(compare(good,bad).strict,'regressed')
  assert.equal(compare(bad,good).strict,'improved')
  assert.equal(conclusion(good,bad).review,'requires-review')
  assert.equal(conclusion(good,{...good,combined:false,placement:false}).review,'requires-review')
})

const changed={
  'late game result':s=>s.terminal[1].beat++,
  'different builds':s=>s.builds[1]++,
  'different role':s=>s.roles[0]='changed',
  'new selector fault':s=>s.logs.reader.selector=1,
  'missing live state':s=>s.rows.states.pop(),
  'different check':s=>s.rows.digests[1]='50 ccc',
  'other winner':s=>s.winner=[2],
}
for (const [label,mutate] of Object.entries(changed)) test('flag '+label,()=>{
  const after=example()
  mutate(after)
  assert.equal(conclusion(example(),after).review,'requires-review')
})

test('shutdown metrics and changed warning frequency stay visible',()=>{
  const after=example()
  after.rows.tail_states[1]='52 c'
  after.rows.tail_digests.push('100 aa')
  after.logs.reader.otherWarning=4
  const diff=conclusion(example(),after)
  assert.equal(diff.liveEqual,true)
  assert.equal(diff.tailEqual,false)
  assert.equal(diff.lanes.tail_states.firstBefore,52)
  assert.equal(diff.lanes.tail_digests.right,1)
  assert.deepEqual(diff.newWarnings,[{role:'reader',name:'otherWarning',prior:0,count:4}])
})
