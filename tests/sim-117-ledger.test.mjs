import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'

const ledger=differentialLedger('T591',117)
const {report,rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)

test('T591 compares every admitted recording, including T578, through the live endpoint',()=>{
  const cases=ledger.checkTrials('T578')
  const c=report.comparison
  assert.deepEqual([cases.length,new Set(cases.map(r=>r.batch)).size,sum(cases,'markers')],
    [1862,233,6567598])
  assert.deepEqual([c.paired,c.matchedLive,c.matchedEvents,c.nativeMismatches,c.missingReports],
    [931,1862,1862,0,11])
  assert(cases.every(r=>r.live==='1'&&r.ordered==='1'&&+r.cap+1===+r.states))
  assert.deepEqual(report.delta.live,{matched:1862,recovered:0,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1858,recovered:4,regressed:0,different:0})
  assert.deepEqual(Object.values(c.metrics).map(({live,differentRows,differentTicks,tailDifferences})=>
    [live,differentRows,differentTicks,tailDifferences]),[
    [908306,0,0,0],[19876,0,0,0],[908306,0,0,12735],[11601984,0,0,98283]
  ])
})

test('Carrier and pod controls restore four probe sequences',()=>{
  const added=rows('recordings').filter(r=>r.set!=='T578')
  const runs=rows('attachments'), index=new Map(added.map(r=>[r.id,r]))
  assert.equal(index.size,12)
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(added,k)),
    [8412,180,180,96916,65128])
  assert.deepEqual(new Set(runs.map(r=>r.id)),new Set(index.keys()))
  const first=rows('first')
  assert.equal(first.length,4)
  for (const row of first) {
    assert.equal(row.side,'prior')
    assert(row.case.endsWith('-p'))
    assert.equal(runs.find(r=>r.id===row.case).earlier,row.eventsUnequal)
  }
  assert.deepEqual(first.map(r=>[r.case,+r.tick,r.stage,+r.slot,+r.eventsUnequal]).sort(),[
    ['carrier-584-uea0104-xsl0101-0-p',265,'read',38,6],
    ['carrier-584-ura0104-url0106-0-p',274,'point',36,1],
    ['pods-589-xeb0104-9822-p',111,'effect-point',3,1],
    ['pods-589-xeb0104-9824-p',112,'effect-point',3,7]
  ])
  assert.deepEqual(['earlier','now','markers','statesAfter','checksAfter','viewsAfter','entriesAfter'].map(k=>sum(runs,k)),
    [15,0,65128,0,0,86,559])
  for(const run of runs) {
    assert.equal(index.get(run.id).markers,run.markers)
    const {set}=index.get(run.id)
    const original=table(new URL('../spec/reference/fixtures/'+set+'/trials.tsv',import.meta.url))
      .find(r=>r.id===run.id&&r.profile==='base')
    assert.equal(run.sha256,original.reference)
    assert.equal(run.earlier,original.changed)
    assert.equal(index.get(run.id).replaySHA256,original.replay)
  }
  const changes=table(new URL('../spec/reproduction/sim-117-changes.tsv',import.meta.url))
  const loads=rows('attachments-loads')
  assert.equal(loads.length,16)
  assert(loads.every(r=>index.has(r.id)&&+r.reads>0))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(changes.map(r=>r.path)))
})

test('Measured carrier and pod operations remain separate from unobserved interactions',()=>{
  const exercises=rows('exercises')
  assert.equal(exercises.length,208)
  assert.equal(exercises.filter(r=>r.state==='matched'&&+r.rows>0).length,179)
  const absent=exercises.filter(r=>r.state==='unobserved')
  assert.equal(absent.length,29)
  assert.deepEqual(new Set(absent.map(r=>r.unit)),new Set(['xea3204']))
  assert(absent.every(r=>r.rows==='-'))
  assert.deepEqual(report.operations.counts,{matched:2373,different:0,blocked:100,untested:3660})
  const actors=rows('operations')
  assert.equal(new Set(actors.map(r=>r.id)).size,675)
  for(const [key,n] of Object.entries(report.operations.counts)) {
    const uses=actors.flatMap(r=>r[key]==='-'?[]:r[key].split(',').map(k=>r.id+'/'+k))
    assert.equal(uses.length,n)
    assert.equal(new Set(uses).size,n)
  }
  assert.deepEqual(report.structural,{groups:254,paths:301,t246Groups:0,t246Models:0})
  assert.equal(report.actions.observedNonExactPaths,112)
  assert.equal(report.exercisedIds,605)
})

test('T591 preserves the fault quarantine and the independent transport screen',()=>{
  checkRiderFault(ledger)
  ledger.checkTransport()
})


test('Six verdicts vary after shutdown while their live comparisons stay exact',()=>{
  assert.deepEqual(report.delta.strict,{matched:21,recovered:2,regressed:4,different:1835})
  const changes=rows('changes').filter(r=>r.strict==='regressed'||r.strict==='recovered')
  const cases=new Map(rows('recordings').map(r=>[r.id,r]))
  const samples=rows('tail-repeat')
  const expected=new Map([
    ['crash405-uaa0310-3-p',[0,0,2,8]],
    ['fire-air-390-5-a',[-1,-12,-3,-36]],
    ['water395-395-4-ues0202-p',[0,0,5,10]],
    ['fire-3840-9-dea7505a7c6e-a',[9,99,4,44]],
    ['fire-3840-2-9b94c0c18c02-a',[2,96,3,144]],
    ['aim468-p',[2,16,2,16]]
  ])
  assert.equal(samples.length,24)
  assert.deepEqual(new Set(changes.map(r=>r.case)),new Set(expected.keys()))
  const tail=rows('tails')
  assert.equal(tail.length,8)
  for(const change of changes){
    const delta=expected.get(change.case)
    assert.equal(change.strict,delta[0]===0?'recovered':'regressed')
    for(const arm of ['a','p']){
      const id=change.case.slice(0,-1)+arm
      const run=cases.get(id), pair=samples.filter(t=>t.case===id)
      assert.deepEqual(pair.map(t=>t.run),['base','repeat'])
      for(const t of pair){
        for(const k of ['scriptSHA256','replaySHA256','cap'])assert.equal(t[k],run[k])
        assert.deepEqual([t.live,t.events,t.native,t.modelsInChange],['1','0','0','0'])
      }
      assert.equal(pair[0].strict,run.strict)
      assert.equal(pair[1].strict,'0')
      if(id!==change.case)continue
      assert.deepEqual(pair.flatMap(t=>[t.views-t.referenceViews,t.entries-t.referenceEntries]),delta)
      if(change.strict==='recovered')continue
      for(const [i,stream] of ['views','entries'].entries()){
        const row=tail.find(t=>t.case===id&&t.stream===stream)
        assert.equal(+row.cap,+run.cap)
        assert(+row.firstTick>+row.cap)
        assert.equal(+row.differentRows,Math.abs(delta[i]))
      }
    }
  }
})
