import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../spec/reference/audit.mjs'
import { syrtis132Pins } from '../tools/neroxis-field.mjs'
import { commanderTravel } from '../tools/neroxis-orders.mjs'

const root = new URL('../spec/reference/fixtures/T746/', import.meta.url)
const file = name => readFileSync(new URL(name, root))
const table = name => records(file(name + '.tsv').toString(), name)
const trials = table('trials')
const rows = (name, id) => table(name).filter(r => r.id === id)
const unique = (items, key) => new Set(items.map(r => r[key])).size
const roles = ['host', 'guest']
const pairings = ['original', 'player'].flatMap(p => roles.map(w => [p, w])).sort()
const word = v => Buffer.from(v, 'hex').readFloatBE()
const hex = /^[a-f0-9]{64}$/

test('T746 binds local launches to checked profiles, input identities and the recorded fix mask', () => {
  const inputs = table('inputs')
  const mounts = table('reference-mounts')
  const setup = table('reference-setup')
  assert.equal(inputs.length, 48)
  assert(inputs.every(r => r.status === 'match' && r.observed_sha256 === r.required_sha256))
  assert.equal(inputs[0].observed_sha256, syrtis132Pins.player)
  const identities = scope => inputs.filter(r => r.scope === scope).map(r => [r.input, r.bytes, r.required_sha256])
  assert.equal(identities('Neroxis-player').length, 7)
  assert.deepEqual(identities('Neroxis-player'), identities('Neroxis-vault'))
  assert.deepEqual(identities('PlayerFAF'), identities('FAF'))
  assert.equal(setup.length, 24)
  assert.equal(mounts.length, 70)
  for (const t of trials) {
    const entries = setup.filter(r => r.trial === t.id)
    const writers = rows('recordings', t.id)
    assert.deepEqual(entries.filter(r => r.side === 'reader').map(r => [r.profile, r.writer]).sort(), pairings)
    assert.deepEqual(entries.filter(r => r.side === 'desktop').map(r => r.writer).sort(), ['guest', 'host'])
    for (const r of entries) {
      const desktop = r.side === 'desktop'
      const expected = (desktop ? 11 : 10) + (r.profile === 'original' ? 12 : 0)
      const mounted = mounts.filter(m => m.config === r.profile + '-' + r.side)
      assert.equal(+r.declared, expected)
      assert.equal(+r.observed, expected + 1)
      assert.deepEqual(mounted.map(m => +m.index), Array.from({ length: expected + 1 }, (_, i) => i + 1))
      assert.equal(mounted.at(-1).mount, '/scfa/')
      assert.equal(mounted.some(m => ['original', 'Neroxis-vault'].includes(m.source)), r.profile === 'original')
      assert.deepEqual([r.mask, r.origin, r.peerFeatures],
        ['0x1F', 'launch-record', desktop ? '0000000000001b20' : '-'])
      assert.equal(r.executable_sha256, inputs.find(i => i.input === (desktop ? 'main_x64.exe' : 'headless_x64.exe')).observed_sha256)
      const writer = writers.find(w => w.writer === r.writer)
      assert.equal(writer.sha256, r.replay_sha256)
      if (desktop) {
        assert.equal(r.profile, r.writer === t.player ? 'player' : 'original')
        assert.equal(r.init_sha256, writer.init)
        assert.equal(writer.bind, '127.0.0.1')
      }
      assert.equal(r.traces, '1')
      assert.equal(+r.errors + +r.desync, 0)
    }
  }
  for (const s of table('reference-warnings')) {
    const group = setup.filter(r => r.signature === s.signature)
    assert.equal(group.length, +s.occurrences)
    assert(group.every(r => +r.warnings === s.ordered_warnings.split(',').length))
  }
})

test('T746 compares both directions of every pair through end and leaves suffix differences visible', () => {
  assert.deepEqual(trials.map(t => [t.id, t.player, t.logged]), [
    ['m01', 'host', 'true'], ['m02', 'guest', 'true'], ['m51', 'host', 'false'], ['m52', 'guest', 'false'],
  ])
  assert.equal(unique(trials, 'seed'), 4)
  assert.equal(unique(table('recordings'), 'sha256'), 8)
  let through = 0
  for (const t of trials) {
    const opposite = rows('opposite', t.id)
    const writers = rows('recordings', t.id)
    assert.deepEqual(writers.map(r => r.writer), roles)
    assert.deepEqual(opposite.map(p => [p.reader, p.writer]).sort(), [['guest', 'host'], ['host', 'guest']])
    for (const p of opposite) {
      const reader = writers.find(w => w.writer === p.reader)
      assert.equal(p.provider, p.reader === t.player ? 'player' : 'original')
      assert.equal(p.source, writers.find(w => w.writer === p.writer).sha256)
      assert.equal(p.executable, reader.executable)
      assert.deepEqual([p.exit, p.faults, p.score, p.endEvents], ['0', '0', 'true', '2'])
      const extra = Number(t.logged === 'false' && p.reader === 'host')
      assert.deepEqual([+p.listener106, +p.replay106, +p.liveWarnings, +p.warnings], [extra, 0, 7 + extra, 7])
    }
    const beats = rows('beats', t.id)
    if (t.logged === 'false') {
      assert.equal(beats.length, 0)
      continue
    }
    assert.deepEqual(beats.map(r => r.seat), ['host', 'guest', 'host-reader', 'guest-reader'])
    assert.equal(unique(beats, 'sequence'), 1)
    for (const b of beats) {
      through += +b.throughEnd
      assert.match(b.sequence, hex)
      assert.equal(+b.throughEnd, +t.end + 1)
      assert.equal(+b.files, +b.throughEnd + +b.tail)
      assert.equal(+b.bytes, t.id === 'm01' ? 14718086 : 14648743)
      assert.equal(b.beforeHeader, rows('moves', t.id).map(m => +m.move + 1).join(' '))
      assert.equal(b.checks, t.checks)
      assert.equal(b.firstTail, roles.includes(b.seat) ? '-' : '440')
      if (b.firstTail !== '-') assert(+b.firstTail > +t.end && +b.tailUnequal > 0)
    }
  }
  assert.equal(through, 3488)
})

test('T746 reconstructs two approaches from exact script samples independently of replay advances', () => {
  assert.equal(hash('sha256', file('move.steps')), 'fd5e8f4dcd2415bb7fb6b0954fb5474141799dcf50b57586446306411be56037')
  assert.equal(hash('sha256', file('peer.steps')), '1eafc7c2f040eec876206a1b35e9a56a1440393985c322fbeea6ea359d7ae62a')
  for (const t of trials) {
    const raw = rows('moves', t.id)
    const moves = raw.map(m => ({ source: +m.source, entity: +m.entity, priorAdvances: +m.move,
      position: m.xyz.split(' ').map(word) }))
    const order = { priorAdvances: +t.finish, source: roles.indexOf(t.player) }
    assert.deepEqual(moves.map(m => m.source), [1 - order.source, order.source])
    assert(+raw[0].offset < +raw[1].offset && +raw[0].move < +raw[1].move)
    assert(+t.finish < +t.defeat && +t.defeat < +t.victory && +t.victory < +t.end && +t.end < +t.advances)
    const input = { moves, order, end: +t.end, scope: 'two-seat' }
    const samples = rows('motion', t.id)
    const travel = commanderTravel(input, samples)
    for (const m of raw) {
      const result = travel.find(r => r.entity === +m.entity)
      assert.deepEqual(result, { entity: +m.entity, first: +m.first, closest: +m.closest,
        initialSquared: +m.initialSquared, closestSquared: +m.closestSquared })
      assert.equal(+m.first, +m.move + 4)
      assert(+m.closestSquared > 0 && +m.closestSquared < 1)
    }
    assert.throws(() => commanderTravel({ ...input, moves: moves.slice(0, 1) }, samples))
  }
})

test('T746 matches both native writers on the original profile and both installed packages', () => {
  let observations = 0
  let live = 0
  for (const t of trials) {
    const readers = rows('readers', t.id)
    const installed = rows('installed', t.id)
    const moves = rows('moves', t.id)
    const checks = rows('checks', t.id)
    const sources = rows('recordings', t.id)
    assert.deepEqual(readers.map(r => [r.profile, r.writer]).sort(), pairings)
    assert.deepEqual(installed.map(r => [r.reader, r.writer]).sort(), [
      ['independent', 'guest'], ['independent', 'host'], ['player', 'guest'], ['player', 'host'],
    ])
    assert.equal(checks.length, Math.floor(+t.end / 50) + 1)
    const lines = checks.map((r, i) => {
      assert.equal(+r.beat, 50 * i)
      assert.equal(r.host, r.beat)
      assert.equal(r.guest, r.beat)
      assert.match(r.digest, /^[a-f0-9]{32}$/)
      return r.beat + ' ' + r.digest + '\r\n'
    })
    assert.equal(readers[0].reports, hash('sha256', lines.join('')))
    for (const r of readers) {
      const writer = sources.find(s => s.writer === r.writer)
      assert.equal(writer.sha256, r.pre)
      assert.equal(r.pre, r.post)
      assert.equal(+r.desync + +r.errors, 0)
      assert.equal(+r.observed, 2 * Math.min(435, +t.end + 1))
      observations += +r.observed
      assert.equal(r.trace, readers[0].trace)
      live += +t.end + 1
    }
    for (const r of installed) {
      assert.equal(r.manifest, syrtis132Pins[r.reader])
      assert.equal(r.recording, sources.find(s => s.writer === r.writer).sha256)
      assert.equal(r.role, t.player)
      assert.equal(r.commands, t.commandsSha256)
      assert.equal(r.finish, t.finish)
      assert.equal(r.end, t.end)
      assert.deepEqual([r.move, r.move2], moves.map(m => m.move))
      assert.equal(+r.orders, 2)
      assert.match(r.receipt, hex)
    }
    for (const r of readers.concat(installed)) {
      assert.equal(+r.states, +t.end + 3)
      assert.equal(r.checks, t.checks)
      for (const k of ['state', 'reports', 'lanes', 'registry', 'sync']) {
        assert.match(r[k], hex)
        assert.equal(r[k], readers[0][k], k)
      }
    }
  }
  assert.equal(observations, 13920)
  assert.equal(live, 6976)
})
