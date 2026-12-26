import assert from 'node:assert/strict'
import {test} from 'node:test'
import {load,verify,relation} from './verify.mjs'

const evidence = load()
const pick = (table,name,actor) => table.find(r=>r.case===name && (!actor || r.actor===actor))

test('reconcile both roles, original windows, placements and measurements', () => {
  const result = verify(evidence)
  assert.equal(result.cases,29)
  assert.equal(result.ordinary,24)
  assert.equal(result.primary,10)
  assert.equal(result.instant,5)
  const total = key=>evidence.trials.reduce((sum,row)=>sum+Number(row[key]),0)
  assert.deepEqual(['server_states','server_checks','reports','reader_states','reader_checks','entries','samples'].map(total),
    [22954,465,488,23349,490,59012,9733])
})

test('compute physical spans and containment without rounding away the half gap', () => {
  const pair = name => relation(pick(evidence.actors,name,'A'),pick(evidence.actors,name,'B'))
  assert.deepEqual(pair('w2-order'),[2,5,'z',0.5,1,true,true])
  assert.deepEqual(pair('w4-order'),[6,0,'x',0,6,true,true])
  assert.deepEqual(pair('w5-order'),[2,6,'z',0,4,false,false])
  assert.deepEqual(pair('w11-order'),[2,-6,'z',0,4,false,false])
  assert.deepEqual(pair('w11-gap'),[2,-8,'z',2,4,false,false])
})

for (const [name,mutate] of [
  ['missing control',d=>d.trials.pop()],
  ['failed order',d=>pick(d.trials,'w1-order').valid='false'],
  ['instant passed as order',d=>pick(d.trials,'w1-order').birth='10'],
  ['changed script',d=>d.trials[0].script_sha256='0'.repeat(64)],
  ['snapped center',d=>pick(d.actors,'w1-order','A').x='49'],
  ['wrong partner',d=>pick(d.actors,'w1-order','C').unit='ueb1202'],
  ['two same-type finishers',d=>pick(d.actors,'w4-order','B').first='19'],
  ['dropped actor sample',d=>pick(d.actors,'w1-order','B').samples='1'],
  ['false completion',d=>d.samples.find(r=>r.actor==='A' && r.phase==='complete').fraction='0.9'],
  ['completion already passed',d=>d.samples.find(r=>r.actor==='A' && r.phase==='before').building='false'],
  ['mobile addition moved earlier',d=>d.extras[0].first='6'],
  ['partial contact marked contained',d=>pick(d.contacts,'w5-order','B').contained='true'],
  ['omitted warning',d=>d.warnings[0].total='4'],
  ['adjacency warning assigned to other',d=>d.warnings[0].announced='1'],
  ['missing reader warnings',d=>d.warnings.splice(1,1)],
  ['role comparison mismatch',d=>d.warnings[1].flow_sha256='0'.repeat(64)],
  ['live mismatch',d=>d.trials[0].state_diffs='1'],
  ['truncated state lane',d=>d.checks[0].size=String(+d.checks[0].size-1)],
  ['different live repeat digest',d=>pick(d.checks,'w1-repeat').sha256='0'.repeat(64)],
  ['missing scheduled report',d=>d.reports.splice(1,1)],
  ['incorrect report agreement',d=>d.reports[0].reader_match='false'],
  ['post-stop report misclassified',d=>d.reports.find(r=>r.in_live==='false').in_live='true'],
  ['report sent before measured beat',d=>d.reports[1].after='49'],
  ['unregistered executable content',d=>d.access[0].archive_count='8'],
  ['delayed rate transition',d=>d.rates.find(r=>r.case==='w5-center' && r.energy_in==='175').first='698'],
  ['omitted immediate sample',d=>d.usage.splice(7,1)],
  ['changed actor rate',d=>d.samples.find(r=>r.case==='w1-order' && r.phase==='complete' && r.actor==='B').mass_out='6']
]) {
  test('reject '+name, () => {
    const copy = structuredClone(evidence)
    mutate(copy)
    assert.throws(()=>verify(copy),assert.AssertionError)
  })
}
