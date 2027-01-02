import assert from 'node:assert/strict'
import test from 'node:test'
import { waterSquare } from '../tools/neroxis-water.mjs'
import { checkParameters, fieldName, fieldRecipe, openWaterName } from '../tools/neroxis.mjs'
import { sevenFields } from '../tools/neroxis-field.mjs'
import { sha256 } from '../tools/files.mjs'
import { table } from '../tools/differential/tables.mjs'

test('T805 selects a distinct, reproducible open-water field without changing the Player catalog', () => {
  assert.equal(openWaterName, 'neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcycqaglz')
  const { mapName, parameters, files } = fieldRecipe(openWaterName)
  const raw = JSON.stringify({ parameters, mapName }).replace('"452609573432825669"', '452609573432825669')
  assert.equal(checkParameters(raw, mapName).parameters.seed, '452609573432825669')
  assert.throws(() => checkParameters(raw, fieldName))
  assert.equal(parameters.mode.mapStyle.terrainStyle, 'FRACTAL_NAVY')
  assert.equal(parameters.mode.mapStyle.biomeName, 'SYRTIS')
  assert.deepEqual([parameters.mapSize, parameters.spawnCount, parameters.numTeams], [704, 4, 2])
  assert.equal(files.length, 7)
  assert.equal(files.reduce((n, f) => n + f.bytes, 0), 15258413)
  assert.equal(sha256(JSON.stringify(files)), 'b2c63dc3e61b9760ade4a2c8974ccebe2b52e84b11d60380cc9dada510f1c56d')
  assert.equal(sevenFields.length, 7)
  const rows = table(new URL('../spec/reference/fixtures/T805/depth.tsv', import.meta.url))
  assert.equal(rows.length, 8)
  assert.deepEqual(rows.map(r => +r.side), [8, 14, 11, 12, 10, 13, 10, 108])
  assert.deepEqual(rows.slice(0, 7).map(r => +r.minimum), Array(7).fill(2))
  for (const [i, item] of rows.entries()) {
    const source = fieldRecipe(i === 7 ? openWaterName : sevenFields[i].id)
    const terrain = source.files.find(f => f.path.endsWith('.scmap'))
    assert.equal(item.sha256, terrain.sha256)
    assert.equal(+item.size, source.parameters.mapSize)
    assert.equal(+item.players, source.parameters.spawnCount)
    const [x, z, right, bottom] = item.bounds.split(',').map(Number)
    const border = (+item.width - item.size) / 2
    assert(x > border && z > border && right < +item.width - border && bottom < +item.width - border)
    assert.deepEqual([right - x + 1, bottom - z + 1], [+item.side, +item.side])
    assert(+item.deep >= item.side ** 2 && +item.submerged >= +item.deep)
  }
  assert.deepEqual([rows[7].minimum, rows[7].bounds], ['4', '497,280,604,387'])
})

// Independent fixture with a nonempty preview, tag table and environment.
function terrain(width, at) {
  const b = Buffer.alloc(512 + 2 * (width + 1) ** 2)
  let p = 0
  const word = v => { p = b.writeUInt32LE(v, p) }
  const real = v => { p = b.writeFloatLE(v, p) }
  const byte = v => { p = b.writeUInt8(v, p) }
  const text = (s, encoding = 'ascii') => { p += b.write(s + '\0', p, encoding) }
  for (const value of [0x1a70614d, 2, 0xbeeffeed, 2]) word(value)
  real(width)
  real(width)
  text('field', 'utf16le')
  word(1)
  word(10)
  word(31)
  word(3)
  byte(8)
  byte(7)
  byte(6)
  const version = p
  word(56)
  word(width)
  word(width)
  real(0.5)
  for (let z = 0; z <= width; z++) {
    for (let x = 0; x <= width; x++) p = b.writeUInt16LE(at(x, z) * 2, p)
  }
  byte(0)
  for (const key of ['floor', 'back', 'sky']) text(key)
  const count = p
  word(1)
  text('one')
  text('two')
  for (let i = 0; i < 23; i++) real(i)
  const enabled = p
  byte(1)
  real(25)
  return { bytes:b.subarray(0, p), version, enabled, count }
}

test('T805 excludes padding and boundary vertices and breaks ties by Z then X', () => {
  const { bytes } = terrain(16, (x, z) => {
    if (x <= 3 || x >= 13 || z <= 3 || z >= 13) return 0
    if (x >= 9 && x <= 11 && z >= 4 && z <= 6) return 21
    if (x >= 4 && x <= 6 && z >= 7 && z <= 9) return 20
    if (x === 7 && z === 10) return 24.5
    return 25
  })
  assert.deepEqual(waterSquare(bytes, 10), {
    width:16, size:10, surface:25, minimum:4, submerged:19, deep:18, side:3, bounds:[9, 4, 11, 6],
  })
  assert.deepEqual(waterSquare(bytes, 10, 5).bounds, [4, 7, 6, 9])
  assert.equal(waterSquare(bytes, 10, 6).bounds, null)
})

test('T805 finds the same square as direct enumeration for every three by three water mask', () => {
  for (let mask = 0; mask < 512; mask++) {
    const wet = (x, z) => Boolean(mask & (1 << (x - 1 + (z - 1) * 3)))
    const { bytes } = terrain(4, (x, z) => wet(x, z) ? 19 : 26)
    let expected = null
    for (let n = 1; n <= 3; n++) {
      scan: for (let z = 1; z <= 4 - n; z++) {
        for (let x = 1; x <= 4 - n; x++) {
          let ok = true
          for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) ok &&= wet(x + i, z + j)
          if (ok) {
            expected = [x, z, x + n - 1, z + n - 1]
            break scan
          }
        }
      }
    }
    assert.deepEqual(waterSquare(bytes, 4).bounds, expected, 'mask ' + mask)
  }
})

test('T805 rejects disabled water and malformed inputs before placement', () => {
  const { bytes, version, enabled, count } = terrain(8, () => 18)
  for (const size of [1, 5, 10, '8', NaN]) assert.throws(() => waterSquare(bytes, size))
  for (const minimum of [-4, 0, Infinity, NaN]) assert.throws(() => waterSquare(bytes, 8, minimum))
  for (const length of [0, version, count, enabled, bytes.length - 1]) {
    assert.throws(() => waterSquare(bytes.subarray(0, length), 8))
  }
  const changed = offset => {
    const copy = Buffer.from(bytes)
    copy[offset] = 0
    return copy
  }
  assert.throws(() => waterSquare(changed(enabled), 8), /disabled/)
  assert.throws(() => waterSquare(changed(version), 8), /version/)
  const invalid = Buffer.from(bytes)
  invalid.writeUInt32LE(0xffffffff, count)
  assert.throws(() => waterSquare(invalid, 8), /pair count/)
})
