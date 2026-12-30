import assert from 'node:assert/strict'
import test from 'node:test'
import { firstComparison, recheck } from '../tools/differential/recheck.mjs'

function sample(id) {
  const pin=id.repeat(64)
  const trial=probe=>({
    job:{id:probe?'trial-p':'trial-a',probe,seed:407,cap:450,at:5,unit:'xsa0303',
      digest:(probe?'1':'2').repeat(64)},
    replay:(probe?'3':'4').repeat(64),manifest:'5'.repeat(64),
    candidate:pin,scheduled:{received:10,missing:[]},native:0,
    live:true,strict:true,tails:true,first:null,
    outcomes:{expectedResults:[],matchedResults:true},
    events:{reference:2,different:0,first:null,byStage:{point:{rows:1,different:0}}},
    streams:Object.fromEntries(['state','checks','views','entries'].map(k=>[
      k,{live:{reference:k==='checks'?10:451,rows:0}}
    ]))
  })
  const trials=[trial(false),trial(true)]
  const pair={key:'key',ordinary:'trial-a',probe:'trial-p',sameLiveBehavior:true}
  const tools=[{name:'reader',bytes:100,sha256:'6'.repeat(64)}]
  return {batch:{trials,pairs:[pair]},verified:{pin,tools,engine:'7'.repeat(40),cases:trials.map(r=>r.job.id)}}
}

test('Edition comparison joins by ID and separates state, event and packet changes',()=>{
  const a=sample('a'),b=sample('b')
  const [ordinary,probe]=a.batch.trials
  ordinary.streams.checks.live.rows=9
  ordinary.first={tick:50,stage:'checks',field:'digest'}
  ordinary.native=9
  ordinary.strict=ordinary.live=false
  probe.events.byStage.point.different=probe.events.different=1
  probe.events.first={tick:11,stage:'point',entity:'1',field:'y',slot:3,input:{draw:1}}
  probe.strict=false
  a.batch.pairs[0].sameLiveBehavior=false
  b.batch.trials.reverse()
  b.batch.trials[0].strict=b.batch.trials[0].tails=false
  const comparison=recheck(a,b)
  assert.deepEqual(comparison.totals.live,{matched:1,recovered:1,regressed:0,different:0})
  assert.deepEqual(comparison.totals.ordered,comparison.totals.live)
  assert.equal(comparison.totals.nonNeutral,2)
  assert.equal(comparison.rows[0].before.native,9)
  assert.equal(comparison.rows[0].before.firstLive.tick,50)
  assert.deepEqual(comparison.rows[1].before.firstEvent,probe.events.first)
  assert.equal(comparison.rows[1].strict,'different')
  const reverse=recheck(b,a)
  assert.equal(reverse.totals.live.regressed,1)
  assert.equal(reverse.totals.ordered.regressed,1)
})

test('Equal live streams do not repair absent packets or differing tails',()=>{
  const a=sample('a'),b=sample('b')
  for(const s of [a,b]){
    const t=s.batch.trials[0]
    t.scheduled={received:9,missing:[450]}
    t.strict=false
  }
  b.batch.trials[1].tails=b.batch.trials[1].strict=false
  const r=recheck(a,b)
  assert.deepEqual(r.rows[0].after.missing,[450])
  assert.equal(r.totals.live.matched,2)
  assert.equal(r.totals.strict.regressed,1)
  assert.equal(r.totals.strict.different,1)
})

test('Reject changed jobs, tooling, reference inputs, schedules and partial pairs',()=>{
  const a=sample('a')
  assert.throws(()=>recheck(a,a),/same installation/)
  for(const change of [
    b=>b.verified.overlay='diagnostic',
    b=>b.verified.tools[0].bytes++,
    b=>b.verified.cases.push('trial-p'),
    b=>b.batch.trials.pop(),
    b=>b.batch.pairs[0].ordinary=null,
    b=>b.batch.trials[0].job.at++,
    b=>b.batch.trials[1].job.digest='8'.repeat(64),
    b=>b.batch.trials[0].manifest='9'.repeat(64),
    b=>b.batch.trials[1].replay='0'.repeat(64),
    b=>b.batch.trials[0].scheduled.missing.push(100),
    b=>b.batch.trials[1].outcomes.expectedResults.push([1,'victory'])
  ]){
    const b=sample('b')
    change(b)
    assert.throws(()=>recheck(a,b),undefined,String(change))
  }
})

test('T477 a first measurement preserves current failures and requires both arms',()=>{
  const run=sample('b')
  const [ordinary,probe]=run.batch.trials
  ordinary.strict=false
  probe.events.different=1
  probe.events.first={tick:34,stage:'pose'}
  probe.strict=false
  run.batch.pairs[0].sameLiveBehavior=false
  const {rows,totals}=firstComparison(run)
  assert.deepEqual(totals,{jobs:2,nonNeutral:2,new:2})
  assert(rows.every(r=>r.before===null&&r.strict==='new'&&r.live==='new'&&r.ordered==='new'))
  assert.deepEqual(rows.map(r=>r.after.ordered),[true,false])
  assert.equal(rows[1].counts.state,451)
  assert.equal(rows[1].after.firstEvent.tick,34)
  run.verified.overlay='diagnostic'
  assert.throws(()=>firstComparison(run),/installed/)
  run.verified.overlay=null
  run.batch.trials.pop()
  assert.throws(()=>firstComparison(run),/missing/)
})
