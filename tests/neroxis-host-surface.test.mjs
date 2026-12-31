import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dds } from '../generators/texture/dds.mjs'
import { Raster } from '../generators/texture/paint.mjs'
import { decodeLevel, sha256 } from '../spec/paint/d11/check/d11-dds.mjs'
import { hostSurfaces } from '../spec/paint/neroxis/host.mjs'
import { encodeDDS, Raster as IndependentRaster } from '../spec/paint/reproduction/reproduce.mjs'

const short = '/menus02/background-paint01_bmp.dds'
const shared = '/textures/ui/common' + short
const files = [...hostSurfaces(dds, Raster)]

test('T535 supplies only the shared automatic lobby choice 01', () => {
  assert.deepEqual(files.map(([path]) => path), [shared])
  const installed = new Map(files)
  assert(!installed.has(short))
  assert(!installed.has('/textures/ui/uef' + short))
  assert.deepEqual(files, [...hostSurfaces(encodeDDS, IndependentRaster)])
})

function verify(file) {
  const header = [
    0x20534444, 124, 0x81007, 768, 1024, 786432, 0, 0, ...Array(11).fill(0),
    32, 4, Buffer.from('DXT5').readUInt32LE(), 0, 0, 0, 0, 0, 0x1000, 0, 0, 0, 0
  ]
  assert.equal(file.length, 786560, 'single stored level')
  assert.deepEqual(header.map((_, i) => file.readUInt32LE(i * 4)), header, 'DDS header')
  assert.equal(sha256(file), 'b1628922dec74bdabf8dcaa4a4f9be25c7bcea8504d516225d9fe4dbf31fd776', 'DDS digest')
}

test('T535 stores one base level with the raw mip count cleared', () => {
  const file = files[0][1]
  verify(file)
  const changed = Buffer.from(file)
  changed.writeUInt32LE(1, 28)
  assert.throws(() => verify(changed), /DDS header/)
  changed.writeUInt32LE(0, 28)
  changed[136] ^= 1
  assert.throws(() => verify(changed), /DDS digest/)
  assert.throws(() => verify(file.subarray(0, -16)), /single stored level/)
  assert.throws(() => verify(Buffer.concat([file, Buffer.alloc(16)])), /single stored level/)
})

test('Cloud Steps keeps the lobby center quiet and the sky and mast lit', () => {
  const file = files[0][1]
  const { pixels, w, end } = decodeLevel(file, 128, 'DXT5', 1024, 768)
  assert.equal(end, file.length)
  assert(pixels.every(p => p >>> 24 === 255))
  const luma = (x, y) => {
    const p = pixels[y * w + x]
    return ((p >>> 16 & 255) + 2 * (p >>> 8 & 255) + (p & 255)) / 4
  }
  let brightest = 0
  for (let y = 178; y < 590; y++) for (let x = 322; x < 702; x++) {
    brightest = Math.max(brightest, luma(x, y))
  }
  assert(brightest < 100)
  assert(luma(180, 80) > 160 && luma(147, 212) < 100, 'planet')
  assert(luma(885, 174) > 140 && luma(886, 255) < 60, 'beacon and tower')
})
