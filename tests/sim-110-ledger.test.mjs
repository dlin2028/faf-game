import assert from 'node:assert/strict'
import test from 'node:test'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { table } from '../tools/differential/tables.mjs'

const {report,rows,checkTrials,checkTransport}=differentialLedger('T517',110)
const before=table(new URL('../spec/reference/fixtures/T516/trials.tsv',import.meta.url))
  .filter(t=>t.run==='sim109')

test('T517 preserves the 1,734 earlier cases and resolves the four T516 comparisons',()=>{
  const cases=checkTrials('T515')
  assert.equal(cases.length,1738)
  assert.equal(report.comparison.nativeMismatches,0)
  assert.deepEqual(report.delta.live,{matched:1736,recovered:2,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1735,recovered:3,regressed:0,different:0})
  const all=rows('comparison').at(-1)
  assert.deepEqual([+all.withPrior,+all.new,+all.missingReports],[1738,0,10])
  const additions=cases.filter(r=>r.set!=='T515')
  assert.equal(additions.length,4)
  assert.equal(before.length,4)
  for(const p of before){
    const r=additions.find(a=>a.id===p.id)
    assert.equal(r.set,'T516')
    for(const key of ['scriptSHA256','replaySHA256','states','checks','stored','entries'])
      assert.equal(r[key],p[key])
    assert.deepEqual([+r.cap,+r.live,+r.ordered],[500,1,1])
  }
})

test('T517 records the earlier event on both probes and distinguishes removal from first state loss',()=>{
  const changes=rows('changes').filter(r=>r.ordered==='recovered')
  assert.equal(changes.length,3)
  for(const row of changes){
    const prior=before.find(r=>r.id===row.case)
    assert.equal(row.live,prior.live==='0'?'recovered':'matched')
    assert.deepEqual([+row.priorStatesUnequal,+row.priorChecksUnequal,+row.priorEventsUnequal],
      [+prior.statesDiff,+prior.checksDiff,+prior.markerDiff])
    assert.deepEqual([+row.currentStatesUnequal,+row.currentChecksUnequal,+row.currentEventsUnequal],[0,0,0])
  }
  const observations=rows('first').map(r=>[r.case.slice(-3),r.side,+r.tick,r.stage,r.field,+r.eventsUnequal])
  assert.deepEqual(observations.sort(),[
    ['2-a','prior',441,'gone','tick',1],
    ['2-p','prior',265,'control','x',1075],
    ['3-p','prior',265,'control','forwardX',515]
  ])
})

test('T517 recovers helper timing on both new actions and keeps both trials of the earlier selection',()=>{
  const runs=rows('cargo')
  assert.equal(runs.length,8)
  assert.deepEqual([...new Set(runs.map(r=>r.death))].sort(),['411','412','413'])
  for(const r of runs){
    assert.deepEqual([r.live,r.ordered,r.strict],['1','1','0'])
    const tails=r.tail.split(',').map(t=>t.split('/'))
    assert.deepEqual(tails.map(t=>t[0]),['views','entries'])
    assert(tails.every(([,tick,count])=>+tick>500&&+count>0))
  }
  assert.deepEqual(['states','checks','entries','markers','calls'].map(k=>runs.reduce((n,r)=>n+(+r[k]),0)),
    [4008,88,37552,11175,198])
})

test('T517 covers the registered roster and retains all ordinary and observed transport checks',()=>{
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

test('T517 separates post-cap presence losses from the live comparison',()=>{
  const c=report.comparison
  assert.deepEqual(report.delta.strict,{matched:21,recovered:5,regressed:1,different:1711})
  assert.deepEqual([c.strict,c.exactTails,c.missingReports],[26,27,10])
  assert.deepEqual(Object.values(c.metrics).map(({live,tailDifferences})=>[live,tailDifferences]),
    [[812582,0],[17842,0],[812582,11877],[10798534,94427]])
  const tail=rows('tails')
  assert.deepEqual(tail.map(t=>[t.stream,+t.referenceTailRows,+t.candidateTailRows,+t.differentRows]),
    [['views',20,26,6],['entries',55,67,12]])
  for(const t of tail){
    assert.equal(t.case,'water395-395-1-xes0205-a')
    assert.deepEqual([t.strict,+t.cap,+t.firstTick,t.firstField],['regressed',450,471,'presence'])
  }
  const overall=rows('comparison').at(-1)
  assert.deepEqual(['States','Checks','Views','Entries','Events','Points'].map(k=>+overall['prior'+k+'Unequal']),
    [334,6,334,374,1591,17])
})
