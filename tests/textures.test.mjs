import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { textures, textureInventory } from '../generators/textures.mjs'

const reference = process.env.FAF_REFERENCE ?? join(import.meta.dirname, '..', 'spec', 'reference')
const extensions = ['D04', 'D05', 'D06', 'D07', 'D08', 'D09', 'D10']

function table(source) {
  return readFileSync(join(reference, source), 'utf8').trimEnd().split(/\r?\n/).slice(1)
    .map(line => line.split('\t'))
}

function expected(ids) {
  const rows = new Map()
  function append(source) {
    for (const [path, role, w, h, levels, format] of table(source)) {
      assert.ok(!rows.has(path), path)
      rows.set(path, { path, name: path.split('/').at(-1).slice(0, -4), role,
        w: +w, h: +h, levels: +levels || 1, format, source })
    }
  }
  append('texture-dimensions.tsv')
  for (const id of ids) {
    for (const [path, before, after] of table('fixtures/' + id + '/textures-promotions.tsv')) {
      assert.equal(rows.get(path)?.role, before, path)
      rows.get(path).role = after
    }
    append('fixtures/' + id + '/textures-extra.tsv')
  }
  return rows
}

test('supplemental observations promote roles and append paths without changing base dimensions', () => {
  const frozen = textureInventory(reference)
  assert.equal(frozen.size, 3046)
  assert.equal([...frozen.values()].filter(r => r.role === 'load').length, 822)
  const d04 = textureInventory(reference, ['D04'])
  assert.equal(d04.size, 3350)
  assert.equal([...d04.values()].filter(r => r.role === 'load').length, 1447)
  assert.equal([...frozen].filter(([p, r]) => r.role !== d04.get(p).role).length, 434)
  const d05 = textureInventory(reference, ['D04', 'D05'])
  assert.equal(d05.size, 3364)
  assert.equal([...d05.values()].filter(r => r.role === 'load').length, 1464)
  const d06 = textureInventory(reference, ['D04', 'D05', 'D06'])
  assert.equal(d06.size, 3444)
  assert.equal([...d06.values()].filter(r => r.role === 'load').length, 1552)
  assert.equal([...d05].filter(([p, r]) => r.role !== d06.get(p).role).length, 8)
  const d07 = textureInventory(reference, ['D04', 'D05', 'D06', 'D07'])
  assert.equal(d07.size, 3500)
  assert.equal([...d07.values()].filter(r => r.role === 'load').length, 1644)
  assert.equal([...d06].filter(([p, r]) => r.role !== d07.get(p).role).length, 36)
  for (const id of ['D04', 'D07']) for (const seat of [1, 2, 3, 4]) {
    const source = 'fixtures/' + id + '/seat' + seat + '.tsv'
    for (const [path, , , map, read, open] of table(source)) {
      if (!path.endsWith('.dds')) continue
      assert.ok(d07.has(path), source + ' ' + path)
      if (+map || +read || +open) assert.equal(d07.get(path).role, 'load', source + ' ' + path)
    }
  }
  const d08 = textureInventory(reference, extensions.slice(0,5))
  assert.equal(d08.size, 3519)
  assert.equal([...d08.values()].filter(r => r.role === 'load').length, 1663)
  assert.deepEqual([...d07].filter(([p, r]) => r.role !== d08.get(p).role), [])
  const d09 = textureInventory(reference, extensions.slice(0,6))
  assert.equal(d09.size, 3529)
  assert.equal([...d09.values()].filter(r => r.role === 'load').length, 1673)
  assert.deepEqual(d09, expected(extensions.slice(0,6)))
  const d10 = textureInventory(reference, extensions)
  assert.equal(d10.size, 3535)
  assert.equal([...d10.values()].filter(r => r.role === 'load').length, 1680)
  assert.deepEqual(d10, expected(extensions))
  assert.deepEqual(textureInventory(reference), expected([]))
  for (const ids of [['D04', 'D04'], ['D05', 'D04'], ['D03'], ['../D04'], ['D04/../D05'], 'D04']) {
    assert.throws(() => textureInventory(reference, ids), /DDS fixture IDs/)
  }
})

function checkDDS(file, { path, w, h, levels, format }) {
  const read = i => file.readUInt32LE(i)
  const compressed = format.startsWith('DXT')
  const bits = { A8: 8, B8G8R8A8: 32, B8G8R8: 24 }[format]
  const block = format === 'DXT1' ? 8 : 16
  assert.ok(Buffer.isBuffer(file), path)
  assert.equal(file.toString('ascii', 0, 4), 'DDS ', path)
  assert.equal(read(4), 124, path)
  assert.equal(read(8), 0x1007 | (compressed ? 0x80000 : 8) | (levels > 1 ? 0x20000 : 0), path)
  assert.equal(read(12), h, path)
  assert.equal(read(16), w, path)
  assert.equal(read(20), compressed ? Math.ceil(w / 4) * Math.ceil(h / 4) * block : w * bits / 8, path)
  assert.equal(read(28), levels, path)
  assert.equal(read(76), 32, path)
  if (compressed) {
    assert.equal(read(80), 4, path)
    assert.equal(file.toString('ascii', 84, 88), format, path)
  } else {
    assert.equal(read(80), bits === 8 ? 2 : bits === 24 ? 64 : 65, path)
    assert.equal(read(88), bits, path)
    const masks = bits === 8 ? [0, 0, 0, 255] : [0xff0000, 0xff00, 255, bits === 32 ? 0xff000000 : 0]
    assert.deepEqual([92, 96, 100, 104].map(read), masks, 'pixel masks ' + path)
  }
  assert.equal(read(108), levels > 1 ? 0x401008 : 0x1000, path)
  assert.equal(read(112), 0, path)
  let size = 128
  for (let level = 0; level < levels; level++) {
    const width = Math.max(1, Math.floor(w / 2 ** level))
    const height = Math.max(1, Math.floor(h / 2 ** level))
    size += compressed ? Math.ceil(width / 4) * Math.ceil(height / 4) * block : width * height * bits / 8
  }
  assert.equal(file.length, size, 'mip chain ' + path)
}

function rgbaAt(file, x, y) {
  const width = file.readUInt32LE(16)
  const format = file.toString('ascii', 84, 88)
  if (!format.startsWith('DXT')) {
    const stride = file.readUInt32LE(88) / 8
    const p = 128 + stride * (width * y + x)
    return stride === 1 ? [255, 255, 255, file[p]]
      : [file[p + 2], file[p + 1], file[p], stride === 3 ? 255 : file[p + 3]]
  }
  const index = Math.floor(x / 4) + Math.floor(y / 4) * Math.ceil(width / 4)
  const cell = (x % 4) + (y % 4) * 4
  const pos = 128 + index * (format === 'DXT1' ? 8 : 16)
  const p = format === 'DXT1' ? pos : pos + 8
  const a = file.readUInt16LE(p), b = file.readUInt16LE(p + 2)
  const n = (file.readUInt32LE(p + 4) >>> (2 * cell)) & 3
  const color = c => [(c >> 11) * 255 / 31, (c >> 5 & 63) * 255 / 63, (c & 31) * 255 / 31]
  const start = color(a), end = color(b)
  const bc1Alpha = format === 'DXT1' && a <= b
  const t = bc1Alpha ? [0, 1, 0.5, 0][n] : [0, 1, 1 / 3, 2 / 3][n]
  const rgb = start.map((c, i) => Math.round(c + t * (end[i] - c)))
  let alpha = bc1Alpha && n === 3 ? 0 : 255
  if (format === 'DXT3') alpha = ((file[pos + (cell >> 1)] >> (cell % 2 * 4)) & 15) * 17
  if (format === 'DXT5') {
    const hi = file[pos], lo = file[pos + 1]
    const bits = file.readUIntLE(pos + 2, 6)
    const key = Math.floor(bits / 2 ** (3 * cell)) % 8
    if (key === 0 || key === 1) alpha = key ? lo : hi
    else if (hi <= lo && key >= 6) alpha = key === 6 ? 0 : 255
    else alpha = Math.round(hi + (lo - hi) * (key - 1) / (hi > lo ? 7 : 5))
  }
  return [...rgb, alpha]
}

function checkDetails(file, { path, w, h }) {
  const dx = Math.max(1, Math.floor(w / 20))
  const dy = Math.max(1, Math.floor(h / 20))
  const first = rgbaAt(file, 0, 0)
  for (let y = 0; y < h; y += dy) {
    for (let x = 0; x < w; x += dx) {
      const color = rgbaAt(file, x, y)
      if (color.some((v, i) => v !== first[i])) return
    }
  }
  assert.fail('no texture detail in ' + path)
}

function checkEffects(file, { path, name, w, h }) {
  const pixel = (u, v) => rgbaAt(file, Math.floor(u * w), Math.floor(v * h))
  const center = pixel(0.5, 0.5)
  if (path.startsWith('/env/')) {
    assert.equal(pixel(0, 0)[3], 0, path)
    assert.ok(center[3] > 90, path)
    if (name.endsWith('albedo')) assert.ok(center[0] < 130 && center[1] < 120, path)
  }
  if (name.endsWith('_normals')) {
    assert.ok(center[2] > 185, path)
    assert.ok(Math.abs(center[0] - 128) < 83 && Math.abs(center[1] - 128) < 83, path)
  }
  if (name === 'plume02_alpha') {
    assert.ok(center[0] > pixel(0, 0)[0] + 40, path)
    assert.ok(Math.abs(center[0] - center[2]) < 10, path)
  }
  if (!path.startsWith('/textures/particles/')) return
  if (name.startsWith('ramp_')) {
    const [r, g, b] = pixel(0.4, 0.5)
    if (name.startsWith('ramp_blue')) assert.ok(b > r + 30, path)
    if (name.startsWith('ramp_red')) assert.ok(r > b + 30, path)
    if (name.startsWith('ramp_fire')) assert.ok(r > g && g > b, path)
    assert.ok(pixel(0.15, 0.5)[3] > pixel(0.99, 0.5)[3] + 50, path)
  }
  if (name.startsWith('ring_')) {
    assert.ok(center[3] < 15, path)
    assert.ok(Array.from({ length: w / 2 }, (_, x) => rgbaAt(file, x, h / 2)[3]).some(a => a > 75), path)
  }
  if (name.startsWith('beam_white')) assert.ok(center[3] > 175 && pixel(0.5, 0.1)[3] < 24, path)
  if (h > w) {
    assert.equal(h % w, 0, path)
    const frames = new Set()
    for (let y = 0; y < h; y += w) {
      const opacity = []
      for (let v = 0; v < w; v += Math.max(1, w / 40)) {
        for (let u = 0; u < w; u += Math.max(1, w / 40)) {
          opacity.push(rgbaAt(file, Math.floor(u), y + Math.floor(v))[3])
        }
      }
      assert.ok(Math.max(...opacity) > 32, path + ' frame ' + y / w)
      assert.ok(rgbaAt(file, w / 2, y)[3] < 15 && rgbaAt(file, w / 2, y + w - 1)[3] < 15, path)
      frames.add(digest(Buffer.from(opacity)))
    }
    assert.equal(frames.size, h / w, path)
  }
}

function checkD07(file, row) {
  const { path, name, w, h } = row
  const pixel = (u, v) => rgbaAt(file, Math.floor(u * w), Math.floor(v * h))
  const mid = pixel(0.5, 0.5)
  if (path.startsWith('/textures/particles/')) {
    checkEffects(file, row)
    if (name === 'ramp_orang_blue_01') {
      const hot = pixel(0.16, 0.5), cool = pixel(0.78, 0.5)
      assert.ok(hot[0] > hot[2] + 60 && cool[2] > cool[0] + 60, path)
    }
    if (name === 'ramp_white_premod_03_even') {
      for (const t of [0.25, 0.5, 0.75]) {
        assert.ok(pixel(t, 0.5).every(c => Math.abs(c - 255 * (1 - t)) < 10), path)
      }
    }
    if (name.startsWith('ser_plasma') || name === 'quantum_generator_add_03') {
      assert.ok(mid[3] > 150 && pixel(0, 0)[3] === 0, path)
    }
  }
  if (name.endsWith('buildspecular')) {
    const [r, g, b, a] = mid
    assert.ok(a > 125 && pixel(0, 0.5)[3] < 32, path)
    if (name.startsWith('aeon')) assert.ok(g > r + 20, path)
    if (name.startsWith('cybran')) assert.ok(r > g + 20, path)
    if (name.startsWith('seraphim')) assert.ok(g > b + 20, path)
  }
  if (name.startsWith('tank_treads')) {
    for (const u of [0.25, 0.75]) {
      const track = Array.from({ length: h }, (_, y) => rgbaAt(file, w * u, y)[3])
      assert.ok(Math.max(...track) > 70 && Math.max(...track) < 180, path)
      const ribs = track.filter((a, i) => a >= 60 && track[i - 1] < 60)
      assert.ok(ribs.length >= 4, path)
    }
    for (const u of [0, 0.5, 0.99]) for (const v of [0.25, 0.5, 0.75]) {
      assert.equal(pixel(u, v)[3], 0, path)
    }
  }
  if (name === 'crosshair02d_albedo' || name === 'rally_albedo') {
    assert.equal(pixel(0, 0)[3], 0, path)
    assert.ok(name === 'rally_albedo' ? mid[3] > 165 : mid[3] === 0, path)
    const axis = Array.from({ length: w }, (_, x) => rgbaAt(file, x, h / 2))
    assert.ok(axis.some(([r, g, , a]) => r > 180 && g > 140 && a > 210), path)
    if (name === 'rally_albedo') {
      assert.ok(pixel(0.4, 0.35)[1] > 210, path)
      assert.ok(pixel(0.65, 0.35)[0] > 220, path)
      assert.ok(pixel(0.4, 0.65)[1] < 80, path)
    }
  }
  if (path.includes('/avatar')) {
    assert.ok(mid[3] > 200, path)
    let light = 0
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      const [, g, , a] = rgbaAt(file, x, y)
      if (g > 165 && a > 200) light++
    }
    assert.ok(light > w * h * 0.025, path)
  }
}

const digest = file => createHash('sha256').update(file).digest('hex')
const ui = '/textures/ui/common/game/'

test('desktop textures match their virtual names, DDS layouts and interaction masks', () => {
  const rows = expected(extensions)
  const ledger = readFileSync(new URL('../spec/paint/reproduction/results.tsv', import.meta.url), 'utf8')
  const verified = new Map(ledger.trimEnd().split(/\r?\n/).slice(1).map(line => {
    const [path, bytes, hash] = line.split('\t')
    return [path, [Number(bytes), hash]]
  }))
  assert.equal(verified.size, rows.size)
  const seen = new Map()
  const cursors = new Set()
  const attack = new Set()
  const additions = new Set()
  const factory = new Set()
  const tarmacMasks = new Map()
  let loaded = 0
  for (const [path, file] of textures(reference, extensions)) {
    assert.ok(rows.has(path), path)
    assert.ok(!seen.has(path), path)
    const row = rows.get(path)
    const { w, h } = row
    checkDDS(file, row)
    checkDetails(file, row)
    const hash = digest(file)
    assert.deepEqual([file.length, hash], verified.get(path), path)
    seen.set(path, hash)
    if (row.source === 'fixtures/D06/textures-extra.tsv') {
      checkEffects(file, row)
      additions.add(hash)
    }
    if (row.source === 'fixtures/D07/textures-extra.tsv') {
      checkD07(file, row)
      factory.add(hash)
    }
    if (row.name === 'flag02d_albedo') {
      const cap = rgbaAt(file, 16, h / 2), mast = rgbaAt(file, 80, h / 2)
      assert.ok(cap.every(c => c > 200) && mast[0] < 70 && mast[3] === 255, path)
    }
    if (/\/(options_tab|tab-t-btn)\/.*_btn_dis\.dds$/.test(path)) {
      assert.ok(rgbaAt(file, w / 2, h / 2)[3] > 160, path)
      assert.equal(rgbaAt(file, 0, 0)[3], 0, path)
    }
    if (row.role === 'load') loaded++
    if (path.includes('/decals/tarmacs/')) {
      const key = path.replace(/_(normals|albedo)\.dds$/, '')
      const alpha = []
      for (let y = 0; y < h; y += 11) for (let x = 0; x < w; x += 11) {
        alpha.push(rgbaAt(file, x, y)[3])
      }
      const mask = digest(Buffer.from(alpha))
      if (tarmacMasks.has(key)) assert.equal(mask, tarmacMasks.get(key), path)
      tarmacMasks.set(key, mask)
      assert.equal(rgbaAt(file, 0, 0)[3], 0, path)
      assert.ok(rgbaAt(file, w / 2, h / 2)[3] > 190, path)
      if (path.endsWith('_normals.dds')) assert.ok(rgbaAt(file, w / 2, h / 2)[2] > 200, path)
    }
    if (path.endsWith('/healthbar_red.dds')) {
      const [r, g] = rgbaAt(file, w / 2, h / 2)
      assert.ok(r > g + 60, path)
    }
    if (path.endsWith('/commanderprint_albedo.dds')) {
      assert.equal(rgbaAt(file, 0, 0)[3], 0)
      assert.ok(rgbaAt(file, 20, 12)[3] > 40)
    }
    if (path.includes('/construct-tech_btn/') || path.includes('/construct-tab_btn/')) {
      assert.ok(rgbaAt(file, w / 2, h / 2)[3] > 220, path)
    }
    if (path.startsWith(ui + 'cursors/')) {
      assert.equal(row.role, 'load', path)
      assert.equal(file.length, 128 + 32 * 32 * 4)
      let visible = 0, clear = 0, bright = 0
      for (let p = 128; p < file.length; p += 4) {
        const a = file[p + 3]
        if (a > 200) visible++
        if (a === 0) clear++
        if (a > 200 && file[p + 1] > 175) bright++
      }
      assert.ok(visible > 50 && clear > 100 && bright > 5, path)
      if (path.endsWith('selectable.dds')) {
        assert.ok(file[131] !== 0)
        const broken = Buffer.from(file)
        broken.writeUInt32LE(0, 104)
        assert.throws(() => checkDDS(broken, row), /pixel masks/)
      }
      cursors.add(path)
    }
    if (path.startsWith(ui + 'orders/') && path.includes('_btn_')) {
      for (const x of [12, 24, 36]) for (const y of [12, 24, 36]) {
        assert.ok(rgbaAt(file, x, y)[3] > 200, path)
      }
      if (path.includes('/attack_btn_')) attack.add(hash)
    }
    if (path.includes('/selection_brackets_')) assert.equal(rgbaAt(file, 64, 64)[3], 0, path)
    if (path.includes('/mini-map-brd/mini-map_brd_m.')) assert.ok(rgbaAt(file, 6, 6)[3] < 32, path)
    if (path.startsWith('/units/')) {
      const sample = (u, v) => rgbaAt(file, Math.floor(u * w), Math.floor(v * h))
      if (path.endsWith('_specteam.dds') || (path.startsWith('/units/xs') && path.endsWith('_albedo.dds'))) {
        assert.ok(sample(0.25, 0.25)[3] > 170, path)
        assert.ok(sample(0.75, 0.25)[3] < 32, path)
      }
      if (path.endsWith('_specteam.dds')) assert.ok(sample(0.75, 0.75)[2] > 75, path)
      if (path.endsWith('_albedo.dds')) {
        const ceramic = sample(0.75, 0.25), graphite = sample(0.25, 0.75)
        assert.ok(ceramic[1] - graphite[1] > 45, path)
      }
    }
  }
  assert.equal(seen.size, rows.size)
  assert.equal(additions.size, 80)
  assert.equal(factory.size, 56)
  assert.equal(new Set(tarmacMasks.values()).size, 4)
  assert.equal(loaded, [...rows.values()].filter(r => r.role === 'load').length)
  const scenes = ['uef', 'aeon', 'seraphim', 'cybran'].map(name => seen.get('/textures/ui/common/' + name + '_load.dds'))
  assert.ok(scenes.every(Boolean))
  assert.equal(new Set(scenes).size, 4)
  assert.equal(cursors.size, 205)
  assert.equal(new Set([...cursors].map(path => seen.get(path))).size, 205)
  assert.equal(attack.size, 7)
  for (const family of ['attack-', 'attack', 'construct02-', 'repair-', 'selectable-', 'move-', 'reclaim02-']) {
    const frames = [...cursors].filter(path => path.startsWith(ui + 'cursors/' + family) &&
      /^\d\d\.dds$/.test(path.slice((ui + 'cursors/' + family).length)))
    assert.ok(frames.length > 1, family)
    assert.equal(new Set(frames.map(path => seen.get(path))).size, frames.length, family)
  }
  const sample = [...textures(reference).take(3)]
  for (const [path, file] of sample) assert.equal(digest(file), seen.get(path))
  assert.throws(() => checkDDS(sample[0][1].subarray(0, -1), rows.get(sample[0][0])), /mip chain/)
})
