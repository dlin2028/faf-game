import assert from 'node:assert/strict'
import { test } from 'node:test'
import { zstdCompressSync } from 'node:zlib'
import { sevenFields, plateau, sixteen } from '../tools/neroxis-field.mjs'
import { fieldRecipe } from '../tools/neroxis.mjs'
import { readReplay } from '../tools/replay.mjs'
import { fieldIdentity, readRecording } from '../tools/replay/selection.mjs'
import { blob, callback, concat, frame, int, scr, z } from './helpers/encode.mjs'

const fixes = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'
const select = id => frame(1, Buffer.of(id))
const advance = frame(0, int(1))
const destruct = callback('ToggleSelfDestruct', { owner: 1, noDelay: false }, [0])
const note = callback('ModeratorEvent', { From: 2, Message: 'test' })

function input(field = plateau, peer = false, count = peer ? 2 : field.slots) {
  const stem = field.scenarioFile.slice(0, -'_scenario.lua'.length)
  const Options = { ScenarioFile: field.scenarioFile, Timeouts: '3' }
  if (!peer) Options.ScfaSimFixes = fixes
  const scenario = { name: field.id, map: stem + '.scmap', save: stem + '_save.lua', script: stem + '_script.lua', Options }
  const sources = peer ? [['Left', 3], ['Right', 3]] : [['server', -1]]
  const seats = Array.from({length: count}, (_, i) => ({
    controllers: peer ? [i] : [],
    setup: {
      ArmyName: 'ARMY_' + (i + 1), Civilian: false, Human: peer, StartSpot: i + 1,
      Faction: i % 4 + 1, Team: i % 2 + 2, PlayerColor: i + 1, ArmyColor: i + 1,
      ...(peer ? { PlayerName: sources[i][0], OwnerID: String(101 + i) } :
        { PlayerName: 'Test' + (i + 1), Ready: true, AIPersonality: 'easy' }),
    },
  }))
  for (const ArmyName of ['ARMY_17', 'NEUTRAL_CIVILIAN']) seats.push({
    controllers: [],
    setup: { ArmyName, PlayerName: 'civilian', Human: false, Civilian: true, PlayerColor: 1,
      ArmyColor: 1, StartSpot: 1, Team: 1, Ready: false, Faction: 5, AIPersonality: '' },
  })
  return { scenario, sources, seats, actions: peer ? [select(0), destruct, select(1), note] : [select(0)] }
}

function raw({ scenario, sources, seats, actions }) {
  return concat(
    z('Supreme Commander v1.50.3840'), z('\r\n'), z('Replay v1.9\r\n' + scenario.map), z('\r\n\x1a'),
    blob({}), blob(scenario), Buffer.of(sources.length),
    ...sources.flatMap(([name, timeout]) => [z(name), int(timeout)]),
    Buffer.of(0, seats.length),
    ...seats.flatMap(s => [blob(s.setup), Buffer.of(...s.controllers, 255)]),
    int(4165), ...actions, advance,
  )
}

function catalog(field) {
  const files = fieldRecipe(field.id).files.map(row => ({
    ...row, path: 'content/maps/' + field.id + '/' + row.path,
  }))
  return { scenarios: [{ ...field }], files }
}

test('T624 accepts the second commander after a source change on Syrtis Plateau', () => {
  const second = callback('ToggleSelfDestruct', {owner: 2, noDelay: false}, [1048576])
  assert.equal(second.length, 55)
  const trial = input(plateau, true)
  trial.actions = [select(0), ...Array(112).fill(advance), select(1), second, note]
  const data = raw(trial)
  const { recording } = readRecording(data, 'syrtis-peer')
  assert.deepEqual(recording.playerArmies, [1, 2])
  assert.equal(recording.advances, 113)
  const { records } = readReplay(data, {producer: 'syrtis-peer', profile: 'advance-eof'})
  const frame = records.at(-3)
  assert.equal(frame.callback, 'ToggleSelfDestruct')
  assert.deepEqual([frame.source, frame.priorAdvances, frame.args.owner, frame.args.noDelay, frame.entities],
    [1, 112, 2, false, [1048576]])
  assert.equal(records.at(-2).offset, frame.offset + 55)
  for (const mode of ['local', 'skirmish', 'lan', 'native-peer']) assert.throws(() => readRecording(data, mode))
})

test('T624 rejects crossed ownership and malformed selections on the guest source', () => {
  const args = {owner: 2, noDelay: false}
  const commander = [1048576]
  const call = (data, list) => callback('ToggleSelfDestruct', data, list)
  for (const [source, action] of [
    [0, call(args, commander)], [1, destruct], [1, call({...args, owner: 1}, commander)],
    [1, call({...args, owner: '2'}, commander)], [1, call({...args, noDelay: 0}, commander)],
    [1, call({...args, noDelay: true}, commander)], [1, call({...args, extra: 0}, commander)],
    [1, call(args, [])], [1, call(args, [0])], [1, call(args, [1048577])],
    [1, call(args, [1048576, 0])], [1, call(args, [1048576, 1048576])],
    [2, call({owner: 3, noDelay: false}, [2097152])]
  ]) {
    const trial = input(plateau, true)
    trial.actions = [select(0), advance, select(source), action]
    assert.throws(() => readRecording(raw(trial), 'syrtis-peer'))
  }
})

test('T624 uses the active source for either seat and both argument orders', () => {
  for (const source of [0, 1]) {
    const owner = source + 1
    for (const args of [{owner, noDelay: false}, {noDelay: false, owner}]) {
      const trial = input(plateau, true)
      trial.actions = [
        select(1 - source), select(source), callback('ToggleSelfDestruct', args, [source * 1048576]),
        callback('ModeratorEvent', {Message: 'test', From: owner}),
      ]
      assert.deepEqual(readRecording(raw(trial), 'syrtis-peer').recording.playerArmies, [1, 2])
    }
  }
})

test('T624 rejects malformed callback fields, framing and trailing bytes', () => {
  const cmd = 'ToggleSelfDestruct'
  const args = {owner: 2, noDelay: false}
  const selected = [1048576]
  const valid = callback(cmd, args, selected)
  const change = (offset, value) => {
    const frame = Buffer.from(valid)
    frame[offset] = value
    return frame
  }
  const envelope = fields => frame(22, z(cmd), fields, int(1), int(1048576))
  for (const action of [
    callback(cmd, {owner: 2}, selected),
    callback(cmd, {Owner: 2, noDelay: false}, selected),
    callback(cmd, {...args, owner: {id: 2}}, selected),
    callback(cmd, {...args, owner: Infinity}, selected),
    callback('toggleselfdestruct', args, selected),
    callback('ModeratorEvent', {From: 1, Message: 'other'}),
    callback('ModeratorEvent', {From: 2, Message: ''}),
    callback('ModeratorEvent', {From: 2, Message: 'test'}, selected),
    envelope(concat(Buffer.of(4), scr('owner'), scr(2), scr('owner'), scr(2), Buffer.of(5))),
    envelope(scr(args).subarray(0, -1)), envelope(concat(scr(args), Buffer.of(0))),
    change(1, valid.length - 1), change(1, valid.length + 1), change(3, 255),
    change(45, 2), change(47, 0), change(47, 2),
  ]) {
    const trial = input(plateau, true)
    trial.actions = [select(0), select(1), action]
    assert.throws(() => readRecording(raw(trial), 'syrtis-peer'))
  }
})

test('T603 admits all registered capacities with two additional native rows and seven inputs', () => {
  for (const field of sevenFields) {
    for (const count of [2, field.slots - 1, field.slots]) {
      const data = raw(input(field, false, count))
      const { recording, header } = readRecording(data, 'local')
      assert.equal(recording.armies, count + 2)
      const expected = Array.from({length: count}, (_, i) => i + 1)
      assert.deepEqual(recording.playerArmies, expected)
      const manifest = catalog(field)
      const result = fieldIdentity(manifest, header)
      assert.deepEqual(result.starts, expected)
      assert.deepEqual(result.files, manifest.files)
      assert.equal(result.files.length, 7)
    }
  }
})

test('T603 checks identities and bytes for every field input including the preview and paint files', () => {
  const { header } = readRecording(raw(input(sixteen)), 'local')
  for (const change of [
    m => m.scenarios[0].slots--, m => m.scenarios[0].id = plateau.id,
    m => m.scenarios[0].scenarioFile = plateau.scenarioFile, m => m.scenarios[0].title = sixteen.id,
    m => m.scenarios.push(m.scenarios[0]), m => m.files.pop(), m => m.files.push(m.files[0]),
    m => m.files[2] = m.files[1], m => m.files[4].path = m.files[4].path.toUpperCase(),
    ...Array.from({length: 7}, (_, i) => m => m.files[i].sha256 = '0'.repeat(64)),
    ...Array.from({length: 7}, (_, i) => m => m.files[i].bytes++),
  ]) {
    const m = catalog(sixteen)
    change(m)
    assert.throws(() => fieldIdentity(m, header))
  }
})

test('T603 rejects malformed AI sources, player starts, fields and nonplayers', () => {
  for (const change of [
    t => t.scenario.name = sixteen.title, t => t.scenario.map = t.scenario.map.toUpperCase(),
    t => t.scenario.save = t.scenario.script, t => t.scenario.Options.ScenarioFile = plateau.scenarioFile,
    t => delete t.scenario.Options.ScfaSimFixes, t => t.sources[0][0] = 'other',
    t => t.sources[0][1] = 0, t => t.actions.push(select(0)),
    t => t.seats[15].setup.StartSpot = 17, t => t.seats[1].setup.StartSpot = 1,
    t => t.seats[3].controllers.push(0), t => t.seats[2].setup.AIPersonality = 'unknown',
    t => t.seats[4].setup.Civilian = true, t => t.seats[7].setup.PlayerColor = 0,
    t => t.seats[8].setup.Team = 10, t => t.seats.at(-2).controllers.push(0),
    t => t.seats.pop(), t => t.seats.push(t.seats.at(-1)), t => t.seats.at(-1).setup.ArmyName = 'ARMY_17',
    t => t.seats.at(-1).setup.Civilian = false, t => t.seats.at(-2).setup.Ready = true,
    t => t.seats.at(-2).setup.OwnerID = '500',
  ]) {
    const t = input(sixteen)
    change(t)
    assert.throws(() => readRecording(raw(t), 'local'))
  }
})

test('T603 keeps the controlled two-human profile separate and checks ownership of the selected commander', () => {
  const pair = () => input(plateau, true)
  const bytes = raw(pair())
  const result = readRecording(bytes, 'syrtis-peer')
  assert.deepEqual(result.recording.playerArmies, [1, 2])
  assert.equal(result.recording.armies, 4)
  assert.deepEqual(fieldIdentity(catalog(plateau), result.header).starts, [1, 2])
  assert.throws(() => readRecording(zstdCompressSync(bytes), 'syrtis-peer'))
  for (const mode of ['native-peer', 'local', 'lan', 'skirmish']) assert.throws(() => readRecording(bytes, mode))
  for (const change of [
    t => t.scenario.Options.ScfaSimFixes = fixes, t => t.sources[0][1] = 1,
    t => t.seats[1].controllers = [0], t => t.seats[1].setup.OwnerID = '101',
    t => t.seats[1].setup.PlayerName = 'Other', t => t.seats[0].setup.Human = false,
    t => t.seats[2].controllers.push(1), t => t.actions[0] = select(1),
    t => t.actions[1] = callback('ToggleSelfDestruct', {owner: 1, noDelay: false}),
    t => t.actions[1] = callback('ToggleSelfDestruct', {owner: 2, noDelay: false}, [0]),
    t => t.actions[1] = callback('ToggleSelfDestruct', {owner: 1, noDelay: false}, [1]),
    t => t.actions[1] = callback('ToggleSelfDestruct', {owner: 1, noDelay: true}, [0]),
    t => t.actions[3] = callback('ModeratorEvent', {From: 1, Message: 'wrong source'}),
    t => t.actions[3] = callback('Unknown', {From: 2, Message: 'unknown'}),
  ]) {
    const t = pair()
    change(t)
    assert.throws(() => readRecording(raw(t), 'syrtis-peer'))
  }
})
