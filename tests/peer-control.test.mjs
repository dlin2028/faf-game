import assert from 'node:assert/strict'
import test from 'node:test'
import { zstdCompressSync } from 'node:zlib'
import { readRecording, resolvePaths } from '../tools/replay/selection.mjs'
import { fieldName } from '../tools/neroxis.mjs'
import { comparePeerControl, compareSyrtisApproach, compareSyrtisCombat, compareSyrtisFire, compareSyrtisLaunch, compareSyrtisOrders, compareSyrtisStop } from '../tools/peer-control.mjs'
import { concat, z, int, float, frame, blob, callback } from './helpers/encode.mjs'

function sample({ reverse, playback = false, syrtis = false, revision = '3840', key = 1, seed = 11, actor = 0, message = 'example',
  settings, setup, order, event, turns = 65, overflow, change = () => {} } = {}) {
  const names = ['North', 'South']
  const scene = {
    map: syrtis ? fieldPath + '.scmap' : '/maps/SCMP_012/SCMP_012.scmap',
    size: new Map(syrtis ? [[1, 1024], [2, 1024]] : [[key, 256]]),
    Options: { ScenarioFile: syrtis ? fieldPath + '_scenario.lua' : '/maps/scmp_012/scmp_012_scenario.lua',
      Victory: 'demoralization',
      TeamLock: 'locked', Share: 'FullShare', Timeouts: '3', CheatsEnabled: 'false', ...settings },
  }
  if (playback && syrtis) Object.assign(scene, {
    name: fieldName, save: fieldPath + '_save.lua', script: fieldPath + '_script.lua',
  })
  const parts = [
    z('Supreme Commander v1.50.' + revision), z('\r\n'), z('Replay v1.9\r\n' + scene.map),
    z('\r\n\x1a'), blob({}), blob(reverse ? Object.fromEntries(Object.entries(scene).reverse()) : scene),
    Buffer.of(2), ...names.flatMap(n => [z(n), int(3)]), Buffer.of(0, 4),
  ]
  for (const i of [0, 1]) {
    const player = { Human: true, Civilian: false, ArmyName: 'ARMY_' + (i + 1),
      Team: i + 2, Faction: 1 + 2 * i, StartSpot: i + 1, OwnerID: String(101 * (1 + i)), PlayerName: names[i] }
    if (playback) Object.assign(player,{PlayerColor:i+1,ArmyColor:i+1})
    setup?.(player, i)
    parts.push(blob(player), Buffer.of(i, 255))
  }
  for (const ArmyName of [syrtis ? 'ARMY_17' : 'ARMY_9', 'NEUTRAL_CIVILIAN']) {
    const civilian = { ArmyName, Human: false, Civilian: true }
    if (playback) Object.assign(civilian,{PlayerName:'civilian',AIPersonality:'',Ready:false,
      ArmyColor:1,StartSpot:1,Faction:5,Team:1,PlayerColor:1})
    parts.push(blob(civilian), Buffer.of(255))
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

test('T752 reads commander moves only with checks for the declared role, scope and end', () => {
  for (const source of [0, 1]) {
    const role = source ? 'guest' : 'host'
    for (const scope of ['one-seat', 'two-seat']) {
      const control = { end:59, role, scope }
      const moves = scope === 'one-seat' ? [[2,source]] : [[2,1],[3,0]]
      const [host,guest] = pair(source, moves, { playback:true })
      const original = compareSyrtisOrders(host, guest, 59, role, scope)
      for (const bytes of [host,guest]) {
        const read = opts => readRecording(bytes, 'syrtis-orders', opts)
        const {recording} = read(control)
        assert.deepEqual(recording.control, control)
        assert.equal(recording.orders, moves.length)
        assert.deepEqual(recording.playerArmies, [1,2])
        assert.equal(recording.commands.sha256, original.commandsSha256)
        assert.throws(() => readRecording(bytes, 'syrtis-peer'), /unexpected controlled peer command/)
        assert.throws(() => readRecording(zstdCompressSync(bytes), 'syrtis-orders', control))
        assert.throws(() => read(undefined))
        assert.throws(() => read({...control,role:source ? 'host' : 'guest'}), /wrong seat/)
        assert.throws(() => read({...control,scope:moves.length === 1 ? 'two-seat' : 'one-seat'}))
        for (const end of [0,2,49,66,59.5]) assert.throws(() => read({...control,end}))
      }
    }
  }
})

test('T752 rejects missing reports, invalid moves and self-destruct-only input', () => {
  const control = {role:'host',scope:'one-seat',end:59}
  const read = data => readRecording(data,'syrtis-orders',control)
  const clean = sample({syrtis:true,playback:true})
  assert.equal(readRecording(clean,'syrtis-peer').recording.orders,0)
  assert.throws(() => read(clean))
  for (const moves of [[[2,0,{entity:1}]],[[2,0,{x:1024}]],[[4,0]],[[5,0]],[[1,0],[2,0]]])
    assert.throws(() => read(pair(0,moves,{playback:true})[0]))
  const missing = sample({syrtis:true,playback:true,change(commands, turn, source) {
    if (!source && turn === 2) commands.push(move(0))
    if (source && turn === 51) commands.pop()
  }})
  assert.throws(() => read(missing), /Missing scheduled report/)
  assert.throws(() => read(sample({playback:true})))
  assert.throws(() => read(pair(0,[[2,0]],{playback:true,settings:{ScfaSimFixes:'other'}})[0]))
})

const launchFixes = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'

test('T746 accepts the explicit launch record from both issuers only on its own profile', () => {
  for (const actor of [0, 1]) {
    const moves = [[1, 1 - actor], [2, actor]]
    const options = { playback: true, settings: { ScfaSimFixes: launchFixes } }
    const files = pair(actor, moves, options)
    const launch = compareSyrtisLaunch(...files)
    const control = { end: 59, role: files[3], scope: 'two-seat' }
    assert.deepEqual(launch.moves.map(m => m.source), [1 - actor, actor])
    assert.equal(launch.producer, 'syrtis-launch')
    assert.throws(() => compareSyrtisOrders(...files, 'two-seat'))
    assert.throws(() => compareSyrtisLaunch(...pair(actor, [[2, actor]], options)))
    assert.throws(() => compareSyrtisLaunch(...pair(actor, [[1, 1 - actor], [2, actor, { entity: 7 }]], options)))
    for (const file of files.slice(0, 2)) {
      const read = input => readRecording(file, 'syrtis-launch', input)
      const { recording } = read(control)
      assert.equal(recording.producer, launch.producer)
      assert.equal(recording.commands.sha256, launch.commandsSha256)
      assert.equal(recording.orders, 2)
      assert.deepEqual(recording.control, control)
      assert.throws(() => read({ ...control, role: actor ? 'host' : 'guest' }))
      assert.throws(() => read({ ...control, scope: 'one-seat' }))
      assert.throws(() => readRecording(file, 'syrtis-orders', control))
      assert.throws(() => readRecording(file, 'syrtis-peer'))
    }
  }
})

test('T746 requires the complete ordered fix list on both recordings', () => {
  const sample = settings => pair(0, [[1, 1], [2, 0]], { playback: true, settings })
  const [trusted] = sample({ ScfaSimFixes: launchFixes })
  for (const value of [undefined, 31, '', launchFixes.split(',').reverse().join(','),
    launchFixes.split(',').slice(1).join(','), launchFixes + ',AnotherFlag']) {
    const files = sample(value === undefined ? {} : { ScfaSimFixes: value })
    assert.throws(() => compareSyrtisLaunch(...files))
    assert.throws(() => compareSyrtisLaunch(...files.with(0, trusted)))
    assert.throws(() => readRecording(files[0], 'syrtis-launch', { end: 59, role: 'host', scope: 'two-seat' }))
  }
})

test('T752 requires the explicit playback bounds and the ordinary drive checks', () => {
  const paths = ['t.scfareplay','first','second','out']
  const read = args => resolvePaths(args, 'C:\\bin', 'C:\\test', ['C:'])
  const make = (...profile) => ['syrtis-orders', ...profile, ...paths]
  const control = read(make('435','host','one-seat')).control
  assert.deepEqual(control,{end:435,role:'host',scope:'one-seat'})
  for (const beat of ['','01','0','+1','2.5','2147483648'])
    assert.throws(() => read(make(beat,'guest','two-seat')))
  for (const args of [make(),make('435','host'),make('435','cpu','one-seat'),
    make('435','host','any'),make('435','host','one-seat').with(-1,'first'),
    make('435','host','one-seat').with(-2,'D:\\other')]) assert.throws(() => read(args))
})

const stop = (i, { entity = i << 20, at = false, clear = 1 } = {}) =>
  frame(12, int(1), int(entity), int(i << 24), int(-1), Buffer.of(1), int(-1),
    ...(at ? [Buffer.of(2), float(2), float(1), float(3)] : [Buffer.of(0)]), Buffer.of(0),
    int(-1), z(''), int(0), int(1), int(1), Buffer.of(2, clear))

function stopFiles(actor, { peer = 1 - actor, when = 3, twice, moveAt = 2, playback = false, ...options } = {}) {
  const make = reverse => sample({
    actor, reverse, syrtis: true, playback,
    change(commands, turn, source) {
      if (turn === moveAt && source === actor) commands.push(move(actor))
      if (source === peer && (turn === when || (twice && turn === 2))) commands.push(stop(peer, options))
    },
  })
  return [make(false), make(true), 59, actor ? 'guest' : 'host']
}

test('T762 keeps a real Stop from the peer distinct from two Moves in either role', () => {
  for (const actor of [0, 1]) {
    for (const when of [1, 2, 3]) {
      const files = stopFiles(actor, { when })
      const checked = compareSyrtisStop(...files)
      assert.equal(checked.playbackAuthorized, false)
      assert.equal(checked.moves.length, 1)
      assert.equal(checked.moves[0].source, actor)
      assert.equal(checked.order.source, actor)
      assert.equal(checked.stop.source, 1 - actor)
      assert.equal(checked.stop.entity, (1 - actor) << 20)
      assert.equal(checked.stop.priorAdvances, when)
      assert.equal(checked.stop.typeName, 'Stop')
      for (const scope of ['one-seat', 'two-seat']) assert.throws(() => compareSyrtisOrders(...files, scope))
    }
  }
})

test('T762 rejects missing, wrong, repeated, late and targeted Stops even in matching files', () => {
  for (const options of [
    { when: -1 }, { when: 4 }, { twice: true }, { peer: 0 }, { entity: 0 }, { at: true },
    { clear: 0 }, { moveAt: -1 }, { moveAt: 5 },
  ]) assert.throws(() => compareSyrtisStop(...stopFiles(0, options)))
  assert.throws(() => compareSyrtisStop(...stopFiles(0).with(3, 'guest')))
  assert.throws(() => compareSyrtisStop(...stopFiles(0).with(1, stopFiles(0, { when: 1 })[1])))
})

const north = [2, 0, { x: 516, z: 557 }]
const south = [1, 1, { x: 530, z: 557 }]
const battle = (actor, moves = [north, south], extra = {}) => pair(actor, moves, {
  actor: -1, playback: true, settings: { ScfaSimFixes: launchFixes }, ...extra,
})

test('T757 retains both native moves without a finishing command for each Player role', () => {
  for (const actor of [0, 1]) {
    const files = battle(actor)
    const session = compareSyrtisCombat(...files)
    assert.equal(session.producer, 'syrtis-combat')
    assert.equal(session.role, files[3])
    assert.equal(session.order, null)
    assert.deepEqual(session.moves.map(m => [m.source, m.priorAdvances, ...m.position]),
      [[1, 1, 530, 1, 557], [0, 2, 516, 1, 557]])
    assert.deepEqual(session.reports.map(r => r.positions), [[0, 0], [50, 51]])
    assert.throws(() => compareSyrtisLaunch(...files))
    const control = { role: files[3], end: 59, scope: 'two-seat' }
    for (const file of files.slice(0, 2)) {
      const read = c => readRecording(file, 'syrtis-combat', c)
      const { recording } = read(control)
      assert.equal(recording.commands.sha256, session.commandsSha256)
      assert.deepEqual(recording.control, control)
      assert.throws(() => read({ ...control, scope: 'one-seat' }))
      assert.throws(() => read({ ...control, end: 6000 }))
      assert.throws(() => readRecording(file, 'syrtis-launch', control))
    }
    assert.throws(() => compareSyrtisCombat(...battle(actor, undefined, { actor })), /self-destruct/i)
    assert.throws(() => compareSyrtisCombat(...battle(actor, undefined, { settings: {} })))
  }
})

test('T757 checks the assigned sites, radius, authority, reports and ordering', () => {
  const altered = (x, z, turn = 2) => [turn, 0, { x, z }]
  const within = battle(0, [altered(513, 557), south])
  assert.equal(compareSyrtisCombat(...within).moves.length, 2)
  assert.throws(() => compareSyrtisCombat(...within.with(1, battle(0)[1])), /Command bytes/)
  for (const moves of [
    [north], [south, north, [3, 0, north[2]]], [[1, 1, north[2]], [2, 0, south[2]]],
    [altered(513, 556.99), south], [altered(516, 557, 59), south],
    [[2, 0, { ...north[2], entity: 1 }], south],
  ]) assert.throws(() => compareSyrtisCombat(...battle(0, moves)))
  assert.throws(() => compareSyrtisCombat(...battle(0, undefined, { turns: 51 }).with(2, 50)), /Missing scheduled report/)
})

const approach = (actor, site, extra = {}) => pair(actor, [[2, actor, site]], { actor: -1, ...extra })

test('T764 accepts one Player approach from either mixed seat without explicit fixes or a finish', () => {
  for (const [actor, site] of [[0, { x: 821, z: 384 }], [1, { x: 203, z: 640 }]]) {
    const files = approach(actor, site)
    const pair = compareSyrtisApproach(...files)
    assert.equal(pair.scope, 'one-seat')
    assert.equal(pair.role, files[3])
    assert.equal(pair.order, null)
    assert.equal(pair.producer, 'syrtis-approach')
    assert.deepEqual(pair.moves.map(m => [m.source, m.entity, ...m.position]), [[actor, actor << 20, site.x, 1, site.z]])
    assert.deepEqual(pair.reports.map(r => r.positions), [[0, 0], [50, 51]])
    assert.throws(() => compareSyrtisOrders(...files, 'one-seat'))
    assert.throws(() => compareSyrtisCombat(...files))
    assert.throws(() => compareSyrtisApproach(...files.with(3, actor ? 'host' : 'guest')))
    assert.throws(() => compareSyrtisApproach(...approach(actor, site, { actor })), /self-destruct/)
    assert.throws(() => compareSyrtisApproach(...approach(actor, site, { settings: { ScfaSimFixes: launchFixes } })))
  }
})

test('T764 requires the correct site, owner, exact order count and report coverage on both writers', () => {
  const target = { x: 824, z: 384 }
  const north = [2, 0, target]
  const south = [2, 1, { x: 203, z: 640 }]
  const files = approach(0, target)
  assert.equal(compareSyrtisApproach(...files).moves.length, 1)
  assert.throws(() => compareSyrtisApproach(...files.with(1, approach(0, { ...target, x: 821 })[1])))
  assert.throws(() => compareSyrtisApproach(...approach(0, target, { turns: 51 }).with(2, 50)), /Missing scheduled report/)
  for (const moves of [[], [north, south], [north, [3, 0, target]], [south],
    [[2, 0, { ...target, z: 384.1 }]], [[59, 0, target]], [[2, 0, { ...target, entity: 1048576 }]],
  ]) assert.throws(() => compareSyrtisApproach(...pair(0, moves, { actor: -1 })))
})

test('T770 binds both mixed command profiles to distinct scopes for playback and selection', () => {
  const parse = (producer, role, scope) => resolvePaths(
    [producer, '59', role, scope, 't.scfareplay', 'first', 'second', 'out'],
    'C:\\bin', 'C:\\test', ['C:'])
  for (const actor of [0, 1]) {
    const stop = stopFiles(actor, { playback: true })
    const approachFiles = approach(actor, actor ? { x: 203, z: 640 } : { x: 821, z: 384 }, { playback: true })
    for (const [files, producer, scope, inspect] of [
      [stop, 'syrtis-stop', 'two-seat', compareSyrtisStop],
      [approachFiles, 'syrtis-approach', 'one-seat', compareSyrtisApproach],
    ]) {
      const role = files[3]
      const other = role === 'host' ? 'guest' : 'host'
      const wrong = scope === 'one-seat' ? 'two-seat' : 'one-seat'
      const control = { end: 59, role, scope }
      assert.deepEqual(parse(producer, role, scope).control, control)
      assert.throws(() => parse(producer, role, wrong))
      const pair = inspect(...files)
      for (const file of files.slice(0, 2)) {
        const read = (name, control) => readRecording(file, name, control)
        const result = read(producer, control).recording
        assert.deepEqual(result.control, control)
        assert.equal(result.commands.sha256, pair.commandsSha256)
        assert.throws(() => read(producer, { ...control, role: other }))
        assert.throws(() => read(producer, { ...control, scope: wrong }))
        assert.throws(() => read(producer, { ...control, end: 9000 }))
        assert.throws(() => read(producer))
        assert.throws(() => read('syrtis-orders', control))
        assert.throws(() => read('syrtis-combat', { ...control, scope: 'two-seat' }))
        assert.throws(() => read(producer === 'syrtis-stop' ? 'syrtis-approach' : 'syrtis-stop', { ...control, scope: wrong }))
      }
    }
  }
})

const firingChanges = ['ReturnFire', 'HoldFire', 'HoldGround']

function fireFiles(actor, changes, { playback = false, ...rest } = {}) {
  const make = reverse => sample({
    actor: -1, reverse, syrtis: true, playback, ...rest,
    change(commands, turn, source) {
      if (turn === 2 && source === actor) commands.push(move(actor, actor ? { x: 203, z: 640 } : { x: 821, z: 384 }))
      for (const [index, change] of changes.entries()) {
        const { at = index + 3, seat = 1 - actor, id = seat << 20, key = 'SetFireState', value = firingChanges[index] } = change
        if (turn === at && source === seat) commands.push(frame(11, int(id), z(key), z(value)))
      }
    },
  })
  return [make(false), make(true), 59, actor ? 'guest' : 'host']
}

test('T766 separates the Player Move from peer fire state changes in either direction', () => {
  for (const actor of [0, 1]) for (const mode of ['hold', 'restore']) {
    const changes = mode === 'hold' ? [{}, {}] : [{}, {}, {}]
    const files = fireFiles(actor, changes, { playback: true })
    const pair = compareSyrtisFire(...files, mode)
    assert.equal(pair.order, null)
    assert.equal(pair.moves.length, 1)
    assert.equal(pair.moves[0].source, actor)
    assert.equal(pair.changes.length, changes.length)
    for (const [i, r] of pair.changes.entries()) {
      assert.deepEqual([r.source, r.entity, r.priorAdvances, r.key, r.value],
        [1 - actor, (1 - actor) << 20, i + 3, 'SetFireState', firingChanges[i]])
      assert(r.offset > (i ? pair.changes[i - 1].offset : pair.moves[0].offset))
    }
    assert.throws(() => compareSyrtisApproach(...files))
    assert.throws(() => compareSyrtisFire(...files, mode === 'hold' ? 'restore' : 'hold'))
    assert.throws(() => compareSyrtisFire(...files, 'toggle'))
    assert.throws(() => compareSyrtisFire(...files.with(3, actor ? 'host' : 'guest'), mode))
    const control = { role: files[3], scope: 'two-seat', end: 59 }
    const name = 'syrtis-' + mode
    for (const file of files.slice(0, 2)) {
      const r = readRecording(file, name, control).recording
      assert.equal(r.commands.sha256, pair.commandsSha256)
      assert.equal(r.orders, 1)
      assert.throws(() => readRecording(file, name, { ...control, scope: 'one-seat' }))
      assert.throws(() => readRecording(file, 'syrtis-approach', { ...control, scope: 'one-seat' }))
      assert.throws(() => readRecording(file, 'syrtis-stop', control))
    }
  }
})

test('T766 rejects paired bad property commands, inaccurate timing and wrong authority', () => {
  for (const actor of [0, 1]) {
    for (const changes of [
      [], [{}], [{}, {}, {}], [{}, { key: 'CustomName' }], [{}, { value: 'ReturnFire' }],
      [{ value: 'HoldFire' }, { value: 'ReturnFire' }], [{ at: 0 }, {}], [{}, { at: 3 }],
      [{}, { at: 59 }], [{ seat: actor }, {}], [{ id: actor << 20 }, {}],
    ]) assert.throws(() => compareSyrtisFire(...fireFiles(actor, changes), 'hold'))
    const pair = fireFiles(actor, [{}, {}])
    const changed = fireFiles(actor, [{}, { at: 5 }])
    assert.throws(() => compareSyrtisFire(...pair.with(1, changed[1]), 'hold'), /Command bytes differ/)
    assert.throws(() => compareSyrtisFire(...fireFiles(actor, [{}, {}], { actor }), 'hold'))
    assert.throws(() => compareSyrtisFire(...fireFiles(actor, [{}, {}], { settings: { ScfaSimFixes: launchFixes } }), 'hold'))
  }
})
