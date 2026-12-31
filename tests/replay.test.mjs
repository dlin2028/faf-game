import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { deflateSync, zstdCompressSync } from 'node:zlib'
import { readReplay, ReplayError, scrKeys } from '../tools/replay.mjs'

const spec = process.env.REPLAY_SPEC ?? join(import.meta.dirname, '../spec')
const fixture = path => readFileSync(join(spec, 'reference', path), 'utf8')
const { replay: vector } = JSON.parse(fixture('wire-vectors.json'))
const hex = text => Buffer.from(text, 'hex')
const bytes = (...parts) => Buffer.concat(parts)
const byte = n => Buffer.of(n)
const z = text => Buffer.from(text + '\0')
function i32(value) {
  const result = Buffer.alloc(4)
  result.writeInt32LE(value)
  return result
}
function frame(opcode, ...parts) {
  const body = bytes(...parts)
  const prefix = Buffer.alloc(3)
  prefix[0] = opcode
  prefix.writeUInt16LE(body.length + 3, 1)
  return bytes(prefix, body)
}
const blob = value => bytes(i32(value.length), value)
const header = bytes(...vector.header.map(f => hex(f.hex)))
const rec = Object.fromEntries(vector.records.map(r => [r.id, hex(r.hex)]))
const commands = (...ids) => bytes(...ids.map(id => typeof id === 'string' ? rec[id] : id))
const file = (...ids) => bytes(header, commands(...ids))
const raw = file(...vector.rawSequence)
const legacy = hex(vector.containers.legacyHex)
const zstd = hex(vector.containers.zstdHex)
const closed = { profile: 'advance-eof' }

function replaceField(id, value) {
  return bytes(...vector.header.map(f => f.id === id ? value : hex(f.hex)))
}

function mutate(src, pos, replacement) {
  const result = Buffer.from(src)
  replacement.copy(result, pos)
  return result
}

function rejects(input, code, offset, options) {
  assert.throws(() => readReplay(input, options), error => {
    assert.ok(error instanceof ReplayError, error.message)
    assert.equal(error.code, code, error.message)
    if (offset !== undefined) assert.equal(error.offset, offset, error.message)
    return true
  })
}

test('only the exact FAF 3840 revision enters any replay reader', () => {
  const prefix = Buffer.from('Supreme Commander v1.50.')
  const offset = prefix.length
  assert.deepEqual(raw.subarray(0, offset + 5), bytes(prefix, z('3840')))
  for (const digits of ['3835', '3836', '3837', '3838', '3839', '3841', '384', '03840', '3840 ', '3.84', '']) {
    const input = bytes(prefix, z(digits), raw.subarray(offset + 5))
    const size = Buffer.alloc(4)
    size.writeUInt32BE(input.length)
    const old = bytes(Buffer.from('{"version":3840}\n'), Buffer.from(bytes(size, deflateSync(input)).toString('base64')))
    const modern = bytes(Buffer.from('{"compression":"zstd","version":3840}\n'), zstdCompressSync(input))
    const qt = bytes(Buffer.from('{"compression":null}\n'), old.subarray(old.indexOf(10) + 1))
    for (const producer of ['local', 'peer', 'lan', 'skirmish']) {
      for (const diagnostic of [false, true]) {
        for (const recording of [input, old, qt, modern]) {
          rejects(recording, 'VERSION', offset, { producer, diagnostic, expected: { version: 3840 } })
        }
      }
    }
  }
})

test('wire header, move, source and byte locations survive both wrappers', () => {
  const expected = readReplay(raw)
  for (const [input, encoding] of [[raw, 'raw'], [legacy, 'zlib'], [zstd, 'zstd']]) {
    const copy = Buffer.from(input)
    const result = readReplay(input)
    assert.deepEqual(input, copy)
    assert.equal(result.container.encoding, encoding)
    assert.deepEqual(result.stream, expected.stream)
    assert.deepEqual(result.records, expected.records)
    assert.equal(result.stream.size, vector.rawBytes)
    assert.equal(result.stream.header, vector.firstRecordOffset)
    assert.equal(result.header.hex, header.toString('hex'))
    for (const field of vector.header) assert.equal(result.header.offsets[field.id], field.offset)
    assert.equal(result.header.seed, -807)
    assert.equal(result.header.scenario.map, '/maps/larch/larch.scmap')
    assert.equal(result.header.scenario.Options.ScenarioFile, undefined)
    assert.equal(result.header.armies[0].setup.OwnerID, '413')
    assert.deepEqual(result.header.armies[0].sources, [0])
    assert.deepEqual(result.header.sources, [{ id: 0, name: 'Pax', timeoutBudget: -1 }])
    const [move] = result.movements
    assert.equal(move.typeName, 'Move')
    assert.deepEqual({
      entity: move.entities[0], commandId: move.commandId, type: move.type,
      ground: move.target.position, secondTarget: move.target2.type,
      blueprint: move.blueprint, cells: move.cells, object: move.object, clearQueue: move.clearQueue,
    }, vector.move)
    assert.deepEqual(result.stream.tail, [[172, 1, 4], [176, 12, 57], [233, 0, 7], [240, 23, 3]])
    assert.equal(result.closure.endGame, true)
    assert.equal(result.closure.complete, false)
    assert.equal(result.playbackAuthorized, false)
  }
})

const failures = [
  ['SIZE', 173], ['TRUNCATED', 177], ['SOURCE', 175], ['ADVANCE', 175],
  ['TRAILING', 175], ['OPCODE', 172], ['TARGET', 179], ['TARGET', 200], ['FLAG', 232],
  ['INCOMPLETE', 183], ['SOURCE', 182], ['LENGTH', 73], ['AUTHORITY', 166], ['SIGNATURE', 42],
]
assert.equal(failures.length, vector.reject.length)
for (const [index, v] of vector.reject.entries()) {
  test(`wire rejection at raw byte ${failures[index][1]} for ${v.reason}`, () => {
    let input
    if (v.hex) input = file(hex(v.hex))
    else if (v.records) input = file(...v.records)
    else if (v.record) input = file('select', mutate(rec[v.record], v.mutateOffset, hex(v.valueHex)), 'end')
    else if (v.replaceHex) input = bytes(replaceField(v.field, hex(v.replaceHex)), rec.end)
    else input = mutate(raw, vector.header.find(f => f.id === v.field).offset + v.mutateOffset, hex(v.valueHex))
    rejects(input, ...failures[index])
  })
}

test('every proper raw prefix fails canonical validation, including boundaries', () => {
  for (let end = 0; end < raw.length; end++) assert.throws(() => readReplay(raw.subarray(0, end)), ReplayError)
  rejects(bytes(raw, rec.advance), 'TRAILING', raw.length, closed)
  rejects(file('select'), 'INCOMPLETE', 176, closed)
})

test('T532 explicit null means legacy Qt compression and remains in the metadata', () => {
  const line = Buffer.from('{"compression":null}\n')
  const body = legacy.subarray(legacy.indexOf(10) + 1)
  const recording = bytes(line, body)
  const before = Buffer.from(recording)
  const replay = readReplay(recording)
  assert.deepEqual(recording, before)
  assert.equal(replay.container.encoding, 'zlib')
  assert.deepEqual(replay.container.metadata, { compression: null })
  assert.equal(replay.container.bodyOffset, line.length)
  const expected = readReplay(raw)
  assert.equal(expected.stream.size, 243)
  assert.deepEqual(replay.stream, expected.stream)
  assert.deepEqual(replay.records, expected.records)

  rejects(bytes(line, zstd.subarray(zstd.indexOf(10) + 1)), 'ENCODING', line.length)
  for (const compression of ['null', '', 0, false, [], {}]) {
    const header = Buffer.from(JSON.stringify({ compression }) + '\n')
    rejects(bytes(header, body), 'ENCODING', 0)
  }
  rejects(bytes(Buffer.from('{"compression":null,"co\\u006dpression":"zlib"}\n'), body), 'DUPLICATE')
  const compressed = Buffer.from(body.toString(), 'base64')
  const wrap = data => bytes(line, Buffer.from(data.toString('base64')))
  rejects(wrap(compressed.subarray(0, -1)), 'DECOMPRESS')
  compressed.writeUInt32BE(raw.length + 1)
  rejects(wrap(compressed), 'LENGTH')
})

test('outer framing rejects conflicts, garbage, invalid lengths and compressed truncation', () => {
  const zbody = zstd.subarray(zstd.indexOf(10) + 1)
  const compressed = Buffer.from(legacy.subarray(3).toString(), 'base64')
  const wrap = (text, body) => bytes(Buffer.from(text + '\n'), body)
  const old = body => wrap('{}', Buffer.from(body.toString('base64')))
  assert.equal(readReplay(wrap('{}', zbody)).stream.size, raw.length)
  const unpadded = legacy.subarray(3, -1).toString().replace(/(.{60})/g, '$1\r\n')
  assert.equal(readReplay(wrap('{}', Buffer.from(unpadded))).stream.size, raw.length)
  assert.equal(readReplay(wrap('{"compression":"zlib"}', legacy.subarray(3))).stream.size, raw.length)
  rejects(wrap('{"compression":"zlib"}', zbody), 'ENCODING')
  rejects(wrap('{"compression":"zstd"}', legacy.subarray(3)), 'ENCODING')
  rejects(wrap('{"compression":"brotli"}', zbody), 'ENCODING')
  rejects(wrap('{"compression":"zstd","co\\u006dpression":"zlib"}', zbody), 'DUPLICATE')
  rejects(wrap('{bad}', zbody), 'JSON')
  rejects(wrap('{"game_time":1e400}', zbody), 'NUMBER')
  rejects(wrap('{"v":"x"}', Buffer.from('@@@')), 'BASE64')
  rejects(bytes(legacy, byte(61)), 'BASE64')
  rejects(bytes(byte(123), Buffer.alloc(1024 ** 2)), 'LINE')
  rejects(bytes(zstd, byte(0)), 'TRAILING', zstd.length)
  rejects(old(bytes(compressed, byte(0))), 'TRAILING')
  rejects(zstd.subarray(0, -1), 'DECOMPRESS')
  rejects(old(compressed.subarray(0, -1)), 'DECOMPRESS')
  rejects(old(mutate(compressed, 0, hex('000000f4'))), 'LENGTH')
  rejects(old(mutate(compressed, 0, hex('ffffffff'))), 'LENGTH')
})

test('SCR validation keeps native key order and rejects lossy trees', () => {
  const info = value => bytes(replaceField('armies', bytes(byte(1), blob(value), hex('00ff'))), rec.end)
  const named = key => bytes(byte(1), z(key))
  const number = hex('000000803f')
  const table = bytes(byte(4), named('__proto__'), number, number, named('ok'), byte(5))
  const setup = readReplay(info(table)).header.armies[0].setup
  assert.equal(Object.getPrototypeOf(setup), null)
  assert.deepEqual(scrKeys(setup), ['__proto__', 1])
  assert.equal(setup.__proto__, 1)
  assert.equal(setup[1], 'ok')
  for (const [encoded, code] of [
    ['04020205', 'KEY'], ['0403010205', 'KEY'], ['040161000205', 'NIL'],
    ['04016100030205', 'FLAG'], ['04016100060005', 'TAG'], ['05', 'TAG'],
    ['040161000301016100030005', 'DUPLICATE'], ['04016100000000807f05', 'NUMBER'],
    ['040500', 'TRAILING'], ['040161000301', 'TRUNCATED'], ['040161', 'STRING'],
  ]) rejects(info(hex(encoded)), code)
  const nested = n => hex('04016100'.repeat(n - 1) + '0405' + '05'.repeat(n - 1))
  readReplay(info(nested(256)))
  rejects(info(nested(257)), 'DEPTH')
  rejects(bytes(replaceField('mods', i32(16 * 1024 ** 2 + 1)), rec.end), 'LENGTH', 73)
  rejects(bytes(replaceField('terrain', Buffer.alloc(65536, 65)), rec.end), 'STRING', 45)
  for (const value of [Buffer.alloc(0), byte(2), hex('0405')]) {
    assert.equal(readReplay(bytes(replaceField('mods', blob(value)), rec.end)).stream.mods, value.length)
  }
})

test('source termination, observer authority, command identity and pause budget', () => {
  const clear = frame(1, byte(255))
  rejects(file('move', 'end'), 'SOURCE')
  rejects(file('select', clear, 'checksum', 'end'), 'SOURCE')
  rejects(file('select', 'leave', 'resume', 'end'), 'SOURCE')
  rejects(file('select', 'move', 'move', 'end'), 'AUTHORITY')
  rejects(file('select', mutate(rec.move, 14, byte(1)), 'end'), 'AUTHORITY')
  const observer = replaceField('armies', hex('01020000000405ff'))
  rejects(bytes(observer, commands('select', 'move', 'end')), 'AUTHORITY')
  const step = frame(6)
  rejects(file('select', step, 'end'), 'PAUSE')
  const zero = replaceField('sources', bytes(byte(1), z('Pax'), i32(0)))
  rejects(bytes(zero, commands('select', 'pause', step, 'end')), 'PAUSE')
  const result = readReplay(file('select', 'pause', step, 'resume', clear, 'advance', 'end'))
  assert.equal(result.records[1].pauseAccepted, true)
  assert.deepEqual(result.stream.selected, [0, 255])
  assert.equal(result.records[5].source, null)
})

test('recycled command IDs need a live authority decision', () => {
  const reused = file('select', 'move', 'advance', 'move', 'end')
  rejects(reused, 'UNSUPPORTED')
  const result = readReplay(reused, { diagnostic:true })
  assert.equal(result.orders.length, 2)
  assert.equal(result.orders[1].priorIssue, result.orders[0].offset)
  assert.equal(result.issues[0].offset, result.orders[1].commandOffset)
  assert.match(result.issues[0].message, /command lifetime/)
  assert.equal(result.playbackAuthorized, false)
  rejects(file('select', 'move', 'advance', mutate(rec.move,14,byte(1)), 'end'), 'AUTHORITY', undefined, {diagnostic:true})
  rejects(file('select', 'move', 'move', 'end'), 'AUTHORITY', undefined, {diagnostic:true})
})

test('native reports preserve position, source, referenced beat and bytes', () => {
  const report = readReplay(file('select', frame(0, i32(51)), 'checksum', 'end')).reports[0]
  assert.equal(report.offset, 183)
  assert.equal(report.priorAdvances, 51)
  assert.equal(report.source, 0)
  assert.equal(report.beat, vector.checksum.beat)
  assert.equal(report.digest, vector.checksum.digestHex)
  assert.equal(report.insideWindow, true)
  assert.equal(readReplay(file('select', 'checksum', 'end')).reports[0].insideWindow, false)
  rejects(file('select', 'checksum', 'checksum', 'end'), 'DUPLICATE')
  rejects(file('select', frame(3, Buffer.alloc(16), i32(-1)), 'end'), 'BEAT')
  rejects(file(frame(0, i32(2147483647)), 'advance', 'end'), 'ADVANCE')
  rejects(file(frame(0, i32(-1)), 'end'), 'ADVANCE')
})

test('synthetic T03 and T04 command counts distinguish reports from elapsed beats and results', () => {
  for (const id of ['T03', 'T04']) {
    const expected = JSON.parse(fixture(`fixtures/${id}/stream.json`))
    const rows = fixture(`fixtures/${id}/reports.tsv`).trim().split(/\r?\n/).slice(1)
    const parts = [header, rec.select]
    let prior = 0
    for (const row of rows) {
      const [, elapsed, , beat] = row.split('\t').map(Number)
      while (prior < elapsed) { parts.push(rec.advance); prior++ }
      parts.push(frame(3, Buffer.alloc(16), i32(beat)))
    }
    while (prior < expected.delta) { parts.push(rec.advance); prior++ }
    const result = readReplay(bytes(...parts), closed)
    const { stream, reports, closure } = result
    for (const key of ['commands', 'opcodes', 'selected', 'advances', 'delta', 'last']) {
      assert.deepEqual(stream[key], expected[key])
    }
    assert.equal(reports.at(-1).beat, id === 'T03' ? 10800 : 0)
    assert.equal(closure.finalAdvance, true)
    assert.equal(closure.endGame, false)
    assert.equal(closure.complete, false)
  }
})

test('factory issue, optional orientation, signed cells and the six edit payloads', () => {
  const id = i32(8)
  const xyz = hex('0000803f000000c00000003f')
  const q = bytes(xyz, i32(0))
  const cells = bytes(i32(1), hex('feff0080'))
  const factory = frame(13, i32(2), i32(-20), i32(-1), id, i32(-1), byte(7), i32(3),
    byte(1), i32(-9), byte(2), xyz, i32(0), q, hex('0000003f'), z('test-unit'),
    cells, i32(-2), i32(7), hex('0405'), byte(0))
  const input = file('select', factory, frame(14, id, i32(8)), frame(15, id, i32(4)),
    frame(16, id, byte(0)), frame(17, id, i32(39)), frame(18, id, cells, xyz),
    frame(19, id, i32(-1)), 'end')
  rejects(input, 'UNSUPPORTED')
  const result = readReplay(input, { blueprints: new Set(['test-unit']) })
  const order = result.orders[0]
  assert.equal(order.name, 'IssueFactoryCommand')
  assert.deepEqual(order.entities, [-20, -1])
  assert.equal(order.typeName, 'BuildFactory')
  assert.equal(order.target.entity, -9)
  assert.deepEqual(order.orientation, [1, -2, 0.5, 0])
  assert.equal(order.unk4C, 0.5)
  assert.deepEqual(order.target2.position, [1, -2, 0.5])
  assert.deepEqual(order.cells, [[-2, -32768]])
  assert.equal(order.unk70, -2)
  assert.equal(order.unk74, 7)
  assert.deepEqual(result.records.slice(2, 8).map(r => r.commandId), Array(6).fill(8))
  assert.equal(result.records[5].typeName, 'Dock')
  assert.deepEqual(result.records[6].position, [1, -2, 0.5])
  assert.equal(result.records[7].unit, -1)
})

test('invalid lists, floats, issue byte and full-width edit types fail independently', () => {
  for (const [offset, replacement, code] of [
    [3, i32(-1), 'COUNT'], [19, byte(40), 'TYPE'], [25, hex('0000c07f'), 'NUMBER'],
    [37, byte(3), 'TARGET'], [43, i32(-1), 'COUNT'], [55, byte(9), 'TAG'],
  ]) rejects(file('select', mutate(rec.move, offset, replacement), 'end'), code, 176 + offset)
  for (const second of [3, 4, 0x10000005]) {
    rejects(file('select', frame(12, i32(2), i32(4), i32(second)), 'end'), 'ENTITY')
  }
  for (const type of [-1, 40, 258]) rejects(file('select', frame(17, i32(3), i32(type)), 'end'), 'TYPE')
})

test('diagnostic mode decodes restricted records as inert data and never hides an unknown opcode', () => {
  const vec = Buffer.alloc(12)
  const forbidden = [
    frame(7, byte(0), z('unit'), vec),
    frame(8, z('/test/prop'), vec),
    frame(9, i32(-1)),
    frame(10, i32(3), Buffer.alloc(16), vec),
    frame(20, z('test'), vec, byte(255), i32(0)),
    frame(21, z('never_called'), byte(2)),
    frame(22, z('never_called'), hex('0405'), i32(1), i32(20)),
  ]
  for (const record of forbidden) rejects(file('select', record, 'end'), 'UNSUPPORTED', 176)
  const info = frame(11, i32(43), z('k'), z('v'))
  const result = readReplay(file('select', info, ...forbidden, 'end'), { diagnostic: true })
  assert.equal(result.records[1].key, 'k')
  assert.equal(result.records[1].value, 'v')
  assert.equal(result.records.at(-2).callback, 'never_called')
  assert.deepEqual(result.records.at(-2).entities, [20])
  assert.deepEqual(result.issues.map(i => i.offset), result.records.slice(2, -1).map(r => r.offset))
  assert.equal(result.playbackAuthorized, false)
  rejects(file('select', frame(99), 'end'), 'OPCODE', 176, { diagnostic: true })
})

test('desktop timeouts and recorded version fixes remain distinct from peer fields', () => {
  const scenario = fields => {
    const value = bytes(hex('0401'), z('map'), byte(1), z('/maps/larch/larch.scmap'),
      byte(1), z('Options'), byte(4), ...fields, hex('0505'))
    return bytes(replaceField('scenario', blob(value)), rec.end)
  }
  const text = (key, value) => bytes(byte(1), z(key), byte(1), z(value))
  const fixes = text('ScfaSimFixes', 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair')
  const timeout = bytes(byte(1), z('Timeouts'), hex('00000080bf'))
  const path = text('ScenarioFile', '/maps/larch/launch.lua')
  const peer = { producer: 'peer' }
  const sample = readReplay(scenario([timeout, fixes]))
  assert.equal(sample.header.scenario.Options.Timeouts, -1)
  assert.equal(sample.header.scenario.Options.ScenarioFile, undefined)
  readReplay(scenario([path, text('Timeouts', '-1')]), peer)
  rejects(scenario([path, timeout]), 'UNSUPPORTED', 79, peer)
  rejects(scenario([path, fixes]), 'UNSUPPORTED', 79, peer)
  rejects(scenario([path, text('ScfaSimFixes', 'Unknown')]), 'UNSUPPORTED', 79)
  rejects(scenario([text('Timeouts', '3x')]), 'TIMEOUT')
  rejects(raw, 'UNSUPPORTED', 79, peer)
  const mismatch = scenario([timeout, fixes, text('CheatsEnabled', 'true')])
  rejects(mismatch, 'UNSUPPORTED')
  const result = readReplay(mismatch, { diagnostic: true })
  assert.equal(result.header.cheats, 0)
  assert.equal(result.header.scenario.Options.CheatsEnabled, 'true')
  assert.equal(result.issues[0].offset, result.header.offsets.cheats)
  assert.match(result.issues[0].message, /cheat flag/)
})

test('independent launch and closed-byte expectations never come from the wrapper', () => {
  const expected = { version: 3840, terrain: '/maps/larch/larch.scmap', seed: -807, options: {},
    armies: [{ id: 0, setup: { Human: true, OwnerID: '413' }, sources: [0] }],
    size: vector.rawBytes, metadata: { compression: 'zstd' } }
  readReplay(zstd, { expected })
  for (const [key, value] of Object.entries({ version: 3839, terrain: 'other', seed: 807, metadata: {},
    armies: [], size: 244, sha256: 'wrong', options: { Timeouts: '3' }, scenarioFile: '/invalid' })) {
    rejects(zstd, 'MISMATCH', undefined, { expected: { ...expected, [key]: value }, diagnostic: true })
  }
  assert.throws(() => readReplay(raw, { expected: { misspelled: true } }), TypeError)
})

test('occupied human slots follow the AI and observers have no unit authority', () => {
  const text = value => bytes(byte(1), z(value))
  const scenario = blob(bytes(byte(4), text('map'), text('/maps/larch/larch.scmap'), text('Options'),
    byte(4), text('ScenarioFile'), text('/maps/larch/launch.lua'), hex('0505')))
  const sources = bytes(byte(3), z('Jun'), i32(-1), z('Pax'), i32(-1), z('View'), i32(0))
  const army = (name, id, owner) => bytes(blob(bytes(byte(4), text('ArmyName'), text(name),
    text('Human'), byte(3), byte(owner ? 1 : 0), owner ? bytes(text('OwnerID'), text(owner)) : Buffer.alloc(0),
    byte(5))), id === null ? byte(255) : Buffer.of(id, 255))
  const roster = bytes(byte(3), army('Ash', null), army('Clay', 0, '419'), army('Dell', 1, '413'))
  const prefix = bytes(header.subarray(0, 79), scenario, sources, byte(0), roster, i32(-807))
  const select = id => frame(1, byte(id))
  const peer = { producer: 'peer' }
  const move = mutate(rec.move, 14, byte(1))
  const result = readReplay(bytes(prefix, select(1), move, select(2), rec.checksum, rec.end), peer)
  assert.deepEqual(result.header.armies.map(a => a.sources), [[], [0], [1]])
  assert.equal(result.orders[0].source, 1)
  assert.equal(result.reports[0].source, 2)
  rejects(bytes(prefix, select(0), move, rec.end), 'AUTHORITY', undefined, peer)
  rejects(bytes(prefix, select(2), mutate(move, 14, byte(2)), rec.end), 'AUTHORITY', undefined, peer)
})
