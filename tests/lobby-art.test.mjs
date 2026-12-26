import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { textureInventory } from '../generators/textures.mjs'
import { dds } from '../generators/texture/dds.mjs'
import { paint } from '../generators/texture/paint.mjs'

const reference = join(import.meta.dirname, '..', 'spec', 'reference')
const previous = ['D04', 'D05', 'D06', 'D07']
const inventory = textureInventory(reference, [...previous, 'D08'])
const rows = new Map([...inventory.values()].filter(r => r.source === 'fixtures/D08/textures-extra.tsv')
  .map(row => [row.name, row]))

test('D08 adds only lobby textures that the two seats loaded', () => {
  const before = textureInventory(reference, previous)
  for (const [path, row] of before) assert.deepEqual(inventory.get(path), row)
  for (const seat of [1, 2]) {
    const trace = readFileSync(join(reference, 'fixtures', 'D08', 'seat' + seat + '.tsv'), 'utf8')
    const paths = new Set()
    for (const line of trace.trimEnd().split(/\r?\n/).slice(1)) {
      const [path, , , map, read, open] = line.split('\t')
      if (!before.has(path) && (+map || +read || +open)) paths.add(path)
    }
    assert.equal(paths.size, seat === 1 ? 19 : 14)
    const seatRows = [...rows.values()].filter(row => seat === 1 || !row.path.includes('/team_icons/'))
    assert.deepEqual(new Set(seatRows.map(row => row.path)), paths)
  }
  assert.equal(inventory.size - before.size, rows.size)
  for (const row of rows.values()) {
    assert.equal(row.role, 'load')
    const file = dds(row, paint(row))
    assert.equal(file.toString('ascii', 84, 88), 'DXT5')
    assert.deepEqual([16, 12, 28].map(i => file.readUInt32LE(i)), [row.w, row.h, row.levels])
    let size = 128
    for (let i = 0; i < row.levels; i++) {
      size += 16 * Math.ceil(Math.max(1, row.w >> i) / 4) * Math.ceil(Math.max(1, row.h >> i) / 4)
    }
    assert.equal(file.length, size, row.path)
  }
})

test('the lobby painter rejects unobserved paths and mismatched DDS headers', () => {
  const row = rows.get('team_1_icon')
  for (const change of [{ path: row.path.replace('_1_', '_5_') }, { path: row.path.replace('common', 'uef') },
    { w: 12 }, { h: 32 }, { levels: 1 }, { format: 'A8' }, { role: 'stat' }]) {
    assert.throws(() => paint({ ...row, ...change }), /lobby/i)
  }
})

function pixels(name) {
  const row = rows.get(name)
  const file = dds(row, paint(row))
  return (x, y) => {
    const pos = 128 + 16 * ((x >> 2) + (y >> 2) * (row.w / 4))
    const i = (x & 3) + 4 * (y & 3)
    const a = file[pos], b = file[pos + 1]
    const n = Math.floor(file.readUIntLE(pos + 2, 6) / 8 ** i) & 7
    const opacity = n < 2 ? file[pos + n] : a <= b && n > 5 ? (n - 6) * 255
      : a + (b - a) * (n - 1) / (a > b ? 7 : 5)
    const t = [0, 1, 1 / 3, 2 / 3][(file.readUInt32LE(pos + 12) >>> (2 * i)) & 3]
    const rgb = c => [(c >> 11) / 31, ((c >> 5) & 63) / 63, (c & 31) / 31]
    const lo = rgb(file.readUInt16LE(pos + 8)), hi = rgb(file.readUInt16LE(pos + 10))
    const [r, g, blue] = lo.map((v, j) => 255 * (v + (hi[j] - v) * t))
    return { r, g, blue, opacity, light: (r + 2 * g + blue) / 4 }
  }
}

test('dropdown edges meet their corners after cropping the one-pixel border', () => {
  const tile = suffix => pixels('drop-box_brd_' + suffix)
  const center = tile('m')
  for (let y = 1; y <= 10; y++) for (let x = 1; x <= 10; x++) {
    const p = center(x, y)
    assert.ok(p.light < 70 && p.opacity > 215)
  }
  for (const [edge, first, last, vertical] of [
    ['horz_um', 'ul', 'ur', false], ['lm', 'll', 'lr', false],
    ['vert_l', 'ul', 'll', true], ['vert_r', 'ur', 'lr', true],
  ]) {
    const cross = (pixel, x) => Array.from({ length: 10 }, (_, i) =>
      vertical ? pixel(i + 1, x) : pixel(x, i + 1))
    const strip = cross(tile(edge), 5)
    assert.ok(strip.some(p => p.opacity > 200 && p.light > 95), edge)
    for (const join of [cross(tile(first), 10), cross(tile(last), 1)]) {
      assert.ok(join.every((p, i) => p.opacity > 200 && Math.abs(p.light - strip[i].light) < 25), edge)
    }
  }
})

test('team digits and dash remain distinct at 14 visible pixels without color', () => {
  const shapes = new Set()
  for (const id of ['no', 1, 2, 3, 4]) {
    const pixel = pixels('team_' + id + '_icon')
    let mask = ''
    for (let y = 2; y <= 13; y++) for (let x = 2; x <= 13; x++) {
      const { light, opacity } = pixel(x, y)
      mask += light > 160 && opacity > 200 ? '#' : '.'
    }
    assert.ok(mask.split('#').length > 10, id)
    assert.equal(pixel(0, 0).opacity, 0)
    shapes.add(mask)
  }
  assert.equal(shapes.size, 5)
})

test('the two bar fills contrast with the track and the map markers leave clear space', () => {
  const back = pixels('bar-back_bmp'), a = pixels('bar-01_bmp'), b = pixels('bar-02_bmp')
  for (const x of [2, 36, 74, 145]) {
    assert.ok(a(x, 4).light > back(x, 4).light + 60)
    assert.ok(b(x, 4).light > back(x, 4).light + 60)
    assert.ok(a(x, 4).g > a(x, 4).r && b(x, 4).r > b(x, 4).g)
  }
  const commander = pixels('commander_alpha'), beacon = pixels('beacon-quantum-gate_btn_up')
  assert.equal(commander(1, 1).opacity, 0)
  assert.ok(commander(8, 8).opacity > 220 && commander(8, 8).light > 170)
  assert.equal(beacon(1, 1).opacity, 0)
  assert.equal(beacon(64, 64).opacity, 0)
  assert.ok(Array.from({ length: 63 }, (_, i) => beacon(i + 1, 64)).some(p => p.light > 150 && p.opacity > 200))
})
