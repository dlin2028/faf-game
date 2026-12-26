import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {records} from '../../audit.mjs'

const read = name => readFileSync(new URL(name + '.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const rows = name => records(read(name), name)
const before = rows('sim-14')
const registry = 'bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0'

function verify(after, comparisons) {
  assert.equal(before.length, 285)
  assert.deepEqual(after, before)
  assert.equal(comparisons.length, 2 * before.length)
  const totals = [0, 0]
  for (const [i, row] of comparisons.entries()) {
    const current = after[Math.floor(i / 2)]
    const kind = i % 2
    assert.deepEqual([row.case, row.recording, row.lane],
      [current.trial, current.replay_sha256, kind ? 'digests' : 'state'])
    assert.deepEqual([row.before_registry, row.after_registry], [registry, registry])
    assert.match(row.old_sha256, /^[0-9a-f]{64}$/)
    assert.equal(row.old_sha256, row.new_sha256)
    assert.deepEqual([row.different, row.first, row.lost, row.added], ['0', '-', '0', '0'])
    assert.equal(row.common, kind ? current.reader_checks : current.reader_beats)
    totals[kind] += Number(row.common)
  }
  assert.deepEqual(totals, [38406, 944])
}

for (const [edition, digest] of [
  [28, '50696ca2943c8393588b6830b3229826b0dc4fac939f4ac42ba5142ffcbb4e9b'],
]) {
  const name = 'compare-14-' + edition
  const after = rows('sim-' + edition)
  const comparison = rows(name)
  test('sim-' + edition + ' reproduces every measured sim-14 state and check over the same inputs', () => {
    assert.equal(createHash('sha256').update(read(name)).digest('hex'), digest)
    verify(after, comparison)
  })
  test('sim-' + edition + ' cannot hide a digest change behind equal summary statistics', () => {
    for (const change of [
      {case: comparison[2].case}, {lane: 'state'}, {new_sha256: 'a'.repeat(64)}, {common: '1'},
      {different: '1'}, {first: '0'}, {lost: '1'}, {added: '1'}, {before_registry: '-'}, {recording: '-'},
    ]) {
      const copy = comparison.slice()
      copy[1] = {...copy[1], ...change}
      assert.throws(() => verify(after, copy), assert.AssertionError)
    }
    assert.throws(() => verify(after, comparison.slice(2)), assert.AssertionError)
  })
}
