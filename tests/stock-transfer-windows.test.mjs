import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/cases.mjs'

const root=new URL('../spec/reference/fixtures/',import.meta.url)
const rows=name=>table(new URL(name+'.tsv',root))

test('The two extensions preserve the original capped streams and missing report boundary',()=>{
  const summary=rows('T414/totals')
  const installed=rows('T414/sim-96')
  for(const id of ['S39','S51']){
    const before=rows('T411/sim-96').find(r=>r.case===id)
    const next=installed.find(r=>r.case===id)
    const t=summary.find(r=>r.case===id)
    assert.notEqual(next.recordingSHA256,before.recordingSHA256)
    assert.deepEqual([+before.states,+before.checks],[28001,561])
    for(const p of rows('T414/'+id+'-prefix'))assert.deepEqual([+p.changed,+p.extra,+p.missing],[0,0,0])
    assert.deepEqual([+next.states,+next.checks],[+t.states,+t.scheduled])
    assert.equal(+next.states,+next.referenceEnd+1)
    assert.equal(+next.checks,Math.floor(+next.referenceEnd/50)+1)
    assert.equal(+t.scheduled-Number(t.liveReports),id==='S39'?1:0)
  }
  assert.deepEqual(installed.map(r=>[r.firstState,r.missingReports]),[['31701','31800'],['14727','-']])
})

test('T415 receipt pins bind the preceding rider socket and the break in seat tracking',()=>{
  const files=rows('T415/S51-25789-receipts')
  assert.equal(files.length,13)
  for(const {file,bytes,sha256} of files){
    assert.match(file,/^S51-25789-[a-z]+\.tsv$/)
    const b=readFileSync(new URL('T415/'+file,root))
    assert.equal(b.length,+bytes)
    assert.equal(hash('sha256',b),sha256)
  }
  const points=rows('T415/S51-25789-origin')
  assert.equal(points.filter(r=>+r.exactSolve).length,46)
  for(const r of points){
    assert.equal(r.observedBody===r.projectedBody,+r.frame<=25746)
    assert.equal(+r.testedSeat,r.actor==='002001b6'?28:27)
  }
})

test('A T415 layer can only change the measured score for its own recording',()=>{
  const trials=rows('T415/trials'),pins=rows('T415/provider-reads')
  assert.equal(trials.length,19)
  const ids=new Set()
  for(const r of trials){
    assert(!ids.has(r.arm))
    ids.add(r.arm)
    const base=rows('T'+r.study+'/sim-96').find(x=>x.case===r.case)
    for(const key of ['field','manifestSHA256','recordingSHA256','referenceEnd','states','checks'])
      assert.equal(r[key],base[key])
    const files=pins.filter(p=>p.arm===r.arm && p.study===r.study)
    assert(files.some(p=>+p.reads>0))
    const input=files.map(p=>[p.path,+p.bytes,p.sha256])
    assert.equal(hash('sha256',JSON.stringify(input)+'\n'),r.layerSHA256)
  }
  const first=arm=>trials.find(r=>r.arm===arm).firstState
  assert.deepEqual(['death162','sink51','right51','point51'].map(first),['14728','14749','25789','25795'])
  assert.deepEqual(['cargo51','impact51'].map(first),['25789','25795'])
  assert.deepEqual(trials.filter(r=>+r.liveMatch).map(r=>r.arm).sort(),['combo29','feet94','full05'])
})
