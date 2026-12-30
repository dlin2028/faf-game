import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { table } from '../tools/differential/tables.mjs'

const {report,rows,checkTrials,checkTransport}=differentialLedger('T477',103)
const other=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const manifest=n=>JSON.parse(readFileSync(new URL('../spec/forms/sim-'+n+'/edition.json',import.meta.url))).manifest_sha256

test('Sim-103 preserves all 69 distinct transports and 20 instrumented controls',checkTransport)

test('S52 reproduces the isolated satellite result and S28 keeps all eight outcomes',()=>{
  for(const [id,states,checks] of [['S52',34460,690],['S28',31284,626]]){
    const [before,after]=rows(id)
    const prior=other('T466/'+id).at(-1)
    const target=id==='S52'?other('T467/replay').at(-1):prior
    assert.deepEqual([before.manifestSHA256,after.manifestSHA256],[manifest(102),manifest(103)])
    for(const r of [prior,before,after,target])assert.equal(r.recordingSHA256,prior.recordingSHA256)
    for(const k of ['stateSHA256','checksSHA256','syncSHA256']){
      assert.equal(before[k],prior[k],id+' '+k)
      assert.equal(after[k],target[k],id+' '+k)
    }
    assert.deepEqual([before.firstState,+before.stateDiff],id==='S52'?['21502',4]:['-',0])
    assert.deepEqual([after.firstState,+after.stateDiff,+after.checkDiff,+after.stateMissing,+after.checkMissing],
      ['-',0,0,0,0])
    assert.deepEqual([+after.states,+after.stateRows,+after.checks,+after.verifiedReports,+after.end],
      [states,states+2,checks,checks,states-1])
    assert.deepEqual([+after.matchedBeatResult,+after.sameEvents,+after.readerStreamMatch,after.status],[8,1,1,'exact'])
  }
})

test('Sim-103 recovers ten live comparisons and keeps first attempts out of the recovery count',()=>{
  const cases=checkTrials('T466'),all=rows('comparison').at(-1)
  assert.equal(cases.length,1418)
  assert(cases.every(r=>+r.live===1 && +r.ordered===1))
  assert.deepEqual([+all.withPrior,+all.new,+all.states,+all.checks,+all.entries,+all.missingReports],
    [1410,8,645438,14192,8475376,6])
  assert.equal(report.comparison.nativeMismatches,0)
  assert.deepEqual(report.delta.live,{matched:1400,recovered:10,regressed:0,different:0,new:8})
  assert.deepEqual(report.delta.ordered,{matched:1384,recovered:26,regressed:0,different:0,new:8})
  const recovered=rows('changes').filter(r=>r.live==='recovered')
  assert.deepEqual(recovered.map(r=>+r.priorLiveTick).sort((a,b)=>a-b),[5,5,5,5,13,13,91,91,91,91])
  for(const k of ['priorStatesUnequal','priorChecksUnequal'])
    assert.equal(recovered.reduce((n,r)=>n+Number(r[k]),0),+all[k])
  assert.deepEqual([+all.priorStatesUnequal,+all.priorChecksUnequal,+all.priorEntriesUnequal],[638,12,3046])
  const first=rows('first')
  assert.equal(first.length,26)
  assert(first.every(r=>r.side==='prior'))
  const launch=first.find(r=>r.case==='unfold465-p')
  assert.deepEqual([+launch.tick,launch.id,+launch.slot,launch.field],[13,'xea0306',94,'y'])
})

test('The six incomplete attempts have identical prefixes and require complete reruns',()=>{
  const cases=new Map(rows('recordings').map(r=>[r.id,r]))
  const attempts=rows('attempts')
  assert.equal(new Set(attempts.map(r=>r.id)).size,6)
  assert.deepEqual(attempts.map(r=>+r.missingMarkers),[9,9,9,4,1,1])
  for(const r of attempts){
    const result=cases.get(r.id)
    assert.equal(+r.end + +r.nativeMismatches + +r.prefixDifferences,0)
    assert.equal(+r.markers + +r.missingMarkers,+result.markers)
    assert.equal(+r.views,+result.states)
    for(const k of ['batch','cap','states','checks','entries'])assert.equal(r[k],result[k])
  }
})

test('All eighteen strict losses begin after the cap in the view and entry streams',()=>{
  assert.deepEqual(report.delta.strict,{matched:15,recovered:13,regressed:18,different:1364,new:8})
  assert.equal(report.comparison.strict,29)
  const losses=rows('changes').filter(r=>r.strict==='regressed')
  const tails=Map.groupBy(rows('tails'),r=>r.case)
  assert.equal(tails.size,18)
  assert.deepEqual(new Set(losses.map(r=>r.case)),new Set(tails.keys()))
  for(const pair of tails.values()){
    assert.deepEqual(pair.map(r=>r.stream).sort(),['entries','views'])
    assert(pair.every(r=>+r.firstTick>+r.cap && r.firstField==='presence'))
  }
})

test('The operation counts preserve blocked and untested cases on the full roster',()=>{
  const operations=rows('operations')
  assert.equal(new Set(operations.map(r=>r.id)).size,675)
  assert.equal(report.exercisedIds,577)
  const counts={matched:0,different:0,blocked:0,untested:0}
  for(const r of operations){
    const used=new Set()
    for(const k of Object.keys(counts)){
      if(r[k]==='-')continue
      for(const operation of r[k].split(',')){
        assert(!used.has(operation),r.id+' '+operation)
        used.add(operation)
        counts[k]++
      }
    }
  }
  assert.deepEqual(counts,{matched:2097,different:0,blocked:100,untested:3936})
  assert.deepEqual(counts,report.operations.counts)
  assert.deepEqual([report.structural.paths,report.structural.groups],[487,381])
})
