import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { read } from '../T33/revision.mjs'
import { loadSeries } from '../T52/verify.mjs'

const t = file => read(import.meta.url, file)
const before = loadSeries(new URL('../T86/', import.meta.url))
const after = loadSeries(import.meta.url)
const commands = t('commands'), faults = t('exceptions'), tails = t('tails')
const older = t('../T86/delivery')
const full = t('../T115/recordings').slice(-2)
const sum = (rows, key) => rows.reduce((n, r) => n + Number(r[key]), 0)
const list = (r, fields) => fields.map(k => r[k])

function delivery(rows) {
  assert.deepEqual(rows.map(r => r.case), after.fresh.map(r => r.case))
  for (const [i, c] of rows.entries()) {
    const a = before.fresh[i], b = after.fresh[i], x = after.compare[i]
    assert.equal(c.header_bytes, older[i].header_bytes)
    assert.match(c.header_sha256, /^[a-f0-9]{64}$/)
    assert.deepEqual([c.prior_advances, c.current_advances], [a.advances, b.advances])
    const end = Math.min(+a.last, +b.last)
    assert.equal(+c.end, end)
    const inputs = Buffer.alloc(4 + 7 * end)
    inputs.set([1, 4, 0, 0])
    inputs.fill(Buffer.from([0, 7, 0, 1, 0, 0, 0]), 4)
    assert.equal(+c.input_bytes, inputs.length)
    assert.equal(c.input_sha256, hash('sha256', inputs))
    const scheduled = Math.floor(end / 50) + 1
    const gap = r => r.missing !== '-' && +r.missing <= end
    const missing = new Set([a, b].filter(gap).map(r => r.missing))
    assert.equal(+c.common, scheduled - missing.size)
    assert.equal(c.sim32_only, gap(b) && !gap(a) ? b.missing : '-')
    assert.equal(c.sim34_only, gap(a) && !gap(b) ? a.missing : '-')
    for (const [game, data, suffix, later] of [[a, before, c.prior_suffix, c.later32], [b, after, c.current_suffix, c.later34]]) {
      assert.equal(+suffix, +game.advances - end)
      assert.equal(+later, +game.reports - scheduled + Number(gap(game)))
      const bytes = Number(c.header_bytes) + inputs.length + 7 * suffix + 23 * game.reports
      assert.equal(bytes, +data.outcome[i].capture_bytes)
    }
    assert.equal(c.first_payload, x.first_check)
    assert.equal(c.payload, x.changed_checks)
    assert.ok(+c.moved > 0 && +c.moved < +c.common && Number.isInteger(+c.moved))
    assert.ok([50, 100, 150].includes(+c.first_moved))
    assert.ok(+c.first_moved / 50 + +c.moved <= scheduled)
    if (c.case === 'A29') {
      for (const [j, game] of [a, b].entries()) {
        const rec = full[j]
        assert.equal(rec.run, ['32', '34'][j])
        assert.equal(rec.header_sha256, c.header_sha256)
        assert.equal(rec.header_bytes, c.header_bytes)
        assert.deepEqual(list(rec, ['replay_sha256', 'last', 'advances', 'reports']),
          list(game, ['replay_sha256', 'last', 'advances', 'reports']))
      }
      assert.deepEqual([+c.moved, +c.payload, +c.first_payload, +c.later32], [708, 290, 21550, 268])
    } else assert.equal(c.input_sha256, older[i].input_sha256)
  }
  assert.deepEqual(['common', 'moved', 'payload', 'later32', 'later34'].map(k => sum(rows, k)), [12155, 11143, 290, 269, 5])
  assert.deepEqual([sum(after.fresh, 'advances'), sum(after.runs, 'same_beat_reports'), sum(after.runs, 'extra_advances')],
    [607141, 1351, 441])
}

function exceptions(rows) {
  assert.deepEqual(rows.map(r => [r.case, r.kind, +r.beat]), [
    ['A30', 'missing', 24150], ['A08', 'extra', 10650], ['A54', 'extra', 8200], ['A39', 'extra', 6700],
    ['A01', 'missing', 9250], ['A02', 'missing', 13200], ['A38', 'extra', 9300], ['A43', 'extra', 9100]
  ])
  assert.deepEqual(rows.map(r => r.case), after.fresh.filter(r => r.verdict !== 'pass').map(r => r.case))
  for (const f of rows) {
    const i = after.fresh.findIndex(r => r.case === f.case)
    const game = after.fresh[i], old = before.fresh[i], check = tails[i * 2 + 1]
    assert.equal(game[f.kind], f.beat)
    assert.equal(f.end, game.last)
    const present = f.kind === 'extra'
    assert.equal(present, +f.beat > +game.last)
    assert.match(present ? f.stored : f.computed, /^[a-f0-9]{32}$/)
    if (present) {
      assert.equal(f.after, after.runs[i].last_report_after)
      assert.equal(f.computed, '-')
      assert.equal(f.reader, check.current)
      if (f.reader !== '-') {
        assert.equal(f.beat, check.new_start)
        assert.equal(f.stored, f.reader)
      } else assert.ok(+f.beat > +game.last + 2)
    } else {
      assert.deepEqual([f.after, f.stored], ['-', '-'])
      assert.equal(f.reader, f.computed)
    }
    const previous = present ? old.extra === f.beat : old.missing !== f.beat
    assert.equal(f.previous, previous ? f.reader : '-')
  }
  assert.deepEqual(rows.filter(r => r.reader === '-').map(r => r.case), ['A08', 'A43'])
}

test('T111 checks both streams through the common end and counts every later report', () => delivery(commands))
test('T111 separates missing reports, shutdown checks and unobserved extras', () => exceptions(faults))
for (const [label, table, verify, mutate] of [
  ['changed command', commands, delivery, r => r[1].input_sha256 = r[0].input_sha256],
  ['missing report', commands, delivery, r => r[0].common = '720'],
  ['invented delivery', faults, exceptions, r => r[0].after = '24155'],
  ['unobserved check', faults, exceptions, r => r[1].reader = r[1].stored],
  ['changed shutdown check', faults, exceptions, r => r[2].stored = r[1].stored]
]) {
  test('T111 rejects ' + label, () => {
    const copy = structuredClone(table)
    mutate(copy)
    assert.throws(() => verify(copy), assert.AssertionError)
  })
}
