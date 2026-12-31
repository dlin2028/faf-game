import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'

const ledger=differentialLedger('T578',116)
const {report,rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)

test('T578 compares every admitted recording, including T567, through the live endpoint',()=>{
  const cases=ledger.checkTrials('T567')
  const c=report.comparison
  assert.deepEqual([cases.length,new Set(cases.map(r=>r.batch)).size,sum(cases,'markers')],
    [1850,231,6502470])
  assert.deepEqual([c.paired,c.matchedLive,c.matchedEvents,c.nativeMismatches,c.missingReports],
    [925,1850,1850,0,11])
  assert(cases.every(r=>r.live==='1'&&r.ordered==='1'&&+r.cap+1===+r.states))
  assert.deepEqual(report.delta.live,{matched:1850,recovered:0,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1846,recovered:4,regressed:0,different:0})
  assert.deepEqual(Object.values(c.metrics).map(({live,differentRows,differentTicks,tailDifferences})=>
    [live,differentRows,differentTicks,tailDifferences]),[
    [899894,0,0,0],[19696,0,0,0],[899894,0,0,12721],[11505068,0,0,99391]
  ])
})

test('Installed launchers and engineering pods restore four probe sequences',()=>{
  const added=rows('recordings').filter(r=>r.set!=='T567')
  const runs=rows('emitters'), index=new Map(added.map(r=>[r.id,r]))
  assert.equal(index.size,10)
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(added,k)),
    [13430,278,278,114420,57951])
  assert.deepEqual(new Set(runs.map(r=>r.id)),new Set(index.keys()))
  const first=rows('first')
  assert.equal(first.length,4)
  for (const row of first) {
    assert.equal(row.side,'prior')
    assert(row.case.endsWith('-p'))
    assert.equal(runs.find(r=>r.id===row.case).earlier,row.eventsUnequal)
  }
  assert.deepEqual(first.map(r=>[r.case,+r.tick,r.stage,+r.slot,+r.eventsUnequal]).sort(),[
    ['defense-570-strategic-p',5,'point',2,546],
    ['defense-570-tactical-p',5,'point',1,910],
    ['pods-575-xeb0104-p',373,'effect-point',1,2],
    ['pods-576-xeb0104-p',373,'effect-point',1,6]
  ])
  assert.deepEqual(['earlier','now','markers','statesAfter','checksAfter','viewsAfter','entriesAfter'].map(k=>sum(runs,k)),
    [1464,0,57951,0,0,67,656])
  for(const run of runs) {
    assert.equal(index.get(run.id).markers,run.markers)
    const {set}=index.get(run.id)
    const original=table(new URL('../spec/reference/fixtures/'+set+'/trials.tsv',import.meta.url))
      .find(r=>r.id===run.id&&r.profile==='base')
    assert.equal(run.sha256,original.reference)
    assert.equal(run.earlier,original.changed)
    assert.equal(index.get(run.id).replaySHA256,original.replay)
  }
  const changes=table(new URL('../spec/reproduction/sim-116-changes.tsv',import.meta.url))
  const loads=rows('emitters-loads')
  assert.equal(loads.length,18)
  assert(loads.every(r=>index.has(r.id)&&+r.reads>0))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(changes.map(r=>r.path)))
})

test('Measured launch and pod operations remain separate from unobserved interactions',()=>{
  const exercises=rows('exercises')
  assert.equal(exercises.length,157)
  assert.equal(exercises.filter(r=>r.state==='matched'&&+r.rows>0).length,132)
  const absent=exercises.filter(r=>r.state==='unobserved')
  assert.equal(absent.length,25)
  assert.deepEqual(new Set(absent.map(r=>r.unit)),new Set(['ueb2108','xea3204']))
  assert(absent.every(r=>r.rows==='-'))
  assert.deepEqual(report.operations.counts,{matched:2373,different:0,blocked:100,untested:3660})
  const actors=rows('operations')
  assert.equal(new Set(actors.map(r=>r.id)).size,675)
  for(const [key,n] of Object.entries(report.operations.counts)) {
    const uses=actors.flatMap(r=>r[key]==='-'?[]:r[key].split(',').map(k=>r.id+'/'+k))
    assert.equal(uses.length,n)
    assert.equal(new Set(uses).size,n)
  }
  assert.deepEqual(report.structural,{groups:255,paths:303,t246Groups:1,t246Models:1})
  assert.equal(report.actions.observedNonExactPaths,115)
  assert.equal(report.exercisedIds,605)
})

test('T578 preserves the fault quarantine and the independent transport screen',()=>{
  checkRiderFault(ledger)
  ledger.checkTransport()
})

test('Eight strict results change after the live limit and no changed asset loads on either arm',()=>{
  assert.deepEqual(report.delta.strict,{matched:22,recovered:3,regressed:5,different:1820})
  assert.deepEqual([report.comparison.strict,report.comparison.exactTails],[25,25])
  const tail=rows('tails')
  assert(tail.every(r=>r.strict==='regressed'&&r.firstField==='presence'&&+r.firstTick>+r.cap))
  const losses=tail.filter(r=>r.stream==='views')
  assert.deepEqual(losses.map(r=>[r.case,+r.cap,+r.firstTick,+r.differentRows]),[
    ['travel-3840-13-bff7bcd35cdb-p',365,384,4],
    ['sensors-urb3201-p',1600,1620,3],
    ['fire-1-p',200,215,7],
    ['fire-coast-west-xsb2205-a',200,222,1],
    ['fire-fleet-turn-uas0203-a',200,222,4]
  ])
  assert.deepEqual(tail.filter(r=>r.stream==='entries').map(r=>+r.differentRows),[40,30,329,10,48])
  const repeats=rows('tail-repeat')
  assert.equal(repeats.length,32)
  const changed=rows('changes').filter(r=>['regressed','recovered'].includes(r.strict))
  assert.equal(changed.length,8)
  const cases=new Map(rows('recordings').map(r=>[r.id,r]))
  const seen=new Set()
  for(const change of changed){
    for(const arm of ['a','p']){
      const id=change.case.slice(0,-1)+arm
      const r=cases.get(id), pair=repeats.filter(t=>t.case===id)
      assert(!seen.has(id))
      seen.add(id)
      assert.deepEqual(pair.map(t=>t.run),['base','repeat'])
      for(const t of pair){
        for(const k of ['scriptSHA256','replaySHA256','cap'])assert.equal(t[k],r[k])
        assert.deepEqual([t.live,t.events,t.native,t.modelsInChange],['1','0','0','0'])
      }
      assert.equal(pair[0].strict,r.strict)
      assert.equal(pair[1].strict,'0')
      if(change.strict==='regressed'&&change.case===id){
        for(const [field,key] of [['views','referenceViews'],['entries','referenceEntries']]){
          const loss=tail.find(t=>t.stream===field&&t.case===id)
          for(const t of pair)assert.equal(+t[field]-Number(t[key]),+loss.differentRows)
        }
      }
    }
  }
})
