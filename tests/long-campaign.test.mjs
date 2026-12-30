import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { table } from './helpers/weapon-models.mjs'

const sum=(rows,key)=>rows.reduce((s,r)=>s+Number(r[key]),0)
const count=(rows,key,value)=>rows.filter(r=>r[key]===value).length
const all=table('T487/long-103')
const completed=all.filter(r=>r.status!=='capped-prefix')

test('T487 compares the same historical inputs and retains the EOF boundary',()=>{
  const old=table('T246/reference'),rows=table('T246/sim-103')
  assert.equal(rows.length,54)
  for(const r of rows){
    const ref=old.find(t=>t.case===r.case)
    assert.equal(r.historicalMismatches,ref.referenceHistoricalMismatches)
    assert.equal(r.end,ref.referenceEnd)
    assert.equal(r.sameEvents,'1')
    for(const k of ['statesDifferent','checksDifferent','tailStatesDifferent','tailChecksDifferent'])
      assert.equal(r[k],'0')
    if(r.status==='aligned-end')assert.equal(r.results,r.sameBeatAndResult)
    else assert.deepEqual([r.status,r.end,r.results],['aligned-eof','-','0'])
  }
  assert.equal(count(rows,'status','aligned-end'),25)
  assert.deepEqual(['comparedStates','comparedChecks','results','historicalMismatches']
    .map(k=>sum(rows,k)),[566688,11360,117,11246])
  for(const [phase,states,checks,strict] of [['T288',606376,12150,46],['T289',659136,13210,47]]){
    const latest=table(phase+'/sim-103')
    assert.deepEqual(latest,table(phase+'/sim-100'))
    assert.equal(latest.length,54)
    assert(latest.every(r=>r.liveMatch==='1' && r.readerMatch==='1' && r.sameEvents==='1' &&
      r.matchedBeatResult===r.referenceResults && r.end===r.referenceEnd))
    assert.deepEqual(['states','checks','matchedBeatResult','strictSource'].map(k=>sum(latest,k)),
      [states,checks,277,strict])
  }
})

test('Long stock replays recover S24, S28 and S52 on the same recordings and timed results',()=>{
  assert.equal(all.length,56)
  assert.equal(completed.length,54)
  assert.equal(new Set(completed.map(r=>r.case)).size,54)
  const recovered=[]
  for(const [phase,items] of Map.groupBy(all,r=>r.phase)){
    const prior=table(phase+'/sim-98'),timed=table(phase+'/sim-98-timed')
    assert.equal(prior.length,items.length)
    for(const r of items){
      const old=prior.find(row=>row.case===r.case)
      for(const k of ['field','recordingSHA256','states','checks','referenceEnd','referenceResults','storedReports'])
        assert.equal(r[k],old[k],r.case+' '+k)
      if(old.status==='live-difference')recovered.push([r.case,+old.firstState,+old.firstCheck])
      for(const k of ['stateDiff','checkDiff','stateMissing','checkMissing','desyncs'])assert.equal(r[k],'0')
      assert.equal(r.readerStatesEqual,'1')
      assert.equal(r.readerChecksEqual,'1')
      assert.equal(r.firstReportDifference,'-')
      assert.equal(r.scriptFaults,r.referenceFaults)
      assert.equal(r.warnings,r.readerWarnings)
      const results=timed.filter(t=>t.case===r.case && t.referenceBeat!=='-')
      assert.equal(results.length,+r.equalEventRows)
      const events=results.map(t=>[t.case,t.index,t.referenceBeat,t.referenceArmy,t.referenceResult]
        .join('\t')+'\n').join('')
      assert.equal(hash('sha256',events),r.timedMatchSHA256)
      if(r.status==='capped-prefix'){
        assert(phase==='T411' && ['S39','S51'].includes(r.case))
        assert.equal(r.end,'-')
        assert.equal(r.states,'28001')
        continue
      }
      assert.equal(r.liveMatch,'1')
      assert.equal(r.readerMatch,'1')
      assert.equal(r.end,r.referenceEnd)
      assert.equal(r.matchedBeatResult,r.referenceResults)
      assert.equal(r.equalEventRows,r.referenceResults)
      assert.equal(+r.checks- +r.verifiedReports,Number(r.missingReports!=='-'))
      assert.equal(+r.storedReports- +r.verifiedReports,Number(r.extraReports!=='-'))
      assert.equal(r.status,r.extraReports==='-'&&r.missingReports==='-'?'exact':'report-count-only')
    }
  }
  assert.deepEqual(recovered,[['S24',15022,15150],['S28',23958,8150],['S52',15039,15050]])
  assert.equal(count(completed,'status','exact'),42)
  assert.deepEqual(['states','checks','equalEventRows','storedReports','verifiedReports','scriptFaults']
    .map(k=>sum(completed,k)),[1115268,22332,277,22324,22322,3666])
})
