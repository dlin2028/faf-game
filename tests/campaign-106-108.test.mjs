import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { table } from '../tools/differential/tables.mjs'

const fixture=name=>new URL('../spec/reference/fixtures/'+name,import.meta.url)
const cases=(group,edition)=>table(fixture('T'+group+'/sim-'+edition+'.tsv'))
const history=table(fixture('T520/historical.tsv'))
const baseline=cases(246,104)
const revisions=[
  [104,11249,11247,[]],
  [106,11249,11248,['A07','A53']],
  [107,11247,11247,['A07','A42']],
  [108,11249,11247,['A07','A09']]
]

test('T520 separates writer history from the 54 state and check comparisons',()=>{
  assert.equal(history.length,216)
  const byCase=new Map(history.filter(r=>r.edition==='104').map(r=>[r.case,r.linesSHA256]))
  assert.equal(byCase.size,54)
  assert.equal(baseline.length,54)
  for(const [version,lines,verdict,changed] of revisions){
    const h=history.filter(r=>+r.edition===version)
    const rows=cases(246,version)
    assert.deepEqual(h.map(r=>r.case),baseline.map(r=>r.case))
    assert.equal(h.reduce((n,r)=>n+ +r.lines,0),lines)
    assert.equal(h.reduce((n,r)=>n+ +r.verdict,0),verdict)
    assert.deepEqual(h.filter(r=>r.linesSHA256!==byCase.get(r.case)).map(r=>r.case),changed)
    assert.deepEqual(rows,baseline.map((r,i)=>({...r,historicalMismatches:h[i].verdict})))
    for(const r of h)assert.match(r.linesSHA256,/^[a-f0-9]{64}$/)
  }
})

test('T520 preserves both sets of timed results including the earlier exceptions',()=>{
  for(const group of [288,289]){
    const base=cases(group,104)
    assert.equal(base.length,54)
    for(const version of [106,107,108])assert.deepEqual(cases(group,version),base)
  }
  const p=fixture('T487/long-103.tsv')
  assert.equal(table(p).length,56)
  const digest=createHash('sha256').update(readFileSync(p,'utf8').replaceAll('\r\n','\n')).digest('hex')
  assert.equal(digest,'30a179e0dc2045202c7e3e6de8a31064808884e7cfd475b63fb9f215d032daf8')
})
