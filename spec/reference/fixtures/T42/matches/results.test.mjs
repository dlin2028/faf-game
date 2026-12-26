import assert from 'node:assert/strict'
import {test} from 'node:test'
import {load,validate} from '../../T33/reports.mjs'

const replacement = ['sim-20','090cb2f066af398c86093e66f2b728be82311e8b07d7a9ae1598b13e153cc965']
const edition = {cases:['A11','A14'],donor:replacement,fresh:replacement,paths:16}
const data = load(import.meta.url)

test('the continuation reports distinguish a missing report and four incompatible historical readings',()=>{
  validate(data,edition)
  assert.deepEqual(data.history.map(row=>[+row.mismatches,row.end]),[
    [32,'16555'],[330,'-'],[127,'15731'],[270,'14851']
  ])
  assert.deepEqual(data.differences.filter(d=>d.scope==='overlay' && d.baseline==='server').map(d=>d.first),
    ['14952','15000','9355','9400'])
  assert.deepEqual(data.fresh.map(r=>[r.verdict,+r.live_states,+r.covered]),[['pass',18260,366],['incomplete',14852,297]])
  assert.deepEqual(data.freshWarnings.map(w=>+w.selector),[5,5,1,1])
  assert.deepEqual(data.fresh.map(r=>r.missing),['-','14850'])
  assert.deepEqual(data.historyWarnings.map(w=>+w.missingMesh),[165,0,0,0])
})

for(const [label,change] of [
  ['drop an entire model reading', d=>d.reads.shift()],
  ['turn the unfinished game into a win', d=>{d.history[1].end='16559'}],
  ['skip a state interval', d=>{d.differences[0].first='-'}],
  ['mix unrelated manifests', d=>{d.builds[1].manifest_sha256=d.builds[0].manifest_sha256}],
  ['hide an unresolved selector', d=>{d.freshWarnings[0].selector='4'}],
  ['drop a scheduled report',d=>{d.fresh[1].covered='296'}]
]) test('continuation tables cannot '+label,()=>{
  const edited=structuredClone(data)
  change(edited)
  assert.throws(()=>validate(edited,edition))
})
