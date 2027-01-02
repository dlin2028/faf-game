import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'

const rows = name => table(new URL('../spec/reference/fixtures/' + name + '.tsv', import.meta.url))
const games = rows('T762/games').filter(g => g.stop !== '-')
const recordings = rows('T762/writers')
const clean = rows('T762/readers')
const desktops = rows('T770/desktop')
const events = rows('T770/events')
const installed = rows('T770/installed')
const pins = rows('T688/inputs')
const kits = rows('T744/verification')
const digest = /^[0-9a-f]{64}$/
const roles = ['host', 'guest']
const observers = ['North', 'South']

test('T770 exchanges all four native Stop recordings on the opposite desktop', () => {
  assert.deepEqual(games.map(g => [g.id, g.player]), [['m01', 'host'], ['m03', 'guest']])
  assert.equal(desktops.length, 4)
  assert.equal(events.length, 24)
  for (const key of ['source', 'receipt', 'log']) assert.equal(new Set(desktops.map(d => d[key])).size, 4)
  for (const g of games) {
    const loser = roles.indexOf(g.player)
    const winner = 1 - loser
    for (const writer of roles) {
      const w = recordings.find(r => r.id === g.id && r.role === writer)
      const d = desktops.find(t => t.id === g.id && t.writer === writer)
      assert.equal(d.source, w.sha256)
      const x86 = writer === g.player
      assert.equal(d.role, x86 ? g.peer : g.player)
      assert.equal(d.reader, x86 ? 'peer' : 'player')
      const app = pins.find(p => x86 ? p.scope === 'private' && p.input === 'ForgedAlliance.exe'
        : p.scope === 'Player' && p.input === 'main_x64.exe')
      assert.equal(d.app, app.observed_sha256)
      assert.equal(d.app, app.required_sha256)
      assert.deepEqual([d.revision, d.faults, d.exit, d.forced], ['3840', '0', '0', 'false'])
      assert.deepEqual([d.mounts, d.seconds, d.warnings, d.traces],
        x86 ? ['23', '43', '6', '0'] : ['11', '-', '7', '1'])
      for (const key of ['init', 'receipt', 'log']) assert.match(d[key], digest)
      const sequence = events.filter(e => e.id === g.id && e.reader === d.reader)
      assert.deepEqual(sequence.map(e => [e.observer, e.type, e.army, e.result]), [
        ...observers.map(o => [o, 'GameResult', String(loser + 1), 'defeat -10']),
        ...observers.map(o => [o, 'GameResult', String(winner + 1), 'victory 10']),
        ...[winner, loser].map(i => [observers[i], 'GameEnded', '-', '-']),
      ])
      for (const [i, e] of sequence.entries()) {
        assert.equal(+e.n, i + 1)
        assert(+e.line > (i ? +sequence[i - 1].line : 0) && +e.line < +d.score)
      }
    }
  }
})

test('T770 repeats each file on both installations and matches every clean stream', () => {
  assert.equal(installed.length, 8)
  assert.equal(new Set(installed.map(t => t.receipt)).size, 4)
  for (const g of games) for (const writer of roles) {
    const original = clean.filter(t => t.id === g.id && t.writer === writer)
    assert.equal(original.length, 2)
    const pair = installed.filter(t => t.id === g.id && t.writer === writer)
    assert.deepEqual(pair.map(t => t.reader), ['player', 'independent'])
    assert.equal(pair[0].receipt, pair[1].receipt)
    for (const r of pair) {
      assert.equal(r.manifest, kits.find(k => k.installation.toLowerCase() === 't744-' + r.reader).manifestSHA256)
      assert.match(r.receipt, digest)
      assert.deepEqual([r.role, r.commands, r.orders, r.move, r.stop, r.end],
        [g.player, g.commands, '2', g.move, g.stop, g.end])
      for (const t of original) {
        assert.equal(r.recording, t.input)
        assert.equal(+r.states, +t.live + +t.later)
        assert.equal(r.checks, t.checks)
        assert.equal(r.reports, t.ticks)
        for (const key of ['state', 'lanes', 'sync', 'registry']) assert.equal(r[key], t[key])
      }
    }
  }
})
