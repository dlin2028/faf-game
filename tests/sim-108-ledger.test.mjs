import assert from 'node:assert/strict'
import test from 'node:test'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { table } from '../tools/differential/tables.mjs'

const {report,rows,checkTrials,checkTransport}=differentialLedger('T511',108)
const fixture=p=>table(new URL('../spec/reference/fixtures/'+p+'.tsv',import.meta.url))
const prior=path=>fixture(path).filter(r=>!r.layer||r.layer==='sim107')

test('Sim-108 replays all 1,672 preceding cases and the same 60 new scripts and recordings',()=>{
  const cases=checkTrials('T502')
  assert.equal(cases.length,1732)
  assert.equal(report.comparison.nativeMismatches,0)
  assert.deepEqual(report.delta.live,{matched:1714,recovered:18,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1705,recovered:27,regressed:0,different:0})
  const all=rows('comparison').at(-1)
  assert.deepEqual([+all.withPrior,+all.new,+all.missingReports],[1732,0,10])
  const additions=new Map(cases.filter(r=>r.set!=='T502').map(r=>[r.id,r]))
  assert.equal(additions.size,60)
  for(const set of ['T503','T507']){
    const ids=new Map(fixture(set+'/identity').map(r=>[r.id,r]))
    for(const t of prior(set+'/trials')){
      const r=additions.get(t.case)
      assert(r,t.case)
      const identity=ids.get(t.case)
      assert.equal(r.scriptSHA256,identity.scriptSHA256)
      assert.equal(r.replaySHA256,identity.recordingSHA256)
      assert.equal(r.set,set)
      for(const k of ['states','checks','entries','markers'])assert.equal(r[k],t[k],t.case+' '+k)
      assert.equal(r.live,'1')
      assert.equal(r.ordered,'1')
      additions.delete(t.case)
      ids.delete(t.case)
    }
    assert.equal(ids.size,0)
  }
  assert.equal(additions.size,0)
})

test('Sim-108 recovers aircraft losses at 19, 31 and 39 and keeps the ten live controls',()=>{
  const recovered=new Map(rows('changes').filter(r=>r.live==='recovered').map(r=>[r.case,r]))
  assert.equal(recovered.size,18)
  const aircraft=prior('T507/trials')
  assert.equal(aircraft.length,28)
  const ticks=new Set()
  for(const t of aircraft){
    const c=recovered.get(t.case)
    if(t.live==='1'){
      assert(!c)
      continue
    }
    assert(c,t.case)
    assert.equal(c.priorLiveTick,t.firstState)
    assert.equal(c.priorStatesUnequal,t.stateDiff)
    assert.equal(c.priorChecksUnequal,t.checkDiff)
    assert.equal(+c.currentStatesUnequal + +c.currentChecksUnequal,0)
    ticks.add(+c.priorLiveTick)
    recovered.delete(t.case)
  }
  assert.deepEqual(ticks,new Set([19,31,39]))
  assert.equal(recovered.size,0)
})

test('Sim-108 restores ordered ship and aircraft observations at the same recording boundaries',()=>{
  const first=rows('first')
  assert.equal(first.length,27)
  assert(first.every(r=>r.side==='prior'))
  const groups=new Map(rows('comparison').map(r=>[r.through,r]))
  const air=groups.get('T507'), ships=groups.get('T503')
  assert.deepEqual([+air.priorStatesUnequal,+air.priorChecksUnequal],[4108,130])
  assert.deepEqual([+ships.priorStatesUnequal,+ships.priorChecksUnequal,+ships.missingReports],[0,0,1])
  for(const [set,qty,failures,events] of [['T503',32,9,38],['T507',28,18,348]]){
    const group=groups.get(set)
    assert.deepEqual([+group.jobs,+group.priorEventsUnequal,+group.eventsUnequal],[qty,events,0])
    assert.equal(first.filter(r=>r.set===set).length,failures)
    assert.equal(+group.statesUnequal + +group.checksUnequal,0)
  }
})

test('Sim-108 separates strict losses from comparisons through the requested cap',()=>{
  assert.deepEqual(report.delta.strict,{matched:21,recovered:2,regressed:3,different:1706})
  assert.equal(report.comparison.strict,23)
  assert.equal(report.comparison.exactTails,23)
  const losses=rows('changes').filter(r=>r.strict==='regressed')
  const tails=Map.groupBy(rows('tails'),r=>r.case)
  assert.equal(losses.length,report.delta.strict.regressed)
  assert.deepEqual(new Set(losses.map(r=>r.case)),new Set(tails.keys()))
  for(const loss of losses){
    const pair=tails.get(loss.case)
    assert(pair.length>0&&pair.every(r=>['entries','views'].includes(r.stream)))
    assert(pair.every(r=>+r.firstTick>+r.cap && r.firstField==='presence'))
  }
})

test('Sim-108 accounts for the whole roster and checks both transport arms',()=>{
  const operations=rows('operations')
  assert.equal(new Set(operations.map(r=>r.id)).size,675)
  const counts={matched:0,different:0,blocked:0,untested:0}
  for(const r of operations){
    const used=new Set()
    for(const k of Object.keys(counts)){
      if(r[k]==='-')continue
      for(const m of r[k].split(',')){
        assert(!used.has(m),r.id+' '+m)
        used.add(m)
        counts[k]++
      }
    }
  }
  assert.deepEqual(counts,report.operations.counts)
  assert.deepEqual(counts,{matched:2309,different:0,blocked:100,untested:3724})
  assert.equal(report.exercisedIds,605)
  checkTransport()
})
