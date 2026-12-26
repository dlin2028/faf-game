import assert from 'node:assert/strict'
import {test} from 'node:test'
import {load,validate} from '../../T33/reports.mjs'

const build=['sim-19','db9d8164fe6b35af3476fad67785e5467517fa64519afdcff2051ef4b7fd2a56']
const edition={cases:['A02','A06','A09','A10'],donor:build,fresh:build,paths:6}
const data=load(import.meta.url)

test('follow-up effects leave one missing report and one selector in four new games',()=>{
  validate(data,edition)
  assert.deepEqual(data.fresh.map(r=>r.verdict),['incomplete','pass','pass','pass'])
  assert.equal(data.fresh[0].missing,'13200')
  assert.deepEqual(data.freshWarnings.map(w=>+w.selector),[0,0,0,0,1,1,0,0])
  assert.deepEqual(data.history.map(r=>[+r.mismatches,r.end]),[
    [118,'15187'],[246,'13203'],[94,'-'],[220,'11799'],
    [40,'-'],[237,'13275'],[95,'11759'],[185,'11859']
  ])
  assert.deepEqual(data.differences.filter(r=>r.scope==='overlay' && r.baseline==='server').map(r=>r.first),
    ['9293','9300','9526','9550','11533','11550','7016','7050'])
  assert.deepEqual(data.notices.filter(r=>r.missing_warnings!=='-'),
    [{case:'A06',scope:'all',missing_warnings:'11800',prior_advances:'11806'}])
})

for(const [name,change] of [
  ['erase the missing report',d=>{d.fresh[0].missing='-'}],
  ['add a result to the unfinished A06 reading',d=>{d.history[2].end='14227'}],
  ['replace a model with a duplicate',d=>{d.reads[2]=d.reads[0]}],
  ['hide a late computed check',d=>{d.notices[3].missing_warnings='-'}],
  ['remove a selector error',d=>{d.freshWarnings[4].selector='0'}],
  ['change the earlier game digest',d=>{d.history[0].recording_sha256=d.history[2].recording_sha256}]
]) test('do not '+name,()=>{
  const copy=structuredClone(data)
  change(copy)
  assert.throws(()=>validate(copy,edition))
})
