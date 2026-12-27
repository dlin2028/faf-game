import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

export const sha256 = data => createHash('sha256').update(data).digest('hex')

const frostOffsets = [128,786560,983168,1032320,1044608,1047680,1048448,1048640,1048704,1048720,1048736]
const frostTail = [[8,6],[4,3],[2,1],[1,1]]

function expand565(word) {
  const r = word >>> 11, g = word >>> 5 & 63, b = word & 31
  return ((r << 3 | r >>> 2) << 16) | ((g << 2 | g >>> 4) << 8) | (b << 3 | b >>> 2)
}

function blend(a, b, n, d) {
  let rgb = 0
  for (let shift = 0; shift <= 16; shift += 8) {
    const x = a >>> shift & 255, y = b >>> shift & 255
    rgb |= Math.floor(((d - n) * x + n * y) / d) << shift
  }
  return rgb
}

// The two 24-bit reads avoid shifting a 48-bit field with a 32-bit operator.
export function decodeLevel(file, start, format, w, h) {
  const pixels = new Uint32Array(w * h)
  const palette = new Uint32Array(4)
  const alpha = new Uint8Array(8)
  const stride = format === 'DXT1' ? 8 : 16
  let pos = start
  for (let top = 0; top < h; top += 4) {
    for (let left = 0; left < w; left += 4, pos += stride) {
      const rgb = pos + stride - 8
      const p = file.readUInt16LE(rgb), q = file.readUInt16LE(rgb + 2)
      const three = format === 'DXT1' && p <= q
      palette[0] = expand565(p)
      palette[1] = expand565(q)
      palette[2] = blend(palette[0], palette[1], 1, three ? 2 : 3)
      palette[3] = three ? 0 : blend(palette[0], palette[1], 2, 3)
      const selectors = file.readUInt32LE(rgb + 4)
      if (format === 'DXT5') {
        const a = file[pos], b = file[pos + 1]
        alpha.set([a, b, 0, 0, 0, 0, 0, 255])
        const d = a > b ? 7 : 5
        for (let i = 1; i < d; i++) alpha[i + 1] = ((d - i) * a + i * b) / d
      }
      for (let i = 0; i < 16; i++) {
        const x = left + (i & 3), y = top + (i >> 2)
        if (x >= w || y >= h) continue
        const index = selectors >>> (2 * i) & 3
        let a = three && index === 3 ? 0 : 255
        if (format === 'DXT3') {
          a = (file[pos + (i >> 1)] >>> ((i & 1) * 4) & 15) * 17
        } else if (format === 'DXT5') {
          const bits = file.readUIntLE(pos + 2 + 3 * (i >> 3), 3)
          a = alpha[bits >>> (3 * (i & 7)) & 7]
        }
        pixels[y * w + x] = a << 24 | palette[index]
      }
    }
  }
  return { w, h, pixels, end: pos }
}

export function inspectDDS(file, { row, bytes }, expectedHash, probe) {
  const { levels, format } = row
  const frost = row.name === 'background-paint02_bmp'
  const size = (w, h) => Math.ceil(w / 4) * Math.ceil(h / 4) * (format === 'DXT1' ? 8 : 16)
  const fields = new Map([
    [0, 0x20534444], [4, 124], [8, levels > 1 ? 0xa1007 : 0x81007],
    [12, row.h], [16, row.w], [20, size(row.w, row.h)], [28, levels],
    [76, 32], [80, 4], [84, Buffer.from(format, 'ascii').readUInt32LE()],
    [108, levels > 1 ? 0x401008 : 0x1000],
  ])
  assert(file.length >= 128, 'short DDS header')
  for (let i = 0; i < 128; i += 4) {
    assert.equal(file.readUInt32LE(i), fields.get(i) ?? 0, 'header at ' + i)
  }
  const chain = []
  let offset = 128, w = row.w, h = row.h
  for (let level = 0; level < levels; level++) {
    if (frost) {
      assert.equal(offset, frostOffsets[level])
      if (level >= 7) assert.deepEqual([w, h], frostTail[level - 7])
    }
    const length = size(w, h)
    assert(offset + length <= file.length, 'missing block in mip ' + level)
    const image = decodeLevel(file, offset, format, w, h)
    assert.equal(image.end, offset + length)
    if (frost) {
      const bad = image.pixels.findIndex(c => c >>> 24 !== 255)
      assert.equal(bad, -1, 'Frostline alpha at mip ' + level + ', pixel ' + bad)
      if (level === 3) {
        assert.deepEqual([w, h], [128, 96])
        const moon = image.pixels[20 * w + 20]
        assert((moon >>> 16 & 255) + 2 * (moon >>> 8 & 255) + (moon & 255) > 4 * 145, 'Frostline mip moon')
      }
    }
    if (probe) probe(image, level)
    chain.push({ level, w, h, offset, length })
    offset = image.end
    w = Math.max(1, w >> 1)
    h = Math.max(1, h >> 1)
  }
  assert.equal(file.length, offset, 'trailing DDS bytes')
  assert.equal(file.length, bytes, 'design length')
  assert.equal(sha256(file), expectedHash, 'whole DDS SHA-256')
  return chain
}

export function challengeDDS(file, entry) {
  const digest = sha256(file)
  const broken = Buffer.from(file)
  broken[136] ^= 1
  assert.throws(() => inspectDDS(broken, entry, digest), /SHA-256/)
  const block = entry.row.format === 'DXT1' ? 8 : 16
  const length = entry.row.levels === 1 ? 128 : file.length - block
  assert.throws(() => inspectDDS(file.subarray(0, length), entry, digest), /missing block/)
  assert.throws(() => inspectDDS(Buffer.concat([file, Buffer.alloc(1)]), entry, digest), /trailing DDS/)
  if (entry.row.name === 'background-paint04_bmp') {
    const extended = Buffer.concat([file, Buffer.alloc(512 * 384)])
    extended.writeUInt32LE(0xa1007, 8)
    extended.writeUInt32LE(2, 28)
    extended.writeUInt32LE(0x401008, 108)
    assert.throws(() => inspectDDS(extended, entry, digest), /header at 8/)
  }
}
