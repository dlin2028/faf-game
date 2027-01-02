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
const repeats = data('T634/writers')

test('T756 admits two specific Player repeats without filling gaps in the original files', () => {
  const pins = repeats.map(r => r.replay)
  assert.deepEqual(rosterGroupNames(pins), ['teams-player', 'six-player'])
  assert.deepEqual(rosterGroupNames(pins.toReversed()), ['six-player', 'teams-player'])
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
    assert.deepEqual([match.suite, match.name, match.source], ['T634', r.variant, 'player'])
    const recording = { file: r.replay, version: 3840, seed: r.seed,
      terrain: '/maps/' + r.field + '/' + r.field + '.scmap', playerArmies: r.players.map(p => p.army),
      header: r.header, commands: r.commands, orders: 0, closure: 'Advance', advances: r.advances }
    verifyCommands(match, recording)
    assert.throws(() => verifyCommands(match, { ...recording, advances: original.player.advances }))
    assert.throws(() => verifyCommands(match, { ...recording, commands: { sha256: original.player.rawCommandRegionSHA256 } }))
  }
})

test('T756 checks exact report placement and the earlier live state through both shutdown rows', () => {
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
    const reports = table(fixture('T634/' + r.variant + '.tsv')).map(t => ({
      beat: +t.beat, digest: t.digest, source: +t.source, offset: +t.offset, priorAdvances: +t.priorAdvances,
    }))
    const check = rows => verifySmallInputs(match, installed, header, rows)
    check(reports)
    const last = reports.at(-1)
    assert.equal(last.priorAdvances - last.beat, r.variant === 'teams' ? 0 : 2)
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

test('T756 installed reads retain all 806 checks and the 20 army result beats', () => {
  const readers = table(fixture('T756/readers.tsv'))
  const outcomes = table(fixture('T756/outcomes.tsv'))
  const expected = []
  assert.equal(readers.length, 4)
  for (const [kit, manifest] of Object.entries(syrtis132Pins)) {
    for (const r of repeats) {
      const name = r.variant
      const prior = data('T' + r.suite + '/' + name).readers.playerOnRef
      const rows = readers.filter(row => row.kit === kit && row.name === name)
      assert.equal(rows.length, 1)
      const [row] = rows
      assert.deepEqual([row.suite, row.source, row.replay, row.manifest, row.exe, row.registry],
        ['T634', 'player', r.replay.sha256, manifest, r.reader, prior.registrySHA256])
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
        expected.push({ name, source: 'player', kit, army: String(army), result, beat: String(beat) })
      }
    }
  }
  assert.deepEqual(outcomes, expected)
})
