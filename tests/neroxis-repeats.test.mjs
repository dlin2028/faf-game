import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import duel from '../spec/reference/scenario-duel.json' with { type: 'json' }
import { table } from '../tools/differential/tables.mjs'
import { syrtis132Pins, threeFields } from '../tools/neroxis-field.mjs'
import { rosterGroupNames, verifyCommands, verifySmallInputs, verifySmallStates, writerReceipt } from '../tools/neroxis-recheck.mjs'

const fixture = name => new URL('../spec/reference/fixtures/' + name, import.meta.url)
const data = name => JSON.parse(readFileSync(fixture(name + '.json')))
const installed = { scenarios: [
  { id: duel.id, title: duel.title, slots: duel.starts.length, scenarioFile: duel.expected.scenarioFile }, ...threeFields,
] }
for (const [suite, panel, source, route, lag] of [
  ['T634', 'T756', 'player', 'playerOnRef', { teams: 0, six: 2 }],
  ['T795', 'T795', 'reference', 'refSelf', { teams: 1, six: 1 }],
]) {
  const repeats = data(suite + '/writers')

  test(panel + ' admits its two repeats without filling gaps in the original files', () => {
    const pins = repeats.map(r => r.replay)
    assert.deepEqual(rosterGroupNames(pins), ['teams-' + source, 'six-' + source])
    assert.deepEqual(rosterGroupNames(pins.toReversed()), ['six-' + source, 'teams-' + source])
    assert.throws(() => rosterGroupNames([pins[0], pins[0]]))
    for (const r of repeats) {
      const original = data('T' + r.suite + '/' + r.variant)
      for (const previous of [original.reference, original.player]) {
        assert.equal(previous.stored, r.checks - 1)
        assert.throws(() => writerReceipt(previous.replay))
      }
      const { bytes, sha256 } = r.replay
      assert.throws(() => writerReceipt({ bytes: bytes - 1, sha256 }))
      const match = writerReceipt(r.replay)
      assert.deepEqual([match.suite, match.name, match.source], [suite, r.variant, source])
      const recording = { file: r.replay, version: 3840, seed: r.seed,
        terrain: '/maps/' + r.field + '/' + r.field + '.scmap', playerArmies: r.players.map(p => p.army),
        header: r.header, commands: r.commands, orders: 0, closure: 'Advance', advances: r.advances }
      verifyCommands(match, recording)
      assert.throws(() => verifyCommands(match, { ...recording, advances: original[source].advances }))
      assert.throws(() => verifyCommands(match, { ...recording, commands: { sha256: original[source].rawCommandRegionSHA256 } }))
    }
  })

  test(panel + ' checks exact report placement and the earlier live state through both shutdown rows', () => {
    for (const r of repeats) {
      const match = writerReceipt(r.replay)
      const { writer } = match
      const header = {
        scenario: { Options: writer.options }, sources: [{ id: 0 }],
        armies: writer.armies.map(a => ({ id: a.id, sources: a.sources, setup: {
          ArmyName: a.name, PlayerName: a.player, Team: a.team, Faction: a.faction,
          StartSpot: a.start, Civilian: a.civilian, AIPersonality: a.personality,
        } })),
      }
      const reports = table(fixture(suite + '/' + r.variant + '.tsv')).map(t => ({
        beat: +t.beat, digest: t.digest, source: +t.source, offset: +t.offset, priorAdvances: +t.priorAdvances,
      }))
      const check = rows => verifySmallInputs(match, installed, header, rows)
      check(reports)
      const changed = { ...match, source: source === 'reference' ? 'player' : 'reference' }
      assert.throws(() => verifySmallInputs(changed, installed, header, reports))
      const last = reports.at(-1)
      assert.equal(last.priorAdvances - last.beat, lag[r.variant])
      assert.throws(() => check(reports.slice(0, -1)))
      for (const change of [{ source: 1 }, { offset: last.offset + 1 }, { digest: '0'.repeat(32) },
        { priorAdvances: last.priorAdvances + 1, offset: last.offset + 7 }]) {
        assert.throws(() => check(reports.with(-1, { ...last, ...change })))
      }
      const live = table(fixture(match.liveSuite + '/' + r.variant + '-live.tsv'))
      const states = live.map(row => row.beat + ' ' + row.reference_state)
      for (const row of match.expected.shutdown) states.push(row.beat + ' ' + row.state)
      const checks = reports.map(t => t.beat + ' ' + t.digest).join('\n')
      verifySmallStates(match, states.join('\n'), checks)
      assert.throws(() => verifySmallStates(match, states.with(-3, '-').join('\n'), checks))
      assert.throws(() => verifySmallStates(match, states.slice(0, -1).join('\n'), checks))
    }
  })

  test(panel + ' installed reads retain all 806 checks and the 20 army result beats', () => {
    const readers = table(fixture(panel + '/readers.tsv'))
    const outcomes = table(fixture(panel + '/outcomes.tsv'))
    const expected = []
    assert.equal(readers.length, 4)
    for (const [kit, manifest] of Object.entries(syrtis132Pins)) {
      for (const r of repeats) {
        const name = r.variant
        const prior = data('T' + r.suite + '/' + name).readers[route]
        const rows = readers.filter(row => row.kit === kit && row.name === name)
        assert.equal(rows.length, 1)
        const [row] = rows
        assert.deepEqual([row.suite, row.source, row.replay, row.manifest, row.exe, row.registry],
          [suite, source, r.replay.sha256, manifest, r.reader, prior.registrySHA256])
        assert.deepEqual([+row.advances, +row.end, +row.states, +row.checks, +row.reports],
          [r.advances, r.end, r.states + 2, r.checks, r.checks])
        assert.deepEqual([+row.desyncs, +row.changedReads, +row.faults, +row.warnings],
          [0, 0, prior.scriptFaults, Object.values(r.faults.reader).reduce((sum, n) => sum + n, 0)])
        assert.deepEqual([row.state, row.computed, row.lanes, row.sync],
          ['state.txt', 'checks.txt', 'lanes.csv', 'sync.bin'].map(path => r.trace[path].sha256))
        assert.equal(row.computed, r.serverChecks)
        assert.equal(row.init, readers[0].init)
        for (const field of ['init', 'launch', 'access', 'log']) assert.match(row[field], /^[a-f0-9]{64}$/)
        for (const { army, result, beat } of r.timings) {
          expected.push({ name, source, kit, army: String(army), result, beat: String(beat) })
        }
      }
    }
    assert.deepEqual(outcomes, expected)
  })
}

test('T795 preserves both incomplete attempts and the complete reference reads', () => {
  const attempts = table(fixture('T795/attempts.tsv'))
  const seen = table(fixture('T795/identities.tsv'))
  const outcomes = table(fixture('T795/reference-outcomes.tsv'))
  const writers = data('T795/writers')
  const readers = data('T795/reference-readers')
  assert.equal(attempts.length, 4)
  assert.equal(new Set(attempts.map(r => r.replay)).size, 4)
  assert.equal(readers.length, 2)
  assert.equal(outcomes.length, 10)
  assert.equal(seen.length, 6)
  for (const [i, w] of writers.entries()) {
    const r = readers[i]
    const original = data('T' + w.suite + '/' + w.variant)
    const { reference, readers: { refSelf } } = original
    const [a, b] = attempts.filter(t => t.name === w.variant)
    assert.deepEqual([a.attempt, b.attempt, a.complete, b.complete], ['1', '2', 'false', 'true'])
    for (const t of [a, b]) {
      assert.deepEqual([t.status, t.init, t.match, t.header, t.state, t.digests],
        ['0', reference.initSHA256, reference.matchSHA256, reference.rawHeaderSHA256,
          reference.stateSHA256, reference.checkSHA256])
      assert.deepEqual([+t.states, +t.end, +t.checks], [w.end + 1, w.end, w.checks])
    }
    const last = (w.checks - 1) * 50
    assert.deepEqual([+a.missing, +a.stored, +a.advances, +a.lastBeat], [last, w.checks - 1, w.states, last - 50])
    assert.throws(() => writerReceipt({ bytes: +a.bytes, sha256: a.replay }))
    assert.deepEqual([b.missing, +b.stored, +b.advances, +b.lastBeat, +b.lastPrior],
      ['-', w.checks, w.advances, last, w.timing.lastPrior])
    assert.deepEqual([b.replay, +b.bytes, b.commands], [w.replay.sha256, w.replay.bytes, w.commands.sha256])
    assert.deepEqual([r.name, r.suite, r.attempt, r.registrations], [w.variant, w.suite, 2, 5334])
    assert.deepEqual([r.earlier, r.earlierReader, r.player],
      [reference.replay.sha256, refSelf.recording, data('T634/writers')[i].replay.sha256])
    assert.deepEqual(r.sync, refSelf.sync)
    assert.deepEqual(r.shutdown, refSelf.shutdown)
    assert.deepEqual(outcomes.filter(o => o.name === w.variant).map(o => [+o.index, +o.army, o.result, +o.beat]),
      r.sync.events.map((o, i) => [i + 1, o.army, o.result, o.beat]))
    assert.deepEqual(w.timings, r.sync.players)
    const identities = seen.filter(t => t.name === w.variant)
    assert.deepEqual(identities.map(t => [t.attempt, t.role]), [['1', 'server'], ['2', 'server'], ['2', 'reference']])
    for (const t of identities) {
      assert.equal(t.mounts, '22')
      assert.equal(t.init, w.initSHA256)
      assert.equal(t.exe, t.role === 'server' ? w.writer : w.reader)
      assert.equal(t.oldWarnings, t.warnings)
      assert.equal(t.firstWarningDifference, '-')
    }
  }
})

test('T795 repeated file requests change counts without changing the observed providers', () => {
  const access = table(fixture('T795/access.tsv'))
  const changes = table(fixture('T795/changed.tsv'))
  const delta = table(fixture('T795/operation-deltas.tsv'))
  assert.equal(changes.length, 12)
  assert(changes.every(t => t.positive === '0'))
  assert.deepEqual(access.map(r => [r.name, +r.unique_payloads, +r.operationsFirstDifferent]),
    [['teams', 5588, 10135], ['six', 5717, 10438]])
  for (const a of access) {
    assert.deepEqual([a.payloadsEqual, a.operationsEqual], ['true', 'false'])
    assert.deepEqual([a.unexpected_sources, a.missing_field_inputs, a.changedReads], ['0', '0', '0'])
  }
  assert.deepEqual(delta.map(r => [r.name, r.operation, +r.mount, +r.fresh - +r.old]), [
    ['teams', 'read', 16, 3], ['teams', 'read', 16, 1], ['teams', 'stat', 17, 1],
    ['six', 'read', 16, 1], ['six', 'stat', 6, 1],
  ])
})
