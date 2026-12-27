import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'
import { inputs as scene } from '../T108/input.mjs'
import { inputs, creation } from './family.mjs'

const rows = file => records(readFileSync(new URL(file, import.meta.url), 'utf8'))
const pins = rows('files.tsv')
const trial = inputs()
const types = [1, 2, 3]

test('the family replaces just the mounts in the fixed two-seat trial', () => {
  const previous = scene()
  const { models, ...same } = trial
  assert.deepEqual({ ...same, models: previous.models }, previous)
  assert.deepEqual(Object.keys(models), ['B', 'M', 'H', 'I'])
  for (const files of Object.values(models)) assert.equal(files.length, 3)
  for (const arm of ['B', 'H', 'I']) assert.deepEqual(models[arm][1], previous.models[arm])
  assert.notDeepEqual(models.M[1], previous.models.M)
  assert.deepEqual(pins.map(row => row.arm + row.type),
    Object.keys(models).flatMap(arm => types.map(type => arm + type)))
  assert.equal(new Set(pins.map(row => row.sha256)).size, 12)
})

function bounds(b) {
  const start = b.readUInt32LE(16)
  const n = b.readUInt32LE(24)
  const stride = (b.readUInt32LE(28) - start) / n
  assert.deepEqual([start, n, stride], [188, 174, 68])
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  for (let j = 0; j < n; j++) {
    const vertex = start + stride * j
    assert.equal(b[vertex + 64], 0)
    for (let i = 0; i < 3; i++) {
      const value = b.readFloatLE(vertex + i * 4)
      low[i] = Math.min(low[i], value)
      high[i] = Math.max(high[i], value)
    }
  }
  const spans = high.map((v, i) => Math.fround(v - low[i]))
  return { low, high, size: Math.fround(Math.max(...spans) * Math.fround(1.2)) }
}

test('only H changes the upper Y limit and size on every file', () => {
  for (const row of pins) {
    const b = trial.models[row.arm][row.type - 1]
    const baseline = trial.models.B[row.type - 1]
    assert.equal(b.length, 12596)
    assert.equal(b.length, +row.bytes)
    assert.equal(hash('sha256', b), row.sha256)
    assert.equal(b.filter((v, j) => v !== baseline[j]).length, +row.changed)
    const { low, high, size } = bounds(b)
    assert.deepEqual(low, [row.min_x, row.min_y, row.min_z].map(Number))
    assert.deepEqual(high, [row.max_x, row.max_y, row.max_z].map(Number))
    assert.equal(size, +row.size)
    const original = bounds(baseline)
    assert.deepEqual(low, original.low)
    if (row.arm === 'H') {
      assert.deepEqual(high, original.high.with(1, original.high[1] + 0.125))
      assert(size > original.size)
    } else {
      assert.deepEqual(high, original.high)
      assert.equal(size, original.size)
    }
  }
})

test('reversing only the declared changes restores all bytes of each baseline', () => {
  for (const [i, type] of types.entries()) {
    const { B, M, H, I } = trial.models
    assert.deepEqual([12, 44].map(offset => B[i].readUInt32LE(offset)), [1, 1])
    const root = B[i].readUInt32LE(8)
    assert.equal(B[i].readInt32LE(root + 96), -1)
    const label = Buffer.from(M[i])
    assert.equal(label.indexOf('TUND_PINE01_S' + [2, 3, 1][i] + '\0'), 64)
    label.write('' + type, 77, 'ascii')
    assert.deepEqual(label, B[i])
    for (const [files, last] of [[H, 173], [I, 137]]) {
      const restored = Buffer.from(files[i])
      for (let j = last; j > last - 36; j--) {
        const offset = 192 + 68 * j
        const actual = restored.readFloatLE(offset)
        assert.equal(actual, Math.fround(B[i].readFloatLE(offset) + 0.125))
        restored.writeFloatLE(B[i].readFloatLE(offset), offset)
      }
      assert.deepEqual(restored, B[i])
    }
  }
})

test('creation uses the 32-bit key, null-terminated identifier and creation tick in order', () => {
  const id = '/trial/tree_prop.bp'
  const key = 'efcdab89'
  const tick = 0x01020304
  const expected = creation(key, id, tick)
  assert.equal(expected, '5204f00bd2d7e689')
  assert.equal(creation('00000000', id, 0), '15c80ed116cbef39')
  assert.notEqual(expected, 'e03636256fb1588b')
  assert.equal(creation('89abcdef', id, tick), 'abc3e177cc9abc59')
  assert.equal(creation(key, id, 0x04030201), '5d64c3e23c4a7f11')
  assert.notEqual(creation(key, id, tick + 1), expected)
  assert.notEqual(creation('efcdab88', id, tick), expected)
  for (const bad of ['EFCDAB89', '0xefcdab89', '123', '123456789', 12345678]) {
    assert.throws(() => creation(bad, id, tick))
  }
  for (const bad of ['', id + '\0', '/trial/é_prop.bp', '/trial//tree_prop.bp']) {
    assert.throws(() => creation(key, bad, tick))
  }
  for (const bad of [-1, 2.5, '113', 2 ** 32]) assert.throws(() => creation(key, id, bad))
})

test('registry ordinals identify distinct parent and child types on a synthetic key', () => {
  const family = rows('../T02/registry.tsv').slice(4919, 4923)
  const dir = '/env/tundra/props/trees/'
  const ids = [dir + 'groups/tund_pine01_group2_prop.bp',
    ...types.map(type => dir + 'tund_pine01_s' + type + '_prop.bp')]
  assert.deepEqual(family.map(row => [+row.ordinal, row.class, row.identifier]),
    ids.map((id, i) => [4919 + i, 'prop', id]))
  const digests = ids.flatMap(id => [92, 113].map(tick => creation('aabbccdd', id, tick)))
  assert.equal(new Set(digests).size, 8)
})
