import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'

const rows = name => table(new URL('../spec/reference/fixtures/' + name + '.tsv', import.meta.url))
const original = rows('T688/inputs').find(r => r.scope === 'private' && r.input === 'ForgedAlliance.exe')
const games = [
  { read: 'T754', live: 'T746', seconds: '43', warnings: '6' },
  { read: 'T760', live: 'T757', seconds: '351', warnings: '8' },
]

function results(t, combat) {
  if (combat) {
    const ordered = combat.filter(e => e.id === t.id)
    assert.deepEqual(ordered.map(e => [e.index, e.army, e.result]), [
      ['0', '1', 'defeat -10'], ['1', '2', 'defeat -10'],
    ])
    return ordered.map(e => ['GameResult', e.army, e.result])
  }
  const lost = t.writer === 'host' ? 1 : 2
  return [
    ['GameResult', String(lost), 'defeat -10'],
    ['GameResult', String(3 - lost), 'victory 10'],
  ]
}

for (const { read, live, seconds, warnings } of games) {
  const desktop = rows(read + '/desktop')
  const events = rows(read + '/events')
  const writers = rows(live + '/recordings')
  const matches = rows(live + '/trials')
  const combat = live === 'T757' && rows(live + '/events')

  test(read + ' checks both unlogged Player recordings with the original local x86 reader', () => {
    assert.deepEqual(desktop.map(t => [t.id, t.writer]), [['m51', 'host'], ['m52', 'guest']])
    for (const t of desktop) {
      const match = matches.find(m => m.id === t.id)
      assert.equal(match.logged, 'false')
      assert.equal(match.player, t.writer)
      assert.equal(t.input, writers.find(w => w.id === t.id && w.writer === match.player).sha256)
      assert.equal(t.commands, match.commandsSha256)
      assert.equal(t.reader, original.observed_sha256)
      assert.equal(t.reader, original.required_sha256)
      assert.equal(t.commit, 'd0f37b8a19aa1e6986edbe009a43652a25b37ab6')
      assert.equal(t.before, t.after)
      for (const key of ['before', 'observation', 'log']) assert.match(t[key], /^[0-9a-f]{64}$/)
      assert.deepEqual([t.revision, t.mounts, t.seconds, t.warnings, t.traces, t.errors], ['3840', '23', seconds, warnings, '0', '0'])
      assert.deepEqual([t.tcp, t.udp, t.closed, t.forced, t.exit], ['false', 'false', 'true', 'false', '0'])
      assert.deepEqual([t.firstDifference, t.selectedFixes, t.terminalBeat], ['-', '-', '-'])
    }
  })

  test(read + ' keeps both observers, indexed results and end notices without borrowing x64 timings', () => {
    assert.equal(events.length, 12)
    for (const t of desktop) {
      const timeline = events.filter(e => e.id === t.id)
      assert.equal(timeline.length, 6)
      assert(timeline.every((e, i) => e.beat === '-' && +e.line > 0 && +e.line < +t.scoreLine && (!i || +timeline[i - 1].line < +e.line)))
      for (const observer of ['North', 'South']) {
        const seen = timeline.filter(e => e.observer === observer).map(e => [e.event, e.army, e.result])
        assert.deepEqual(seen, [...results(t, combat), ['GameEnded', '-', '-']])
      }
    }
  })
}
