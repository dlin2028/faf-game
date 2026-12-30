import assert from 'node:assert/strict'
import test from 'node:test'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { table } from '../tools/differential/tables.mjs'

const {report,rows,checkTrials,checkTransport}=differentialLedger('T483',104)

test('Sim-104 has a prior result for every ordinary and observed recording',()=>{
  const cases=checkTrials('T477')
  assert.equal(cases.length,1462)
  assert.equal(report.comparison.nativeMismatches,0)
  assert.deepEqual(report.delta.live,{matched:1462,recovered:0,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1460,recovered:2,regressed:0,different:0})
  const all=rows('comparison').at(-1)
  assert.deepEqual([+all.withPrior,+all.new,+all.missingReports],[1462,0,7])
  const additions=new Map(cases.filter(r=>r.set!=='T477').map(r=>[r.id,r]))
  assert.equal(additions.size,44)
  const prior=table(new URL('../spec/reference/fixtures/T481/trials.tsv',import.meta.url))
  for(const t of prior.filter(t=>t.edition==='sim-103')){
    const r=additions.get(t.case)
    assert(r,t.case)
    for(const k of ['scriptSHA256','replaySHA256','states','checks','stored','entries','markers'])
      assert.equal(r[k],t[k],t.case+' '+k)
    assert.equal(r.live,'1')
    assert.equal(r.ordered,'1')
    additions.delete(t.case)
  }
  assert.equal(additions.size,0)
})

test('Both first unequal engineer points disappeared without a live state or check change',()=>{
  const first=rows('first')
  assert.equal(first.length,2)
  assert(first.every(r=>r.side==='prior'&&r.stage==='point'))
  assert.deepEqual(first.map(r=>[r.case,+r.tick,r.field,+r.eventsUnequal]).sort(),[
    ['industry-yards-aeon-p',14,'x',436],['industry-yards-uef-p',135,'y',138],
  ])
  const yard=rows('comparison').find(r=>r.through==='T481-yards')
  assert.deepEqual([+yard.jobs,+yard.states,+yard.checks,+yard.priorEventsUnequal,+yard.eventsUnequal],
    [8,2808,64,574,0])
  assert.equal(+yard.statesUnequal + +yard.checksUnequal,0)
})

test('All 16 newly lost strict results first differ after the cap on view and entry presence',()=>{
  assert.deepEqual(report.delta.strict,{matched:19,recovered:3,regressed:16,different:1424})
  assert.equal(report.comparison.strict,22)
  assert.equal(report.comparison.exactTails,23)
  const losses=rows('changes').filter(r=>r.strict==='regressed')
  const tails=Map.groupBy(rows('tails'),r=>r.case)
  assert.equal(losses.length,16)
  assert.deepEqual(new Set(losses.map(r=>r.case)),new Set(tails.keys()))
  for(const pair of tails.values()){
    assert.deepEqual(pair.map(r=>r.stream).sort(),['entries','views'])
    assert(pair.every(r=>+r.firstTick>+r.cap && r.firstField==='presence'))
  }
})

test('Sim-104 keeps unobserved work separate and checks both transport arms',()=>{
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
  assert.deepEqual(counts,{matched:2138,different:0,blocked:100,untested:3895})
  assert.equal(report.exercisedIds,596)
  checkTransport()
})
