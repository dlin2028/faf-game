import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'

const ledger=differentialLedger('T567',115)
const {report,rows}=ledger
const sum=(list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)

test('T567 compares every admitted recording, including T545, through the live endpoint',()=>{
  const cases=ledger.checkTrials('T545')
  const c=report.comparison
  assert.deepEqual([cases.length,new Set(cases.map(r=>r.batch)).size,sum(cases,'markers')],
    [1840,227,6444519])
  assert.deepEqual([c.paired,c.matchedLive,c.matchedEvents,c.nativeMismatches,c.missingReports],
    [920,1840,1840,0,11])
  assert(cases.every(r=>r.live==='1'&&r.ordered==='1'&&+r.cap+1===+r.states))
  assert.deepEqual(report.delta.live,{matched:1840,recovered:0,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered,{matched:1832,recovered:8,regressed:0,different:0})
  assert.deepEqual(Object.values(c.metrics).map(({live,differentRows,differentTicks,tailDifferences})=>
    [live,differentRows,differentTicks,tailDifferences]),[
    [886464,0,0,0],[19418,0,0,0],[886464,0,0,12643],[11390648,0,0,98641]
  ])
})

test('The installed launchers, power units and wrecks recover eight ordered probe sequences',()=>{
  const added=rows('recordings').filter(r=>r.set!=='T545')
  const runs=rows('production'), index=new Map(added.map(r=>[r.id,r]))
  assert.equal(index.size,24)
  assert.deepEqual(['states','checks','stored','entries','markers'].map(k=>sum(added,k)),
    [34804,718,718,220242,196758])
  assert.deepEqual(new Set(runs.map(r=>r.id)),new Set(index.keys()))
  const first=rows('first')
  assert.equal(first.length,8)
  for (const row of first) {
    assert.deepEqual([row.side,row.stage,row.tick],['prior','point','5'])
    assert(row.case.endsWith('-p'))
    assert.equal(runs.find(r=>r.id===row.case).earlier,row.eventsUnequal)
  }
  assert.deepEqual(['earlier','now','markers','statesAfter','checksAfter','viewsAfter','entriesAfter'].map(k=>sum(runs,k)),
    [15065,0,196758,0,0,163,2119])
  assert.equal(sum(first,'pointsUnequal'),15003)
  for(const run of runs) {
    assert.equal(index.get(run.id).markers,run.markers)
    assert.match(run.sha256,/^[a-f0-9]{64}$/)
  }
  const changes=table(new URL('../spec/reproduction/sim-115-changes.tsv',import.meta.url))
  const loads=rows('production-loads')
  assert.equal(loads.length,38)
  assert(loads.every(r=>index.has(r.id)&&+r.reads>0))
  assert.deepEqual(new Set(loads.map(r=>'content'+r.path)),new Set(changes.map(r=>r.path)))
})

test('Coverage excludes absent position requests, unresolved consumers and unused actions',()=>{
  const exercises=rows('exercises')
  assert.equal(exercises.length,228)
  assert.equal(exercises.filter(r=>r.state==='matched'&&+r.rows>0).length,224)
  const absent=exercises.filter(r=>r.state==='unobserved')
  assert.deepEqual(absent.map(r=>r.unit).sort(),['urb1201','xsb1101','xsb1201','xsb1301'])
  assert(absent.every(r=>r.stage==='read'&&r.rows==='-'&&r.id==='wreck-564-p'))
  assert.deepEqual(report.operations.counts,{matched:2367,different:0,blocked:100,untested:3666})
  const actors=rows('operations')
  assert.equal(new Set(actors.map(r=>r.id)).size,675)
  for(const [key,n] of Object.entries(report.operations.counts)) {
    const uses=actors.flatMap(r=>r[key]==='-'?[]:r[key].split(',').map(k=>r.id+'/'+k))
    assert.equal(uses.length,n)
    assert.equal(new Set(uses).size,n)
  }
  assert.deepEqual(report.structural,{groups:264,paths:313,t246Groups:10,t246Models:3})
  assert.equal(report.actions.observedNonExactPaths,117)
  assert.equal(report.exercisedIds,605)
})

test('T567 preserves the fault quarantine and the independent transport screen',()=>{
  checkRiderFault(ledger)
  ledger.checkTransport()
})

test('T567 retains the one strict loss, all five gains and their paired repeats',()=>{
  assert.deepEqual(report.delta.strict,{matched:22,recovered:5,regressed:1,different:1812})
  assert.deepEqual([report.comparison.strict,report.comparison.exactTails],[27,28])
  const loss='fire-coast-west-xrb2309-a'
  const tail=rows('tails')
  assert.deepEqual(tail.map(r=>[r.case,+r.cap,+r.firstTick,r.stream,+r.differentRows,r.firstField]),[
    [loss,200,215,'views',5,'presence'],[loss,200,215,'entries',185,'presence']
  ])
  const repeats=rows('tail-repeat')
  assert.equal(repeats.length,24)
  const changed=rows('changes').filter(r=>['regressed','recovered'].includes(r.strict))
  assert.equal(changed.length,6)
  for(const change of changed) {
    const family=change.case.slice(0,-1)
    for(const arm of ['a','p']) {
      const id=family+arm
      const r=rows('recordings').find(r=>r.id===id)
      const pair=repeats.filter(t=>t.case===id)
      assert.deepEqual(pair.map(t=>t.run),['base','repeat'])
      for(const t of pair) {
        for(const k of ['scriptSHA256','replaySHA256','cap'])assert.equal(t[k],r[k])
        assert.deepEqual([t.live,t.events,t.native],['1','0','0'])
      }
      assert.equal(pair[0].strict,r.strict)
      if(id===loss)for(const t of pair)assert.deepEqual([+t.referenceViews,+t.views,+t.referenceEntries,+t.entries],[14,19,288,473])
    }
  }
})
