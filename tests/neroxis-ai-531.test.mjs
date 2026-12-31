import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import duel from '../spec/reference/scenario-duel.json' with { type: 'json' }
import { table } from '../tools/differential/tables.mjs'
import { diagnosePlayback } from '../tools/evidence.mjs'
import { sha256 } from '../tools/files.mjs'
import { generatedPlan } from '../tools/neroxis-ai.mjs'
import { fieldName } from '../tools/neroxis.mjs'
import { mountFile } from '../tools/runtime.mjs'

const file = name => new URL('../spec/reference/fixtures/T531/' + name, import.meta.url)
const rows = name => table(file(name + '.tsv'))
const cases = {
  default: { option: 'Off', end: 6255, built: [409, 109], defeat: 6173, victory: 6225,
    advances: [6267, 6269], moved: 95, firstByte: 4654, syncBytes: 1122049 },
  norush: { option: '1', end: 6631, built: [426, 114], defeat: 6549, victory: 6601,
    advances: [6643, 6641], moved: 108, firstByte: 4666, syncBytes: 1170974 }
}
const writers = ['reference', 'player']
// Each reader identifies the writer of its input separately from its own data provider.
const readers = {
  refSelf: ['reference', 'reference'], refOnPlayer: ['reference', 'player'],
  playerOnRef: ['player', 'reference'], playerSelf: ['player', 'player']
}
const runs = ['refWriter', 'playerWriter', ...Object.keys(readers)]
const field = Object.fromEntries(rows('../T525/files').map(r => [r.role, r.vpath]))
const scenarios = [
  { id: duel.id, title: duel.title, slots: duel.starts.length, scenarioFile: duel.expected.scenarioFile },
  { id: fieldName, title: 'Syrtis Plateau', slots: 4, scenarioFile: field.scenario }
]
const pins = rows('../T289/providers')
const registry = rows('../T02/registry')
const registryHash = sha256(registry.map(r => r.ordinal + ' ' + r.identifier + '\r\n').join(''))
const fixes = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'
const digest = /^[a-f0-9]{64}$/
const complete = n => ({ left: n, right: n, firstUnequal: null, unequal: 0, firstMissing: null, matched: n })

test('T531 binds each writer and reader to its ordered T289 packages, field and runtime', () => {
  const archives = role => pins.filter(p => p.role === role).map(p => [p.input, '/', p.sha256])
  const manifest = rows('../T530/inputs').find(r => r.scope === 'Player' && r.input === 'manifest.json')
  assert.equal(manifest.pin, 'T529')
  assert.equal(manifest.observed_sha256, manifest.required_sha256)
  assert.equal(registry.length, 5334)
  const faf = archives('faf')
  const roots = {
    reference: [...faf, ...archives('reference'), ['vault', '/maps/' + fieldName + '/', sha256(readFileSync(file('../T525/files.tsv')))]],
    player: [...faf, ['content', '/', manifest.observed_sha256]]
  }
  const mounts = []
  const runtime = ['runtime', '/scfa/', '5995767eb26f091264e6eb353a5e9cea90ea0042f0d010bcd0a884d0039a3c54']
  for (const kind of ['server', 'reader']) for (const side of writers) {
    for (const [i, entry] of [...roots[side], runtime].entries()) mounts.push([side + '-' + kind, i + 1, ...entry])
  }
  assert.deepEqual(rows('mounts').map(m => [m.profile, +m.order, m.provider, m.virtual, m.identity]), mounts)
  for (const [name, expected] of [['identities', runs], ['access', Object.keys(readers)]]) {
    assert.deepEqual(rows(name).map(r => [r.case, r.run]), Object.keys(cases).flatMap(id => expected.map(run => [id, run])))
  }
  const operations = []
  for (const id of Object.keys(cases)) for (const [run, [, side]] of Object.entries(readers)) {
    const provider = side === 'reference' ? 'vault' : 'content'
    for (const role of ['terrain', 'save', 'script']) {
      operations.push([id, run, role === 'terrain' ? 'open' : 'map', provider, field[role]])
    }
  }
  assert.deepEqual(rows('field-operations').map(r => [r.case, r.run, r.operation, r.provider, r.vpath]), operations)
})

function checkRuns(id, game, match) {
  const receipts = rows('identities').filter(r => r.case === id)
  const access = rows('access').filter(r => r.case === id)
  const processes = { refWriter: game.reference, playerWriter: game.player, ...game.readers }
  assert.deepEqual(Object.keys(processes), runs)
  for (const r of receipts) {
    const p = processes[r.run]
    const playback = Object.hasOwn(readers, r.run)
    const [writer, side] = readers[r.run] ?? [null, r.run === 'refWriter' ? 'reference' : 'player']
    const ref = side === 'reference'
    const exe = playback ? 'headless_x64.exe' : 'server_x64.exe'
    const init = ref ? '12f2d24131ea9f8414b81922ca172b6691e0605c27343f104925807ee6cbf042' : sha256(mountFile())
    assert.equal(r.profile, side + (playback ? '-reader' : '-server'))
    assert.equal(+r.mounts, ref ? 22 : 11)
    assert.deepEqual([r.exe_sha256, r.init_sha256], [pins.find(pin => pin.input === exe).sha256, init])
    assert.deepEqual([p.exeSHA256, p.initSHA256, p.filesSHA256], [r.exe_sha256, r.init_sha256, r.files_sha256])
    assert(Date.parse(r.start_utc) < Date.parse(r.end_utc))
    if (['playerWriter', 'playerSelf'].includes(r.run)) {
      assert(p.elapsedMs > 0 && p.started === null && p.finished === null)
    } else assert.deepEqual([p.started, p.finished], [r.start_utc, r.end_utc])
    for (const hash of [p.launchSHA256, p.filesSHA256, p.logSHA256]) assert.match(hash, digest)
    assert.deepEqual([p.status, p.scriptFaults, p.faults], [0, 0, { otherWarning: 7, preferences: 1 }])
    const input = playback ? game[writer].replay : { bytes: match.length, sha256: sha256(match) }
    assert.deepEqual([+r.input_bytes, r.input_sha256], [input.bytes, input.sha256])
    assert.equal(playback ? p.recording : p.matchSHA256, input.sha256)
    if (!playback) continue
    const source = receipts[writers.indexOf(writer)]
    assert(Date.parse(source.end_utc) <= Date.parse(r.start_utc))
    assert.match(p.accessSHA256, digest)
    assert.deepEqual([p.registrations, p.registrySHA256], [registry.length, registryHash])
    const a = access.find(row => row.run === r.run)
    const extra = ref ? 5 : 0
    const [stat, mapped, read, payloads, meshes, units] = id === 'default'
      ? [11582, 9714, 246, 5221, 64, 39] : [11592, 9718, 323, 5228, 66, 38]
    const skippedStat = id === 'default' && r.run === 'playerOnRef' ? 1 : 0
    assert.deepEqual([+a.list, +a.listed, +a.stat, +a.open, +a.map, +a.read, +a.unique_payloads,
      +a.meshes, +a.unit_meshes, +a.unexpected_sources, +a.missing_field_inputs],
      [20, 4786 + extra, stat + extra - skippedStat, 2, mapped + extra, read, payloads + extra, meshes, units, 0, 0])
  }
}

// Hash the three documented record types directly from counts, offsets and delivered checks.
function checkCommands(side, w, reports) {
  const select = Buffer.from([1, 4, 0, w.source])
  const advance = Buffer.from([0, 7, 0, 1, 0, 0, 0])
  const commands = n => Buffer.concat([select, Buffer.alloc(n * advance.length, advance)])
  assert.equal(sha256(commands(w.end)), w.throughEndCommandSHA256)
  assert.equal(sha256(commands(w.advances)), w.commandSHA256)
  const raw = [select]
  let cursor = 0
  const delivered = reports.map((r, i) => {
    const beat = +r.beat
    const priorAdvances = +r[side + '_prior_advances']
    const offset = +r[side + '_offset']
    assert(Number.isInteger(priorAdvances) && priorAdvances >= cursor && priorAdvances < w.advances)
    assert.equal(offset, w.rawHeaderBytes + select.length + 7 * priorAdvances + 23 * i)
    const record = Buffer.alloc(23)
    record.set([3, 23, 0])
    record.write(r[side], 3, 16, 'hex')
    record.writeUInt32LE(beat, 19)
    raw.push(Buffer.alloc((priorAdvances - cursor) * 7, advance), record)
    cursor = priorAdvances
    return { beat, priorAdvances, digest: r[side], source: w.source }
  })
  raw.push(Buffer.alloc((w.advances - cursor) * 7, advance))
  const region = Buffer.concat(raw)
  assert.equal(region.length + w.rawHeaderBytes, w.replay.bytes)
  assert.equal(sha256(region), w.rawCommandRegionSHA256)
  return delivered
}

function checkWriter(w, expected, request, advances) {
  assert.deepEqual([w.end, w.seed, w.source, w.fixes], [expected.end, 4165, 0, fixes])
  assert(w.end < request.limit)
  assert.deepEqual(w.options, { ...request.options, ScenarioFile: field.scenario, ScfaSimFixes: fixes })
  const civilians = ['ARMY_17', 'NEUTRAL_CIVILIAN'].map((name, i) => ({
    id: i + 2, name, player: 'civilian', team: 1, faction: 5, start: 1, civilian: true, personality: '', sources: []
  }))
  assert.deepEqual(w.armies, [...request.players.map(({ army, name, team, faction, personality }) => ({
    id: army - 1, name: 'ARMY_' + army, player: name, team, faction, start: army, civilian: false, personality, sources: []
  })), ...civilians])
  assert.deepEqual(w.players, [
    { army: 1, name: 'Test1', team: 2, human: false, result: 'victory 10', built: expected.built[0] },
    { army: 2, name: 'Test2', team: 3, human: false, result: 'defeat -10', built: expected.built[1] }
  ])
  assert.deepEqual([w.advances, w.advancesBeyondEnd], [advances, advances - w.end])
  assert.match(w.replay.sha256, digest)
  assert.match(w.rawHeaderSHA256, digest)
}

const live = Object.fromEntries(Object.keys(cases).map(id => [id, rows(id + '-live')]))
for (const [id, expected] of Object.entries(cases)) {
  const { end, syncBytes, defeat, victory } = expected
  const game = JSON.parse(readFileSync(file(id + '.json')))
  const { reference, player, comparison: c } = game
  const reports = rows(id + '-reports')
  const checks = Math.floor(end / 50) + 1

  test('T531 ' + id + ' verifies the serialized inputs, actual reads and both natural results', () => {
    const { match, request } = generatedPlan({ scenarios }, id)
    assert.deepEqual([game.case, game.field, request.map, request.scenarioFile], [id, fieldName, field.terrain, field.scenario])
    assert.deepEqual([request.limit, request.focus, Object.keys(request.options).length, request.options.NoRushOption],
      [28000, -1, 33, expected.option])
    checkRuns(id, game, match)
    for (const [i, side] of writers.entries()) checkWriter(game[side], expected, request, expected.advances[i])
    assert.deepEqual([reference.rawHeaderSHA256, reference.rawHeaderBytes], [player.rawHeaderSHA256, player.rawHeaderBytes])
    assert.equal(reference.throughEndCommandSHA256, player.throughEndCommandSHA256)
    assert.notEqual(reference.replay.sha256, player.replay.sha256)
    assert.notEqual(reference.commandSHA256, player.commandSHA256)
    assert.deepEqual([c.headerIdentical, c.outcomesAndBuildsEqual, c.liveCommandIdentical, c.fullCommandIdentical],
      [true, true, true, false])
  })

  test('T531 ' + id + ' reconciles every live row with stored checks and retains delivery and shutdown differences', () => {
    assert.deepEqual([live[id].length, reports.length, c.reportPayloadDifferences], [end + 1, checks, 0])
    assert.deepEqual(c.liveStates, complete(end + 1))
    assert.deepEqual(c.liveChecks, complete(checks))
    for (const [beat, row] of live[id].entries()) {
      assert.equal(row.beat, String(beat))
      assert.match(row.reference_state, /^[a-f0-9]{16}$/)
      assert.equal(row.reference_state, row.player_state, 'state at beat ' + beat)
      assert.equal(row.reference_check, row.player_check, 'check at beat ' + beat)
      if (beat % 50) assert.equal(row.reference_check, '-')
      else {
        assert.match(row.reference_check, /^[a-f0-9]{32}$/)
        const report = reports[beat / 50]
        assert.deepEqual([report.beat, report.reference, report.player], [row.beat, row.reference_check, row.player_check])
      }
    }
    const moved = reports.filter(r => r.reference_prior_advances !== r.player_prior_advances)
    const first = moved[0]
    assert.deepEqual([moved.length, +first.beat, Math.min(first.reference_offset, first.player_offset)],
      [expected.moved, 150, expected.firstByte])
    assert.deepEqual([c.placementDifferences, c.firstReportPosition, c.firstRawByte], [expected.moved, 150, expected.firstByte])
    const longer = reference.advances > player.advances ? 'reference' : 'player'
    const short = longer === 'reference' ? player : reference
    assert.equal(c.extraOn, longer)
    assert.deepEqual(c.extra, [0, 1].map(i => ({ advance: short.advances + i + 1, offset: short.replay.bytes + i * 7 })))
  })

  test('T531 ' + id + ' reconciles self and cross playback, complete output digests and ordered Sync events', () => {
    const samples = []
    for (const beat of [0, 599, 600, 601, end - 1, end]) {
      for (const run of runs) samples.push([beat, run, live[id][beat].reference_state, live[id][beat].reference_check])
    }
    const base = game.readers.refSelf
    assert.equal(base.shutdown.length, 2)
    for (const [i, r] of base.shutdown.entries()) {
      assert.deepEqual([r.beat, r.check], [end + 1 + i, null])
      assert.match(r.state, /^[a-f0-9]{16}$/)
      for (const run of Object.keys(readers)) samples.push([r.beat, run, r.state, '-'])
    }
    assert.deepEqual(rows(id + '-samples').map(r => [+r.beat, r.run, r.state, r.check]), samples)
    const players = [{ army: 1, result: 'victory 10', beat: victory }, { army: 2, result: 'defeat -10', beat: defeat }]
    const states = live[id].map(r => r.beat + ' ' + r.reference_state + '\r\n').join('')
    const digests = reports.map(r => r.beat + ' ' + r.reference + '\r\n').join('')
    const output = states + base.shutdown.map(r => r.beat + ' ' + r.state + '\r\n').join('')
    const comparisons = {}
    for (const side of writers) {
      const w = game[side]
      assert.deepEqual([w.serverStates, w.serverChecks, w.stored], [end + 1, checks, checks])
      assert.deepEqual([w.stateSHA256, w.checkSHA256], [sha256(states), sha256(digests)])
      const delivered = checkCommands(side, w, reports)
      const verification = diagnosePlayback({ states, digests, result: { beats: end + 1, ended: true } },
        { states: output, digests }, { reports: delivered })
      assert.equal(verification.reports.covered, checks)
      for (const [run, [writer]] of Object.entries(readers)) {
        if (writer !== side) continue
        const r = game.readers[run]
        assert.deepEqual(r.verification, verification)
        assert.deepEqual(r.shutdown, base.shutdown)
        assert.deepEqual([r.stateSHA256, r.checkSHA256], [sha256(output), w.checkSHA256])
        for (const key of ['syncSHA256', 'lanesSHA256']) {
          assert.match(r[key], digest)
          assert.equal(r[key], base[key])
        }
        assert.deepEqual(r.sync, { lastBeat: end, readerBeats: end + 3, frames: end + 3, syncBytes,
          players, events: players.toReversed(), missing: [], desyncs: [], totalDesyncs: 0 })
        if (run !== 'refSelf') comparisons[run] = { states: complete(end + 3), checks: complete(checks),
          sameSyncEvents: true, sameRegistrationOrder: true }
      }
    }
    assert.deepEqual(c.completeReadComparisons, comparisons)
  })
}

test('T531 first differs between the two measured cases at state 485 and check 500 on both providers', () => {
  for (const side of writers) {
    const first = key => live.default.findIndex((r, i) => r[key] !== live.norush[i][key])
    assert.equal(first(side + '_state'), 485)
    assert.equal(first(side + '_check'), 500)
  }
})
