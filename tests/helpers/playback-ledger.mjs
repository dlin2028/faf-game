import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

export function verifyPlayback(ledger,previous,expected){
  const {rows,report}=ledger
  const strict=report.comparison
  const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
  const label=expected.set
  const markers=expected.markerDifferences??{}
  const mismatches=Object.keys(markers)

  test(label+' covers every admitted pair with the same recordings and no live regressions',()=>{
    const cases=ledger.checkTrials(previous)
    assert.deepEqual([cases.length,new Set(cases.map(r=>r.batch)).size,sum(cases,'markers')],expected.scope)
    assert.deepEqual([strict.paired,strict.matchedLive,strict.matchedEvents,strict.nativeMismatches,strict.missingReports],
      [cases.length/2,cases.length,cases.length-mismatches.length,0,expected.missingReports ?? 11])
    assert(cases.every(r=>r.live==='1'&&r.ordered===(markers[r.id]?'0':'1')&&+r.cap+1===+r.states))
    assert.deepEqual(cases.filter(r=>r.ordered==='0').map(r=>r.id).sort(),mismatches.toSorted())
    for(const id of mismatches){
      assert(Number.isSafeInteger(markers[id])&&markers[id]>0)
      const events=rows('first').filter(r=>r.case===id)
      const prior=events.find(r=>r.side==='prior')
      const current=events.find(r=>r.side==='current')
      assert.equal(events.length,2)
      assert.equal(+prior.eventsUnequal,markers[id])
      assert.deepEqual(current,{...prior,side:'current'})
    }
    for(const [i,kind]of ['live','ordered'].entries()){
      const recovered=expected.recovered[i]
      const different=kind==='ordered'?mismatches.length:0
      assert.deepEqual(report.delta[kind],{matched:cases.length-recovered-different,recovered,regressed:0,different})
    }
    assert.deepEqual(Object.values(strict.metrics).map(({live,differentRows,differentTicks,tailDifferences})=>
      [live,differentRows,differentTicks,tailDifferences]),expected.metrics)
    ledger.checkTransport()
  })

  test(label+' distinguishes exercised controls from remaining roster gaps',()=>{
    const exercises=rows('exercises')
    assert(exercises.every(r=>r.state==='matched'&&+r.rows>0))
    assert.deepEqual([exercises.length,sum(exercises,'rows')],expected.exercises)
    assert.deepEqual(report.operations.counts,expected.operations)
    const actors=rows('operations')
    assert.equal(new Set(actors.map(r=>r.id)).size,675)
    for(const [key,n] of Object.entries(report.operations.counts)){
      const uses=actors.flatMap(r=>r[key]==='-'?[]:r[key].split(',').map(k=>r.id+'/'+k))
      assert.equal(uses.length,n)
      assert.equal(new Set(uses).size,n)
    }
    assert.deepEqual(report.structural,expected.structural)
    assert.equal(report.actions.observedNonExactPaths,expected.actions)
    assert.equal(report.exercisedIds,expected.actors)
  })

  test(label+' repeats both arms of every changed strict verdict',()=>{
    assert.deepEqual(report.delta.strict,expected.strictDelta)
    const changes=rows('changes').filter(r=>['regressed','recovered'].includes(r.strict))
    const cases=new Map(rows('recordings').map(r=>[r.id,r]))
    const samples=rows('tail-repeat')
    const deltas=expected.deltas
    const paired=new Set(changes.flatMap(r=>['a','p'].map(c=>r.case.slice(0,-1)+c)))
    assert.deepEqual(new Set(samples.map(r=>r.case)),paired)
    assert.equal(samples.length,paired.size*2)
    assert.deepEqual(new Set(changes.map(r=>r.case)),new Set(Object.keys(deltas)))
    const tail=rows('tails')
    const losses=changes.filter(t=>t.strict==='regressed')
    assert.equal(tail.length,losses.length*2)
    for(const id of paired){
      const run=cases.get(id),pair=samples.filter(r=>r.case===id)
      assert.deepEqual(pair.map(t=>t.run),['base','repeat'])
      for(const t of pair){
        for(const k of ['scriptSHA256','replaySHA256','cap'])assert.equal(t[k],run[k])
        assert.deepEqual([t.live,t.events,t.native,+t.modelsInChange],['1',String(markers[id]??0),'0',expected.loaded[id]??0])
        const same=t.views===t.referenceViews&&t.entries===t.referenceEntries
        assert.equal(+t.strict,+(same&&!markers[id]&&run.checks===run.stored))
      }
      assert.equal(pair[0].strict,run.strict)
      const change=changes.find(t=>t.case===id)
      if(!change)continue
      assert.equal(change.strict,run.strict==='1'?'recovered':'regressed')
      const delta=pair.flatMap(t=>[t.views-t.referenceViews,t.entries-t.referenceEntries])
      assert.deepEqual(delta,deltas[id])
      if(change.strict==='recovered')continue
      for(const [i,stream] of ['views','entries'].entries()){
        const row=tail.find(t=>t.case===id&&t.stream===stream)
        assert.equal(+row.cap,+run.cap)
        assert(+row.firstTick>+row.cap)
        assert.equal(+row.differentRows,Math.abs(delta[i]))
      }
    }
  })

  test(label+' preserves missing reports and separate verdicts through the consumed endpoint',()=>{
    const original=rows('recordings')
    const url=new URL('../../spec/reference/fixtures/'+label+'/consumed.tsv',import.meta.url)
    assert.equal(hash('sha256',readFileSync(url)),expected.consumedSHA256)
    const records=rows('consumed')
    assert.equal(records.length,original.length)
    const byId=new Map(original.map(t=>[t.id,t]))
    const counts={strict:0,suffix:0,missing:0}
    if(mismatches.length)counts.markers=0
    let longer=0
    const fields=['states','checks','views','entries']
    const totals=[0,0,0,0],extra=[0,0]
    for(const r of records){
      const t=byId.get(r.case)
      assert(t,r.case)
      byId.delete(r.case)
      assert.equal(r.replay,t.replaySHA256)
      assert.equal(r.strict,t.strict)
      assert.equal(+r.final,+r.advances+2)
      assert.equal(+r.states,+r.final+1)
      assert.equal(+r.views,+r.states)
      assert.equal(+r.checks,Math.floor(+r.final/50)+1)
      for(const [i,k]of fields.entries()){
        totals[i]+=+r[k]
        assert(+r[k]>=+(k==='views'?t.states:t[k]))
      }
      for(const k of ['manifest','stateSHA256','checkSHA256','viewSHA256','entrySHA256'])
        assert.match(r[k],/^[a-f0-9]{64}$/)
      assert.deepEqual([r.unknown,r.extraFaults,r.unresolved],['0','0','2'])
      assert.equal(+r.missing,+t.checks- +t.stored)
      for(const side of ['source','observed']){
        assert.equal(+r[side+'Lead'],10)
        assert(+r[side+'Views']>=0 && +r[side+'Views']<=10)
      }
      const views=+r.observedViews- +r.sourceViews
      const entries=+r.observedEntries- +r.sourceEntries
      extra[0]+=Math.abs(views)
      extra[1]+=Math.abs(entries)
      if(markers[r.case]){
        counts.markers++
        assert.deepEqual([+r.missing,r.strict,r.suffix],[0,'0','0'])
        assert.equal(r.reasons,views===0?'no view suffix|markers':'markers')
      }else if(+r.missing){
        counts.missing++
        assert.equal(r.reasons,views===0?'no view suffix|missing reports':'missing reports')
        assert.equal(r.strict+r.suffix,'00')
      }else if(r.strict==='1'){
        counts.strict++
        assert.deepEqual([views,entries,r.reasons,r.suffix],[0,0,'no view suffix','0'])
      }else{
        counts.suffix++
        assert.deepEqual([r.reasons,r.suffix],['-','1'])
        assert.notEqual(views,0)
        assert(views*entries>=0)
        if(views<0)longer++
      }
    }
    assert.equal(byId.size,0)
    assert.deepEqual(counts,expected.verdicts)
    assert.equal(longer,expected.longer)
    assert.deepEqual(totals,expected.throughPlayback)
    assert.equal(counts.strict,strict.strict)
    assert.deepEqual(extra,[strict.metrics.views.tailDifferences,strict.metrics.entries.tailDifferences])
  })
}
