import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { table } from '../tools/differential/tables.mjs'
const source=name=>new URL('../spec/reference/fixtures/T442/'+name,import.meta.url)
const data=name=>table(source(name+'.tsv'))
const json=name=>JSON.parse(readFileSync(source(name+'.json'),'utf8'))
const sum=(rs,k)=>rs.reduce((v,r)=>v+Number(r[k]),0)

test('sim-98 recovers live and ordered differences across the same 1,202 jobs',()=>{
  const groups=data('comparison')
  const all=groups.pop()
  const recordings=data('recordings')
  const report=json('sim-98')
  assert.equal(new Set(recordings.map(r=>r.id)).size,1202)
  assert.equal(report.comparison.paired,601)
  assert.equal(report.comparison.nativeMismatches,0)
  assert.equal(report.comparison.missingReports,6)
  assert.equal(recordings.length,1202)
  assert.equal(sum(recordings,'checks')-sum(recordings,'stored'),6)
  assert.equal(recordings.filter(r=>r.missing!=='-').length,5)
  for(const g of [...groups,all]){
    const rows=g===all?recordings:recordings.filter(r=>r.set===g.through)
    assert.equal(rows.length,+g.jobs)
    for(const key of ['live','ordered','strict','states','checks','entries'])assert.equal(sum(rows,key),+g[key])
  }
  assert.deepEqual([all.priorLive,all.live,all.priorOrdered,all.ordered],['1152','1202','1143','1202'])
  const changes=data('changes')
  assert.equal(changes.filter(r=>r.live==='recovered').length,50)
  assert.equal(changes.filter(r=>r.ordered==='recovered').length,59)
  assert.equal(changes.filter(r=>r.strict==='regressed').length,9)
  assert.equal(changes.filter(r=>r.strict==='recovered').length,6)
  const tails=data('tails')
  assert.equal(new Set(tails.map(t=>t.case)).size,15)
  assert(tails.every(r=>+r.firstTick>+r.cap&&['views','entries'].includes(r.stream)))
  const operations=data('operations')
  assert.equal(new Set(operations.map(t=>t.id)).size,675)
  for(const [k,n] of Object.entries(report.operations.counts)){
    const count=operations.reduce((a,r)=>a+(r[k]==='-'?0:r[k].split(',').length),0)
    assert.equal(count,n)
  }
})

test('sim-98 ordinary transport scope is deduplicated by native recording',()=>{
  const recordings=data('unique-ordinary')
  const totals=json('verified-totals')
  assert.equal(totals.pin,json('sim-98').pin)
  assert.equal(new Set(recordings.map(v=>v.recordingSHA256)).size,69)
  assert.equal(recordings.length,69)
  assert(recordings.every(r=>r.liveExact==='1'&&r.states==='461'&&r.checks==='10'))
  assert.deepEqual(recordings.filter(v=>+v.retry).map(r=>r.case),['mobile/aa'])
  for(const key of ['states','checks','views','entries','markers']){
    assert.equal(sum(recordings,key),totals.uniqueOrdinary[key])
  }
})
