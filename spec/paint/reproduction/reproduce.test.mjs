import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Raster, encodeDDS, parseInventory, defaultBrief } from './reproduce.mjs'

const local = new URL('brief/images.tsv', import.meta.url)
const inventory = readFileSync(existsSync(local) ? fileURLToPath(local) : resolve(defaultBrief, 'images.tsv'), 'utf8')

function image(w, h, words) {
  const surface = new Raster(w, h)
  surface.pixels.set(words)
  return surface
}

test('inventory preserves path spelling and converts layout fields', () => {
  const rows = parseInventory(inventory.replace(/\r?\n/g, '\r\n'))
  assert.equal(rows.length, 3535)
  assert.deepEqual(rows[0], {
    path: '/effects/empfluxwarhead/empfluxwarheadeffect03_albedo.dds',
    name: 'empfluxwarheadeffect03_albedo',
    role: 'load', w: 512, h: 512, levels: 10,
    format: 'DXT5', source: 'fixtures/D06/textures-extra.tsv'
  })
  assert.ok(rows.some(row => row.path.includes(' ')))
})

test('inventory rejects missing, repeated, reversed, unsafe and malformed rows', () => {
  const [header, first, second, ...rest] = inventory.split(/\r?\n/)
  for (const bad of [
    [first], [first, first], [second, first], [first.replace('/effects/', '/../'), second],
    [first.replace('512', '0'), second], [first.replace('10\tDXT5', '11\tDXT5'), second],
    [first.replace('DXT5', 'DXT2'), second], [first + '\tx', second]
  ]) assert.throws(() => parseInventory([header, ...bad, ...rest].join('\n')))
})

test('shade follows sample centers and exposes each preceding write', () => {
  const c = new Raster(1, 1, 2)
  const calls = []
  c.shade((x, y) => {
    calls.push([x, y])
    return calls.length === 1 ? -1 : c.pixels[calls.length - 2] - 1
  })
  assert.deepEqual(calls, [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]])
  assert.deepEqual([...c.pixels], [0xffffffff, 0xfffffffe, 0xfffffffd, 0xfffffffc])
})

test('box clips half-open spans and overwrites with zero', () => {
  const c = new Raster(3, 1)
  c.box(0.5, 0, 1, 1, 9)
  assert.deepEqual([...c.pixels], [9, 0, 0])
  c.box(0.5, 0, 1, 1, 0)
  c.box(1.6, -1, 12, 2, 5)
  c.box(2, 0, -2, 1, 8)
  assert.deepEqual([...c.pixels], [0, 0, 5])
})

test('concave polygon clips crossings before pairing', () => {
  const c = new Raster(5, 3)
  c.polygon(1, -1, 0, 6, 0, 6, 3, 4, 3, 4, 1, 1, 1, 1, 3, -1, 3)
  assert.deepEqual([...c.pixels], [1,1,1,1,1, 1,0,0,0,1, 1,0,0,0,1])
})

test('disk excludes its right edge and paints ring spans separately', () => {
  const c = new Raster(3, 3)
  c.disk(1.5, 1.5, 1, 1)
  assert.deepEqual([...c.pixels], [0,0,0, 1,1,0, 0,0,0])
  const ring = new Raster(5, 1)
  ring.disk(2.5, 0.5, 2, 1, 1)
  assert.deepEqual([...ring.pixels], [1,0,0,1,0])
})

test('stroke stays open across a repeated vertex', () => {
  const c = new Raster(3, 3)
  c.stroke(1, 1, 0.5, 0.5, 2.5, 0.5, 2.5, 0.5, 2.5, 2.5)
  assert.deepEqual([...c.pixels], [1,1,1, 0,0,1, 0,0,1])
})

test('resolve weights channels by alpha, then truncates independently', () => {
  const c = new Raster(1, 1, 2)
  c.pixels.set([0xffff0000, 0xff0000ff, 0xffffff, 0])
  assert.equal(c.resolve().pixels[0], 0x7f7f007f)
  assert.equal(c.pixels[0], 0xffff0000)
  c.pixels.fill(0xffffff)
  assert.equal(c.resolve().pixels[0], 0)
  c.pixels[0] = 0x010003ff
  assert.equal(c.resolve().pixels[0], 0x000003ff)
  const raw = image(1, 1, [0xffffff])
  assert.equal(raw.resolve(), raw)
  assert.equal(raw.resolve().pixels[0], 0xffffff)
})

test('raw files write pitch, masks and tightly packed channel bytes', () => {
  const c = image(1, 1, [0x80112233])
  for (const [format, flags, mask, payload] of [
    ['A8', 2, 255, '80'], ['B8G8R8', 64, 0, '332211'], ['B8G8R8A8', 65, 0xff000000, '33221180']
  ]) {
    const file = encodeDDS({ w: 1, h: 1, levels: 1, format }, c)
    assert.equal(file.toString('ascii', 0, 4), 'DDS ')
    assert.equal(file.length, 128 + payload.length / 2)
    assert.equal(file.readUInt32LE(20), payload.length / 2)
    assert.equal(file.readUInt32LE(80), flags)
    assert.equal(file.readUInt32LE(104), mask)
    assert.equal(file.toString('hex', 128), payload)
  }
})

test('mips round straight channels and drop the last odd texel', () => {
  const c = image(2, 2, [0x00ff0000, 0x000000ff, 0, 0xff001000])
  const rgba = encodeDDS({ w: 2, h: 2, levels: 2, format: 'B8G8R8A8' }, c)
  assert.equal(rgba.readUInt32LE(108), 0x401008)
  assert.equal(rgba.toString('hex', 144), '40044040')
  const line = image(1, 3, [0x01000000, 0x02000000, 0xff000000])
  const alpha = encodeDDS({ w: 1, h: 3, levels: 2, format: 'A8' }, line)
  assert.equal(alpha.toString('hex', 128), '0102ff02')
})

test('DXT1 packs projected selectors and replicates the last column', () => {
  const c = image(5, 1, [0xffffff, 0xaaaaaa, 0x555555, 0, 0xff0000])
  const file = encodeDDS({ w: 5, h: 1, levels: 1, format: 'DXT1' }, c)
  assert.equal(file.length, 144)
  assert.equal(file.readUInt32LE(20), 16)
  assert.equal(file.toString('hex', 128), 'ffff00007878787800f800f800000000')
})

test('DXT1 breaks ties with the first sample and ignores alpha', () => {
  const c = image(2, 1, [0xff0000, 0xff0000ff])
  const file = encodeDDS({ w: 2, h: 1, levels: 1, format: 'DXT1' }, c)
  assert.equal(file.toString('hex', 128), '00f800f800000000')
})

test('DXT3 nibbles preserve sample order at twofold replication', () => {
  const c = image(2, 2, [0xa0000000, 0xb0000000, 0xc0000000, 0xd0000000])
  const file = encodeDDS({ w: 4, h: 4, levels: 1, format: 'DXT3' }, c)
  assert.equal(file.toString('hex', 128, 136), 'aabbaabbccddccdd')
})

test('DXT5 alpha selectors occupy two little-endian groups', () => {
  const c = image(4, 4, Array.from({ length: 16 }, (_, i) => (7 - i % 8) << 24))
  const file = encodeDDS({ w: 4, h: 4, levels: 1, format: 'DXT5' }, c)
  assert.equal(file.toString('hex', 128, 130), '0700')
  assert.equal(file.readUIntLE(130, 3), 0o17654320)
  assert.equal(file.readUIntLE(133, 3), 0o17654320)
})

test('DXT5 replicated blocks differ from regular solids until k drops to two', () => {
  const row = { w: 4, h: 4, levels: 3, format: 'DXT5' }
  const full = image(4, 4, Array(16).fill(0xffff0000))
  const solid = 'ffff00000000000000f800f800000000'
  assert.equal(encodeDDS(row, full).toString('hex', 128), solid.repeat(3))
  const small = image(1, 1, [0xffff0000])
  assert.equal(encodeDDS(row, small).toString('hex', 128), 'ff0000000000000000f800f800000000' + solid.repeat(2))
})

test('encoder rejects unsupported scales, rectangular scaling and unresolved input', () => {
  const row = { w: 4, h: 4, levels: 1, format: 'DXT5' }
  assert.throws(() => encodeDDS(row, new Raster(3, 3)))
  assert.throws(() => encodeDDS(row, new Raster(1, 2)))
  assert.throws(() => encodeDDS(row, new Raster(4, 4, 2)))
  assert.throws(() => encodeDDS({ ...row, format: 'A8' }, new Raster(1, 1)))
})
