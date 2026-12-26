import assert from 'node:assert/strict'
import {test} from 'node:test'
import {load,validate} from '../../T33/reports.mjs'

const replacement = ['sim-18','7394e12fd570c184a841aff6bd95bf012b990b9acd319ccfcd8d066ec7415d5f']
const edition = {cases:['A11','A14'],donor:replacement,fresh:replacement,paths:10}
const data = load(import.meta.url)

test('the shoals reports distinguish two fresh wins and four incompatible historical readings',()=>{
  validate(data,edition)
  assert.deepEqual(data.history.map(row=>[+row.mismatches,row.end]),[
    [27,'16315'],[330,'-'],[63,'17755'],[309,'16819']
  ])
  assert.deepEqual(data.differences.filter(d=>d.scope==='overlay' && d.baseline==='server').map(d=>d.first),
    ['14952','15000','14642','14650'])
  assert.deepEqual(data.fresh.map(r=>[r.verdict,+r.live_states,+r.covered]),[['pass',17784,356],['pass',16820,337]])
  assert.deepEqual(data.freshWarnings.map(w=>+w.selector),[18,18,1,1])
  assert.deepEqual(data.historyWarnings.map(w=>+w.missingMesh),[161,0,5,0])
})

for(const [label,change] of [
  ['drop an entire model reading', d=>d.reads.shift()],
  ['turn the unfinished game into a win', d=>{d.history[1].end='16559'}],
  ['skip a state interval', d=>{d.differences[0].first='-'}],
  ['mix unrelated manifests', d=>{d.builds[1].manifest_sha256=d.builds[0].manifest_sha256}],
  ['hide an unresolved selector', d=>{d.freshWarnings[0].selector='17'}],
  ['drop a scheduled report',d=>{d.fresh[1].covered='336'}]
]) test('shoals tables cannot '+label,()=>{
  const edited=structuredClone(data)
  change(edited)
  assert.throws(()=>validate(edited,edition))
})
