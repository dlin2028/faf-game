import assert from 'node:assert/strict'
import test from 'node:test'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { table } from '../tools/differential/tables.mjs'

const {report,rows,checkTrials,checkTransport}=differentialLedger('T515',109)

test('T515 retains every sim-108 case and both T514 recordings at the original caps',()=>{
  const cases=checkTrials('T511')
  assert.equal(cases.length,1734)
  assert.equal(report.comparison.nativeMismatches,0)
  assert.deepEqual(report.delta.live,{matched:1734,recovered:0,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1733,recovered:1,regressed:0,different:0})
  const all=rows('comparison').at(-1)
  assert.deepEqual([+all.withPrior,+all.new,+all.missingReports],[1734,0,10])
  const additions=cases.filter(r=>r.set!=='T511')
  const prior=table(new URL('../spec/reference/fixtures/T514/trials.tsv',import.meta.url))
    .filter(t=>t.arm==='baseline')
  assert.equal(additions.length,2)
  assert.equal(prior.length,2)
  for(const p of prior){
    const r=additions.find(a=>a.id===p.case)
    assert.equal(r.set,'T514')
    for(const key of ['scriptSHA256','replaySHA256','cap','states','checks','stored','entries'])
      assert.equal(r[key],p[key])
    assert.equal(r.live,'1')
    assert.equal(r.ordered,'1')
  }
})

test('T515 recovers target positions after XEL0305 dies, with no earlier state or check loss',()=>{
  const differences=rows('changes').filter(r=>r.ordered==='recovered')
  assert.equal(differences.length,1)
  const [r]=differences
  assert.deepEqual([r.case,r.live,+r.priorEventsUnequal,+r.currentEventsUnequal],['aim514-p','matched',140,0])
  assert.deepEqual([+r.priorStatesUnequal,+r.priorChecksUnequal,+r.currentStatesUnequal,+r.currentChecksUnequal],[0,0,0,0])
  const [first]=rows('first')
  assert.equal(rows('first').length,1)
  assert.deepEqual([first.case,first.side,+first.tick,first.stage,first.field,+first.eventsUnequal],
    [r.case,'prior',137,'control','x',140])
})

test('T515 preserves the comparison endpoint and reports failures after it separately',()=>{
  assert.deepEqual(report.delta.strict,{matched:21,recovered:1,regressed:2,different:1710})
  assert.deepEqual([report.comparison.exactTails,report.comparison.strict],[23,22])
  const missing=rows('recordings').find(r=>r.id==='fire-coast-east-uab2109-p')
  assert.deepEqual([missing.missing,missing.strict,missing.live],['200','0','1'])
  const extra=Map.groupBy(rows('tails'),r=>r.case)
  assert.deepEqual([...extra.keys()].sort(),['ferry-445-ura0107-p','plant-448-north-a'])
  for(const [id,tail] of extra){
    assert.deepEqual(tail.map(r=>r.stream).sort(),['entries','views'])
    assert(tail.every(r=>+r.firstTick>+r.cap&&r.strict==='regressed'))
    assert.equal(rows('changes').find(r=>r.case===id).ordered,'matched')
  }
  assert.deepEqual(['state','checks','views','entries'].map(k=>report.comparison.metrics[k].tailDifferences),
    [0,0,11912,94938])
})

test('T515 covers the registered roster and retains all ordinary and observed transport checks',()=>{
  const counts={matched:0,different:0,blocked:0,untested:0}
  const records=rows('operations')
  assert.equal(new Set(records.map(r=>r.id)).size,675)
  for(const r of records){
    const seen=new Set()
    for(const name of Object.keys(counts)){
      if(r[name]==='-')continue
      for(const op of r[name].split(',')){
        assert(!seen.has(op),r.id+' '+op)
        seen.add(op)
        counts[name]++
      }
    }
  }
  assert.equal(Object.values(counts).reduce((n,c)=>n+c),6133)
  assert.deepEqual(counts,report.operations.counts)
  assert.equal(counts.different,0)
  checkTransport()
})
