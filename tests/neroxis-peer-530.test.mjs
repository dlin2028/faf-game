import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { sha256 } from '../tools/files.mjs'
import { fieldName, fieldRecipe } from '../tools/neroxis.mjs'

const data = path => new URL('../spec/reference/fixtures/T530/' + path, import.meta.url)
const json = name => JSON.parse(readFileSync(data(name + '.json')))
const rows = name => table(data(name + '.tsv'))
const inputs = rows('inputs')
const post = json('postflight')
const trials = rows('summary')
const old = '../T526/'
const field = fieldRecipe(fieldName)
const pin = (scope, file) => inputs.find(r => r.scope === scope && r.input === file).observed_sha256
const sides = ['host', 'guest']
const fixed = { m51: 'm01', m53: 'm03' }
const digest = /^[0-9a-f]{64}$/
const warnings = rows('warnings')

test('T530 uses the installed T529 Player and retains the T526 peer, exclusions and map files', () => {
  assert.equal(sha256(readFileSync(data('inputs.tsv'))), post.inputs)
  const [manifest, ...other] = inputs
  assert.deepEqual(other, rows(old + 'inputs').slice(1))
  assert.deepEqual([manifest.scope, manifest.input, manifest.pin, manifest.observed_sha256],
    ['Player', 'manifest.json', 'T529', '05d70e4bd8430ba90148f47c5ec7042648ea5278b085c2fe5e13640e7af8ec84'])
  for (const r of inputs) assert.equal(r.observed_sha256 === r.required_sha256, r.status === 'match')
  assert.deepEqual(inputs.filter(r => r.status !== 'match').map(r => [r.scope, r.input]), [['system', 'ForgedAlliance.exe']])
  assert.deepEqual([inputs.length, post.verified, post.excluded, post.content, post.recordingIdentityChecks], [50, 49, 1, 6418, 8])
  assert.deepEqual(post.interrupted, [])
  assert.equal(post.reportSha, json(old + 'postflight').reportSha)
  for (const scope of ['Neroxis-player', 'Neroxis-vault']) {
    const files = inputs.filter(r => r.scope === scope)
    assert.equal(files.length, 7)
    for (const f of field.files) {
      const r = files.find(r => r.input === f.path)
      assert.deepEqual([+r.bytes, r.observed_sha256], [f.bytes, f.sha256])
    }
  }
})

function checkFaults(id, run, faults) {
  const ledger = warnings.filter(r => r.trial === id && r.run === run)
  const traces = ledger.filter(r => ['preference-type', 'headless-preference'].includes(r.kind))
  assert.deepEqual(faults, { warnings: ledger.length, traces: traces.length,
    errors: 0, desync: 0, imageLoads: 0, moves: 0, receiver106: 0 }, id + '/' + run)
}

test('T530 preserves both T526 writer pairs and records two fresh games with opposite authority', () => {
  assert.deepEqual(post.completed, ['m51', 'm53', 'm01', 'm02'])
  assert.deepEqual(trials.map(t => t.trial), post.completed)
  assert.deepEqual(trials.map(t => t.role), ['host', 'guest', 'host', 'guest'])
  const recordings = new Set()
  for (const t of trials) {
    const id = t.trial
    const c = json(id)
    const map = json(id + '-map')
    const side = sides.indexOf(t.role)
    assert.deepEqual([c.id, c.version, c.seed, c.x64, c.advances, c.end, c.reorderedTables],
      [id, 3840, +t.seed, t.role, +t.finalAdvances, +t.lastBeat, 6])
    assert.deepEqual(c.order, { source: side, priorAdvances: +t.priorAdvances })
    assert(c.order.priorAdvances < c.end && c.end <= c.advances && c.advances <= c.end + 98)
    assert.match(c.commandsSha256, digest)
    assert.deepEqual(c.mismatches, [])
    assert.deepEqual(c.reports.map(r => r.beat), [0, 50, 100, 150, 200, 250])
    for (const r of c.reports) {
      assert.match(r.digest, /^[a-f0-9]{32}$/)
      assert.equal(r.positions.length, 2)
      for (const p of r.positions) assert(Number.isInteger(p) && p >= r.beat && p - r.beat < 128 && p <= c.advances)
    }
    for (const hash of Object.values(map.native)) {
      assert.match(hash, digest)
      recordings.add(hash)
    }
    if (fixed[id]) {
      const prior = json(old + fixed[id])
      assert.deepEqual([c.fixed, c.qualified], [fixed[id], true])
      for (const key of ['version', 'seed', 'x64', 'end', 'advances', 'commandsSha256', 'order', 'reports', 'readers'])
        assert.deepEqual(c[key], prior[key], id + '/' + key)
      for (const { role, recorder } of prior.pairs) {
        const { fileUnchanged, ...identity } = recorder
        assert.equal(fileUnchanged, true)
        assert.deepEqual(c[role], identity)
        assert.equal(map.native[role], recorder.sha256)
      }
      continue
    }
    assert.deepEqual(c.pairs.map(r => r.role), sides)
    for (const seat of c.pairs) {
      const player = seat.role === t.role
      assert.deepEqual([seat.side, seat.bind, seat.revision, seat.score, seat.exit, seat.forced],
        [player ? 'x64' : '32-bit', player ? '127.0.0.1' : '0.0.0.0', true, true, 0, false])
      assert.equal(seat.recorder.sha256, map.native[seat.role])
      assert.equal(seat.recorder.fileUnchanged, true)
      assert.match(seat.recorder.headerSha256, digest)
      checkFaults(id, seat.role, seat.faults)
      assert.deepEqual(seat.events.map(e => [e.command, ...e.args]), [
        ['GameState', 'Idle'], ['GameState', 'Lobby'], ['EstablishedPeer', seat.role === 'host' ? '202' : '101'],
        ['GameState', 'Launching'], ['GameResult', side + 1, 'defeat -10'], ['GameResult', 2 - side, 'victory 10'],
        ['GameEnded'], ...(player ? [] : [['closeRequested True']]), ['exit 0']
      ])
    }
  }
  assert.equal(recordings.size, 8)
})

test('T530 checks both diagnostic profiles on each writer through the terminal beat and tails', () => {
  const base = json(old + 'm01-map')
  const totals = { fixed: [0, 0, 0], fresh: [0, 0, 0] }
  for (const t of trials) {
    const id = t.trial
    const c = json(id)
    const map = json(id + '-map')
    for (const key of ['field', 'version', 'mapSeed', 'canvas', 'mapVersion', 'scenario', 'terrain', 'save', 'script', 'armies', 'settings'])
      assert.deepEqual(map[key], base[key], id + '/' + key)
    assert.deepEqual([map.id, map.field, map.seed, map.x64, map.profile, map.playerId, map.reportSha],
      [id, fieldName, c.seed, t.role, 'player', pin('Player', 'manifest.json'), post.reportSha])
    assert.deepEqual(c.readers.map(r => [r.profile, r.writer]),
      [['original','host'], ['original','guest'], ['player','host'], ['player','guest']])
    assert.deepEqual([+t.readers, map.readers.length, +t.states, +t.tails, +t.checks],
      [4, 4, 4 * (c.end + 1), 8, 6])
    for (const [index, r] of c.readers.entries()) {
      const m = map.readers[index]
      assert.deepEqual([m.name, m.reader, m.provider, m.end, m.stateRows, m.checks],
        ['read-' + r.profile + '-' + r.writer, pin('reader', 'headless_x64.exe'),
          r.profile === 'player' ? 'generated' : 'vault', c.end, c.end + 3, 6])
      assert.deepEqual(m.fieldOperations.map(([, op, file]) => [op, file]), [
        ['stat', map.terrain], ['open', map.terrain], ['stat', map.save], ['map', map.save],
        ['stat', map.script], ['map', map.script]
      ])
      checkFaults(id, m.name, r.faults)
      assert.deepEqual([r.verdict, r.liveThroughEnd, r.tails, r.checks], [true, c.end + 1, 2, 6])
      assert.deepEqual([r.outcomes.lastBeat, r.outcomes.readerBeats, r.outcomes.frames], [c.end, m.stateRows, m.stateRows])
      assert.deepEqual(r.outcomes.players.map(p => ['army' + p.army + '@' + p.beat, p.result]).sort(),
        [[t.defeat, 'defeat -10'], [t.victory, 'victory 10']].sort())
      assert.equal(r.outcomes.players[c.order.source].result, 'defeat -10')
      assert.deepEqual(r.hashes, c.readers[0].hashes)
      assert.equal(r.hashes['registry.txt'], 'bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0')
      for (const k of ['state.txt', 'ticks.txt', 'lanes.csv', 'sync.bin']) assert.match(r.hashes[k], digest)
      const counts = fixed[id] ? totals.fixed : totals.fresh
      counts[0] += r.liveThroughEnd
      counts[1] += r.tails
      counts[2] += r.checks
    }
  }
  assert.deepEqual(totals, { fixed: [2112, 16, 48], fresh: [2160, 16, 48] })
})

test('T530 checks all six opposite desktop playbacks and the observed mounts of all ten processes', () => {
  const packages = scope => inputs.filter(r => r.scope === scope).map(r => [r.input, '/'])
  const prefs = ['preferences', '/preferences']
  const mounts = {
    player: [...packages('PlayerFAF'), ['content', '/'], prefs, ['runtime', '/scfa']],
    peer: [...packages('FAF'), ...packages('original'), prefs, ['vault', '/maps/' + fieldName], ['fonts', '/fonts']]
  }
  for (const t of trials) {
    const id = t.trial
    const c = json(id)
    const map = json(id + '-map')
    const desk = json(id + '-desktop')
    const peerRole = t.role === 'host' ? 'guest' : 'host'
    const plays = fixed[id] ? [['cross-x64', peerRole]] : [['cross-x64', peerRole], ['cross-peer', t.role]]
    assert.deepEqual([desk.id, desk.x64, desk.profile, desk.field, desk.reportSha, desk.recordings],
      [id, t.role, 'player', fieldName, post.reportSha, map.native])
    assert.equal(+t.desktop, plays.length)
    assert.deepEqual(c.desktop.map(r => [r.name, r.source]), plays)
    for (const r of c.desktop) {
      const x64 = r.name === 'cross-x64' ? true : null
      assert.deepEqual([r.digest, r.revision, r.score, r.endEvents, r.fixes, r.marker],
        [map.native[r.source], true, true, 2, x64, x64])
      assert.deepEqual([r.receipt.code, r.receipt.forced, r.receipt.udp, r.receipt.tcp], [0, false, false, false])
      checkFaults(id, r.name, r.faults)
    }
    const runs = [...(fixed[id] ? [] : sides), ...plays.map(([name]) => name)]
    const fieldLog = rows(id + '-field')
    assert.deepEqual(desk.receipts.map(r => r.name), runs)
    const expected = []
    for (const r of desk.receipts) {
      const app = [t.role, 'cross-x64'].includes(r.name) ? 'player' : 'peer'
      const exe = app === 'player' ? pin('Player', 'main_x64.exe') : pin('private', 'ForgedAlliance.exe')
      assert.deepEqual([r.app, r.pin, r.mounts, r.nolauncher, r.muted], [app, exe, mounts[app].length, true, true])
      for (const [i, [provider, path]] of mounts[app].entries()) expected.push([r.name, app, i + 1, provider, path])
      const events = fieldLog.filter(e => e.run === r.name && e.source === 'log')
      assert.deepEqual(events.filter(e => e.op === 'loading').map(e => e.vpath), [map.terrain, map.save, map.script])
      assert.deepEqual(events.filter(e => e.op === 'finished').map(e => e.vpath), [map.terrain])
    }
    assert.deepEqual(rows(id + '-mounts').map(r => [r.run, r.profile, +r.order, r.provider, r.vpath]), expected)
  }
})

test('T530 drops the logged field failures on fixed replays and retains warnings and metadata separately', () => {
  const fallbackPaths = new Set(rows('../T525/b01-fallbacks').map(r => r.vpath))
  assert.equal(fallbackPaths.size, 38)
  for (const prior of Object.values(fixed)) {
    const requests = rows(old + prior + '-requests').filter(r => r.run === 'cross-x64')
    const fallback = requests.filter(r => r.op === 'fallback')
    assert.equal(fallback.length, 57)
    assert.deepEqual(new Set(fallback.map(r => r.vpath)), fallbackPaths)
    assert.deepEqual(requests.filter(r => r.op === 'load-failed').map(r => [r.vpath, r.stage]),
      prior === 'm03' ? [['/env/common/splats/scorch_003_albedo.dds', 'after-destruction']] : [])
  }
  const stats = rows(old + 'metadata').filter(r => r.trial === 'm01' && r.reader === 'read-original-host')
  assert.equal(stats.length, 11)
  const metadata = rows('metadata')
  assert.equal(metadata.length, 176)
  for (const t of trials) {
    const id = t.trial
    const playerRuns = fixed[id] ? ['cross-x64'] : [t.role, 'cross-x64']
    assert.deepEqual(rows(id + '-requests').map(r => [r.run, r.source, r.op, r.vpath, r.stage]),
      playerRuns.map(run => [run, 'log', 'decode', '/textures/environment/horizonlookup.dds', 'sim-init']))
    assert.deepEqual([t.fallbacks, t.fallback_paths, t.lookup_failures, t.load_failures, t.first_failure],
      ['0', '0', '0', '0', '-'])
    for (const { name } of json(id + '-map').readers) {
      const hits = metadata.filter(r => r.trial === id && r.reader === name)
      assert.deepEqual(hits.map(r => [r.op, r.vpath]), stats.map(r => ['stat', r.vpath]))
    }
    assert.equal(warnings.filter(r => r.trial === id).length, +t.warnings)
  }
  assert.equal(warnings.length, 182)
  assert.deepEqual(warnings.filter(r => ['shutdown', 'sofdec-1060102'].includes(r.kind)).map(r => [r.trial, r.run, r.kind]),
    [['m01', 'guest', 'shutdown'], ['m01', 'cross-peer', 'sofdec-1060102'],
      ['m02', 'host', 'shutdown'], ['m02', 'host', 'sofdec-1060102']])
})
