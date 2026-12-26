import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { changes, compare, difference, states } from './compare.mjs'

const fixture = JSON.parse(readFileSync(new URL('captures.json', import.meta.url)))
const root = existsSync(join(import.meta.dirname, '../T01/settings.json')) ?
  resolve(import.meta.dirname, '../../..') : resolve('spec')
const source = file => readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n')
const sha = data => createHash('sha256').update(data).digest('hex')
const labels = (data, step) => sha(data.map((v, i) => i * step + ' ' + v + '\r\n').join(''))
const settings = JSON.parse(source('reference/fixtures/T01/settings.json'))
const registry = source('reference/fixtures/T02/registry.tsv').trimEnd().split('\n').slice(1).map(s => s.split('\t'))
const ordinals = sha(registry.map(([index, , id]) => index + ' ' + id + '\r\n').join(''))
const units = new Set(registry.filter(row => row[1] === 'unit').map(row => row[2]))
const packageNames = ['effects', 'env', 'loc', 'lua', 'meshes', 'projectiles', 'units']
const sim = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'
const fields = source('atlas/fields.tsv').split('\n')[1].split('\t')
const headerHash = /^[0-9a-f]{64}$/
const trials = {
  finish01: [1, 395, 106], finish02: [3, 396, 107], finish03: [1, 395, 106], finish04: [1, 394, 105],
  train01: [3, 1057], duel01: [1, 279, 117],
  D1: [3, 247], D2: [4, 247], D3: [3, 247],
  F1: [1, 247], F2: [1, 247], F3: [1, 247], C1: [3, 247], C2: [1, 247],
}
const comparisons = {
  D2: [['opponentLabel', 'roster.1.4'], 248, 1, 4], D3: [['opponentLabel'], 0, 1, 0],
  F2: [[], 0, 0, 0], F3: [[], 0, 0, 0],
  C1: [['roster.1.4'], 248, 2, 4], C2: [['seed'], 218, 2, 4],
}

function environment({ pins, setups }) {
  assert.deepEqual(fields.slice(0, 6), ['1', 'Relay', 'relay_plain', 'Relay Plain', '2', '1,2'])
  assert.equal(sha(source('reference/fixtures/T01/settings.json')), '38e8d506d40acb541c4d3f4c9836abb7e478ba03a26527ce54b17ad9af5e4034')
  assert.equal(settings.options.length, 33)
  assert.equal(registry.length, 5334)
  assert.equal(pins.engine, '3478e1617c8d20e97d5ec1789c58b70ebf759406')
  const [, , bytes, sha256] = source('reference/runtime-inputs.tsv').split('\n').find(line => line.startsWith('engine\tmain_x64.exe\t')).split('\t')
  assert.deepEqual(pins.exe, { bytes: Number(bytes), sha256 })
  assert.deepEqual(pins.edition, {
    base: { sha256: JSON.parse(source('reproduction/pins.json')).reproduction, files: 6467, bytes: 3463862790 },
    duel: { sha256: '262c9b7fbdc0508fc542ed97cbdaebf22d78debb5f0211155b9712d9f17f7bcf', files: 6468, bytes: 3463882682 },
  })
  assert.deepEqual(setups.custom, {
    ...Object.fromEntries(settings.options.map(option => [option.key, option.default])),
    ScenarioFile: fields[10], ScfaSimFixes: sim,
  })
  assert.deepEqual(setups.direct, {
    Share: 'ShareUntilDeath', CheatsEnabled: 'true', ScfaSimFixes: sim, Difficulty: 2, Victory: 'sandbox',
    TeamShareOverflow: 'enabled', CivilianAlliance: 'enemy', Timeouts: -1, NoRushOption: 'Off',
    PrebuiltUnits: 'Off', GameSpeed: 'normal', UnitCap: '500', DoNotShareUnitCap: true, FogOfWar: 'explored',
  })
}

function processReceipt(receipt, tree, mode, sibling, failure) {
  const pin = fixture.pins.edition[tree === 'old' ? 'base' : tree].sha256
  assert.equal(receipt.tree, tree)
  assert.equal(receipt.mode, mode)
  assert.equal(receipt.before, pin)
  assert.equal(receipt.after, failure ? null : pin)
  assert.equal(receipt.rejected, failure)
  assert.equal(receipt.recheck, failure === 'extraDirectory' ? 'verified' : failure)
  assert.equal(receipt.native, 0)
  assert.deepEqual(receipt.hotkeys, [0, 0, 0])
  assert.equal(receipt.cwd, tree === 'old' ? 'bin' : 'session')
  assert.equal(receipt.layout, sibling ? 'sibling' : 'nested')
  assert.equal(receipt.privatePref, mode !== 'inspect' && !sibling)
}

function checkOrders(record) {
  assert.equal(record.referencesResolved, 3)
  const [factory, engineer, scout, rally] = record.orders
  assert.equal(engineer[9], factory[8])
  for (const order of [factory, engineer, scout]) assert(units.has(order[5]))
  assert.deepEqual(record.orders.map(r => r.slice(0, 8)), [
    [138, 12, [0], 0, 'BuildMobile', 'ueb0101', [47.5, 16, 119.5], 1],
    [582, 12, [1], 0, 'BuildFactory', 'uel0105', null, 0],
    [612, 12, [1], 1, 'BuildFactory', 'uel0101', null, 0],
    [626, 13, [1], 2, 'Move', '', [56.113338470458984, 16, 130.16441345214844], 1],
  ])
  assert.equal(rally[9], null)
}

function checkView(record, view, beats, duel, train, toggle) {
  assert.equal(view.packets, beats)
  assert.equal(view.contacts, 0)
  assert.deepEqual(view.events, [
    [1, 'info', 'CustomName', [0]],
    ...record.callbacks.map(([at, name, units]) => [at + 1, 'callback', name, units]),
    ...record.orders.map(([at, op, units, , type]) => [at + 1, op === 12 ? 'issue' : 'factory', type, units]),
  ])
  assert.equal(view.commands, view.events.length)
  assert.deepEqual(view.closing, duel ? [278, 278, 279] : [])
  assert.deepEqual(view.closing, view.events.filter(([b]) => b >= beats).map(([b]) => b))
  assert.equal(view.ownRows, view.units.reduce((n, u) => n + u.last - u.first + 1, 0))
  assert.equal(view.units.length, train ? 4 : 1)
  assert.equal(view.final.length, toggle ? 0 : view.units.length)
  for (const [i, unit] of view.units.entries()) {
    assert.equal(unit.id, i)
    assert.equal(unit.bp, ['uel0001', 'ueb0101', 'uel0105', 'uel0101'][i])
    assert.equal(unit.first, [0, 143, 583, 724][i])
    assert.equal(unit.full, [0, 444, 714, 754][i])
    assert.equal(unit.last, toggle ? toggle + 50 : beats - 1)
    if (toggle) continue
    const [id, bp, x, , z, hp, max, fraction] = view.final[i]
    assert.deepEqual([id, bp, hp, max, fraction], [i, unit.bp, max, [12000, 4000, 150, 29][i], 1])
    if (i > 1) {
      const [targetX, , targetZ] = record.orders[3][6]
      assert(Math.hypot(x - targetX, z - targetZ) <= 3, 'missed rally')
      assert(Math.hypot(x - unit.origin[0], z - unit.origin[2]) > 3, 'no displacement')
    }
  }
}

function playback(id, record, reader, tree) {
  const { native, access, checks, view, launch } = reader
  const duel = id === 'duel01'
  const end = duel ? 275 : record.advances
  const beats = end + 3
  const count = Math.floor(end / 50) + 1
  processReceipt(launch, tree, 'inspect', id === 'finish03')
  assert.deepEqual(launch.input, { before: record.sha256, after: record.sha256 })
  assert.deepEqual(launch.warnings, [...(id === 'finish03' ? ['appData'] : []), 'installedPrefs', 'emptyPrefs',
    'localization', 'blueprintPrefs', 'blueprintPrefs', 'voices', 'activeMods', 'props0'])
  assert.deepEqual(native, {
    ended: duel, gameOver: true, endBeat: duel ? end : null, beats, last: beats - 1,
    desync: 0, digests: count, mismatches: 0, crash: false, decodeErrors: 0,
  })
  assert.deepEqual(reader.registry, { registrations: 5334, sha256: ordinals })
  assert.deepEqual(access.packages, packageNames)
  assert.equal(access.probes, 8)
  assert(access.scripts > 0 && access.content >= access.models && access.models > 0)
  assert.deepEqual(Object.keys(access.operations).sort(), ['list', 'listed', 'map', 'open', 'read', 'stat'])
  for (const n of Object.values(access.operations)) assert(Number.isInteger(n) && n > 0)
  for (const v of [access.ordered, access.sorted, view.packetsSha256, view.fileSha256]) assert.match(v, headerHash)
  for (const chunk of reader.states) assert.match(chunk, /^(?:[a-f0-9]{16}){1,8}$/)
  assert.equal(states(reader).length, beats)
  assert.equal(labels(states(reader), 1), reader.statesSha256)
  assert.equal(checks.length, count)
  assert.equal(record.reports.length, count)
  for (const [i, digest] of checks.entries()) {
    assert.match(digest, /^[a-f0-9]{32}$/)
    const beat = i * 50
    const prior = id === 'D1' && beat === 200 ? 206 : beat
    assert.deepEqual(record.reports[i], [beat, prior, 0, digest])
  }
  assert.equal(labels(checks, 50), reader.checksSha256)
  checkView(record, view, beats, duel, id === 'train01', trials[id][2])
}

function validate(id, { launch, record, readers, accessRows }) {
  const [faction, advances, toggle] = trials[id]
  const timed = id.length === 2
  const train = id === 'train01'
  const duel = id === 'duel01'
  const explicit = duel || /^[FC]/.test(id)
  const seed = id === 'C2' ? 174 : 173
  const sibling = ['finish01', 'finish02', 'finish03'].includes(id)
  const failure = { finish01: 'extraFile', finish02: 'extraDirectory' }[id]
  const tree = explicit ? 'duel' : 'base'
  processReceipt(launch, id === 'finish01' ? 'old' : tree, timed ? 'play' : 'control', sibling, failure)
  assert.equal(launch.writerClose, failure ? null : record.sha256)
  assert.equal(launch.steps, timed ? undefined : sha(source('reference/fixtures/' + (train ? 'D07/train.steps' : 'L02/finish.steps'))))
  assert.equal(launch.ceiling, timed ? 240 : train ? 1050 : 650)
  assert.equal(launch.exitTick, toggle ? null : launch.ceiling)
  assert.equal(launch.endNotice, duel)
  assert.deepEqual(launch.results, duel ? [[193, 1, 'defeat', -10], [245, 2, 'victory', 10]] : [])
  const moves = n => sibling ? Array(n).fill('prefMove') : []
  assert.deepEqual(launch.warnings, [
    ...(sibling ? ['appData'] : []), 'installedPrefs', 'emptyPrefs', 'voices', ...moves(1), 'prefType', ...moves(3),
    ...(explicit ? [] : ['grn' + faction]), ...moves(1), 'blueprintPrefs', 'blueprintPrefs', 'props0', ...moves(2),
  ])
  const ruleIndices = settings.options.map(o => String(o.index).padStart(2, '0')).join('')
  const code = 's101' + String(seed).padStart(8, '0') + '011105' + faction + '1' + ruleIndices
  assert.equal(launch.setup, explicit ? code : undefined)
  assert.equal(record.producer, explicit ? 'skirmish' : 'local')
  assert.equal(record.header.options, explicit ? 'custom' : 'direct')
  assert.equal(record.header.seed, seed)
  assert.equal(record.header.cheats, 0)
  assert.equal(record.header.mods, 0)
  assert.deepEqual(record.header.source, [0, -1])
  assert.deepEqual(record.header.roster, [
    [0, 'ARMY_1', 1, 1, 1, 'human', 0, explicit],
    [1, 'ARMY_2', explicit ? 2 : 1, 1, faction, 'rush', 0, explicit],
    ...(explicit ? [] : [[2, 'ARMY_17', 1, 1, 5, 'civilian', 0, false], [3, 'NEUTRAL_CIVILIAN', 1, 1, 5, 'civilian', 0, false]]),
  ])
  for (const v of [record.header.sha256, record.sha256, record.commandsSha256]) assert.match(v, headerHash)
  assert(record.bytes > record.header.bytes && record.header.bytes > 0)
  assert.equal(record.advances, advances)
  assert.equal(record.terminal, 0)
  assert.equal(record.endOpcode, false)
  assert.deepEqual(record.diagnostics.map(d => d[0]), explicit ? [] : ['cheatFlag',
    ...(train ? ['reusedId'] : toggle ? ['callback', 'callback'] : [])])
  assert.deepEqual(record.callbacks, toggle ? [
    [toggle, 'ToggleSelfDestruct', [0]], [toggle, 'ModeratorEvent', []],
    ...(duel ? [200, 252, 277, 277, 278].map(b => [b, 'ModeratorEvent', []]) : []),
  ] : [])
  if (train) checkOrders(record)
  else assert.deepEqual(record.orders, [])
  assert.deepEqual(record.opcodes, {
    0: advances, 1: 1, 3: record.reports.length, 5: 1, 11: 1,
    ...(toggle ? { 22: record.callbacks.length } : {}), ...(train ? { 12: 3, 13: 1 } : {}),
  })
  assert.equal(readers.length, duel ? 2 : 1)
  playback(id, record, readers[0], tree)
  if (duel) {
    playback(id, record, readers[1], 'base')
    for (const key of ['view', 'native', 'registry', 'statesSha256', 'checksSha256']) {
      assert.deepEqual(readers[1][key], readers[0][key])
    }
    assert.equal(readers[1].access.sorted, readers[0].access.sorted)
    checkAccessRows(readers[0], readers[1], accessRows)
  }
}

function checkAccessRows(left, right, delta) {
  const total = reader => Object.values(reader.access.operations).reduce((a, b) => a + b)
  assert.equal(total(left), delta.common + delta.onlyBase)
  assert.equal(total(right), delta.common + delta.onlyOther)
  assert.equal(delta.common, Math.min(total(left), total(right)))
  assert(delta.first >= 0 && delta.different > 0 && delta.first + delta.different <= delta.common)
  assert.notEqual(left.access.ordered, right.access.ordered)
}

function verifyPair(id, runs, pair) {
  const a = runs[id.startsWith('D') ? 'D1' : 'F1']
  const b = runs[id]
  const { accessRows, ...summary } = pair
  assert.deepEqual(compare(a, b), summary)
  checkAccessRows(a.readers[0], b.readers[0], accessRows)
  const [fields, live, shutdown, checks] = comparisons[id]
  assert.deepEqual(summary.decodedChanges, fields)
  assert.equal(summary.sameRecording, !fields.length)
  assert.equal(summary.sameRawHeader, !fields.length)
  assert.equal(summary.sameReportTiming, !id.startsWith('D'))
  assert(summary.sameCommands && summary.sameRegistry && summary.samePackets)
  assert(!summary.sameViewFile)
  assert.equal(summary.sameAccessCounts, ['D3', 'F3', 'C2'].includes(id))
  assert.equal(summary.states.different, live)
  assert.equal(summary.states.first, live ? 0 : null)
  assert.equal(summary.shutdown.different, shutdown)
  assert.equal(summary.checks.different, checks)
  assert.equal(summary.checks.first, checks ? 50 : null)
  assert.deepEqual(summary.reports, summary.checks)
}

test('desktop recordings, launches and native inspections agree with the captured controls', () => {
  assert.equal(fixture.version, 1)
  environment(fixture)
  assert.deepEqual(Object.keys(fixture.runs), Object.keys(trials))
  for (const [id, run] of Object.entries(fixture.runs)) validate(id, run)
  assert.deepEqual(Object.keys(fixture.pairs), Object.keys(comparisons))
  for (const [id, pair] of Object.entries(fixture.pairs)) verifyPair(id, fixture.runs, pair)
  assert.equal(sha(JSON.stringify(fixture)), '0715c9958c6656618c7e618fa293480f30bccabe9b96fbcffc28747814d8b1f5')
})

test('a renamed field, a new typed field and a missing tail stay observable', () => {
  assert.deepEqual(changes({ game: { score: 3 } }, { game: { score: '3', fixed: true } }), ['game.fixed', 'game.score'])
  assert.deepEqual(difference(['a', 'b', 'x'], ['a', 'c'], 50), {
    common: 2, different: 1, first: 50, onlyBase: 1, onlyOther: 0,
  })
  assert.deepEqual(difference(['a'], ['a', 'b']), {
    common: 1, different: 0, first: null, onlyBase: 0, onlyOther: 1,
  })
})

const tamper = [
  ['reclassified launch', 'finish01', r => { r.launch.after = r.launch.before }],
  ['erased failure', 'finish02', r => { delete r.launch.rejected }],
  ['profile mismatch', 'finish03', r => { r.readers[0].launch.layout = 'nested' }],
  ['reordered warnings', 'finish04', r => r.launch.warnings.reverse()],
  ['reader changed input', 'D1', r => { r.readers[0].launch.input.after = '0'.repeat(64) }],
  ['lost delayed check', 'D1', r => { r.record.reports[4][1] = 200 }],
  ['unsupported command omitted', 'train01', r => r.record.diagnostics.pop()],
  ['wrong rally unit', 'train01', r => { r.record.orders[3][2] = [0] }],
  ['missed rally', 'train01', r => { r.readers[0].view.final[2][2] = 60 }],
  ['late self-destruct', 'duel01', r => { r.readers[0].view.events[1][0]++ }],
  ['lost closing event', 'duel01', r => r.readers[0].view.closing.pop()],
  ['invented end opcode', 'duel01', r => { r.record.endOpcode = true }],
  ['second reader omitted', 'duel01', r => r.readers.pop()],
  ['lost result', 'duel01', r => r.launch.results.pop()],
  ['other view differs', 'duel01', r => { r.readers[1].view.fileSha256 = '0'.repeat(64) }],
  ['changed seed', 'C2', r => { r.record.header.seed = 173 }],
  ['changed setup', 'C1', r => { r.launch.setup = fixture.runs.F1.launch.setup }],
  ['missing state', 'F1', r => r.readers[0].states.pop()],
  ['changed state', 'F1', r => { r.readers[0].states[0] = '0'.repeat(128) }],
  ['missing report', 'F1', r => r.record.reports.pop()],
  ['extra report', 'F1', r => r.record.reports.push(r.record.reports[0])],
  ['incorrect check', 'F2', r => { r.readers[0].checks[1] = '0'.repeat(32) }],
  ['wrong source', 'F2', r => { r.record.reports[1][2] = 1 }],
  ['desync', 'F3', r => { r.readers[0].native.desync++ }],
  ['access omitted', 'F3', r => r.readers[0].access.packages.pop()],
  ['registry mismatch', 'D2', r => { r.readers[0].registry.registrations-- }],
]
for (const [description, id, edit] of tamper) {
  test('rejects ' + description, () => {
    const run = structuredClone(fixture.runs[id])
    validate(id, run)
    edit(run)
    assert.throws(() => validate(id, run), assert.AssertionError)
  })
}

test('rejects self-consistent states paired with a false comparison', () => {
  const pair = structuredClone(fixture.pairs.D3)
  pair.shutdown.different = 0
  assert.throws(() => verifyPair('D3', fixture.runs, pair), assert.AssertionError)
})

test('rejects a rule with the incorrect scalar type', () => {
  const setups = structuredClone(fixture.setups)
  setups.custom.CheatsEnabled = false
  assert.throws(() => environment({ pins: fixture.pins, setups }), assert.AssertionError)
})
