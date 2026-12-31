import assert from 'node:assert/strict'
import test from 'node:test'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { table } from '../tools/differential/tables.mjs'

const {report,rows,checkTrials,checkTransport}=differentialLedger('T493',106)
const fixture=p=>table(new URL('../spec/reference/fixtures/'+p+'.tsv',import.meta.url))
const prior=path=>fixture(path).filter(r=>!r.layer||r.layer==='sim105')

test('Sim-106 replays all 1,596 preceding cases and the same 56 new scripts and recordings',()=>{
  const cases=checkTrials('T488')
  assert.equal(cases.length,1652)
  assert.equal(report.comparison.nativeMismatches,0)
  assert.deepEqual(report.delta.live,{matched:1652,recovered:0,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1632,recovered:20,regressed:0,different:0})
  const all=rows('comparison').at(-1)
  assert.deepEqual([+all.withPrior,+all.new,+all.missingReports],[1652,0,7])
  const additions=new Map(cases.filter(r=>r.set!=='T488').map(r=>[r.id,r]))
  assert.equal(additions.size,56)
  const ids=new Map(fixture('T494/identity').map(r=>[r.id,r]))
  for(const set of ['T489','T491','T494']){
    for(const t of prior(set+'/trials')){
      const r=additions.get(t.case)
      assert(r,t.case)
      const identity=ids.get(t.case)
      assert.equal(r.scriptSHA256,identity?.scriptSHA256??t.script)
      assert.equal(r.replaySHA256,identity?.recordingSHA256??t.replay)
      assert.equal(r.set,set)
      for(const k of ['states','checks','entries','markers'])assert.equal(r[k],t[k],t.case+' '+k)
      assert.equal(r.live,'1')
      assert.equal(r.ordered,'1')
      additions.delete(t.case)
    }
  }
  assert.equal(additions.size,0)
})

test('Sim-106 recovers all 21,040 unequal measurements and preserves live states',()=>{
  const first=rows('first')
  assert.equal(first.length,20)
  assert(first.every(r=>r.side==='prior' && +r.tick===5))
  const sets=new Map(rows('comparison').map(r=>[r.through,r]))
  for(const [set,qty,failures,events] of [
    ['T489',28,14,4466],['T491',8,4,13386],['T494',20,2,3188]
  ]){
    const group=sets.get(set)
    assert.deepEqual([+group.jobs,+group.priorEventsUnequal,+group.eventsUnequal],[qty,events,0])
    assert.equal(first.filter(r=>r.set===set).length,failures)
    assert.equal(+group.statesUnequal + +group.checksUnequal,0)
  }
})

test('Sim-106 separates strict losses from comparisons through the requested cap',()=>{
  assert.deepEqual(report.delta.strict,{matched:20,recovered:7,regressed:4,different:1621})
  assert.equal(report.comparison.strict,27)
  assert.equal(report.comparison.exactTails,28)
  const losses=rows('changes').filter(r=>r.strict==='regressed')
  const tails=Map.groupBy(rows('tails'),r=>r.case)
  assert.equal(losses.length,report.delta.strict.regressed)
  assert.deepEqual(new Set(losses.map(r=>r.case)),new Set(tails.keys()))
  for(const pair of tails.values()){
    assert(pair.length>0&&pair.every(r=>['entries','views'].includes(r.stream)))
    assert(pair.every(r=>+r.firstTick>+r.cap && r.firstField==='presence'))
  }
})

test('Sim-106 accounts for the whole roster and checks both transport arms',()=>{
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
  assert.deepEqual(counts,{matched:2298,different:0,blocked:100,untested:3735})
  assert.equal(report.exercisedIds,603)
  checkTransport()
})
