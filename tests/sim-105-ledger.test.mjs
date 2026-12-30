import assert from 'node:assert/strict'
import test from 'node:test'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { table } from '../tools/differential/tables.mjs'

const {report,rows,checkTrials,checkTransport}=differentialLedger('T488',105)

test('Sim-105 matches all live and ordered comparisons for the previous 1,462 and 134 additional recordings',()=>{
  const cases=checkTrials('T483')
  assert.equal(cases.length,1596)
  assert.equal(report.comparison.nativeMismatches,0)
  assert.deepEqual(report.delta.live,{matched:1596,recovered:0,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1593,recovered:3,regressed:0,different:0})
  const all=rows('comparison').at(-1)
  assert.deepEqual([+all.withPrior,+all.new,+all.missingReports],[1596,0,7])
  const additions=new Map(cases.filter(r=>r.set!=='T483').map(r=>[r.id,r]))
  assert.equal(additions.size,134)
  for(const file of ['T484/recordings','T485/trials']){
    const prior=table(new URL('../spec/reference/fixtures/'+file+'.tsv',import.meta.url))
    for(const t of prior){
      const r=additions.get(t.case)
      assert(r,t.case)
      assert.equal(r.set,file.split('/')[0])
      assert.equal(r.states,t.states??t.state)
      for(const k of ['scriptSHA256','replaySHA256','checks','entries','markers'])
        assert.equal(r[k],t[k],t.case+' '+k)
      assert.equal(r.live,'1')
      assert.equal(r.ordered,'1')
      additions.delete(t.case)
    }
  }
  assert.equal(additions.size,0)
})

test('Upgrading the underlying controls restores 21,304 readings without changing live states',()=>{
  const first=rows('first')
  assert.equal(first.length,3)
  assert(first.every(r=>r.side==='prior'&&r.stage==='point'))
  assert.deepEqual(first.map(r=>[r.case,+r.tick,r.field,+r.eventsUnequal]).sort(),[
    ['industry-advance-mass-p',13,'y',16479],
    ['industry-advance-shield-p',14,'j',4785],
    ['industry-advance-support-land-2-p',25,'x',40],
  ])
  const upgrades=rows('comparison').find(r=>r.through==='T484')
  assert.deepEqual([+upgrades.jobs,+upgrades.priorPointsUnequal,+upgrades.eventsUnequal],[22,21304,0])
  assert.equal(+upgrades.statesUnequal + +upgrades.checksUnequal,0)
})

test('Sim-105 separates strict losses from comparisons through the requested cap',()=>{
  assert.deepEqual(report.delta.strict,{matched:20,recovered:4,regressed:4,different:1568})
  assert.equal(report.comparison.strict,24)
  assert.equal(report.comparison.exactTails,25)
  const losses=rows('changes').filter(r=>r.strict==='regressed')
  const tails=Map.groupBy(rows('tails'),r=>r.case)
  assert.equal(losses.length,report.delta.strict.regressed)
  assert.deepEqual(new Set(losses.map(r=>r.case)),new Set(tails.keys()))
  for(const pair of tails.values()){
    assert(pair.length>0&&pair.every(r=>['entries','views'].includes(r.stream)))
    assert(pair.every(r=>+r.firstTick>+r.cap && r.firstField==='presence'))
  }
})

test('Sim-105 accounts for the whole roster and checks both transport arms',()=>{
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
  assert.deepEqual(counts,{matched:2246,different:0,blocked:100,untested:3787})
  assert.equal(report.exercisedIds,596)
  checkTransport()
})
