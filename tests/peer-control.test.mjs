import assert from 'node:assert/strict'
import test from 'node:test'
import { zstdCompressSync } from 'node:zlib'
import { fieldName } from '../tools/neroxis.mjs'
import { comparePeerControl, compareSyrtisOrders } from '../tools/peer-control.mjs'
import { concat, z, int, float, frame, blob, callback } from './helpers/encode.mjs'

function sample({ reverse, syrtis = false, revision = '3840', key = 1, seed = 11, actor = 0, message = 'example',
  settings, setup, order, event, turns = 65, overflow, change = () => {} } = {}) {
  const names = ['North', 'South']
  const scene = {
    map: syrtis ? fieldPath + '.scmap' : '/maps/SCMP_012/SCMP_012.scmap',
    size: new Map(syrtis ? [[1, 1024], [2, 1024]] : [[key, 256]]),
    Options: { ScenarioFile: syrtis ? fieldPath + '_scenario.lua' : '/maps/scmp_012/scmp_012_scenario.lua',
      Victory: 'demoralization',
      TeamLock: 'locked', Share: 'FullShare', Timeouts: '3', CheatsEnabled: 'false', ...settings },
  }
  const parts = [
    z('Supreme Commander v1.50.' + revision), z('\r\n'), z('Replay v1.9\r\n' + scene.map),
    z('\r\n\x1a'), blob({}), blob(reverse ? Object.fromEntries(Object.entries(scene).reverse()) : scene),
    Buffer.of(2), ...names.flatMap(n => [z(n), int(3)]), Buffer.of(0, 4),
  ]
  for (const i of [0, 1]) {
    const player = { Human: true, Civilian: false, ArmyName: 'ARMY_' + (i + 1),
      Team: i + 2, Faction: 1 + 2 * i, StartSpot: i + 1, OwnerID: String(101 * (1 + i)), PlayerName: names[i] }
    setup?.(player, i)
    parts.push(blob(player), Buffer.of(i, 255))
  }
  for (const ArmyName of [syrtis ? 'ARMY_17' : 'ARMY_9', 'NEUTRAL_CIVILIAN']) {
    parts.push(blob({ ArmyName, Human: false, Civilian: true }), Buffer.of(255))
  }
  parts.push(int(seed))
  for (let turn = 0; turn < turns; turn++) {
    for (const i of [0, 1]) {
      const commands = [frame(1, Buffer.of(i))]
      if (turn === 0) commands.push(check(0), frame(5), frame(11, int(i << 20), z('CustomName'), z(names[i])))
      if (turn === 50 + i) commands.push(check(50))
      if (turn === 4 && actor === i) {
        commands.push(order ?? callback('ToggleSelfDestruct', { noDelay: false, owner: i + 1 }, [i << 20]))
        commands.push(event ?? callback('ModeratorEvent', { From: i + 1, Message: message }))
      }
      change(commands, turn, i)
      parts.push(...commands)
    }
    parts.push(frame(0, int(overflow === turn ? 2 : 1)))
  }
  return concat(...parts)
}

const check = (beat, fill = beat) => frame(3, Buffer.alloc(16, fill), int(beat))
const both = (options, beat = 59) => comparePeerControl(sample(options), sample({ ...options, reverse: true }), beat)
const at = (n, i, action) => (commands, turn, source) => { if (turn === n && source === i) action(commands) }

test('both commander roles preserve actual report positions and keep message payloads private', () => {
  for (const actor of [0, 1]) {
    const result = both({ actor })
    assert.deepEqual(result.order, { source: actor, priorAdvances: 4 })
    assert.deepEqual(result.reports.map(r => [r.beat, r.positions]), [[0, [0, 0]], [50, [50, 51]]])
    assert.equal(result.reorderedTables, 1)
    assert.equal(result.advances, 65)
    assert.equal(result.end, 59)
    assert.equal(result.playbackAuthorized, false)
    assert(!JSON.stringify(result).match(/example|North|South/))
    assert.notEqual(result.host.sha256, result.guest.sha256)
    assert.notEqual(result.host.headerSha256, result.guest.headerSha256)
  }
})

test('require matching typed setup and exact command bytes in two raw files', () => {
  const good = sample()
  const wrapped = concat(Buffer.from('{"compression":"zstd"}\n'), zstdCompressSync(good))
  assert.throws(() => comparePeerControl(wrapped, good, 59), /raw/)
  for (const right of [sample({ key: '1' }), sample({ seed: 12 }), sample({ message: 'changed' }),
    sample({ revision: '3841' }), good.subarray(0, -1), concat(good, frame(23))]) {
    assert.throws(() => comparePeerControl(good, right, 59))
  }
  for (const end of [undefined, null, -1, 0, 4, 4.5, '59', NaN, Infinity, 66]) {
    assert.throws(() => comparePeerControl(good, good, end))
  }
})

test('reject matching but unexpected options, rosters, controls and inert callback shapes', () => {
  for (const settings of [{ Timeouts: 3 }, { Share: 'ShareUntilDeath' }, { ScfaSimFixes: '' },
    { CheatsEnabled: 'true' }, { ScenarioFile: '/other.lua' }]) assert.throws(() => both({ settings }))
  for (const field of ['Faction', 'Team', 'OwnerID', 'StartSpot', 'PlayerName']) {
    assert.throws(() => both({ setup: p => { p[field] = 'other' } }))
  }
  const toggle = (owner, entity, more = {}) => callback('ToggleSelfDestruct', { noDelay: false, owner, ...more }, [entity])
  for (const order of [toggle(1, 1), toggle(2, 0), toggle(1, 0, { noDelay: true }), toggle(1, 0, { x: 1 }),
    callback('Unknown', {}), frame(5)]) assert.throws(() => both({ order }))
  for (const event of [callback('ModeratorEvent', { From: 2, Message: 'test' }),
    callback('ModeratorEvent', { From: 1, Message: '' }), callback('ModeratorEvent', { From: 1, Message: 'test' }, [0]),
    toggle(1, 0)]) assert.throws(() => both({ event }))
  for (const change of [at(5, 0, c => c.splice(0, 1)), at(3, 1, c => c.push(frame(5))),
    at(2, 1, c => c.push(frame(4))), at(0, 0, c => c.pop()), at(0, 0, c => c.reverse())]) {
    assert.throws(() => both({ change }))
  }
  assert.throws(() => both({ overflow: 4 }))
})

test('reject a reversed report sequence per seat even when both recordings agree', () => {
  for (const delayed of [0, 1]) {
    const trial = last => both({ turns: 110, change(commands, turn, source) {
      if (source === delayed && turn === 50 + source) commands.pop()
      if (source === delayed && turn === 101) commands.push(check(50))
      if (turn === (source === delayed ? last : 100)) commands.push(check(100))
    } }, 105)
    assert.throws(() => trial(100), /report order/)
    const valid = trial(102)
    assert.deepEqual(valid.reports.map(r => r.positions[delayed]), [0, 101, 102])
    assert.equal(valid.reports[2].positions[1 - delayed], 100)
  }
})

test('a completed final beat contributes its own report even if the writer advances beyond it', () => {
  const trial = (end, last) => both({ turns: end + 9, change(commands, turn, source) {
    if (turn >= 100 && turn <= last + source && (turn - source) % 50 === 0) commands.push(check(turn - source))
  } }, end)
  assert.equal(trial(449, 400).reports.length, 9)
  assert.throws(() => trial(450, 400), /Missing scheduled report/)
  assert.throws(() => trial(449, 450), /Unscheduled report/)
  assert.equal(trial(450, 450).reports.length, 10)
})

test('report coverage cannot be supplied by two files with the same omissions or out-of-window reports', () => {
  assert.throws(() => both({ turns: 158 }, 59))
  assert.throws(() => both({ turns: 51 }, 50))
  assert.throws(() => both({ turns: 101 }, 100))
  for (const change of [at(50, 0, c => c.pop()), at(50, 0, c => c.push(check(50))),
    at(50, 0, c => { c[1] = check(50, 1) }), at(10, 1, c => c.push(check(10))),
    at(51, 1, c => c.push(check(100)))]) assert.throws(() => both({ change }))
  for (const position of [49, 177, 178]) {
    const change = (c, turn, source) => {
      if (source !== 1) return
      if (turn === 51) c.pop()
      if (turn === position) c.push(check(50))
    }
    const trial = () => both({ turns: 180, change }, 90)
    if (position === 177) assert.equal(trial().reports[1].positions[1], 177)
    else assert.throws(trial)
  }
})

const fieldPath = '/maps/' + fieldName + '/' + fieldName
const move = (i, { entity = i << 20, x = 22 + i, z: groundZ = 25 } = {}) =>
  frame(12, int(1), int(entity), int(i << 24), int(-1), Buffer.of(2), int(-1),
    Buffer.of(2), float(x), float(1), float(groundZ), Buffer.of(0),
    int(-1), z(''), int(0), int(1), int(1), Buffer.of(2, 1))

function pair(actor, movements, options = {}) {
  const config = {
    actor, syrtis: true, ...options,
    change(commands, turn, source) {
      for (const [at, i, args] of movements) if (source === i && at === turn) commands.push(move(i, args))
    },
  }
  return [sample(config), sample({ ...config, reverse: true }), 59, actor ? 'guest' : 'host']
}

test('Syrtis keeps directional moves and moves from both seats separate for each Player role', () => {
  for (const i of [0, 1]) {
    const single = pair(i, [[2, i]])
    const order = compareSyrtisOrders(...single, 'one-seat')
    assert.equal(order.scope, 'one-seat')
    assert.deepEqual(order.moves.map(m => [m.source, m.priorAdvances, m.entity, m.commandId, m.position]),
      [[i, 2, i << 20, i << 24, [22 + i, 1, 25]]])
    assert(order.moves[0].offset > 0 && !order.playbackAuthorized)
    assert.throws(() => compareSyrtisOrders(...single, 'two-seat'), /one move per commander/)
    assert.throws(() => comparePeerControl(...single))
    const both = pair(i, [[1, 1], [2, 0]])
    const result = compareSyrtisOrders(...both, 'two-seat')
    assert.deepEqual(result.moves.map(m => m.source), [1, 0])
    assert.deepEqual(result.order, { source: i, priorAdvances: 4 })
    assert.throws(() => compareSyrtisOrders(...both, 'one-seat'), /only the Player/)
    assert.throws(() => compareSyrtisOrders(...both), /scope/)
    assert.throws(() => compareSyrtisOrders(...both.slice(0, 3), i ? 'host' : 'guest', 'two-seat'), /wrong seat/)
  }
})

test('Syrtis rejects wrong authority, bounds, destinations, late and duplicate orders in matching streams', () => {
  for (const commands of [[], [[2, 0], [3, 0]], [[2, 0], [2, 1, { entity: 0 }]],
    [[1, 1], [2, 0, { x: 1024 }]], [[1, 1], [2, 0, { z: -1 }]], [[2, 1], [3, 0, { x: 23 }]],
    [[1, 0], [4, 1]], [[1, 1], [3, 0], [2, 1]]]) {
    assert.throws(() => compareSyrtisOrders(...pair(0, commands), 'two-seat'))
  }
  const single = [[2, 0]]
  assert.throws(() => compareSyrtisOrders(...pair(0, [[2, 1]]), 'one-seat'))
  assert.throws(() => compareSyrtisOrders(...pair(0, single, { syrtis: false }), 'one-seat'))
  assert.throws(() => compareSyrtisOrders(...pair(0, single, { revision: '3841' }), 'one-seat'))
  assert.throws(() => compareSyrtisOrders(...pair(0, single, { settings: { ScfaSimFixes: 31 } }), 'one-seat'))
  const [host, , end, role] = pair(0, single)
  const [, changed] = pair(0, [[2, 0, { x: 30 }]])
  assert.throws(() => compareSyrtisOrders(host, changed, end, role, 'one-seat'), /Command bytes differ/)
})
