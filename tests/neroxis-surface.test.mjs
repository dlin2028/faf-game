import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { dds } from '../generators/texture/dds.mjs'
import { Raster } from '../generators/texture/paint.mjs'
import { challengeDDS, decodeLevel, inspectDDS, sha256 } from '../spec/paint/d11/check/d11-dds.mjs'
import { draw, neroxisSurfaces, surfaces } from '../spec/paint/neroxis/index.mjs'
import { playerSurfaces } from '../spec/paint/neroxis/player.mjs'
import { encodeDDS, Raster as IndependentRaster } from '../spec/paint/reproduction/reproduce.mjs'

function table(name) {
  const path = new URL('../spec/reference/fixtures/T525/' + name + '.tsv', import.meta.url)
  const [header, ...lines] = readFileSync(path, 'utf8').trimEnd().split(/\r?\n/)
  const keys = header.split('\t')
  return lines.map(line => Object.fromEntries(line.split('\t').map((value, i) => [keys[i], value])))
}

const layouts = new Map([...table('textures'), ...table('terrain-textures')]
  .filter(row => row.status === 'missing').map(row => [row.vpath, row]))
const requests = table('b01-fallbacks').map(row => row.vpath).sort()

test('T528 supplies only requested and missing T525 paths', () => {
  assert.equal(requests.length, 38)
  assert.deepEqual(surfaces.map(row => row.path), requests)
  for (const row of surfaces) {
    const ref = layouts.get(row.path)
    assert.deepEqual([row.w, row.h, row.levels, row.format],
      [+ref.width, +ref.height, +ref.mip_count, ref.format], row.path)
  }
  assert.throws(() => draw({ ...surfaces[0], path: '/unobserved.dds' }), /Unknown/)
})

function checkHeader(file, ref) {
  const fourCC = ref.format.startsWith('DXT') ? Buffer.from(ref.format).readUInt32LE() : 0
  const words = [
    0x20534444, 124, +ref.dds_flags, +ref.height, +ref.width, +ref.pitch_or_linear,
    +ref.depth, +ref.raw_mip_count, ...Array(11).fill(0), 32, +ref.pixel_flags, fourCC,
    +ref.rgb_bits, +ref.red_mask, +ref.green_mask, +ref.blue_mask, +ref.alpha_mask,
    +ref.caps, +ref.caps2, 0, 0, 0
  ]
  assert.deepEqual(words.map((_, i) => file.readUInt32LE(4 * i)), words, ref.vpath)
  assert.equal(file.length, +ref.bytes, ref.vpath)
}

const alphaClass = ['', 'zero', 'opaque', 'binary', 'graded-partial', 'graded-zero', 'graded-full', 'graded-zero-full']

function checkMips(file, row, ref) {
  let { w, h } = row
  let offset = 128, chain = 0
  const normal = row.kind === 'wave' || row.name.endsWith('_normal')
  for (let level = 0; level < row.levels; level++) {
    const raw = row.format === 'B8G8R8A8'
    const size = raw ? w * h * 4 : Math.ceil(w / 4) * Math.ceil(h / 4) * (row.format === 'DXT1' ? 8 : 16)
    const pixels = raw ? new Uint32Array(file.buffer, file.byteOffset + offset, w * h)
      : decodeLevel(file, offset, row.format, w, h).pixels
    let flags = 0, maxRadius = 0, minBlue = 255
    for (const color of pixels) {
      const a = color >>> 24
      flags |= a === 0 ? 1 : a === 255 ? 2 : 4
      if (row.kind === 'decal') {
        const g = color >>> 8 & 255
        maxRadius = Math.max(maxRadius, (2 * a - 255) ** 2 + (2 * g - 255) ** 2)
      } else if (normal) minBlue = Math.min(minBlue, color & 255)
    }
    assert(maxRadius <= 255 ** 2 && minBlue > 127, row.name + ' normal range at mip ' + level)
    chain |= flags
    if (level === 0) {
      assert.equal(alphaClass[flags], ref.alpha_level0, row.name)
      if (row.kind === 'decal') {
        assert(maxRadius > 40 ** 2)
        assert.equal(pixels[0] >>> 16 & 255, 0)
        assert((pixels[(w * h + w) / 2] >>> 16 & 255) > 180)
      } else if (row.kind === 'tree') {
        const crown = pixels.subarray(0, w * h / 2)
        const solid = crown.reduce((n, p) => n + ((p >>> 24) > 127), 0)
        assert(solid > 0.7 * crown.length && solid < crown.length)
        assert(pixels.subarray(crown.length).every(p => p >>> 24 === 255))
      } else if (row.kind === 'water') {
        for (let x = 1; x < w; x++) assert((pixels[x] >>> 24) >= (pixels[x - 1] >>> 24))
        for (let y = 1; y < h; y++) assert.deepEqual(pixels.subarray(w * y, w * (y + 1)), pixels.subarray(0, w))
      }
    }
    offset += size
    w = Math.max(1, w >> 1)
    h = Math.max(1, h >> 1)
  }
  assert.equal(offset, file.length, row.path)
  assert.equal(alphaClass[chain], ref.alpha_all, row.name)
}

test('T528 decodes every mip, including the 588-wide binary cutout and zero-count single levels', () => {
  const hashes = {}
  let total = 0, i = 0
  for (const [path, file] of neroxisSurfaces(dds)) {
    const row = surfaces[i++], ref = layouts.get(path)
    assert.equal(row.path, path)
    checkHeader(file, ref)
    checkMips(file, row, ref)
    hashes[path] = sha256(file)
    total += file.length
  }
  assert.equal(total, 20654676)
  assert.equal(sha256(JSON.stringify(hashes)), '874e94e505bb2adc2c81f04d8ce1c4f868efd709291dc24eb3f6f7661ba774a9')
})

test('T528 repaints the odd mip chain identically with the independent encoder', () => {
  const row = surfaces.find(row => row.w === 588)
  assert.deepEqual(dds(row, draw(row)), encodeDDS(row, draw(row)))
})

test('T522 supplies scorch 004 and only the shared choice 03, preserving the fallback order', () => {
  const paths = ['/env/common/splats/scorch_004_albedo.dds', '/textures/ui/common/menus02/background-paint03_bmp.dds']
  const files = [...playerSurfaces(dds, Raster)]
  assert.deepEqual(files.map(([path]) => path), paths)
  assert.deepEqual(files, [...playerSurfaces(encodeDDS, IndependentRaster)])
  const short = '/menus02/background-paint03_bmp.dds'
  const probes = [short, '/textures/ui/uef' + short, '/textures/ui/common' + short]
  const installed = new Map(files)
  assert.deepEqual(probes.map(path => installed.has(path)), [false, false, true])

  const impact = { row: { w: 128, h: 128, levels: 8, format: 'DXT5' }, bytes: 22000 }
  const scene = { row: { w: 1024, h: 768, levels: 11, format: 'DXT5' }, bytes: 1048752 }
  const scorch = installed.get(paths[0]), menu = installed.get(paths[1])
  inspectDDS(scorch, impact, '13bc95d6628984b60d370ba7163a9e9ce5e7fc4c30d9952419077ca5f952d372',
    ({ pixels, w, h }, level) => {
      assert(pixels.some(p => (p >>> 24) > 0 && (p >>> 24) < 255))
      if (level === 0) {
        assert.equal(pixels[0] >>> 24, 0)
        assert((pixels[(w * h + w) / 2] >>> 24) > 160)
      }
    })
  const chain = inspectDDS(menu, scene, 'ec082c8be48b6bad8c6c35832516385fc11272d72606017a0fc122f52e38f414',
    ({ pixels }) => assert(pixels.every(p => p >>> 24 === 255)))
  assert.deepEqual(chain.slice(-4).map(({ w, h }) => [w, h]), [[8, 6], [4, 3], [2, 1], [1, 1]])
  challengeDDS(scorch, impact)
  challengeDDS(menu, scene)
})
