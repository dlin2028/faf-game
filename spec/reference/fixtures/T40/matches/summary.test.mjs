import {test} from 'node:test'
import assert from 'node:assert/strict'
import {load, validate} from '../../T33/reports.mjs'

const cases = ['A11','A14']
const manifest = '99b1bbd5669a816656a46dd1ba9feb692f97ff1aa1f23651f4f8097a64ed7bfa'
const edition = {cases, donor:['sim-15',manifest], fresh:['sim-15',manifest], paths:5}
const data = load(import.meta.url)

test('the isolated projectile control and the complete build have different coverage', () => {
  validate(data, edition)
  assert.deepEqual(data.history.map(r=>[+r.mismatches, r.end]), [
    [47,'16363'],[330,'-'],[0,'17923'],[311,'16911'],
  ])
  assert.deepEqual(data.differences.filter(r=>r.baseline==='server').map(r=>r.first),
    ['14019','14050','62','100','-','-','62','100'])
  assert.deepEqual(data.historyWarnings.map(w=>+w.missingMesh), [0,0,0,0])
  const reads = data.reads.map(r=>+r.operations)
  assert.deepEqual(reads, [35,7,0,4,3, 0,0,1,9,9, 0,0,2,2,2, 0,0,0,0,0])
  assert.deepEqual(data.fresh.map(r=>[+r.live_states,+r.live_checks,+r.winner,r.verdict]), [
    [17644,353,2,'pass'],[16912,339,2,'pass'],
  ])
  assert.deepEqual(data.freshWarnings.map(r=>+r.selector),[11,11,145,145])
})

for (const [label, change] of [
  ['wrong manifest', d=>{d.builds[2].manifest_sha256='1'.repeat(64)}],
  ['wrong historical replay', d=>{d.history[0].recording_sha256=d.fresh[0].replay_sha256}],
  ['dropped file', d=>{d.reads.pop()}],
  ['duplicate file', d=>{d.reads[1]=d.reads[0]}],
  ['unrecorded change', d=>{d.differences[0].intervals='-'}],
  ['out-of-range interval', d=>{d.differences[0].intervals='14019-16366'}],
  ['wrong replay tail', d=>{d.fresh[0].tail_states='0'}],
  ['changed clock', d=>{d.fresh[0].last='17644'}],
  ['wrong slot order', d=>{d.fresh[0].order='8,7,6,5,4,3,2,1'}],
  ['lost report', d=>{d.fresh[0].reports='352'}],
  ['incorrect successful verdict', d=>{Object.assign(d.fresh[0],{reports:'352',covered:'352',missing:'17600'})}],
  ['crossed warning role', d=>{d.freshWarnings[0].role='reader'}],
  ['mismatch concealed in warnings', d=>{d.historyWarnings[0].checksum='0'}],
  ['negative observations', d=>{d.reads[1].operations='-1'}],
]) test('rejects '+label, () => {
  const copy=structuredClone(data)
  change(copy)
  assert.throws(()=>validate(copy,edition))
})
