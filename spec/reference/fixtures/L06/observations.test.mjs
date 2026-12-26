import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import pins from '../../../reproduction/pins.json' with { type: 'json' }

const load = n => JSON.parse(readFileSync(new URL('0' + n + '.json', import.meta.url)))
const first = load(1)
const digest = /^[0-9a-f]{64}$/
const expected = [
  [3801600, 98, 105, 134, 209, 261, 291, 300, 7],
  [3557761, 96, 104, 132, 209, 261, 291, 301, 7],
  [4589329, 97, 105, 134, 213, 265, 295, 300, 8],
]

function identity(r) {
  assert(Number.isSafeInteger(r.bytes) && r.bytes > 0)
  assert.match(r.sha256, digest)
}

function check({ inputs, readings, summary, controller }, n) {
  identity(controller)
  const later = n === 2
  const s = later ? summary.throughResult : summary
  if (later) {
    assert.equal(summary.strict, false)
    assert.equal(summary.independentlyChecked, false)
    assert.deepEqual(summary.additionalReports, [0, 1].map(source => ({
      source, beat: 300, priorAdvances: 300, digest: 'bf5fc3dcb7acb40df61fad2dce92557f',
    })))
    assert(300 > s.end + 2 && 300 < s.host.advances)
  } else assert(!Object.hasOwn(summary, 'throughResult'))
  const [seed, south, north, toggle, defeat, victory, end, advances, same] = expected[n - 1]
  assert.deepEqual([s.map, s.version, s.content, s.discovery], ['silence_ridge.v0001', 3840, '08648a5f2f4a571b', 'loopback'])
  assert.deepEqual([s.seed, s.toggle, s.defeat, s.victory, s.end, s.commonThrough, s.statisticsTick ?? s.end],
    [seed, toggle, defeat, victory, end, end, 291])
  assert.deepEqual(s.moves.map(m => [m.source, m.beat, m.entity]), [[1, south, 1048576], [0, north, 0]])
  assert.deepEqual([s.completed, s.identicalCommands, s.matchingStates, s.firstDifferentState, s.reorderedTables],
    [true, true, end + 3, null, 5])
  assert.equal(s.checks, Math.floor(end / 50) + 1)
  assert.equal(s.digests.length, s.checks)
  const lines = s.digests.map((d, i) => i * 50 + ' ' + d + '\r\n').join('')
  const sha = hash('sha256', lines)
  assert.notEqual(s.host.headerSha256, s.guest.headerSha256)
  assert.notEqual(s.host.sha256, s.guest.sha256)
  for (const key of ['commandBytes', 'commandSha256', 'stateSha256', 'digestSha256']) {
    assert.equal(s.host[key], s.guest[key])
  }
  for (const role of ['host', 'guest']) {
    const prod = (role === 'host') === (n === 1)
    const input = inputs[role]
    const reading = readings[role]
    const source = prod ? 'production' : 'reproduction'
    const opposite = prod ? 'reproduction' : 'production'
    assert.equal(input.profile, source)
    assert.equal(input.manifest, pins[source])
    assert.equal(input.files, prod ? 6481 : 6467)
    assert.equal(input.exe, 'b074f963a9d15526df9679a5c7c9a1cc852396aa3f5eaed4b6979df8ce28ea3e')
    assert.deepEqual(input.init, first.inputs.host.init)
    assert.deepEqual(input.steps, first.inputs[role].steps)
    assert.equal(reading.provider, opposite)
    assert.equal(reading.manifest, pins[opposite])
    assert.deepEqual(reading.tool, pins.tools[1])
    assert.equal(reading.status, 0)
    assert.equal(reading.registry.registrations, 5334)
    assert.deepEqual(reading.reader['ordinals.txt'], first.readings.host.reader['ordinals.txt'])
    assert.deepEqual(reading.access.packages, ['effects', 'env', 'loc', 'lua', 'meshes', 'projectiles', 'units'])
    assert.equal(reading.access.generation, '606cdcc464c9d167')
    assert.equal(reading.access.content, 10)
    assert.equal(reading.access.models, 5)
    for (const tag of ['read', 'map', 'open', 'stat', 'list', 'listed']) assert(reading.access.operations[tag] > 0)
    const side = s[role]
    assert.deepEqual(reading.capture, { bytes: side.size, sha256: side.sha256 })
    assert.equal(side.headerBytes + side.commandBytes, side.size)
    assert.equal(side.stateSha256, reading.reader['state.txt'].sha256)
    assert.equal(side.digestSha256, reading.reader['digests.txt'].sha256)
    assert.equal(side.digestSha256, sha)
    assert.deepEqual([side.advances, side.callbacks, side.warnings, side.states, side.reports, side.sameBeat],
      [advances, 12, 10, end + 3, 2 * s.checks, same])
    assert.deepEqual(side.missingReports, [])
    for (const key of ['out.txt', 'game.log', 'access.txt', 'state.txt', 'digests.txt']) identity(reading.reader[key])
    for (const key of ['game.log', 'quit.steps']) identity(reading.client[key])
  }
}

for (let n = 1; n <= 3; n++) test('reconstruction LAN attempt ' + n, () => check(load(n), n))

for (const [name, alter] of Object.entries({
  role: r => { r.readings.host.provider = r.inputs.host.profile },
  package: r => { r.inputs.guest.manifest = r.inputs.host.manifest },
  reader: r => { r.readings.guest.status = 1 },
  order: r => { r.readings.host.registry.registrations-- },
  timing: r => { r.summary.throughResult.statisticsTick = 281 },
  result: r => { r.summary.throughResult.victory++ },
  recording: r => { r.readings.guest.capture.bytes-- },
  checks: r => { r.summary.throughResult.digests.reverse() },
  state: r => { r.summary.throughResult.guest.stateSha256 = '0'.repeat(64) },
  replay: r => { r.summary.throughResult.identicalCommands = false },
  missing: r => { r.summary.additionalReports.pop() },
  extra: r => { r.summary.additionalReports[1].beat = 350 },
  strict: r => { r.summary.strict = true },
  independent: r => { r.summary.independentlyChecked = true },
})) {
  test('refuse changed ' + name, () => {
    const r = load(2)
    alter(r)
    assert.throws(() => check(r, 2), assert.AssertionError)
  })
}
