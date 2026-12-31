import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'

const ledger=differentialLedger('T606',119)
const {report,rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)

test('T606 compares every admitted recording, including T598, through the live endpoint',()=>{
  const cases=ledger.checkTrials('T598')
  const c=report.comparison
  assert.deepEqual([cases.length,new Set(cases.map(r=>r.batch)).size,sum(cases,'markers')],
    [1904,239,6754356])
  assert.deepEqual([c.paired,c.matchedLive,c.matchedEvents,c.nativeMismatches,c.missingReports],
    [952,1904,1904,0,11])
  assert(cases.every(r=>r.live==='1'&&r.ordered==='1'&&+r.cap+1===+r.states))
  assert.deepEqual(report.delta.live,{matched:1902,recovered:2,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1900,recovered:4,regressed:0,different:0})
  assert.deepEqual(Object.values(c.metrics).map(({live,differentRows,differentTicks,tailDifferences})=>
    [live,differentRows,differentTicks,tailDifferences]),[
    [926668,0,0,0],[20280,0,0,0],[926668,0,0,13185],[12008674,0,0,106099]
  ])
})

test('T606 corrects the 11-scout loss and all four transport probes',()=>{
  const added=rows('recordings').filter(r=>r.set!=='T598')
  const runs=rows('attachments'), index=new Map(added.map(r=>[r.id,r]))
  assert.equal(index.size,30)
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(added,k)),
    [11950,264,264,265538,180241])
  assert.deepEqual(new Set(runs.map(r=>r.id)),new Set(index.keys()))
  const changes=rows('changes')
  assert.equal(changes.length,9)
  assert.deepEqual(changes.filter(r=>r.live==='recovered').map(r=>
    [r.case,+r.priorLiveTick,r.priorLiveStage,r.priorLiveField,+r.priorStatesUnequal,+r.currentStatesUnequal]),
    ['a','p'].map(arm=>['lift-604-ura0104-11-'+arm,179,'state','digest',239,0]))
  const first=rows('first')
  assert.deepEqual(first.map(r=>[r.case,+r.tick,r.stage,r.field,+r.eventsUnequal,+r.pointsUnequal]),[
    ['lift-604-ura0104-9-p',102,'carrierpoint','x',84,0],
    ['lift-604-ura0104-6-p',102,'carrierpoint','x',79,1],
    ['lift-604-ura0104-11-p',102,'carrierpoint','x',1630,8],
    ['lift-604-ura0104-0-p',102,'carrierpoint','x',80,0]
  ])
  assert.deepEqual(first.map(r=>r.case),changes.filter(r=>r.ordered==='recovered').map(r=>r.case))
  assert(first.every(r=>r.side==='prior' && r.eventsUnequal===runs.find(t=>t.id===r.case).earlier))
  assert.deepEqual(['earlier','statesBefore','entriesBefore','now','markers','statesAfter','checksAfter','viewsAfter','entriesAfter']
    .map(k=>sum(runs,k)),[1873,478,478,0,180241,0,0,230,4362])
  const source=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
  const identities=[...source('T604/identities'),...source('T605/reference')]
  const original=source('T604/arms').filter(t=>t.profile==='base')
  assert.equal(identities.length,30)
  assert.equal(original.length,8)
  for (const run of runs) {
    const item=index.get(run.id),record=identities.find(t=>t.id===run.id)
    assert.deepEqual([item.scriptSHA256,item.replaySHA256,item.markers],
      [record.scriptSHA256,record.replaySHA256,run.markers])
    assert.equal(run.sha256,record.refEventsSHA256??record.eventsSHA256)
    if(item.set==='T604'){
      const prior=original.find(t=>t.id===run.id)
      assert.deepEqual([run.earlier,run.statesBefore,run.entriesBefore],
        [prior.markerDiff,prior.stateDiff,prior.entriesDiff])
    } else {
      assert.equal(item.set,'T605')
      assert.deepEqual([run.earlier,run.statesBefore,run.entriesBefore],['0','0','0'])
    }
  }
  const files=table(new URL('../spec/reproduction/sim-119-changes.tsv',import.meta.url))
  const loads=rows('attachments-loads')
  assert.equal(loads.length,8)
  assert.deepEqual(new Set(loads.map(r=>r.id)),new Set(original.map(r=>r.id)))
  assert(loads.every(r=>r.reads==='2'))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(files.map(r=>r.path)))
})

test('T606 distinguishes exercised controls from the remaining roster gaps',()=>{
  const exercises=rows('exercises')
  assert.equal(exercises.length,405)
  const seen=exercises.filter(r=>r.state==='matched')
  assert.equal(seen.length,396)
  assert(seen.every(r=>+r.rows>0))
  assert.equal(sum(seen,'rows'),110605)
  const missing=exercises.filter(r=>r.state==='unobserved')
  assert(missing.every(r=>r.rows==='-'))
  assert.deepEqual(missing.map(r=>r.unit+'/'+r.stage),
    [...Array(8).fill('ual0303/detach'),'uel0301_engineer/work'])
  assert.deepEqual(report.operations.counts,{matched:2415,different:0,blocked:100,untested:3618})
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

test('T606 preserves the fault quarantine and the independent transport screen',()=>{
  checkRiderFault(ledger)
  ledger.checkTransport()
})


test('Four verdicts vary after shutdown while their live comparisons stay exact',()=>{
  assert.deepEqual(report.delta.strict,{matched:21,recovered:2,regressed:2,different:1879})
  const changes=rows('changes').filter(r=>r.strict==='regressed'||r.strict==='recovered')
  const cases=new Map(rows('recordings').map(r=>[r.id,r]))
  const samples=rows('tail-repeat')
  const expected=new Map([
    ['fire-one-uel0106-486ff87ecd11-a',[0,0,0,0]],
    ['fire-coast-west-xsb2205-a',[1,10,1,10]],
    ['personal-494-uel0001-retry-a',[0,0,1,10]],
    ['cargo-422-ual0111-2-a',[2,8,2,8]]
  ])
  assert.equal(samples.length,16)
  assert.deepEqual(new Set(changes.map(r=>r.case)),new Set(expected.keys()))
  const tail=rows('tails')
  assert.equal(tail.length,4)
  for(const change of changes){
    const delta=expected.get(change.case)
    assert.equal(change.strict,delta[0]===0?'recovered':'regressed')
    for(const arm of ['a','p']){
      const id=change.case.slice(0,-1)+arm
      const run=cases.get(id), pair=samples.filter(t=>t.case===id)
      assert.deepEqual(pair.map(t=>t.run),['base','repeat'])
      for(const t of pair){
        for(const k of ['scriptSHA256','replaySHA256','cap'])assert.equal(t[k],run[k])
        assert.deepEqual([t.live,t.events,t.native,t.modelsInChange],['1','0','0',id.startsWith('cargo-')?'1':'0'])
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
