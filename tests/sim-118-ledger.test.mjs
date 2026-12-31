import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'

const ledger=differentialLedger('T598',118)
const {report,rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)

test('T598 compares every admitted recording, including T591, through the live endpoint',()=>{
  const cases=ledger.checkTrials('T591')
  const c=report.comparison
  assert.deepEqual([cases.length,new Set(cases.map(r=>r.batch)).size,sum(cases,'markers')],
    [1874,236,6574115])
  assert.deepEqual([c.paired,c.matchedLive,c.matchedEvents,c.nativeMismatches,c.missingReports],
    [937,1874,1874,0,11])
  assert(cases.every(r=>r.live==='1'&&r.ordered==='1'&&+r.cap+1===+r.states))
  assert.deepEqual(report.delta.live,{matched:1872,recovered:2,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1869,recovered:5,regressed:0,different:0})
  assert.deepEqual(Object.values(c.metrics).map(({live,differentRows,differentTicks,tailDifferences})=>
    [live,differentRows,differentTicks,tailDifferences]),[
    [914718,0,0,0],[20016,0,0,0],[914718,0,0,12913],[11743136,0,0,100421]
  ])
})

test('T598 restores both projectile runs and the five unequal ordered sequences',()=>{
  const added=rows('recordings').filter(r=>r.set!=='T591')
  const runs=rows('attachments'), index=new Map(added.map(r=>[r.id,r]))
  assert.equal(index.size,12)
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(added,k)),
    [6412,140,140,141152,6517])
  assert.deepEqual(new Set(runs.map(r=>r.id)),new Set(index.keys()))
  const changes=rows('changes')
  assert.equal(changes.length,12)
  assert.deepEqual(changes.filter(r=>r.live==='recovered').map(r=>
    [r.case,+r.priorLiveTick,r.priorLiveStage,r.priorLiveField,+r.priorStatesUnequal,+r.currentStatesUnequal]),
    ['a','p'].map(arm=>['plant-594-locks-'+arm,656,'state','digest',4,0]))
  const first=rows('first')
  assert.deepEqual(first.map(r=>[r.case,+r.tick,r.stage,r.field,+r.slot,+r.eventsUnequal,+r.pointsUnequal]),[
    ['hover-593-ual0205-0-p',29,'read','x',15,2,1],
    ['hover-593-ual0205-1-p',19,'read','x',7,4,2],
    ['hover-593-ual0205-3-p',42,'read','x',12,2,1],
    ['hover-593-ual0205-4-p',11,'read','x',15,2,1],
    ['plant-594-locks-p',642,'point','forwardX',27,38,31]
  ])
  assert.deepEqual(first.map(r=>r.case),changes.filter(r=>r.ordered==='recovered').map(r=>r.case))
  assert(first.every(r=>r.side==='prior' && r.eventsUnequal===runs.find(t=>t.id===r.case).earlier))
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','markers','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(runs,k)),[48,8,8,0,6517,0,0,71,395])
  for (const run of runs) {
    const item=index.get(run.id)
    const original=table(new URL('../spec/reference/fixtures/'+item.set+'/exercises.tsv',import.meta.url))
      .find(r=>r.id===run.id && r.profile==='base')
    assert.deepEqual([item.scriptSHA256,item.replaySHA256,item.markers],[original.script,original.replay,run.markers])
    assert.deepEqual([run.sha256,run.earlier],[original.reference,original.changed])
    if (item.set==='T595') {
      assert.deepEqual([original.live,run.statesBefore,run.entriesBefore],['1','0','0'])
    } else {
      assert.equal(item.set,'T597')
      assert.deepEqual([run.statesBefore,run.entriesBefore],[original.stateDiff,original.entryDiff])
    }
  }
  const files=table(new URL('../spec/reproduction/sim-118-changes.tsv',import.meta.url))
  const loads=rows('attachments-loads')
  assert.equal(loads.length,12)
  assert.deepEqual(new Set(loads.map(r=>r.id)),new Set(index.keys()))
  assert(loads.every(r=>r.reads==='1'))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})

test('T598 distinguishes exercised controls from the remaining roster gaps',()=>{
  const exercises=rows('exercises')
  assert.equal(exercises.length,127)
  assert(exercises.every(r=>r.state==='matched' && +r.rows>0))
  assert.equal(sum(exercises,'rows'),5898)
  assert.deepEqual(report.operations.counts,{matched:2373,different:0,blocked:100,untested:3660})
  const actors=rows('operations')
  assert.equal(new Set(actors.map(r=>r.id)).size,675)
  for(const [key,n] of Object.entries(report.operations.counts)) {
    const uses=actors.flatMap(r=>r[key]==='-'?[]:r[key].split(',').map(k=>r.id+'/'+k))
    assert.equal(uses.length,n)
    assert.equal(new Set(uses).size,n)
  }
  assert.deepEqual(report.structural,{groups:251,paths:298,t246Groups:0,t246Models:0})
  assert.equal(report.actions.observedNonExactPaths,112)
  assert.equal(report.exercisedIds,605)
})

test('T598 preserves the fault quarantine and the independent transport screen',()=>{
  checkRiderFault(ledger)
  ledger.checkTransport()
})


test('Six verdicts vary after shutdown while their live comparisons stay exact',()=>{
  assert.deepEqual(report.delta.strict,{matched:20,recovered:3,regressed:3,different:1848})
  const changes=rows('changes').filter(r=>r.strict==='regressed'||r.strict==='recovered')
  const cases=new Map(rows('recordings').map(r=>[r.id,r]))
  const samples=rows('tail-repeat')
  const expected=new Map([
    ['crash405-uaa0310-3-p',[2,8,2,8]],
    ['fire-one-uel0106-486ff87ecd11-a',[1,11,0,0]],
    ['fire-air-390-5-a',[0,0,0,0]],
    ['water395-395-4-ues0202-p',[5,10,5,10]],
    ['fire-coast-west-xsb2205-a',[0,0,0,0]],
    ['cargo-422-ual0111-2-a',[0,0,2,8]]
  ])
  assert.equal(samples.length,24)
  assert.deepEqual(new Set(changes.map(r=>r.case)),new Set(expected.keys()))
  const tail=rows('tails')
  assert.equal(tail.length,6)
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
      assert.equal(pair[1].strict, pair[1].views===pair[1].referenceViews && pair[1].entries===pair[1].referenceEntries ? '1' : '0')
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
