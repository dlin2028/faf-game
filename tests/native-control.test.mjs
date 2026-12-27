import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { zstdCompressSync } from 'node:zlib'
import { compareNativeControl } from '../tools/native-control.mjs'
import { comparePeerControl } from '../tools/peer-control.mjs'
import { readReplay } from '../tools/replay.mjs'
import { blob, callback, concat, float, frame, int, z } from './helpers/encode.mjs'

const stem = '/maps/silence_ridge.v0001/silence_ridge'
const fixes = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'
const names = ['Private-One', 'Private-Two']
const select = i => frame(1, Buffer.of(i))
const report = (beat, fill = beat) => frame(3, Buffer.alloc(16, fill), int(beat))
const assign = i => frame(11, int(i << 20), z('CustomName'), z(names[i]))
const advance = frame(0, int(1))
const toggle = callback('ToggleSelfDestruct', { owner: 2, noDelay: false }, [1048576])
const note = i => callback('ModeratorEvent', { From: i + 1, Message: 'Private message' })

function move({ units = [0], id = 0, type = 2, index = -1, x = 22, blueprint = '', queue = 1,
  target = concat(Buffer.of(2), float(x), float(0), float(11)), second = Buffer.of(0), cells = int(0) } = {}) {
  return frame(12, int(units.length), ...units.map(int), int(id), int(-1), Buffer.of(type), int(index),
    target, second, int(-1), z(blueprint), cells, int(1), int(1), Buffer.of(2, queue))
}

function sample({ players = names, custom = false, reverse = false, revision = 3840, mods = {}, map = stem, options, setup,
  seed = 42, key = 100, value = 200, turns = 65, moveAt = 8, toggleAt = 9, order = move(),
  change, last = advance } = {}) {
  const scene = {
    map: map + '.scmap', extra: new Map([[key, value]]),
    Options: {
      ScenarioFile: stem + '_scenario.lua', Timeouts: '3', Victory: 'demoralization', TeamLock: 'locked',
      CheatsEnabled: 'false', PrebuiltUnits: 'Off', ScfaSimFixes: fixes,
      Share: custom ? 'ShareUntilDeath' : 'FullShare', UnitCap: custom ? '1000' : '1500', ...options,
    },
  }
  const header = [
    z('Supreme Commander v1.50.' + revision), z('\r\n'), z('Replay v1.9\r\n' + scene.map), z('\r\n\x1a'),
    blob(mods), blob(reverse ? Object.fromEntries(Object.entries(scene).reverse()) : scene),
    Buffer.of(players.length), ...players.flatMap(n => [z(n), int(3)]), Buffer.of(0, players.length),
  ]
  for (const [i, PlayerName] of players.entries()) {
    const player = {
      PlayerName, Human: true, Civilian: false, ArmyName: 'ARMY_' + (i + 1),
      StartSpot: i + 1, OwnerID: String(761234500 + i),
      ...(custom ? { Ready: true, Team: 1, Faction: 1 } : { Team: 2 + i, Faction: 1 + 2 * i }),
    }
    setup?.(player, i)
    header.push(blob(player), Buffer.of(i, 255))
  }
  header.push(int(seed))
  const records = []
  for (let turn = 0; turn < turns; turn++) {
    for (const i of [0, 1]) {
      const part = [select(i)]
      if (!turn) part.push(report(0), frame(5), assign(i))
      if (turn && turn <= 5 + i) part.push(note(i))
      if (turn === moveAt && i === 0) part.push(order)
      if (turn === toggleAt && i === 1) part.push(toggle)
      if (turn === 50 + i) part.push(report(50))
      change?.(part, turn, i)
      records.push(...part)
    }
    records.push(turn === turns - 1 ? last : advance)
  }
  return concat(...header, ...records)
}

const both = (input, end = 59) => compareNativeControl(input, input, 'automatic', end)
const rejectBoth = (input, end) => assert.throws(() => both(input, end))
const at = (n, i, edit) => (part, turn, source) => { if (n === turn && i === source) edit(part) }
const hash = b => createHash('sha256').update(b).digest('hex')

test('each mode compares typed headers and exact bytes and returns only screened evidence', () => {
  for (const mode of ['automatic', 'custom']) {
    const custom = mode === 'custom'
    const a = sample({ custom })
    const b = sample({ custom, reverse: true })
    const start = a.indexOf(concat(select(0), report(0)))
    const differences = Array.from(a.keys()).filter(i => a[i] !== b[i])
    const identity = bytes => ({ bytes: bytes.length, sha256: hash(bytes), headerSha256: hash(bytes.subarray(0, start)) })
    const view = Uint8Array.from([0, ...b, 0]).subarray(1, -1)
    const result = compareNativeControl(a, view, mode, 59)
    assert.deepEqual(result, {
      version: 3840, mode, seed: 42, end: 59, advances: 65, records: 216,
      host: identity(a), guest: identity(b), byteDifferences: differences.length,
      firstDifference: differences[0], reorderedTables: 1, byteIdentical: false,
      commandBytes: a.length - start, commandSha256: hash(a.subarray(start)),
      move: 8, toggle: 9, sameBeat: 3, playbackAuthorized: false,
      reports: [
        { beat: 0, digest: '00'.repeat(16), positions: [0, 0] },
        { beat: 50, digest: '32'.repeat(16), positions: [50, 51] },
      ],
    })
    const repeat = compareNativeControl(a, a, mode, 59)
    assert.deepEqual(repeat, { ...result, guest: result.host, byteDifferences: 0, firstDifference: null,
      reorderedTables: 0, byteIdentical: true })
    assert.throws(() => compareNativeControl(a, b, custom ? 'automatic' : 'custom', 59))
  }
})

test('Silence Ridge controls stay limited to two native seats', () => {
  const data = sample({ players: [...names, 'Third'] })
  assert.throws(() => compareNativeControl(data, data, 'automatic', 59), /Expected two native seats/)
})

test('only native raw recordings with matching typed headers and complete commands qualify', () => {
  const a = sample()
  for (const producer of ['local', 'peer', 'lan', 'skirmish']) {
    assert.throws(() => readReplay(a, { producer, profile: 'advance-eof' }), { code: 'UNSUPPORTED' })
  }
  assert.throws(() => readReplay(a, { producer: 'native-peer' }), { code: 'INCOMPLETE' })
  assert.throws(() => comparePeerControl(a, a, 59))
  const wrapped = concat(Buffer.from('{"compression":"zstd"}\n'), zstdCompressSync(a))
  const changed = at(1, 0, p => { p[1] = callback('ModeratorEvent', { From: 1, Message: 'different' }) })
  for (const b of [wrapped, sample({ revision: 3841 }), sample({ seed: 41 }),
    sample({ reverse: true, key: '100' }), sample({ value: '200' }), sample({ change: changed }),
    sample({ order: move({ x: 42 }) }), sample({ turns: 66 }), a.subarray(0, -1), concat(a, frame(23))]) {
    assert.throws(() => compareNativeControl(a, b, 'automatic', 59))
  }
  for (const invalid of [null, [], 'bytes', new Uint16Array(1)]) rejectBoth(invalid)
  for (const mode of ['peer', 'auto', 'constructor', null, ['automatic']]) {
    assert.throws(() => compareNativeControl(a, a, mode, 59))
  }
})

test('equal inputs cannot excuse a foreign map, mode settings, cheats, mods or mismatched seats', () => {
  for (const options of [
    { ScenarioFile: '/other.lua' }, { TeamLock: 'unlocked' }, { Victory: 'sandbox' }, { Timeouts: 3 },
    { PrebuiltUnits: 'On' }, { CheatsEnabled: 'true' }, { ScfaSimFixes: fixes.split(',').reverse().join(',') },
    { Share: 'ShareUntilDeath' }, { UnitCap: 1500 },
  ]) rejectBoth(sample({ options }))
  for (const fields of [{ Team: 1 }, { Faction: 4 }, { Ready: false }, { ArmyName: 'Other' },
    { StartSpot: 3 }, { Human: false }, { Civilian: true }, { PlayerName: 'Other' }, { OwnerID: '0' }]) {
    rejectBoth(sample({ setup: player => Object.assign(player, fields) }))
  }
  for (const fields of [{ Ready: 'true' }, { Ready: false }, { Team: 2 }, { Faction: 3 }]) {
    const b = sample({ custom: true, setup: player => Object.assign(player, fields) })
    assert.throws(() => compareNativeControl(b, b, 'custom', 59))
  }
  rejectBoth(sample({ map: stem.replace('0001', '0002') }))
  rejectBoth(sample({ mods: { active: true } }))
})

test('each turn starts with a fresh ordered pair of selections and ends in one unit Advance', () => {
  for (const change of [
    at(0, 0, p => p.pop()), at(0, 1, p => p.reverse()), at(0, 0, p => { p[3] = assign(1) }),
    at(0, 1, p => { p[3] = frame(11, int(1048576), z('CustomName'), z(names[0])) }),
    at(4, 0, p => p.shift()), at(7, 1, p => p.pop()), at(7, 1, p => p.push(select(1))),
    at(7, 1, p => { p[0] = select(255) }), at(7, 0, p => p.unshift(select(1))),
    at(7, 0, p => p.push(frame(5))), at(7, 1, p => p.push(assign(1))),
    at(7, 1, p => p.push(frame(4))), at(7, 0, p => p.push(frame(0, int(2)))),
  ]) rejectBoth(sample({ change }))
  for (const last of [Buffer.alloc(0), frame(23), frame(0, int(2)), concat(advance, frame(23))]) {
    rejectBoth(sample({ last }))
  }
  const a = sample()
  for (const end of [0, -1, NaN, Infinity, '59', null, 2.2, 66, Number.MAX_SAFE_INTEGER + 1]) {
    rejectBoth(a, end)
  }
  assert.equal(both(a, 65).advances, 65)
  assert.equal(both(sample({ turns: 157 })).advances, 157)
  rejectBoth(sample({ turns: 158 }))
})

test('one Move and one delayed self-destruct may occur in either order through end', () => {
  const result = both(sample({ moveAt: 59, toggleAt: 1 }))
  assert.equal(result.move, 59)
  assert.equal(result.toggle, 1)
  assert.equal(both(sample({ toggleAt: 59 })).toggle, 59)
  for (const order of [
    move({ units: [1048576] }), move({ units: [0, 1] }), move({ type: 11 }), move({ index: 0 }),
    move({ id: 1 }), move({ queue: 0 }), move({ blueprint: 'extra' }), move({ cells: concat(int(1), int(0)) }),
    move({ target: Buffer.of(0) }), move({ second: concat(Buffer.of(1), int(1)) }), move({ x: Infinity }),
    toggle, callback('ToggleSelfDestruct', { owner: 1, noDelay: false }, [0]),
  ]) rejectBoth(sample({ order }))
  for (const when of [-1, 0, 60]) {
    rejectBoth(sample({ moveAt: when }))
    rejectBoth(sample({ toggleAt: when }))
  }
  rejectBoth(sample({ toggleAt: -1, change: at(9, 0, p => p.push(toggle)) }))
  const hostToggle = callback('ToggleSelfDestruct', { owner: 1, noDelay: false }, [0])
  rejectBoth(sample({ toggleAt: -1, change: at(9, 0, p => p.push(hostToggle)) }))
  for (const change of [
    at(7, 0, p => p.push(move())), at(7, 1, p => p.push(move({ id: 1 << 24, units: [1048576] }))),
    at(7, 1, p => p.push(toggle)),
    at(9, 1, p => { p[1] = callback('ToggleSelfDestruct', { owner: 2, noDelay: true }, [1048576]) }),
    at(9, 1, p => { p[1] = callback('ToggleSelfDestruct', { owner: 2, noDelay: false }, [0]) }),
  ]) rejectBoth(sample({ change }))
})

test('count inert moderator envelopes by source and reject inactive or malformed input', () => {
  for (const change of [
    at(1, 1, p => p.pop()), at(7, 0, p => p.push(note(0))),
    at(1, 0, p => { p[1] = note(1) }),
    at(1, 0, p => { p[1] = callback('ModeratorEvent', { From: 1, Message: 'x' }, [0]) }),
    at(1, 0, p => { p[1] = callback('Other', { From: 1, Message: 'x' }) }),
    (p, turn, i) => { if (turn === 6) i ? p.pop() : p.push(note(0)) },
    (p, turn, i) => {
      if (turn === 6 && i === 1) p.pop()
      if (turn === 7 && i === 0) p.unshift(note(1))
    },
  ]) rejectBoth(sample({ change }))
})

test('source checks must be complete, ordered, matched and delayed at most 127 advances', () => {
  for (const change of [
    at(50, 0, p => p.pop()), at(51, 1, p => p.push(report(50))),
    at(51, 1, p => { p[1] = report(50, 7) }), at(7, 0, p => p.push(report(7))),
    at(0, 1, p => { p[1] = report(50) }),
  ]) rejectBoth(sample({ change }))
  for (const position of [49, 50, 177, 178]) {
    const change = (p, turn, i) => {
      if (i !== 1) return
      if (turn === 51) p.pop()
      if (turn === position) p.push(report(50))
    }
    const a = sample({ turns: 180, change })
    if (position === 50 || position === 177) assert.deepEqual(both(a, 90).reports[1].positions, [50, position])
    else rejectBoth(a, 90)
  }
  const crossing = late => (p, turn, i) => {
    if (turn === 50 && i === 0) p.pop()
    if (turn === 101 && i === 0) p.push(report(50))
    if (turn === (i ? 100 : late)) p.push(report(100))
  }
  rejectBoth(sample({ turns: 110, change: crossing(100) }), 100)
  const staggered = sample({ turns: 110, change: crossing(102) })
  assert.deepEqual(both(staggered, 100).reports.map(r => r.positions), [[0, 0], [101, 51], [102, 100]])
  rejectBoth(staggered, 99)
  rejectBoth(sample({ turns: 110 }), 100)
})

test('CLI emits one receipt or a short category without paths, identities or payloads', t => {
  const dir = mkdtempSync(join(tmpdir(), 'private-control-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const a = join(dir, 'private host')
  const b = join(dir, 'private guest')
  const missing = join(dir, 'private missing')
  const run = (...args) => spawnSync(process.execPath, [join(import.meta.dirname, '../tools/native-control.mjs'),
    ...args], { encoding: 'utf8' })
  const raw = sample()
  writeFileSync(a, raw)
  writeFileSync(b, sample({ reverse: true }))
  const args = ['automatic', a, b, '59']
  const good = run(...args)
  assert.equal(good.status, 0)
  assert.equal(good.stderr, '')
  assert.equal(good.stdout.trim().split('\n').length, 1)
  assert.deepEqual(JSON.parse(good.stdout), compareNativeControl(raw, readFileSync(b), 'automatic', 59))
  assert.doesNotMatch(good.stdout, /private|76123450[01]|PlayerName|OwnerID|Message|stack/i)
  const reject = (...params) => {
    const bad = run(...params)
    assert.equal(bad.status, 1)
    assert.equal(bad.stdout, '')
    assert.match(bad.stderr, /^[a-zA-Z0-9 -]{1,64}\r?\n$/)
    assert.doesNotMatch(bad.stderr, /private|76123450[01]|stack/i)
  }
  reject(...args, 'private extra')
  reject(...args.slice(0, 3))
  reject('private mode', a, b, '59')
  for (const end of ['0', '059', '59.0', '59 ', '5.9e1', '9007199254740993']) reject('automatic', a, b, end)
  reject('automatic', missing, b, '59')
  reject('automatic', a, 'https://private.invalid', '59')
  writeFileSync(b, sample({ seed: 3 }))
  reject(...args)
  writeFileSync(b, 'private invalid recording')
  reject(...args)
  assert.deepEqual(readFileSync(a), raw)
})
