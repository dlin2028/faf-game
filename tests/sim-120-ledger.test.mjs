import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'

const ledger=differentialLedger('T614',120)
const {report,rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)

test('T614 compares every admitted recording, including T606, through the live endpoint',()=>{
  const cases=ledger.checkTrials('T606')
  const c=report.comparison
  assert.deepEqual([cases.length,new Set(cases.map(r=>r.batch)).size,sum(cases,'markers')],
    [1918,245,6804256])
  assert.deepEqual([c.paired,c.matchedLive,c.matchedEvents,c.nativeMismatches,c.missingReports],
    [959,1918,1918,0,11])
  assert(cases.every(r=>r.live==='1'&&r.ordered==='1'&&+r.cap+1===+r.states))
  assert.deepEqual(report.delta.live,{matched:1918,recovered:0,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1912,recovered:6,regressed:0,different:0})
  assert.deepEqual(Object.values(c.metrics).map(({live,differentRows,differentTicks,tailDifferences})=>
    [live,differentRows,differentTicks,tailDifferences]),[
    [931202,0,0,0],[20380,0,0,0],[931202,0,0,13195],[12093228,0,0,105936]
  ])
})

test('T614 recovers six ordered event comparisons across takeoff, effects and boarding',()=>{
  const added=rows('recordings').filter(r=>r.set!=='T606')
  const runs=rows('attachments'), index=new Map(added.map(r=>[r.id,r]))
  assert.equal(index.size,14)
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(added,k)),
    [4534,100,100,84554,49900])
  assert.deepEqual(new Set(runs.map(r=>r.id)),new Set(index.keys()))
  const changes=rows('changes')
  assert(changes.every(r=>r.live==='matched'&&+r.priorStatesUnequal===0&&+r.currentStatesUnequal===0))
  const first=rows('first')
  assert.equal(first.length,6)
  assert.deepEqual(first.map(r=>r.case),changes.filter(r=>r.ordered==='recovered').map(r=>r.case))
  assert(first.every(r=>r.side==='prior'&&r.eventsUnequal===runs.find(t=>t.id===r.case).earlier))
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','markers','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(runs,k)),[10000,0,0,0,49900,0,0,98,1908])
  const source=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
  for(const set of ['T607','T609','T610','T611','T612']){
    const refs=source(set+(set==='T607'?'/identities':'/reference'))
    if(set==='T612')refs.push(...source('T612/approach-reference'))
    const base=source(set+(set==='T609'?'/installed':'/arms')).filter(t=>(t.profile??t.arm??'base')==='base')
    assert.equal(refs.length,base.length)
    assert.deepEqual(new Set(refs.map(r=>r.id)),new Set(added.filter(r=>r.set===set).map(r=>r.id)))
    for(const r of refs){
      const item=index.get(r.id),previous=base.find(v=>v.id===r.id),run=runs.find(t=>t.id===r.id)
      assert.deepEqual([item.scriptSHA256,item.replaySHA256,item.markers],
        [r.scriptSHA256,r.replaySHA256,run.markers])
      assert.equal(run.sha256,r.refEventsSHA256??r.eventsSHA256)
      assert.equal(run.earlier,previous.markerDiff??previous.unequal??'0')
      if(run.earlier==='0')continue
      const event=first.find(t=>t.case===r.id)
      assert.deepEqual([event.tick,event.stage,event.field],[previous.firstMarker??previous.tick,previous.stage,previous.field])
    }
  }
  const files=table(new URL('../spec/reproduction/sim-120-changes.tsv',import.meta.url))
  const loads=rows('attachments-loads')
  assert.equal(loads.length,26)
  assert.equal(new Set(loads.map(r=>r.id)).size,12)
  assert(loads.every(r=>index.has(r.id)&&['1','2'].includes(r.reads)))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})

test('T614 distinguishes exercised controls from the remaining roster gaps',()=>{
  const exercises=rows('exercises')
  assert.equal(exercises.length,233)
  const seen=exercises.filter(r=>r.state==='matched')
  assert.equal(seen.length,229)
  assert(seen.every(r=>+r.rows>0))
  assert.equal(sum(seen,'rows'),19636)
  const missing=exercises.filter(r=>r.state==='unobserved')
  assert(missing.every(r=>r.rows==='-'))
  assert.deepEqual(missing.map(r=>r.unit+'/'+r.stage),
    Array(4).fill('ual0303/detach'))

  assert.deepEqual(report.operations.counts,{matched:2415,different:0,blocked:100,untested:3618})
  const actors=rows('operations')
  assert.equal(new Set(actors.map(r=>r.id)).size,675)
  for(const [key,n] of Object.entries(report.operations.counts)) {
    const uses=actors.flatMap(r=>r[key]==='-'?[]:r[key].split(',').map(k=>r.id+'/'+k))
    assert.equal(uses.length,n)
    assert.equal(new Set(uses).size,n)
  }
  assert.deepEqual(report.structural,{groups:244,paths:282,t246Groups:0,t246Models:0})
  assert.equal(report.actions.observedNonExactPaths,103)
  assert.equal(report.exercisedIds,610)
})

test('T614 preserves the fault quarantine and the independent transport screen',()=>{
  checkRiderFault(ledger)
  ledger.checkTransport()
})


test('Strict verdicts vary after shutdown while their live comparisons stay exact',()=>{
  assert.deepEqual(report.delta.strict,{matched:22,recovered:2,regressed:1,different:1893})
  const changes=rows('changes').filter(r=>r.strict==='regressed'||r.strict==='recovered')
  const cases=new Map(rows('recordings').map(r=>[r.id,r]))
  const samples=rows('tail-repeat')
  const expected=new Map([
    ['dock-410-uel0401-uea0305-long-p',[0,0,3,30]],
    ['personal-494-uel0001-retry-a',[1,10,1,10]],
    ['plant-594-locks-p',[0,0,0,0]]
  ])
  assert.equal(samples.length,12)
  assert.deepEqual(new Set(changes.map(r=>r.case)),new Set(expected.keys()))
  const tail=rows('tails')
  assert.equal(tail.length,2)
  for(const change of changes){
    const delta=expected.get(change.case)
    assert.equal(change.strict,delta[0]===0?'recovered':'regressed')
    for(const arm of ['a','p']){
      const id=change.case.slice(0,-1)+arm
      const run=cases.get(id), pair=samples.filter(t=>t.case===id)
      assert.deepEqual(pair.map(t=>t.run),['base','repeat'])
      for(const t of pair){
        for(const k of ['scriptSHA256','replaySHA256','cap'])assert.equal(t[k],run[k])
        assert.deepEqual([t.live,t.events,t.native,t.modelsInChange],['1','0','0',({"plant-594-locks-a":"2","plant-594-locks-p":"2"}[id]??'0')])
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
