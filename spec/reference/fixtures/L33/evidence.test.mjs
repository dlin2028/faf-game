import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const table = file => records(readFileSync(new URL(file, import.meta.url), 'utf8'))
const attempts = table('attempts.tsv')

test('custom startup distinguishes failure before acceptance from a lone lobby', () => {
  assert.deepEqual(attempts.map(r => r.article), ['a001', 'a002', 'a003', 'a004'])
  const custom = attempts.filter(r => r.profile === 'custom')
  assert.deepEqual(custom.map(r => [r.mode, +r.processes, +r.lobbies, +r.forcedStops]),
    [['-', 1, 0, 1], ['0', 1, 1, 0]])
  for (const r of custom) assert.deepEqual([+r.established, +r.launches, +r.ends], [0, 0, 0])
})

test('only the completed automatic trials have paired recording receipts', () => {
  const complete = attempts.filter(r => +r.ends === 2)
  assert.deepEqual(complete.map(r => r.article), table('../L39/pairs.tsv').slice(0, 2).map(r => r.article))
  for (const r of complete) {
    assert.equal(r.profile, 'automatic')
    assert.equal(r.mode, '1')
    assert.deepEqual([+r.processes, +r.lobbies, +r.established, +r.launches, +r.forcedStops], [2, 2, 2, 2, 0])
  }
})
