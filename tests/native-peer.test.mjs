import assert from 'node:assert/strict'
import test from 'node:test'
import { zstdCompressSync } from 'node:zlib'
import { readReplay, ReplayError } from '../tools/replay.mjs'
import { readRecording } from '../tools/replay/selection.mjs'
import { blob, callback, concat, frame, int, z } from './helpers/encode.mjs'

const fixes = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'
const mode = { producer: 'native-peer', profile: 'advance-eof' }
const seat = n => frame(1, Buffer.of(n))
const advance = frame(0, int(1))
const destruct = callback('ToggleSelfDestruct', { owner: 2, noDelay: false }, [1048576])
const note = callback('ModeratorEvent', { From: 2, Message: 'inert text' })
const selectAndAct = [seat(1), destruct, note]

function recording(change = () => {}) {
  const path = '/maps/arena.v0001/arena'
  const scenario = {
    map: path + '.scmap',
    Options: { ScenarioFile: path + '_scenario.lua', Timeouts: '3', ScfaSimFixes: fixes },
  }
  const input = {
    version: 3840, mods: {}, cheats: 0, scenario, action: selectAndAct, tail: advance,
    sources: [['One', 3], ['Two', 3]],
    seats: ['One', 'Two'].map((PlayerName, i) => ({
      setup: { PlayerName, Human: true, OwnerID: String(101 * (1 + i)) },
      controllers: [i],
    })),
  }
  change(input, scenario.Options)
  return concat(
    z('Supreme Commander v1.50.' + input.version), z('\r\n'), z('Replay v1.9\r\n' + scenario.map), z('\r\n\x1a'),
    blob(input.mods), blob(scenario), Buffer.of(input.sources.length),
    ...input.sources.flatMap(([name, timeout]) => [z(name), int(timeout)]),
    Buffer.of(input.cheats, input.seats.length),
    ...input.seats.flatMap(s => [blob(s.setup), Buffer.of(...s.controllers, 255)]),
    int(33), ...input.action, input.tail,
  )
}

function reject(raw, code, options = mode) {
  assert.throws(() => readReplay(raw, options),
    e => e instanceof ReplayError && e.code === code, 'expected ' + code)
}

test('the native adapter profile inspects an explicit raw pair and grants no playback permission', () => {
  const raw = recording()
  const result = readReplay(raw, mode)
  assert.equal(result.header.scenario.Options.ScfaSimFixes, fixes)
  assert.deepEqual(result.header.armies.map(s => s.setup.OwnerID), ['101', '202'])
  assert.deepEqual(result.records.map(r => r.name), ['SetCommandSource', 'LuaSimCallback', 'LuaSimCallback', 'Advance'])
  assert.equal(result.records[2].args.Message, 'inert text')
  assert.equal(result.closure.finalAdvance, true)
  assert.equal(result.playbackAuthorized, false)
  assert.deepEqual(result.issues, [])
  for (const producer of ['peer', 'lan', 'local', 'skirmish']) reject(raw, 'UNSUPPORTED', { ...mode, producer })
  reject(raw, 'INCOMPLETE', { producer: mode.producer })
  reject(recording(r => { r.tail = Buffer.alloc(0) }), 'INCOMPLETE')
  const closed = recording(r => { r.tail = concat(advance, frame(23)) })
  reject(closed, 'UNSUPPORTED')
  reject(closed, 'UNSUPPORTED', { producer: mode.producer })
  const end = readReplay(closed, { ...mode, diagnostic: true })
  assert.equal(end.issues[0].offset, end.closure.lastOffset)
  reject(recording(r => { r.version = 3841 }), 'VERSION')
  reject(concat(Buffer.from('{"compression":"zstd","version":3840}\n'), zstdCompressSync(raw)), 'UNSUPPORTED')
})

test('a native pair requires the exact fixes, network options and matched timeouts', () => {
  for (const change of [
    (_, o) => { delete o.ScfaSimFixes },
    (_, o) => { o.ScfaSimFixes = fixes.split(',').reverse().join(',') },
    (_, o) => { delete o.ScenarioFile },
    (_, o) => { delete o.Timeouts },
    (_, o) => { o.Timeouts = 3 },
    (_, o) => { o.FafInstantAssist = true },
    (_, o) => { o.FafFlowFieldPathing = 'On' },
    r => { r.mods = { extra: true } },
    r => { r.cheats = 1 },
    r => { r.sources[1][1] = 4 },
    r => { r.seats.pop() },
    r => { r.sources.push(['Third', 3]) },
    r => { delete r.seats[0].setup.OwnerID },
  ]) reject(recording(change), 'UNSUPPORTED')
  for (const owner of [0, 101, '0', '-9', '0101', '202', '2147483648', '1.5', '42 ']) {
    reject(recording(({ seats }) => { seats[0].setup.OwnerID = owner }), 'UNSUPPORTED')
  }
  readReplay(recording(({ seats }) => { seats[0].setup.OwnerID = '2147483647' }), mode)
})

test('native authority binds each human, source, name and callback independently', () => {
  for (const change of [
    s => { s.controllers = [] },
    s => { s.controllers = [1] },
    s => { s.setup.PlayerName = 'Other' },
    s => { s.setup.Human = false },
  ]) reject(recording(({ seats }) => change(seats[0])), 'AUTHORITY')
  for (const action of [
    [seat(0), destruct], [seat(0), note],
    [seat(1), callback('ToggleSelfDestruct', { owner: 1, noDelay: false }, [1048576])],
    [seat(1), callback('ToggleSelfDestruct', { owner: 2, noDelay: true }, [1048576])],
    [seat(1), callback('ToggleSelfDestruct', { owner: 2, noDelay: false }, [0])],
    [seat(1), callback('ModeratorEvent', { From: 2, Message: 'text', unknown: false })],
    [seat(1), callback('ModeratorEvent', { From: 2, Message: 'text' }, [1])],
    [seat(1), callback('Other', { From: 2, Message: 'text' })],
  ]) {
    const raw = recording(r => { r.action = action })
    reject(raw, 'UNSUPPORTED')
    const result = readReplay(raw, { ...mode, diagnostic: true })
    assert.equal(result.issues.length, 1)
    assert.equal(result.issues[0].message, 'LuaSimCallback')
    assert.equal(result.playbackAuthorized, false)
  }
})

const thirdToggle = callback('ToggleSelfDestruct', { owner: 3, noDelay: false }, [2097152])
const thirdNote = callback('ModeratorEvent', { From: 3, Message: 'screen text' })

function trio(change = () => {}) {
  return recording(r => {
    r.sources.push(['Three', 3])
    r.seats.push({ setup: { PlayerName: 'Three', Human: true, OwnerID: '303' }, controllers: [2] })
    r.action = [...selectAndAct, seat(2), thirdToggle, thirdNote]
    change(r)
  })
}

test('three native controllers can record distinct guest actions without playback permission', () => {
  const data = trio()
  const result = readReplay(data, mode)
  assert.deepEqual(result.header.armies.map(a => a.sources), [[0], [1], [2]])
  assert.deepEqual(result.records.filter(r => r.opcode === 22).map(r => r.source), [1, 1, 2, 2])
  assert.equal(result.playbackAuthorized, false)
  assert.deepEqual(result.issues, [])
  assert.equal(readRecording(data, mode.producer).recording.sources, 3)
  for (const producer of ['peer', 'lan', 'local', 'skirmish']) reject(data, 'UNSUPPORTED', { ...mode, producer })
  reject(data, 'INCOMPLETE', { producer: mode.producer })
  reject(trio(r => { r.action.push(frame(2), seat(2)) }), 'SOURCE')
})

test('a third native source must match one distinct human in the roster', () => {
  for (const change of [
    r => { r.sources[2][1] = 4 },
    r => { r.seats.pop() },
    r => { r.seats[2].setup.OwnerID = '101' },
    r => { delete r.seats[2].setup.OwnerID },
    r => {
      r.sources.push(['Four', 3])
      r.seats.push({ setup: { PlayerName: 'Four', Human: true, OwnerID: '404' }, controllers: [3] })
    },
  ]) reject(trio(change), 'UNSUPPORTED')
  for (const change of [
    s => { s.controllers = [] },
    s => { s.controllers = [1] },
    s => { s.setup.PlayerName = 'Other' },
    s => { s.setup.Human = false },
  ]) reject(trio(r => change(r.seats[2])), 'AUTHORITY')
})

test('the third native player cannot act for another source or extend either callback', () => {
  for (const action of [
    [seat(0), thirdToggle], [seat(1), thirdNote], [seat(2), destruct], [seat(2), note],
    [seat(2), callback('ToggleSelfDestruct', { owner: 3, noDelay: false }, [1048576])],
    [seat(2), callback('ToggleSelfDestruct', { owner: 2, noDelay: false }, [2097152])],
    [seat(2), callback('ToggleSelfDestruct', { owner: 3, noDelay: true }, [2097152])],
    [seat(2), callback('ToggleSelfDestruct', { owner: 3, noDelay: false }, [2097152, 2097153])],
    [seat(2), callback('ModeratorEvent', { From: 3, Message: '' })],
    [seat(2), callback('ModeratorEvent', { From: 3, Message: 'x', extra: false })],
    [seat(2), callback('ModeratorEvent', { From: 3, Message: 'x' }, [2097152])],
  ]) {
    const data = trio(r => { r.action = action })
    reject(data, 'UNSUPPORTED')
    const result = readReplay(data, { ...mode, diagnostic: true })
    assert.deepEqual(result.issues.map(e => e.message), ['LuaSimCallback'])
    assert.equal(result.playbackAuthorized, false)
  }
})
