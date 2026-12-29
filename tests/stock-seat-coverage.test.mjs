import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/cases.mjs'

const root=new URL('../spec/reference/fixtures/T423/',import.meta.url)
const rows=name=>table(new URL(name+'.tsv',root))

test('T423 scores each live range and timed result on the sealed recording',()=>{
  const cases=rows('coverage')
  assert.deepEqual(cases.map(r=>r.case),['S18','S48','S42','S02','S47','S30'])
  const scores=rows('sim-96'),events=rows('sim-96-timed'),windows=rows('sim-96-windows')
  assert.equal(scores.length,cases.length)
  assert.deepEqual(scores.map(r=>r.firstState),['-','21265','-','-','19630','20139'])
  for(const r of cases){
    const s=scores.find(v=>v.case===r.case)
    assert.deepEqual([s.recordingSHA256,s.states,s.checks,s.referenceEnd],[r.nativeSHA256,r.states,r.checks,r.end])
    assert.equal(+s.states,+r.end+1)
    assert.equal(+s.checks,1+Math.floor(r.end/50))
    assert.equal(s.storedReports,s.checks)
    const timed=events.filter(v=>v.case===r.case)
    assert.equal(timed.length,+r.seats)
    assert.equal(timed.filter(v=>+v.equal).length,+s.matchedBeatResult)
    for(const [field,step] of [['state',1],['check',50]]){
      const ranges=windows.filter(v=>v.case===r.case&&v.field===field&&v.scope==='live')
      let prior=-1
      for(const range of ranges){
        assert(+range.first>prior&&+range.last<=r.end)
        assert.equal((range.last-range.first)/step+1,+range.count)
        prior=+range.last
      }
      for(const [kind,suffix] of [['missing','Missing'],['unequal','Diff']]){
        const total=ranges.filter(v=>v.kind===kind).reduce((n,v)=>n+Number(v.count),0)
        assert.equal(total,+s[field+suffix])
      }
    }
  }
})

test('S47 retains the six signed child poses and their diagnostic receipts',()=>{
  const pins=rows('S47-19630-pins')
  assert.equal(pins.length,7)
  for(const {file,sha256,bytes} of pins){
    assert.match(file,/^S47-19630(-[a-z]+\.tsv|\.md)$/)
    const data=readFileSync(new URL(file,root))
    assert.equal(data.length,+bytes)
    assert.equal(hash('sha256',data),sha256)
  }
  const poses=rows('S47-19630-poses')
  assert.equal(poses.length,6)
  for(const pose of poses)assert.equal(pose.predictedXYZ_WXYZ,pose.observedXYZ_WXYZ)
})
