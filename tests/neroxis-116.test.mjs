import assert from 'node:assert/strict'
import { mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { scenarios } from '../generators/maps.mjs'
import { catalog as desktop } from '../spec/reproduction/desktop.mjs'
import { catalog116 } from '../spec/reproduction/syrtis.mjs'
import { table } from '../tools/differential/tables.mjs'
import { validateLive, validateSyrtisTransfer, validateTrial } from '../tools/evidence.mjs'
import { sha256 } from '../tools/files.mjs'
import {
  syrtisPins, syrtis114Pins, syrtis116Pins as pins, syrtisProvider, syrtisRevision, threeFields,
} from '../tools/neroxis-field.mjs'
import { install116, neroxis116, plan116, verify116 } from '../tools/neroxis-library.mjs'
import { base116 } from '../tools/neroxis-player.mjs'
import { rosterPlan } from '../tools/neroxis-rosters.mjs'
import { readReplay } from '../tools/replay.mjs'
import { compareSyrtis, compareSyrtisWriters, screenSyrtis, syrtisCase } from '../tools/syrtis-exchange.mjs'
import { blob, concat, frame, int, z } from './helpers/encode.mjs'

const fixture = path => JSON.parse(readFileSync(new URL('../spec/reference/fixtures/' + path + '.json', import.meta.url)))
const variants = [['default', 'T531'], ['sixseed', 'T541'], ['eight', 'T548']]
const roles = ['player', 'independent']

test('T580 selects the Player output separately from its base and both older pairs', () => {
  assert.equal(base116, '7e03e191340df7cc191c9c76701fced4b405fb60fc0af17da1161300c49969ee')
  assert.equal(neroxis116, 'df373dd1e400817eae54a69eaa89d15f1edd096fb384b66e5bd9baf517716314')
  assert.equal(neroxis116, pins.player)
  const current = syrtisRevision('reproduction-sim-116-syrtis')
  assert.deepEqual(current.pins, pins)
  assert.deepEqual(current.fields, threeFields)
  for (const role of roles) {
    assert.deepEqual(syrtisProvider(pins[role]), current)
    assert.deepEqual(syrtisProvider(syrtis114Pins[role]).pins, syrtis114Pins)
    assert.deepEqual(syrtisProvider(syrtisPins[role]).pins, syrtisPins)
  }
  for (const id of [undefined, base116, pins.player.toUpperCase(), 'sim-116', current.revision]) {
    assert.equal(syrtisProvider(id), undefined)
    assert.throws(() => syrtisCase(id, 'default'), /Unexpected Player manifest/)
  }
  assert.throws(() => syrtisCase(pins.independent, 'eight'), /Unexpected Player manifest/)
  for (const name of ['norush', 'six', 'constructor']) {
    assert.throws(() => syrtisCase(neroxis116, name), /Unknown Syrtis case/)
  }
  assert.deepEqual(syrtisCase(syrtisPins.player, 'norush'), { pins: syrtisPins, fixture: 'T531' })
})

test('T580 Player rejects an Independent base and overlapping inputs without publishing a directory', () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'player-116-'))
  const [base, four, six, eight, out] = ['base', 'four', 'six', 'eight', 'out'].map(name => join(temp.path, name))
  for (const dir of [base, four, six, eight]) mkdirSync(dir)
  const manifest = JSON.stringify(desktop('sim-116'), null, 2) + '\n'
  writeFileSync(join(base, 'manifest.json'), manifest)
  assert.throws(() => plan116(base), { actual: sha256(manifest), expected: base116 })
  assert.throws(() => verify116(base), /Installation manifest changed/)
  assert.throws(() => install116(out, base, four, six, eight), /Installation manifest changed/)
  assert.throws(() => install116(out, base, four, six, eight, four), /three generated roots/)
  for (const nested of [base, join(six, 'sub'), join(out, 'sub')]) {
    assert.throws(() => install116(out, base, four, six, nested), /Overlapping installation paths/)
  }
  assert.deepEqual(readdirSync(temp.path).sort(), ['base', 'eight', 'four', 'six'])
})

test('T580 checks the 19 base changes and requires every Player addition', () => {
  const kit = catalog116()
  assert.equal(sha256(JSON.stringify(kit, null, 2) + '\n'), pins.independent)
  const previous = new Map(desktop('sim-114').files.map(row => [row.path, row]))
  const changed = kit.files.filter(row => previous.has(row.path) && previous.get(row.path).sha256 !== row.sha256)
  const expected = [115, 116].map(edition => table(new URL('../spec/reproduction/sim-' + edition + '-changes.tsv', import.meta.url)))
  assert.deepEqual(expected.map(rows => rows.length), [14, 5])
  const identities = rows => new Map(rows.map(({ path, bytes, sha256 }) => [path, [Number(bytes), sha256]]))
  assert.equal(changed.length, 19)
  assert.deepEqual(identities(changed), identities(expected.flat()))
  const { additional } = fixture('T534/default').inputs
  // Project just the shared rows and the Player-only names consumed by compareSyrtis.
  const player = { scenarios: kit.scenarios, files: [...kit.files, ...additional.map(path => ({ path }))] }
  assert.deepEqual(compareSyrtis(player, kit), { generated: 6433, bytes: 2739622058, runtime: 191, additional })
  assert.throws(() => compareSyrtis(player, { ...kit, revision: 'reproduction-sim-114-syrtis' }))
  for (const name of additional) {
    const files = player.files.filter(row => row.path !== name)
    assert.throws(() => compareSyrtis({ ...player, files }, kit), { code: 'ERR_ASSERTION' })
  }
  for (const { path } of changed) {
    const files = player.files.map(row => row.path === path ? previous.get(path) : row)
    assert.throws(() => compareSyrtis({ ...player, files }, kit), { message: path })
  }
})

// Short synthetic recordings exercise the real parser and the registered launch requests.
// Each reports the same check at beat 50, with one writer submitting a beat later.
function record(request, slots, delay) {
  const { map, options, scenarioFile, players, seed } = request
  const armies = new Map(Array.from({ length: slots }, (_, i) => [i + 1, 'ARMY_' + (i + 1)]))
  const standard = {
    teams: new Map([[1, { name: 'FFA', armies }]]),
    customprops: { ExtraArmies: 'ARMY_17 NEUTRAL_CIVILIAN' },
  }
  const Options = { ...options, ScenarioFile: scenarioFile,
    ScfaSimFixes: 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair' }
  const seats = players.map(p => ({
    ArmyName: armies.get(p.army), StartSpot: p.army, PlayerName: p.name, Team: p.team,
    Faction: p.faction, AIPersonality: p.personality, Human: false, Civilian: false,
  }))
  for (const ArmyName of ['ARMY_17', 'NEUTRAL_CIVILIAN']) {
    seats.push({ ArmyName, StartSpot: 1, PlayerName: 'civilian', Team: 1, Faction: 5, AIPersonality: '',
      Human: false, Civilian: true, PlayerColor: 1, ArmyColor: 1, Ready: false })
  }
  const advance = frame(0, int(1))
  const steps = n => Buffer.alloc(n * advance.length, advance)
  const report = (beat, value) => frame(3, Buffer.alloc(16, value), int(beat))
  const raw = concat(
    z('Supreme Commander v1.50.3840'), z('\r\n'), z('Replay v1.9\r\n' + map), z('\r\n\x1a'),
    blob({}), blob({ map, Options, Configurations: { standard } }), Buffer.of(1), z('server'), int(-1),
    Buffer.of(0, seats.length), ...seats.flatMap(seat => [blob(seat), Buffer.of(255)]), int(seed),
    frame(1, Buffer.of(0)), report(0, 0xab), steps(50 + delay), report(50, 0xcd), steps(50 - delay),
  )
  return readReplay(raw, { profile: 'advance-eof' })
}

function evidence(variant, field, source, target, delay) {
  const { request } = rosterPlan({ scenarios: [...scenarios, ...threeFields] }, variant)
  const recording = record(request, field.slots, delay)
  const identity = { ...request, manifestSha256: source, replaySha256: recording.stream.sha256 }
  const result = {
    map: request.map, ended: true, error: '', stoppedBy: '', beats: 100, lastBeat: 99,
    players: request.players.map(({ army, name, team }) => ({
      army, name, team, human: false, result: team === 2 ? 'victory 10' : 'defeat -10',
    })),
    stats: request.players.map(({ name, faction }) => ({ name, faction, type: 'AI', general: { built: { count: 4 } } })),
  }
  const states = Array.from({ length: 102 }, (_, beat) => beat + ' ' + beat.toString(16).padStart(16, '0'))
  const digests = '0 ' + 'ab'.repeat(16) + '\n50 ' + 'cd'.repeat(16)
  const live = { status: 0, request: { ...identity }, result, states: states.slice(0, 100).join('\n'), digests }
  const playback = {
    status: 0, request: { ...identity, manifestSha256: target },
    states: states.join('\n'), digests: digests + '\n100 ' + 'ef'.repeat(16),
    stdout: [
      '[headless] loaded in 1s: ' + (request.players.length + 2) + ' armies, focus -1',
      '[headless] GAME-ENDED beat 99',
      '[headless] beats=102 last-beat=101 game-over=True desync-reports=0 digests=3 load=1s play=1s',
      '[headless] VERDICT ended=True mismatches=0 crash=False',
    ].join('\n'),
  }
  return { identity, live, playback, recording }
}

const transfer = ({ identity, live, playback, recording }) => validateSyrtisTransfer(identity, live, playback, recording)

for (const [i, [variant, group]] of variants.entries()) {
  test('T581 ' + variant + ' accepts both sim-116 directions and refuses a crossed edition at either end', () => {
    const field = threeFields[i]
    const { reference } = fixture(group + '/' + variant)
    assert.deepEqual(syrtisCase(neroxis116, variant), { pins, fixture: group })
    const writers = roles.map((role, index) => {
      const other = roles[1 - index]
      const sample = evidence(variant, field, pins[role], pins[other], index)
      const { identity, live, recording } = sample
      assert.deepEqual([identity.scenarioFile, identity.matchSha256, identity.seed],
        [field.scenarioFile, reference.matchSHA256, reference.seed])
      const result = transfer(sample)
      assert.deepEqual([result.sourceManifest, result.targetManifest], [pins[role], pins[other]])
      assert.deepEqual([result.states, result.samples, result.sameBeatReports, result.replayStates, result.replaySamples],
        [100, 2, 2 - index, 102, 3])
      for (const previous of [syrtis114Pins, syrtisPins]) {
        const oldReader = structuredClone(sample)
        oldReader.playback.request.manifestSha256 = previous[other]
        assert.throws(() => transfer(oldReader), /Unexpected Syrtis reader/)
        const oldWriter = structuredClone(sample)
        oldWriter.identity.manifestSha256 = oldWriter.live.request.manifestSha256 = previous[role]
        assert.throws(() => transfer(oldWriter), /Unexpected Syrtis (writer|reader)/)
      }
      return { live, stream: recording }
    })
    const comparison = compareSyrtisWriters(...writers)
    assert.deepEqual(comparison.reportPlacement, [{ beat: 50, player: 50, independent: 51 }])
    assert.equal(comparison.checks.differences, 0)
    assert.equal(comparison.states.differences, 0)
  })
}

test('T581 rejects unknown fields, changed replay identity, wrong authority and missing shutdown observations', () => {
  const sample = evidence('sixseed', threeFields[1], pins.independent, pins.player, 1)
  for (const [mutate, reason] of [
    [row => delete row.identity.manifestSha256, /Unexpected Syrtis writer/],
    [row => row.identity.map = row.identity.map.toUpperCase(), /Unexpected Syrtis writer/],
    [row => row.playback.request.manifestSha256 = pins.independent, /Unexpected Syrtis reader/],
    [row => row.playback.request.replaySha256 = '0'.repeat(64), /Replay launch identity differs/],
    [row => row.recording.stream.sha256 = '1'.repeat(64), /Replay identity differs/],
    [row => row.recording.reports[1].source++, /VerifyChecksum at beat 50/],
    [row => row.recording.reports[1].digest = '0'.repeat(32), /VerifyChecksum at beat 50/],
    [row => row.recording.reports[1].priorAdvances = 49, /VerifyChecksum at beat 50/],
    [row => row.playback.digests = row.live.digests, /replay digest at beat 100/],
    [row => row.playback.states = row.playback.states.split('\n').slice(0, -1).join('\n'), /replay state at beat 101/],
  ]) {
    const altered = structuredClone(sample)
    mutate(altered)
    assert.throws(() => transfer(altered), reason)
  }
})

test('T581 screening requires both explicit cross-read identities and binds every playback to its own writer', () => {
  const writers = {}, readers = {}
  for (const [i, name] of roles.entries()) {
    const other = roles[1 - i]
    const sample = evidence('eight', threeFields[2], pins[name], pins[other], i)
    const { identity, live, recording, playback } = sample
    const capture = { bytes: recording.stream.size, sha256: identity.replaySha256 }
    writers[name] = {
      identity, capture, server: { status: 0 }, serverMounts: { count: 11 },
      verified: validateLive(identity, live, recording), live: { reports: recording.reports },
    }
    const local = validateTrial(identity, live, { ...playback, request: identity }, recording)
    for (const [target, verified] of [[name, local], [other, transfer(sample)]]) {
      readers[name + '-to-' + target] = {
        reader: { status: 0 }, passed: true, mounts: Array(11), verified, replaySHA256: capture.sha256,
      }
    }
  }
  const raw = { variant: 'eight', writers, readers }
  const screened = screenSyrtis(raw)
  const mixed = structuredClone(raw)
  mixed.writers.independent.identity.manifestSha256 = syrtis114Pins.independent
  mixed.readers['player-to-independent'].verified.targetManifest = syrtis114Pins.independent
  mixed.readers['independent-to-player'].verified.sourceManifest = syrtis114Pins.independent
  assert.throws(() => screenSyrtis(mixed), { code: 'ERR_ASSERTION' })
  for (const name of roles) {
    assert.deepEqual(screened.writers[name].live.reports, writers[name].live.reports)
    for (const target of roles) {
      const id = name + '-to-' + target
      const result = screened.readers[id]
      assert.deepEqual([result.sourceManifest, result.targetManifest, result.replaySHA256],
        [pins[name], pins[target], writers[name].capture.sha256])
      if (name === target) continue
      for (const key of ['sourceManifest', 'targetManifest']) {
        const omitted = structuredClone(raw)
        delete omitted.readers[id].verified[key]
        assert.throws(() => screenSyrtis(omitted), { code: 'ERR_ASSERTION' })
      }
      const swapped = structuredClone(raw)
      swapped.readers[id].replaySHA256 = writers[target].capture.sha256
      assert.throws(() => screenSyrtis(swapped), { code: 'ERR_ASSERTION' })
    }
  }
})
