import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const fixtures = process.argv[2] || join(import.meta.dirname, '..')
function rows(name, dir = import.meta.dirname) {
  const [head, ...data] = readFileSync(join(dir, name + '.tsv'), 'utf8').trimEnd().split(/\r?\n/)
  const fields = head.split('\t')
  return data.map(line => {
    const values = line.split('\t')
    assert.equal(values.length, fields.length)
    return Object.fromEntries(fields.map((key, i) => [key, values[i]]))
  })
}

const unit = 'uea0204'
const model = '/units/uea0204/uea0204_lod0.scm'
const selector = 'Contrail_Right'
const test = 'final1'
const index = '1'
const slot = rows('../model-limits', fixtures).find(r => r.vpath === model)
assert.equal(slot.provider, 'units.scd')
assert(+index < +slot.bone_count)
assert(rows('T06/actors', fixtures).some(r => r.test === test && r.unit === unit && r.model === model))
const prior = ['T01', 'T02', 'T03', 'T04', 'T06', 'T07', 'T14', 'T15', 'T16', 'T23']
  .flatMap(id => rows(id + '/model-queries', fixtures)).filter(r => r.model === model && r.kind === 'string')
assert(prior.some(r => r.selector === 'Contrail_Left' && r.index === '2' && r.status === 'hit'))
assert(!prior.some(r => r.selector === selector || r.index === index))
assert.deepEqual(rows('model-queries'), [
  { model, api: 'cfunc_EntityIsValidBoneL', arg: '2', rule: 'test', kind: 'string', selector, index, status: 'hit', tests: test },
])
assert.deepEqual(rows('targets'), [{ test, unit, model, order: '1', selector, index, prior: '-' }])
assert.deepEqual(rows('counts'), [{ test, unit, model, count: '1' }])
assert.deepEqual(rows('runs'), [{
  test, units: '1', slots: '1', states: '61', checks: '2', first_state_difference: '5', first_check_difference: '50',
}])

const original = rows('T23/trials', fixtures).find(r => r.case === '010')
const log = rows('T23/warnings', fixtures).find(r => r.case === '010' && r.role === 'reader')
const playbacks = rows('playback')
assert.deepEqual(playbacks.map(r => r.provider), ['sim-5', 'sim-8'])
for (const r of playbacks) {
  assert.equal(r.case, original.case)
  assert.equal(r.recording_sha256, original.recording_sha256)
  assert.equal(r.registry, '5334')
  assert.equal(r.model_reads, '1')
  assert.equal(+r.states, +r.game_end + 3)
  assert.equal(+r.checks, Math.ceil(+r.states / 50))
  assert.equal(r.first_state_vs_reader, r.first_state_vs_server)
  assert.equal(r.first_check_vs_reader, r.first_check_vs_server)
}
const [before, after] = playbacks
assert.equal(before.manifest_sha256, 'edb3325d8cb975e668d00259beb5c4e44a7205c544f731e5b1734e63dfa59503')
assert.equal(after.manifest_sha256, '6cc8a95a09ae564721d9f79251ffd8d71a192bfb2b3d63eea4a82bcdcf68869a')
assert.deepEqual([before.states, before.checks, before.mismatches], [original.reader_states, original.reader_checks, '0'])
assert.deepEqual([before.first_state_vs_reader, before.first_check_vs_reader], ['-', '-'])
assert.deepEqual([before.left_errors, before.right_errors, before.warnings], [log.trail_uea0204, '0', log.total])
assert.deepEqual([after.game_end, after.mismatches, after.first_state_vs_reader, after.first_check_vs_reader], ['12415', '246', '104', '150'])
assert.deepEqual([after.left_errors, after.right_errors, after.warnings], ['0', '12', '273'])
console.log('T26 verified the case 010 replay comparison and the final1 validity control.')
