import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { table } from '../tools/differential/tables.mjs'

const {report,rows,checkTrials,checkTransport}=differentialLedger('T466',102)
const other=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const manifest=n=>JSON.parse(readFileSync(new URL('../spec/forms/sim-'+n+'/edition.json',import.meta.url))).manifest_sha256

test('Sim-102 matches the 69 distinct ordinary transport recordings and 20 observer runs',checkTransport)

test('Sim-102 restores the S28 state stream and all eight timed outcomes',()=>{
  const [before,after]=rows('S28')
  assert.equal(before.manifestSHA256,manifest(101))
  assert.equal(after.manifestSHA256,manifest(102))
  assert.equal(before.recordingSHA256,after.recordingSHA256)
  assert.deepEqual([before,after].map(r=>
    [r.firstState,+r.stateDiff,+r.stateMissing,r.firstCheck,+r.checkDiff,+r.checkMissing,+r.matchedBeatResult]),[
    ['23958',6824,502,'8150',137,10,4],['-',0,0,'-',0,0,8]
  ])
  assert.deepEqual([+after.states,+after.checks,+after.end,+after.readerStreamMatch,after.status],
    [31284,626,31283,1,'exact'])
})

test('The two S52 interventions recover disjoint intervals without losing any earlier matches',()=>{
  const installed=rows('S52')
  assert.deepEqual(installed.map(r=>r.manifestSHA256),[manifest(101),manifest(102)])
  const observed=[...other('T462/replay'),...installed,...other('T467/replay')]
  assert.equal(new Set(observed.map(r=>r.recordingSHA256)).size,1)
  assert.deepEqual(observed.map(r=>[r.firstState,+r.stateDiff,r.firstCheck,+r.checkDiff]),[
    ['15039',19,'15050',1],['21502',4,'-',0],
    ['15039',19,'15050',1],['21502',4,'-',0],
    ['21502',4,'-',0],['-',0,'-',0]
  ])
  assert.equal(observed[4].stateSHA256,observed[3].stateSHA256)
  assert.equal(observed[4].checksSHA256,observed[3].checksSHA256)
  assert.equal(observed.at(-1).status,'exact')
  assert.equal(+observed.at(-1).readerStreamMatch,1)
  assert.deepEqual(observed.map(r=>r.positiveReads),['-','3','-','-','-','2'])
  for(const r of observed){
    assert.deepEqual([+r.states,+r.stateMissing,+r.checks,+r.checkMissing,+r.matchedBeatResult,+r.sameEvents],
      [34460,0,690,0,8,1])
    assert.deepEqual([+r.stateRows,+r.referenceRows,+r.storedReports,+r.verifiedReports],[34462,34462,690,690-Number(r.checkDiff)])
  }
  for(const [name,expected]of [['T462',[[15039,15053,15,1]]],['T467',[[21502,21503,2,0],[28088,28089,2,0]]]]){
    const intervals=other(name+'/intervals')
    const pairs=Map.groupBy(intervals,r=>r.trial)
    assert.deepEqual([...pairs.keys()],name==='T462'?
      ['sim-100','sim-101','sight462all-sim-100']:['sim-102','sight467all-sim-102'])
    for(const part of pairs.values()){
      let n=0,checks=0
      for(const r of part){
        assert.equal(+r.start,n)
        assert.equal(+r.states,+r.last-n+1)
        assert.equal(+r.lostStates + +r.lostChecks,0)
        n+=+r.states
        checks+=+r.checks
      }
      assert.deepEqual([n,checks],[34460,690])
    }
    assert.deepEqual(intervals.filter(r=>+r.recoveredStates||+r.recoveredChecks)
      .map(r=>[+r.start,+r.last,+r.recoveredStates,+r.recoveredChecks]),expected)
  }
})

test('Sim-102 recovers four live cases and two ordered comparisons, retaining all earlier inputs',()=>{
  const cases=checkTrials('T461')
  assert.equal(cases.length,1358)
  assert(cases.every(r=>+r.live===1 && +r.ordered===1))
  assert.equal(report.comparison.nativeMismatches,0)
  assert.equal(report.comparison.missingReports,6)
  assert.deepEqual(report.delta.live,{matched:1354,recovered:4,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1356,recovered:2,regressed:0,different:0})
  const changes=rows('changes').filter(r=>r.live==='recovered')
  assert.deepEqual(changes.map(r=>[r.case,+r.priorLiveTick,+r.priorStatesUnequal]),[
    ['plume-460-a',83,108],['plume-460-p',83,108],
    ['turn463-a',11,3],['turn463-p',11,3]
  ])
  assert.deepEqual(rows('first').map(r=>[r.side,r.case,+r.tick,r.field,+r.slot,+r.eventsUnequal]),[
    ['prior','plume-460-p',66,'x',0,573],
    ['prior','turn463-p',8,'z',17,17]
  ])
  const total=rows('comparison').at(-1)
  assert.deepEqual([+total.states,+total.checks,+total.entries],[631298,13892,8221230])
  assert.deepEqual(rows('attempts').map(r=>[r.id,+r.markers,+r.missingMarkers,+r.end,+r.mismatches]),
    [['dock-410-uab5202-uea0102-p',4446,11,0,0]])
})

test('Sim-102 preserves the incomplete operation counts and three strict regressions beyond the cap',()=>{
  assert.equal(report.exercisedIds,408)
  assert.deepEqual(report.operations.counts,{matched:1738,different:0,blocked:100,untested:4295})
  assert.deepEqual([report.structural.paths,report.structural.groups],[628,434])
  assert.deepEqual(report.delta.strict,{matched:15,recovered:17,regressed:3,different:1323})
  const tails=rows('tails')
  assert.equal(new Set(tails.map(r=>r.case)).size,3)
  assert.equal(tails.length,6)
  assert(tails.every(r=>+r.firstTick>+r.cap && r.firstField==='presence' &&
    ['views','entries'].includes(r.stream)))
})
