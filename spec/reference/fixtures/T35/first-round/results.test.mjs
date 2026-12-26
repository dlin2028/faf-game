import assert from 'node:assert/strict'
import {test} from 'node:test'
import {load,validate} from '../../T33/reports.mjs'

const edition = {
  cases:['A02','A06','A09','A10'],
  donor:['sim-16','1538fddb33f6c4ca05b07d7d9f793093399503b9587f4e1372c76917d0dc6701'],
  fresh:['sim-17','0b3e0d2c8e8619d591990767ef274ca4d8bea9eb62240117e60fc3d98b4d7e82'],
  paths:5,
}
const data = load(import.meta.url)

test('four first-round bindings preserve the observations of the two different historical baselines', () => {
  validate(data,edition)
  assert.deepEqual(data.history.map(row=>[+row.mismatches,row.end]),[
    [1,'15611'],[246,'13203'],[0,'14227'],[220,'11799'],
    [35,'13283'],[242,'-'],[105,'-'],[193,'-'],
  ])
  assert.deepEqual(data.differences.filter(d=>d.scope==='overlay' && d.baseline==='server').map(d=>d.first),
    ['9293','9300','9526','-','11533','11550','7016','7050'])
  assert.deepEqual(data.notices.filter(r=>r.missing_warnings!=='-'),
    [{case:'A06',scope:'all',missing_warnings:'11800',prior_advances:'11806'}])
  assert.deepEqual(data.fresh.map(r=>r.verdict),['incomplete','pass','pass','pass'])
  assert.equal(data.fresh[0].missing,'13200')
  assert.deepEqual(data.freshWarnings.map(w=>+w.selector), [0,0,0,0,2,2,2,2])
})

for(const [name,change] of [
  ['ignore the omitted verification', d=>{d.fresh[0].verdict='pass'}],
  ['report an extra command as a missing one', d=>{d.fresh[0].missing='13250'}],
  ['silently equalize independent and logged differences', d=>{d.notices[3].missing_warnings='-'}],
  ['move the command before its scheduled beat', d=>{d.notices[3].prior_advances='11799'}],
  ['join unrelated computed and logged checks', d=>{d.notices[3].missing_warnings='0'}],
  ['discard a missing ending', d=>{d.history[6].end='12291'}],
]) test('do not '+name,()=>{
  const copy=structuredClone(data)
  change(copy)
  assert.throws(()=>validate(copy,edition))
})
