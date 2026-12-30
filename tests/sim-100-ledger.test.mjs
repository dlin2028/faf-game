import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { table } from '../tools/differential/tables.mjs'

const source=name=>new URL('../spec/reference/fixtures/T452/'+name,import.meta.url)
const data=name=>table(source(name+'.tsv'))
const json=name=>JSON.parse(readFileSync(source(name+'.json'),'utf8'))
const sum=(rows,k)=>rows.reduce((v,r)=>v+Number(r[k]),0)
const report=json('sim-100')

test('Sim-100 recovers both XEA0306 probes and preserves each preceding recording',()=>{
  const rows=data('recordings'),prior=data('../T449/recordings')
  const index=new Map(rows.map(r=>[r.id,r]))
  assert.equal(index.size,1348)
  assert.equal(rows.length,1348)
  for(const p of prior){
    const r=index.get(p.id)
    for(const key of ['scriptSHA256','replaySHA256','cap','states','checks','stored','entries']){
      assert.equal(r[key],p[key],p.id+' '+key)
    }
  }
  assert.equal(sum(rows,'checks')-sum(rows,'stored'),6)
  assert.equal(report.comparison.nativeMismatches,0)
  assert.equal(report.comparison.paired,674)
  assert.equal(report.delta.nonNeutral+report.delta.incomplete,0)
  const groups=data('comparison')
  for(const g of groups){
    const batch=g.through==='all'?rows:rows.filter(r=>r.set===g.through)
    assert.equal(batch.length,+g.jobs)
    for(const k of ['states','checks','entries','live','ordered','strict'])assert.equal(sum(batch,k),+g[k])
  }
  const all=groups.at(-1)
  assert.deepEqual([all.live,all.priorOrdered,all.ordered,all.strict],['1348','1346','1348','34'])
  const changes=data('changes')
  assert.equal(changes.filter(r=>r.ordered==='recovered').length,2)
  assert.equal(changes.filter(r=>r.ordered==='regressed').length,0)
  const first=data('first').filter(r=>r.side==='prior')
  assert.deepEqual(first.map(r=>[r.case,r.id,+r.tick,+r.slot,r.field,+r.eventsUnequal]),[
    ['barrier-air-on-p','xea0306',30,6,'x',2640],
    ['barrier-air-off-p','xea0306',30,6,'x',280]
  ])
  const tails=data('tails')
  assert(tails.every(t=>+t.firstTick>+t.cap&&['views','entries'].includes(t.stream)))
  const ops=data('operations')
  assert.equal(new Set(ops.map(r=>r.id)).size,675)
  for(const [state,n] of Object.entries(report.operations.counts)){
    assert.equal(ops.reduce((a,r)=>a+(r[state]==='-'?0:r[state].split(',').length),0),n)
  }
})

test('The same S34 recording recovers with S24 retained',()=>{
  const rows=data('stock'),prior=data('../T449/stock')
  assert.deepEqual(rows.map(r=>r.case),['S24','S34'])
  for(const r of rows){
    const p=prior.find(x=>x.case===r.case)
    assert.equal(r.manifestSHA256,report.pin)
    for(const k of ['recordingSHA256','referenceEnd','states','checks','referenceResults']){
      assert.equal(r[k],p[k])
    }
    assert.deepEqual([r.liveMatch,r.readerStreamMatch,r.sameEvents,r.naturalReference],['1','1','1','1'])
    assert.deepEqual([r.firstState,r.firstCheck,r.matchedBeatResult],['-','-',r.referenceResults])
    assert.equal(r.desyncs,'0')
  }
  assert.equal(prior[1].firstState,'26421')
  assert.deepEqual(['states','checks','matchedBeatResult'].map(k=>sum(rows,k)),[49112,983,10])
})

test('Seven incomplete attempts have complete live streams and a shorter marker prefix',()=>{
  const rows=data('attempts'),complete=data('recordings')
  assert.equal(rows.length,7)
  assert.equal(sum(rows,'missingMarkers'),15)
  for(const r of rows){
    const p=complete.find(x=>x.id===r.id)
    for(const k of ['batch','cap','states','checks','entries'])assert.equal(r[k],p[k])
    assert.equal(r.views,p.states)
    assert.equal(+r.markers + Number(r.missingMarkers),+p.markers)
    assert.equal(+r.mismatches + Number(r.crash) + Number(r.end),0)
    assert.equal(p.ordered,'1')
  }
})

test('Distinct transport inputs and observer comparisons stay separate',()=>{
  const totals=json('verified-totals'),rows=data('unique-ordinary')
  assert.equal(totals.pin,report.pin)
  assert.equal(new Set(rows.map(r=>r.recordingSHA256)).size,69)
  assert.equal(rows.length,69)
  assert(rows.every(r=>r.liveExact==='1'))
  const fields=['states','checks','views','entries','markers']
  assert.deepEqual(fields.map(k=>sum(rows,k)),[31809,690,31809,387534,546])
  for(const k of fields)assert.equal(sum(rows,k),totals.uniqueOrdinary[k])
  const observed=['a','mixed','release'].map(k=>totals[k+'-observer'])
  assert.equal(sum(observed,'completed'),20)
  assert.deepEqual(observed.map(x=>x.observations.points),[1879,546,1960])
  assert.deepEqual(observed.map(x=>x.observations.births),[22,21,29])
  for(const {observations:o} of observed){
    assert.equal(o.diffPoints+o.extraPoints+o.diffBirths+o.extraBirths,0)
    assert.equal(o.refPoints,o.points)
    assert.equal(o.refBirths,o.births)
  }
})
