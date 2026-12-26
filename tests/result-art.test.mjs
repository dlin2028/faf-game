import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { textureInventory } from '../generators/textures.mjs'
import { dds } from '../generators/texture/dds.mjs'
import { paint } from '../generators/texture/paint.mjs'

const reference = join(import.meta.dirname, '..', 'spec', 'reference')
const prior = ['D04', 'D05', 'D06', 'D07', 'D08']
const inventory = textureInventory(reference, [...prior, 'D09'])
const rows = new Map([...inventory.values()].filter(r => r.source === 'fixtures/D09/textures-extra.tsv')
  .map(row => [row.name, row]))

function encode(row) {
  return dds(row, paint(row))
}

test('D09 retains D08 and adds the ten DDS loads observed on both clients', () => {
  const before = textureInventory(reference, prior)
  for (const [path, row] of before) assert.deepEqual(inventory.get(path), row)
  assert.equal(inventory.size - before.size, 10)
  for (const seat of [1, 2]) {
    const trace = readFileSync(join(reference, 'fixtures', 'D09', 'seat' + seat + '.tsv'), 'utf8')
    const added = new Set()
    for (const line of trace.trimEnd().split(/\r?\n/).slice(1)) {
      const [path, , , map, read, open] = line.split('\t')
      if (!before.has(path) && (+map || +read || +open)) added.add(path)
    }
    assert.deepEqual(new Set([...rows.values()].map(row => row.path)), added)
  }
  for (const row of rows.values()) {
    assert.equal(row.role, 'load')
    const file = encode(row)
    assert.equal(file.toString('ascii', 84, 88), 'DXT5')
    assert.deepEqual([16, 12, 28].map(i => file.readUInt32LE(i)), [row.w, row.h, 1])
    assert.equal(file.length, 128 + row.w * row.h)
  }
})

test('D09 rejects other paths, encodings and dimensions before painting', () => {
  for (const row of rows.values()) {
    for (const change of [{ path: row.path.replace('.dds', '-other.dds'), name: row.name + '-other' },
      { path: row.path.replace('/' + row.name, '/other/' + row.name) }, { w: row.w + 4 },
      { h: row.h + 4 }, { levels: 2 }, { role: 'stat' }, { format: 'DXT3' }]) {
      assert.throws(() => encode({ ...row, ...change }), /D09/)
    }
  }
})

function pixels(row) {
  const file = encode(row)
  const color = offset => {
    const c = file.readUInt16LE(offset)
    return [(c >> 11) / 31, (c >> 5 & 63) / 63, (c & 31) / 31]
  }
  return (x, y) => {
    const block = 128 + 16 * ((y >> 2) * row.w / 4 + (x >> 2))
    const i = (y & 3) * 4 + (x & 3)
    const hi = file[block], lo = file[block + 1]
    const key = Math.floor(file.readUIntLE(block + 2, 6) / 8 ** i) & 7
    const alpha = key < 2 ? file[block + key] : hi <= lo && key >= 6 ? 255 * (key - 6)
      : hi + (lo - hi) * (key - 1) / (hi > lo ? 7 : 5)
    const t = [0, 1, 1 / 3, 2 / 3][file.readUInt32LE(block + 12) >>> (i * 2) & 3]
    const a = color(block + 8), b = color(block + 10)
    const [red, green, blue] = a.map((v, j) => Math.round(255 * (v + (b[j] - v) * t)))
    return { red, green, blue, alpha, light: (red + 2 * green + blue) / 4 }
  }
}

test('the cropped two-column tracking strip joins both caps without side borders', () => {
  const [left, middle, right] = ['l', 'm', 'r'].map(side => pixels(rows.get('panel-tracking_bmp_' + side)))
  const column = Array.from({ length: 42 }, (_, i) => middle(1, i + 1))
  assert.ok(column.slice(0, 5).some(p => p.light > 100))
  assert.ok(column.slice(-5).some(p => p.light > 85))
  assert.ok(column.slice(5, -5).every(p => p.light < 65 && p.alpha > 220))
  for (let y = 1; y <= 42; y++) {
    assert.deepEqual(middle(1, y), middle(2, y))
    assert.deepEqual(left(22, y), middle(1, y))
    assert.deepEqual(right(1, y), middle(2, y))
  }
})

test('the energy bolt uses the tall canvas and the defeat marker has two dark sockets', () => {
  const bolt = pixels(rows.get('energy_bmp')), lit = new Set()
  assert.equal(bolt(1, 1).alpha, 0)
  for (let y = 1; y < 23; y++) for (let x = 1; x < 11; x++) {
    const p = bolt(x, y)
    if (p.alpha > 200 && p.red > 160 && p.red > p.blue + 70) lit.add(y)
  }
  assert.ok(lit.size >= 14, 'lit rows ' + lit.size)
  const skull = pixels(rows.get('icon-skull_bmp'))
  assert.equal(skull(1, 1).alpha, 0)
  assert.ok(skull(12, 6).light > 165 && skull(12, 6).alpha > 220)
  for (const x of [8, 16]) assert.ok(skull(x, 11).light < 80 && skull(x, 11).alpha > 200)
})

test('disabled pings retain the enabled shape with distinct, dimmer symbols', () => {
  const marks = new Set()
  const chroma = p => Math.max(p.red, p.green, p.blue) - Math.min(p.red, p.green, p.blue)
  for (const action of ['alert', 'attack', 'marker', 'move']) {
    const row = rows.get('ping-' + action + '_btn_dis')
    const off = pixels(row), on = pixels(inventory.get(row.path.replace('_dis.', '_up.')))
    let mask = '', brightest = 0, enabled = 0, muted = 0, accent = 0
    for (let y = 1; y < row.h - 1; y++) for (let x = 1; x < row.w - 1; x++) {
      const p = off(x, y), q = on(x, y)
      assert.equal(p.alpha, q.alpha, row.name)
      if (x >= 12 && x < 32 && y >= 6 && y < 26) {
        mask += p.light > 85 ? '#' : '.'
        brightest = Math.max(brightest, p.light)
        enabled = Math.max(enabled, q.light)
        muted = Math.max(muted, chroma(p))
        accent = Math.max(accent, chroma(q))
      }
    }
    assert.ok(brightest > 95 && brightest < enabled, row.name)
    assert.ok(muted < accent / 2, row.name)
    marks.add(mask)
  }
  assert.equal(marks.size, 4)
})

test('the ground mark has a dark center and a transparent perimeter', () => {
  const row = rows.get('scorch_006_albedo')
  const mark = pixels(row)
  assert.equal(mark(0, 0).alpha, 0)
  assert.equal(mark(127, 127).alpha, 0)
  assert.ok(mark(64, 64).alpha > 130 && mark(64, 64).light < 90)
  assert.deepEqual(encode(row), encode(row))
})
