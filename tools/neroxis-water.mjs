import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { checkedFile, sha256 } from './files.mjs'
import { fieldRecipe } from './neroxis.mjs'

// Decode only the required fields of a generated v56 map. Offsets are
// unaligned. In particular, the preview name is a sequence of u16 values.
function ground(bytes) {
  let cursor = 0
  function take(n) {
    const offset = cursor
    cursor += n
    assert(cursor <= bytes.length, 'Truncated map prefix')
    return offset
  }
  const word = () => bytes.readUInt32LE(take(4))
  const real = () => bytes.readFloatLE(take(4))
  function skipString() {
    const end = bytes.indexOf(0, cursor)
    assert(end >= cursor, 'Unterminated environment name')
    cursor = end + 1
  }
  assert.deepEqual([word(), word(), word(), word()], [0x1a70614d, 2, 0xbeeffeed, 2])
  take(8)
  while (bytes.readUInt16LE(take(2)) !== 0) {}
  take(word() * 8)
  take(word())
  assert.equal(word(), 56, 'Unexpected terrain version')
  const width = word(), height = word(), scale = real()
  assert(width > 0 && width <= 16384 && height === width, 'Expected a square grid')
  assert(Number.isFinite(scale) && scale > 0, 'Invalid height scale')
  const base = take(2 * (width + 1) ** 2)
  take(1)
  for (let i = 0; i < 3; i++) skipString()
  const names = 2 * word()
  assert(names <= bytes.length - cursor, 'Invalid environment pair count')
  for (let i = 0; i < names; i++) skipString()
  take(23 * 4)
  assert.equal(bytes.readUInt8(take(1)), 1, 'Water disabled')
  const surface = real()
  assert(Number.isFinite(surface), 'Invalid water level')
  function elevation(x, z) {
    return bytes.readUInt16LE(base + 2 * (x + z * (width + 1))) * scale
  }
  return { width, surface, elevation }
}

export function waterSquare(bytes, size, minimum = 4) {
  assert(Number.isFinite(minimum) && minimum > 0, 'Expected a positive minimum depth')
  const { width, surface, elevation } = ground(bytes)
  const border = (width - size) / 2
  assert(Number.isInteger(size) && size > 1 && Number.isInteger(border) && border >= 0, 'Invalid playable size')
  const first = border + 1, last = width - border - 1
  const lengths = new Uint32Array(width + 1)
  let submerged = 0, deep = 0, side = 0, bounds = null
  for (let z = first; z <= last; z++) {
    let diagonal = 0
    for (let x = first; x <= last; x++) {
      const depth = surface - elevation(x, z)
      if (depth > 0) submerged++
      const above = lengths[x]
      const n = depth < minimum ? 0 : 1 + Math.min(diagonal, above, lengths[x - 1])
      diagonal = above
      lengths[x] = n
      if (n) deep++
      if (n > side) {
        side = n
        bounds = [x - n + 1, z - n + 1, x, z]
      }
    }
  }
  return { width, size, surface, minimum, submerged, deep, side, bounds }
}

export function generatedWater(folder, minimum = 4) {
  const name = basename(folder)
  const { parameters, files } = fieldRecipe(name)
  const row = files.find(f => f.path === name + '.scmap')
  const bytes = readFileSync(checkedFile(folder, row.path))
  assert.equal(bytes.length, row.bytes)
  assert.equal(sha256(bytes), row.sha256, 'Unexpected terrain input')
  return { name, sha256:row.sha256, ...waterSquare(bytes, parameters.mapSize, minimum) }
}

if (import.meta.main) {
  const [folder, minimum, ...extra] = process.argv.slice(2)
  assert(folder && !extra.length, 'Use <generated-map-directory> [minimum-depth]')
  console.log(JSON.stringify(generatedWater(folder, minimum === undefined ? 4 : Number(minimum))))
}
