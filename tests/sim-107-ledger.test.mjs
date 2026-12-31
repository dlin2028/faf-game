import assert from 'node:assert/strict'
import test from 'node:test'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { table } from '../tools/differential/tables.mjs'

const {report,rows,checkTrials,checkTransport}=differentialLedger('T502',107)
const fixture=p=>table(new URL('../spec/reference/fixtures/'+p+'.tsv',import.meta.url))
const prior=path=>fixture(path).filter(r=>!r.layer||r.layer==='sim106')

test('Sim-107 replays all 1,652 preceding cases and the same 20 new scripts and recordings',()=>{
  const cases=checkTrials('T493')
  assert.equal(cases.length,1672)
  assert.equal(report.comparison.nativeMismatches,0)
  assert.deepEqual(report.delta.live,{matched:1668,recovered:4,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1661,recovered:11,regressed:0,different:0})
  const all=rows('comparison').at(-1)
  assert.deepEqual([+all.withPrior,+all.new,+all.missingReports],[1672,0,9])
  const additions=new Map(cases.filter(r=>r.set!=='T493').map(r=>[r.id,r]))
  assert.equal(additions.size,20)
  for(const set of ['T498','T500']){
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

test('Sim-107 recovers the four live failures without losing the zero-scout controls',()=>{
  const changed=rows('changes').filter(r=>r.live==='recovered')
  assert.equal(changed.length,4)
  const priorCargo=prior('T500/trials')
  assert.equal(priorCargo.reduce((a,t)=>a+Number(t.nativeDiff),0),17)
  for(const t of priorCargo){
    const c=changed.find(r=>r.case===t.case)
    if(t.live==='1'){
      assert.match(t.case,/-0-[ap]$/)
      assert(!c)
      continue
    }
    assert(c,t.case)
    assert.equal(+c.priorLiveTick,/-1-[ap]$/.test(t.case)?273:274)
    assert.equal(+t.firstCheck,300)
    assert.equal(c.priorLiveTick,t.firstState)
    assert.equal(c.priorStatesUnequal,t.stateDiff)
    assert.equal(c.priorChecksUnequal,t.checkDiff)
    assert.equal(+c.currentStatesUnequal + +c.currentChecksUnequal,0)
  }
  const cargo=rows('comparison').find(r=>r.through==='T500')
  assert.deepEqual([+cargo.priorStatesUnequal,+cargo.priorChecksUnequal,+cargo.missingReports],[906,18,2])
})

test('Sim-107 matches the ordered commander and sinking observations',()=>{
  const first=rows('first')
  assert.equal(first.length,11)
  assert(first.every(r=>r.side==='prior'))
  const groups=new Map(rows('comparison').map(r=>[r.through,r]))
  for(const [set,qty,failures,events] of [['T498',14,7,17771],['T500',6,4,22330]]){
    const group=groups.get(set)
    assert.deepEqual([+group.jobs,+group.priorEventsUnequal,+group.eventsUnequal],[qty,events,0])
    assert.equal(first.filter(r=>r.set===set).length,failures)
    assert.equal(+group.statesUnequal + +group.checksUnequal,0)
  }
})

test('Sim-107 separates strict losses from comparisons through the requested cap',()=>{
  assert.deepEqual(report.delta.strict,{matched:21,recovered:3,regressed:6,different:1642})
  assert.equal(report.comparison.strict,24)
  assert.equal(report.comparison.exactTails,25)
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

test('Sim-107 accounts for the whole roster and checks both transport arms',()=>{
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
  assert.deepEqual(counts,{matched:2301,different:0,blocked:100,untested:3732})
  assert.equal(report.exercisedIds,603)
  checkTransport()
})
