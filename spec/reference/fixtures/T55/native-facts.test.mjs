import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validate, load, checkTables } from './native-validate.mjs'

test('T55 screened results agree across the four frozen cases', () => {
  validate(import.meta.dirname)
})


const data = load(import.meta.dirname)
function effects(id, from, to) {
  const rows = data.deltas.filter(r => r.case === id && r.baseline === from && r.arm === to)
  return Object.fromEntries(rows.map(r => [r.stream, r]))
}

const observed = [
  // Case, failed states and checks, changed states, checks, beam and helper updates.
  ['travel', 436, 8, 397, 7, 89, 626],
  ['auditfour', 441, 8, 388, 8, 80, 626],
  ['short', 431, 8, 391, 7, 76, 630],
  ['long', 117, 2, 76, 1, 76, 0],
]
for (const [id, failed, misses, states, checks, beams, helpers] of observed) {
  test(id + ' isolates extra bindings and vertical displacement', () => {
    const fixed = effects(id, 'G3', 'A')
    const sprung = effects(id, 'A', 'B')
    assert(Object.values(fixed).every(d => +d.direct === 0))
    for (const d of Object.values(sprung)) {
      assert.equal(+d.fixed + +d.gained, 0)
      assert.equal(+d.changed, +d.direct)
    }
    assert.deepEqual([+sprung.states.next, +sprung.checks.next], [failed, misses])
    assert.deepEqual([+sprung.states.direct, +sprung.checks.direct, +sprung.beam.direct], [states, checks, beams])
    const initial = helpers ? 2 : 0
    assert.equal(+sprung.birth_updates.direct, initial)
    assert.equal(+sprung.later_updates.direct, helpers - initial)
    assert.equal(+sprung.first_helpers.direct, initial)
    assert.equal(+sprung.samples.direct, initial)
    assert.equal(+sprung.other.direct, helpers)
    assert.equal(+sprung.other.next, helpers)
    for (const arm of ['A', 'B']) {
      const production = effects(id, 'G0', arm)
      for (const key of ['states', 'checks']) {
        assert.equal(+production[key].fixed + +production[key].gained, 0)
      }
      if (id === 'travel' || id === 'auditfour') {
        const model = effects(id, 'model', arm)
        assert.equal(+model.states.gained, 308)
        assert.equal(+model.checks.gained, 6)
      }
    }
  })
}
const controls = [
  ['provider substitution', d => { d.passes[1].read = 'RR' }, /read provider/],
  ['observer drift', d => { d.passes[0].ids = '0'.repeat(64) }, /observer identity/],
  ['missing creation', d => { d.orders[0].helper_2 = '-' }, /birth and timing/],
  ['changed warning', d => { d.warnings[0].added = '1' }, /reader diagnostic/],
  ['a false restoration', d => { Object.assign(d.deltas[0], { fixed: '1', first_fixed: '55' }) }, /prior failure count/],
  ['duplicate scheduled check', d => { d.checks[0] = d.checks[1] }, /duplicate rows/],
  ['missing ordered update', d => { d.entries[0].count = '0' }, /ordered entry count/],
  ['unreported absent sample', d => { Object.assign(d.deltas[0], { missing: '1', first_missing: '0' }) }, /unexpected absent/],
]
for (const [label, alter, reason] of controls) {
  test('rejects ' + label, () => {
    const copy = structuredClone(data)
    alter(copy)
    assert.throws(() => checkTables(copy), reason)
  })
}
