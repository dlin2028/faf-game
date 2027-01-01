import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'

const ledger=differentialLedger('T621',121)
const {report,rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)

test('T621 compares every admitted recording, including T614, through the live endpoint',()=>{
  const cases=ledger.checkTrials('T614')
  const c=report.comparison
  assert.deepEqual([cases.length,new Set(cases.map(r=>r.batch)).size,sum(cases,'markers')],
    [1924,248,6830164])
  assert.deepEqual([c.paired,c.matchedLive,c.matchedEvents,c.nativeMismatches,c.missingReports],
    [962,1924,1924,0,11])
  assert(cases.every(r=>r.live==='1'&&r.ordered==='1'&&+r.cap+1===+r.states))
  assert.deepEqual(report.delta.live,{matched:1924,recovered:0,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1921,recovered:3,regressed:0,different:0})
  assert.deepEqual(Object.values(c.metrics).map(({live,differentRows,differentTicks,tailDifferences})=>
    [live,differentRows,differentTicks,tailDifferences]),[
    [932310,0,0,0],[20406,0,0,0],[932310,0,0,13215],[12193554,0,0,106987]
  ])
})

test('T621 recovers three ordered event comparisons across six recordings',()=>{
  const added=rows('recordings').filter(r=>r.set!=='T614')
  const runs=rows('attachments'),index=new Map(added.map(r=>[r.id,r]))
  assert.equal(index.size,6)
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(added,k)),
    [1108,26,26,100326,25908])
  assert.deepEqual(new Set(runs.map(r=>r.id)),new Set(index.keys()))
  const changes=rows('changes')
  assert(changes.every(r=>r.live==='matched'&&+r.priorStatesUnequal===0&&+r.currentStatesUnequal===0))
  const first=rows('first')
  assert.equal(first.length,3)
  assert.deepEqual(first.map(r=>r.case),changes.filter(r=>r.ordered==='recovered').map(r=>r.case))
  assert(first.every(r=>r.side==='prior'&&r.eventsUnequal===runs.find(t=>t.id===r.case).earlier))
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','markers','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(runs,k)),[1588,0,0,0,25908,0,0,17,724])
  const source=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
  for(const set of ['T617','T618','T620']){
    const refs=source(set+'/reference')
    const base=source(set+'/arms').filter(t=>t.arm==='stable')
    assert.equal(refs.length,base.length)
    assert.deepEqual(new Set(refs.map(r=>r.id)),new Set(added.filter(r=>r.set===set).map(r=>r.id)))
    for(const r of refs){
      const item=index.get(r.id),previous=base.find(v=>v.id===r.id),run=runs.find(t=>t.id===r.id)
      assert.deepEqual([item.scriptSHA256,item.replaySHA256,item.markers],
        [r.scriptSHA256,r.replaySHA256,run.markers])
      assert.equal(run.sha256,r.eventsSHA256)
      assert.equal(run.earlier,previous.unequal)
      if(run.earlier==='0')continue
      const event=first.find(t=>t.case===r.id)
      assert.deepEqual([event.tick,event.row,event.field],[previous.tick,previous.row,previous.field])
    }
  }
  const files=table(new URL('../spec/reproduction/sim-121-changes.tsv',import.meta.url))
  const loads=rows('attachments-loads')
  assert.equal(loads.length,22)
  assert.equal(new Set(loads.map(r=>r.id)).size,6)
  assert(loads.every(r=>index.has(r.id)&&['1','3'].includes(r.reads)))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})

test('T621 distinguishes exercised controls from the remaining roster gaps',()=>{
  const exercises=rows('exercises')
  assert.equal(exercises.length,53)
  assert(exercises.every(r=>r.state==='matched'&&+r.rows>0))
  assert.equal(sum(exercises,'rows'),5998)
  assert.deepEqual(report.operations.counts,{matched:2417,different:0,blocked:100,untested:3616})
  const actors=rows('operations')
  assert.equal(new Set(actors.map(r=>r.id)).size,675)
  for(const [key,n] of Object.entries(report.operations.counts)) {
    const uses=actors.flatMap(r=>r[key]==='-'?[]:r[key].split(',').map(k=>r.id+'/'+k))
    assert.equal(uses.length,n)
    assert.equal(new Set(uses).size,n)
  }
  assert.deepEqual(report.structural,{groups:215,paths:249,t246Groups:0,t246Models:0})
  assert.equal(report.actions.observedNonExactPaths,100)
  assert.equal(report.exercisedIds,610)
})

test('T621 preserves the fault quarantine and the independent transport screen',()=>{
  checkRiderFault(ledger)
  ledger.checkTransport()
})


test('Strict verdicts vary after shutdown while their live comparisons stay exact',()=>{
  assert.deepEqual(report.delta.strict,{matched:21,recovered:4,regressed:4,different:1895})
  const changes=rows('changes').filter(r=>r.strict==='regressed'||r.strict==='recovered')
  const cases=new Map(rows('recordings').map(r=>[r.id,r]))
  const samples=rows('tail-repeat')
  const expected=new Map([
    ['water-3840-ues0201-a',[0,0,9,18]],
    ['dock-410-uab5202-uea0102-a',[-2,-12,0,0]],
    ['dock-410-uel0401-uea0305-long-p',[3,30,3,30]],
    ['ferry-445-ura0107-p',[-1,-6,0,0]],
    ['fire-coast-east-urb2205-a',[0,0,1,10]],
    ['fire-coast-west-uab2205-p',[0,0,1,11]],
    ['plant-594-locks-p',[5,445,0,0]],
    ['land-620-p',[0,0,0,0]]
  ])
  assert.equal(samples.length,32)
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
        assert.deepEqual([t.live,t.events,t.native,t.modelsInChange],['1','0','0',({"land-620-a":"6","land-620-p":"6"}[id]??'0')])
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

test('T621 retains each strict verdict and all missing reports alongside the consumed stream evidence',()=>{
  const original=table(new URL('../spec/reference/fixtures/T621/recordings.tsv',import.meta.url))
  const strict=JSON.parse(readFileSync(new URL('../spec/reference/fixtures/T621/sim-121.json',import.meta.url))).comparison
  const records=rows('consumed')
  assert.equal(hash('sha256',readFileSync(new URL('../spec/reference/fixtures/T621/consumed.tsv',import.meta.url))),'763cbdd0595db0f4810e8d648890d8a23559c0651afb5f59c08844f7b98aa63c')
  assert.equal(records.length,1924)
  const byId=new Map(original.map(t=>[t.id,t]))
  const counts={strict:0,suffix:0,missing:0}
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
    if(+r.missing){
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
  assert.deepEqual(counts,{strict:25,suffix:1889,missing:10})
  assert.equal(longer,5)
  assert.deepEqual(totals,[958183,20520,958183,12447748])
  assert.equal(counts.strict,strict.strict)
  assert.deepEqual(extra,[strict.metrics.views.tailDifferences,strict.metrics.entries.tailDifferences])
})
