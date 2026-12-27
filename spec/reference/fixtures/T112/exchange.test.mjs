import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const rows = name => records(read(name + '.tsv'), name)
const current = rows('recordings')
const roles = rows('roles')
const earlier = rows('../T102/recordings')

test('T112 repeats the six A16 outcomes on the two sim-34 installations', () => {
  assert.deepEqual(roles, rows('../T102/roles'))
  const pins = [
    JSON.parse(read('../../../forms/sim-34/edition.json')).manifest_sha256,
    'a96086af287a8edefef27304c2aa253af0a2c41ce8810216970a0123fed15751',
  ]
  assert.deepEqual(current.map(r => r.manifest_sha256), pins)
  for (const pin of pins) assert.ok(read('../../../FAF3840.md').includes(pin))
  assert.deepEqual(current.map(r => r.writer), ['P', 'I'])
  assert.equal(new Set([...current, ...earlier].map(r => r.recording_sha256)).size, 4)
  for (const [i, r] of current.entries()) {
    for (const k of ['match_sha256', 'states_sha256', 'checks_sha256', 'reports', 'covered']) {
      assert.equal(r[k], earlier[i][k], k)
    }
    assert.match(r.recording_sha256, /^[0-9a-f]{64}$/)
    assert.equal(+r.advances, 4124 + +r.extra_advances)
    assert.equal(+r.extra_advances, [9, 11][i])
    assert.equal(+r.bytes, 2002 + 4 + 7 * r.advances + 23 * r.reports)
  }
})

function delivery(reports) {
  assert.equal(reports.length, 83)
  const times = current.map((r, i) => {
    let previous = 0
    const delays = reports.map((row, n) => {
      const beat = n * 50
      const pos = Number(row[r.writer])
      assert.equal(row.beat, String(beat))
      assert.equal(row[r.writer], String(pos))
      assert.ok(Number.isInteger(pos) && previous <= pos && pos < +r.advances)
      assert.ok(pos >= beat && pos <= beat + 127)
      previous = pos
      return pos - beat
    })
    assert.equal(delays[0], 0)
    assert.equal(delays.filter(x => !x).length, +r.same_beat)
    assert.equal(delays[1], Math.max(...delays))
    assert.equal(delays[1], [13, 14][i])
    return delays
  })
  return times[0].filter((delay, n) => delay !== times[1][n]).length
}

test('T112 distinguishes report delivery from scheduled checks and elapsed advances', () => {
  const reports = rows('reports')
  assert.equal(delivery(reports), 71)
  for (const value of ['49', '178', '63.5', '', '063']) {
    const changed = reports.with(1, { ...reports[1], P: value })
    assert.throws(() => delivery(changed))
  }
  assert.throws(() => delivery(reports.slice(1)))
  assert.throws(() => delivery(reports.with(1, reports[2])))
})

test('T112 readers keep the same state, event, registration and actor evidence as T102', () => {
  const reference = rows('../T102/readers')
  const readers = rows('readers')
  assert.equal(readers.length, 4)
  for (const [i, row] of readers.entries()) {
    const { writer } = roles.find(r => r.role === row.role)
    const recording = current.find(r => r.writer === writer)
    assert.deepEqual(row, {
      ...reference[i],
      recording_sha256: recording.recording_sha256,
      read: ['248', '249', '248', '248'][i],
      stat: ['9395', '9394', '9394', '9395'][i],
    })
  }
})
