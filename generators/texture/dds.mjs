const rawBytes = { A8: 1, B8G8R8: 3, B8G8R8A8: 4 }
const blockBytes = { DXT1: 8, DXT3: 16, DXT5: 16 }
const half = n => Math.max(1, n >> 1)

function header({ w, h, levels, format }) {
  const raw = rawBytes[format], block = blockBytes[format]
  if (!raw && !block) throw new Error('Unsupported DDS pixel format ' + format)
  let size = 128
  for (let i = 0, x = w, y = h; i < levels; i++, x = half(x), y = half(y)) {
    size += raw ? x * y * raw : Math.ceil(x / 4) * Math.ceil(y / 4) * block
  }
  const file = Buffer.alloc(size)
  file.write('DDS ')
  const put = (i, value) => file.writeUInt32LE(value, i)
  put(4, 124)
  put(8, 0x1007 | (raw ? 8 : 0x80000) | (levels > 1 ? 0x20000 : 0))
  put(12, h)
  put(16, w)
  put(20, raw ? w * raw : Math.ceil(w / 4) * Math.ceil(h / 4) * block)
  put(28, levels)
  put(76, 32)
  if (block) {
    put(80, 4)
    file.write(format, 84)
  } else {
    put(80, raw === 4 ? 0x41 : raw === 3 ? 0x40 : 2)
    put(88, raw * 8)
    if (raw >= 3) {
      put(92, 0xff0000)
      put(96, 0xff00)
      put(100, 0xff)
    }
    put(104, raw === 4 ? 0xff000000 : raw === 1 ? 255 : 0)
  }
  put(108, levels > 1 ? 0x401008 : 0x1000)
  return file
}

const pack565 = c => ((c >>> 8) & 0xf800) | ((c >>> 5) & 0x7e0) | ((c >>> 3) & 31)

function writeColor(bytes, offset, block) {
  let lo = 1024, hi = -1, start = 0, end = 0
  for (let i = 0; i < 16; i++) {
    const c = block[i]
    const l = (c >> 16 & 255) + 2 * (c >> 8 & 255) + (c & 255)
    if (l < lo) { lo = l; start = c }
    if (l > hi) { hi = l; end = c }
  }
  if (pack565(start) < pack565(end)) {
    const temp = start
    start = end
    end = temp
  }
  bytes.writeUInt16LE(pack565(start), offset)
  bytes.writeUInt16LE(pack565(end), offset + 2)
  if (pack565(start) === pack565(end)) return
  const r = start >> 16 & 255, g = start >> 8 & 255, b = start & 255
  const dr = (end >> 16 & 255) - r, dg = (end >> 8 & 255) - g, db = (end & 255) - b
  const scale = 3 / (dr * dr + dg * dg + db * db)
  let bits = 0
  for (let i = 0; i < 16; i++) {
    const c = block[i]
    const t = (((c >> 16 & 255) - r) * dr + ((c >> 8 & 255) - g) * dg + ((c & 255) - b) * db) * scale
    bits |= (t < 0.5 ? 0 : t < 1.5 ? 2 : t < 2.5 ? 3 : 1) << (2 * i)
  }
  bytes.writeUInt32LE(bits >>> 0, offset + 4)
}

function writeAlpha(bytes, offset, block, explicit) {
  if (explicit) {
    for (let i = 0; i < 16; i += 2) {
      bytes[offset++] = (block[i] >>> 28) | (block[i + 1] >>> 24 & 240)
    }
    return
  }
  let lo = 255, hi = 0
  for (let i = 0; i < 16; i++) {
    const a = block[i] >>> 24
    lo = Math.min(lo, a)
    hi = Math.max(hi, a)
  }
  bytes[offset] = hi
  bytes[offset + 1] = lo
  if (lo === hi) return
  for (let j = 0; j < 2; j++) {
    let bits = 0
    for (let i = 0; i < 8; i++) {
      const t = Math.round((hi - (block[8 * j + i] >>> 24)) * 7 / (hi - lo))
      bits |= (t === 0 ? 0 : t === 7 ? 1 : t + 1) << (3 * i)
    }
    bytes.writeUIntLE(bits, offset + 2 + 3 * j, 3)
  }
}

function encodeBlocks(bytes, offset, format, pixels, w, h, scale) {
  const tile = new Uint32Array(16)
  const pitch = w / scale
  for (let y = 0; y < h; y += 4) {
    for (let x = 0; x < w; x += 4) {
      if (scale >= 4) {
        const color = pixels[Math.floor(y / scale) * pitch + Math.floor(x / scale)]
        const endpoint = pack565(color)
        if (format === 'DXT3') bytes.fill((color >>> 28) * 17, offset, offset + 8)
        if (format === 'DXT5') bytes[offset] = color >>> 24
        offset += blockBytes[format] - 8
        bytes.writeUInt16LE(endpoint, offset)
        bytes.writeUInt16LE(endpoint, offset + 2)
      } else {
        for (let j = 0; j < 4; j++) {
          const row = Math.floor(Math.min(y + j, h - 1) / scale) * pitch
          for (let i = 0; i < 4; i++) {
            tile[j * 4 + i] = pixels[row + Math.floor(Math.min(x + i, w - 1) / scale)]
          }
        }
        if (format !== 'DXT1') {
          writeAlpha(bytes, offset, tile, format === 'DXT3')
          offset += 8
        }
        writeColor(bytes, offset, tile)
      }
      offset += 8
    }
  }
  return offset
}

function writeRaw(bytes, offset, format, pixels) {
  for (const c of pixels) {
    if (format !== 'A8') {
      bytes[offset++] = c
      bytes[offset++] = c >>> 8
      bytes[offset++] = c >>> 16
    }
    if (format !== 'B8G8R8') bytes[offset++] = c >>> 24
  }
  return offset
}

function downsample(pixels, w, h) {
  const output = new Uint32Array(half(w) * half(h))
  const dx = w > 1 ? 1 : 0, dy = h > 1 ? w : 0
  for (let y = 0, i = 0; y < half(h); y++) {
    for (let x = 0; x < half(w); x++) {
      const p = 2 * (x + w * y)
      const a = pixels[p], b = pixels[p + dx], c = pixels[p + dy], d = pixels[p + dx + dy]
      const rb = (a & 0xff00ff) + (b & 0xff00ff) + (c & 0xff00ff) + (d & 0xff00ff) + 0x020002
      const ag = (a >>> 8 & 0xff00ff) + (b >>> 8 & 0xff00ff) + (c >>> 8 & 0xff00ff) + (d >>> 8 & 0xff00ff) + 0x020002
      output[i++] = ((rb >> 2) & 0xff00ff) | ((ag << 6) & 0xff00ff00)
    }
  }
  return output
}

export function dds(row, image) {
  let { w, h, format, levels } = row
  let { pixels } = image
  let scale = w / image.w
  if (scale !== h / image.h || ![1, 2, 4, 8, 16].includes(scale) || (scale > 1 && rawBytes[format])) {
    throw new Error('Unexpected DDS render scale for ' + row.path)
  }
  const bytes = header(row)
  let offset = 128
  for (let i = 0; i < levels; i++) {
    offset = rawBytes[format] ? writeRaw(bytes, offset, format, pixels)
      : encodeBlocks(bytes, offset, format, pixels, w, h, scale)
    if (scale > 1) scale /= 2
    else if (i + 1 < levels) pixels = downsample(pixels, w, h)
    w = half(w)
    h = half(h)
  }
  if (offset !== bytes.length) throw new Error('Wrong DDS size for ' + row.path)
  return bytes
}
