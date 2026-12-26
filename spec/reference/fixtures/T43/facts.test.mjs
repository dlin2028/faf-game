import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readPanel,validatePanel} from './panels.mjs'

const timing=[
  ['orig',11,'default',[13,16,18,21,47]],
  ['orig',17,'default',[2]],
  ['l20a',11,20,[18,13]],
  ['l20b',11,20,[18,13,16]],
  ['l150a',11,150,[18,13,16]],
  ['l20c',17,20,[2]],
  ['l40a',11,40,[18,16]],
  ['l40b',17,40,[2]],
  ['l20d',17,20,[2]],
  ['l150b',17,150,[2]],
  ['l20e',11,20,[47,21]],
  ['l40c',11,40,[47,21]],
  ['l150c',11,150,[47,21]]
]

const panel=readPanel(import.meta.url)
const original={['sim-11']:'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7', ['sim-17']:'0b3e0d2c8e8619d591990767ef274ca4d8bea9eb62240117e60fc3d98b4d7e82'}

test('26 timing captures retain all six original results and ten strict failures',()=>{
  assert.deepEqual(validatePanel(panel,timing),{
    states:193548,checks:3886,reports:3885,covered:3881,counts:{pass:16,extra:4,missing:5,short:1}
  })
  for (const row of panel.captures){
    assert.equal(row.manifest_sha256,original[row.edition])
    assert.equal(row.winner,'2')
  }
  assert.deepEqual(panel.intervals.filter(r=>r.tail_state_diff!=='-').map(r=>[r.trial,r.case,r.tail_state_diff]),[['l20c','A02','13204']])
  assert.ok(panel.intervals.every(r=>r.tail_check_diff==='-'))
  const sub=ms=>panel.captures.filter(r=>r.lead_ms===ms).map(r=>r.strict)
  assert.deepEqual(sub('20'),['pass','pass','pass','pass','pass','short','pass','pass','pass'])
  assert.deepEqual(sub('40'),['extra','pass','pass','pass','pass'])
  assert.deepEqual(sub('150'),['extra','pass','pass','missing','missing','missing'])
})

for(const [label,alter] of [
  ['duplicate runs',p=>p.captures.push(p.captures[0])],
  ['last report after every advance',p=>{p.captures[0].last_after=p.captures[0].advances}],
  ['crossed reader',p=>{p.intervals[4].case='A18'}],
  ['hidden omission',p=>{p.captures.at(-1).strict='pass'}],
  ['phantom report',p=>{p.captures[0].covered='82'}],
  ['changed result',p=>{p.captures.at(-1).winner='3'}],
  ['unwitnessed size',p=>{p.captures[14].receipt='size+digest'}],
  ['wrong endpoint',p=>{p.captures[14].advances='13204'}],
  ['changed live beat',p=>{p.intervals[14].own_live_state_diff='2'}],
  ['false terminal interval',p=>{p.intervals[14].tail_state_diff='13203'}],
  ['lost warning',p=>{p.warnings.pop()}]
]) test('timing evidence rejects '+label,()=>{
  const copy=structuredClone(panel)
  alter(copy)
  assert.throws(()=>validatePanel(copy,timing))
})
