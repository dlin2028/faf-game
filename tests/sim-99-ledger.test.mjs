import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { table } from '../tools/differential/tables.mjs'

const source=name=>new URL('../spec/reference/fixtures/T449/'+name,import.meta.url)
const data=name=>table(source(name+'.tsv'))
const json=name=>JSON.parse(readFileSync(source(name+'.json'),'utf8'))
const sum=(rows,k)=>rows.reduce((v,r)=>v+Number(r[k]),0)
const report=json('sim-99')

test('Sim-99 retains the same recordings including both failed XEA0306 probes',()=>{
  const rows=data('recordings'),prior=data('../T442/recordings')
  const index=new Map(rows.map(r=>[r.id,r]))
  assert.equal(index.size,1270)
  assert.equal(rows.length,1270)
  for(const p of prior){
    const r=index.get(p.id)
    for(const key of ['scriptSHA256','replaySHA256','cap','states','checks','stored','entries']){
      assert.equal(r[key],p[key],p.id+' '+key)
    }
  }
  assert.equal(sum(rows,'checks')-sum(rows,'stored'),6)
  assert.equal(report.comparison.nativeMismatches,0)
  assert.equal(report.comparison.paired,635)
  assert.equal(report.delta.nonNeutral+report.delta.incomplete,0)
  const groups=data('comparison')
  for(const g of groups){
    const batch=g.through==='all'?rows:rows.filter(r=>r.set===g.through)
    assert.equal(batch.length,+g.jobs)
    for(const k of ['states','checks','entries','live','ordered','strict'])assert.equal(sum(batch,k),+g[k])
  }
  const all=groups.at(-1)
  assert.deepEqual([all.live,all.priorOrdered,all.ordered,all.strict],['1270','1242','1268','19'])
  const changes=data('changes')
  assert.equal(changes.filter(r=>r.ordered==='recovered').length,28)
  assert.equal(changes.filter(r=>r.ordered==='regressed').length,2)
  const first=data('first').filter(r=>r.side==='current')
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

test('The ordinary S24 recovery and S34 regression use unchanged recordings',()=>{
  const rows=data('stock')
  assert.equal(rows.length,2)
  for(const [i,set] of [439,436].entries()){
    const r=rows[i],prior=data('../T'+set+'/sim-98').find(x=>r.case===x.case)
    assert.equal(r.manifestSHA256,report.pin)
    for(const k of ['recordingSHA256','referenceEnd','states','checks','referenceResults']){
      assert.equal(r[k],prior[k])
    }
    assert.notEqual(r.liveMatch,prior.liveMatch)
  }
  const [a,b]=rows
  assert.deepEqual([a.case,a.firstState,a.matchedBeatResult,a.readerStreamMatch],['S24','-','6','1'])
  assert.deepEqual([b.case,b.firstState,b.firstCheck,b.matchedBeatResult],['S34','26421','26450','0'])
  assert.deepEqual([+b.stateDiff,+b.stateMissing,+b.checkDiff,+b.checkMissing],[2593,678,52,13])
})

test('Mixed riders expose a positional regression without changing any projectile births',()=>{
  const stats=json('verified-totals'),rows=data('unique-ordinary')
  assert.equal(stats.pin,report.pin)
  assert.equal(new Set(rows.map(r=>r.recordingSHA256)).size,69)
  assert.equal(rows.length,69)
  for(const key of ['states','checks','views','entries','markers']){
    assert.equal(sum(rows,key),stats.uniqueOrdinary[key])
  }
  assert.deepEqual(rows.filter(r=>+r.retry).map(r=>r.case),['arrival/uel0303'])
  for(const [group,points,births,diff] of [['a',1879,22,0],['mixed',546,21,252],['release',1960,29,0]]){
    const a=stats[group+'-observer'].observations
    assert.deepEqual([a.points,a.refPoints,a.births,a.refBirths],[points,points,births,births])
    assert.deepEqual([a.diffPoints,a.extraPoints,a.diffBirths,a.extraBirths],[diff,0,0,0])
  }
})
