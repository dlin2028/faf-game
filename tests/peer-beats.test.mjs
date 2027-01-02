import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readdirSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { recountBeats } from '../tools/peer-beats.mjs'

const sum = '1087'.repeat(8)
const pair = { end: 2, reports: [{ beat: 0, digest: sum }] }

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'faf-beats-'))
  const seats = ['A', 'B', 'C', 'D'].map(name => join(root, name))
  t.after(() => {
    for (const path of seats) {
      for (const name of readdirSync(path)) unlinkSync(join(path, name))
      rmdirSync(path)
    }
    rmdirSync(root)
  })
  function write(i, beat, motion = 1, checksum = beat ? '0'.repeat(32) : sum) {
    const path = join(seats[i], 'beat' + String(beat).padStart(5, '0') + '.log')
    const text = [
      ...(beat === 1 ? ['before header'] : []),
      '********** beat ' + beat + ' **********',
      ...(beat ? ['  tick number ' + beat] : []),
      '  MoveTo(' + motion + ')',
      'beat ' + beat + ' final checksum: ' + checksum, '',
    ].join('\r\n')
    writeFileSync(path, text)
    return path
  }
  for (const [i, path] of seats.entries()) {
    mkdirSync(path)
    for (let n = 0; n <= pair.end; n++) write(i, n)
  }
  return { seats, write, run: () => recountBeats(pair, seats) }
}

test('T746 recount compares off-schedule bytes and keeps later files out of the live interval', t => {
  const { write, run } = fixture(t)
  write(0, 3)
  write(1, 3, 7)
  const baseline = run()
  assert(baseline.ok)
  assert.equal(new Set(baseline.rows.map(r => r.sequence)).size, 1)
  for (const r of baseline.rows) assert.deepEqual(r.beforeHeader, [1])
  assert.equal(baseline.rows[1].tail.first.beat, 3)
  assert.deepEqual(baseline.rows[3].tail.missing, [3])
  write(2, 1, 9)
  write(2, 2, 8)
  const changed = run()
  assert(!changed.ok)
  const entry = changed.rows[2]
  assert.equal(entry.unequal, 2)
  assert.equal(entry.first.beat, 1)
  assert.equal(entry.first.compared.line, 4)
  assert.equal(entry.first.compared.operation, 'MoveTo(')
  assert.equal(entry.checks, 1)
  assert.notEqual(entry.sequence, baseline.rows[2].sequence)
})

test('T746 rejects incomplete input even when the same problem affects every side', t => {
  const { seats, write, run } = fixture(t)
  for (const checksum of ['abcd', '0'.repeat(32)]) {
    for (let i = 0; i < 4; i++) write(i, 0, 1, checksum)
    const result = run()
    assert(!result.ok)
    assert(result.rows.every(r => !r.unequal && !r.checks && r.invalid[0].fields.includes('checksum')))
  }
  for (let i = 0; i < 4; i++) {
    write(i, 0)
    unlinkSync(write(i, 2))
  }
  assert(!run().ok)
  assert(run().rows.every(r => r.sequence === null && r.missing[0] === 2))
  assert.throws(() => recountBeats(pair, seats.with(3, seats[0])), /Repeated log/)
  assert.throws(() => recountBeats({ ...pair, reports: [] }, seats))
  assert.throws(() => recountBeats({ ...pair, reports: [...pair.reports, ...pair.reports] }, seats))
})
