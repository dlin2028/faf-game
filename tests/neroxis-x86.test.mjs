import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'

const rows = name => table(new URL('../spec/reference/fixtures/' + name + '.tsv', import.meta.url))
const desktop = rows('T754/desktop')
const events = rows('T754/events')
const writers = rows('T746/recordings')
const matches = rows('T746/trials')
const original = rows('T688/inputs').find(r => r.scope === 'private' && r.input === 'ForgedAlliance.exe')

test('T754 checks both unlogged Player recordings with the original local x86 reader', () => {
  assert.deepEqual(desktop.map(t => [t.id, t.writer]), [['m51', 'host'], ['m52', 'guest']])
  for (const t of desktop) {
    const match = matches.find(m => m.id === t.id)
    assert.equal(match.logged, 'false')
    assert.equal(match.player, t.writer)
    assert.equal(t.input, writers.find(w => w.id === t.id && w.writer === match.player).sha256)
    assert.equal(t.commands, match.commandsSha256)
    assert.equal(t.reader, original.observed_sha256)
    assert.equal(t.reader, original.required_sha256)
    assert.equal(t.before, t.after)
    for (const key of ['before', 'observation', 'log']) assert.match(t[key], /^[0-9a-f]{64}$/)
    assert.deepEqual([t.revision, t.mounts, t.seconds, t.warnings, t.traces, t.errors], ['3840', '23', '43', '6', '0', '0'])
    assert.deepEqual([t.tcp, t.udp, t.closed, t.forced, t.exit], ['false', 'false', 'true', 'false', '0'])
    assert.deepEqual([t.firstDifference, t.selectedFixes, t.terminalBeat], ['-', '-', '-'])
  }
})

test('T754 keeps both observers, indexed results and end notices without borrowing x64 timings', () => {
  assert.equal(events.length, 12)
  for (const t of desktop) {
    const lost = t.writer === 'host' ? 1 : 2
    const timeline = events.filter(e => e.id === t.id)
    assert.equal(timeline.length, 6)
    assert(timeline.every((e, i) => e.beat === '-' && +e.line < +t.scoreLine && (!i || +timeline[i - 1].line < +e.line)))
    for (const observer of ['North', 'South']) {
      const seen = timeline.filter(e => e.observer === observer).map(e => [e.event, e.army, e.result])
      assert.deepEqual(seen, [
        ['GameResult', String(lost), 'defeat -10'],
        ['GameResult', String(3 - lost), 'victory 10'],
        ['GameEnded', '-', '-'],
      ])
    }
  }
})
