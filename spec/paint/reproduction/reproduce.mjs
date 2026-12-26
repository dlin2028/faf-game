import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

function bound(value, scale, end) {
  return Math.max(0, Math.min(end, Math.ceil(value * scale - 0.5)))
}

function byte(value) {
  return Math.trunc(Math.max(0, Math.min(255, value)))
}

export class Raster {
  constructor(w, h, scale = 1) {
    if (![w, h, scale].every(n => Number.isSafeInteger(n) && n > 0)) {
      throw new RangeError(`Invalid surface ${w}x${h} at ${scale}x`)
    }
    this.w = w
    this.h = h
    this.scale = scale
    this.stride = w * scale
    this.rows = h * scale
    this.pixels = new Uint32Array(this.stride * this.rows)
  }

  shade(sample) {
    const { scale, stride, rows, pixels } = this
    let at = 0
    for (let j = 0; j < rows; j++) {
      const y = (j + 0.5) / scale
      for (let i = 0; i < stride; i++) pixels[at++] = sample((i + 0.5) / scale, y)
    }
  }

  box(x, y, width, height, color) {
    const { scale, stride, rows, pixels } = this
    const left = bound(x, scale, stride), right = bound(x + width, scale, stride)
    const top = bound(y, scale, rows), bottom = bound(y + height, scale, rows)
    for (let j = top; j < bottom; j++) {
      pixels.fill(color, j * stride + left, j * stride + right)
    }
  }

  polygon(color, ...points) {
    const { scale, stride, rows, pixels } = this
    let top = rows, bottom = 0
    for (let i = 1; i < points.length; i += 2) {
      const row = bound(points[i], scale, rows)
      top = Math.min(top, row)
      bottom = Math.max(bottom, row)
    }
    const crossings = []
    for (let j = top; j < bottom; j++) {
      const v = (j + 0.5) / scale
      crossings.length = 0
      let previous = points.length - 2
      for (let i = 0; i < points.length; i += 2) {
        const x = points[i], a = points[i + 1]
        const p = points[previous], b = points[previous + 1]
        previous = i
        if ((a > v) === (b > v)) continue
        crossings.push(bound(x + (p - x) * (v - a) / (b - a), scale, stride))
      }
      crossings.sort((a, b) => a - b)
      const start = j * stride
      for (let i = 1; i < crossings.length; i += 2) {
        pixels.fill(color, start + crossings[i - 1], start + crossings[i])
      }
    }
  }

  disk(cx, cy, outer, color, inner = 0) {
    const { scale, stride, rows, pixels } = this
    const top = bound(cy - outer, scale, rows), bottom = bound(cy + outer, scale, rows)
    for (let j = top; j < bottom; j++) {
      const d = (j + 0.5) / scale - cy
      const e = Math.sqrt(outer * outer - d * d)
      const left = bound(cx - e, scale, stride), right = bound(cx + e, scale, stride)
      if (!(left < right)) continue
      const start = j * stride
      if (inner === 0) {
        pixels.fill(color, start + left, start + right)
      } else {
        const u = Math.sqrt(Math.max(0, inner * inner - d * d))
        pixels.fill(color, start + left, start + bound(cx - u, scale, stride))
        pixels.fill(color, start + bound(cx + u, scale, stride), start + right)
      }
    }
  }

  stroke(color, width, ...points) {
    const r = width / 2
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i], y = points[i + 1]
      this.disk(x, y, r, color)
      if (!i) continue
      const a = points[i - 2], b = points[i - 1]
      const f = r / (Math.hypot(y - b, x - a) || 1)
      const dx = (y - b) * f, dy = (a - x) * f
      this.polygon(color, a + dx, b + dy, x + dx, y + dy, x - dx, y - dy, a - dx, b - dy)
    }
  }

  resolve() {
    const { w, h, scale, stride, pixels } = this
    if (scale === 1) return this
    const out = new Raster(w, h)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0, r = 0, g = 0, b = 0
        for (let j = 0; j < scale; j++) {
          const start = (y * scale + j) * stride + x * scale
          for (let i = 0; i < scale; i++) {
            const c = pixels[start + i], a = c >>> 24
            sum += a
            r += (c >>> 16 & 255) * a
            g += (c >>> 8 & 255) * a
            b += (c & 255) * a
          }
        }
        if (sum) {
          out.pixels[y * w + x] = byte(sum / (scale * scale)) << 24 |
            byte(r / sum) << 16 | byte(g / sum) << 8 | byte(b / sum)
        }
      }
    }
    return out
  }
}

const layouts = {
  A8:       { bytes: 1, flags: 2,    count: 1 },
  B8G8R8:   { bytes: 3, flags: 0x40, count: 1 },
  B8G8R8A8: { bytes: 4, flags: 0x41, count: 232 },
  DXT1:     { bytes: 8, flags: 4,    count: 393 },
  DXT3:     { bytes: 16, flags: 4,   count: 322 },
  DXT5:     { bytes: 16, flags: 4,   count: 2586 }
}

function checkLayout({ w, h, levels, format }) {
  if (!Object.hasOwn(layouts, format) ||
      ![w, h, levels].every(n => Number.isSafeInteger(n) && n > 0 && n <= 0xffffffff) ||
      levels > 1 + Math.floor(Math.log2(Math.max(w, h)))) {
    throw new RangeError(`Invalid layout ${w}x${h}, ${levels} levels, ${format}`)
  }
}

function levelSize(w, h, layout) {
  return layout.flags === 4
    ? Math.ceil(w / 4) * Math.ceil(h / 4) * layout.bytes
    : w * h * layout.bytes
}

function half(n) {
  return Math.max(1, Math.floor(n / 2))
}

function makeFile({ w, h, levels, format }) {
  const layout = layouts[format]
  const blocked = layout.flags === 4
  let size = 128, width = w, height = h
  for (let i = 0; i < levels; i++) {
    size += levelSize(width, height, layout)
    width = half(width)
    height = half(height)
  }
  const out = Buffer.alloc(size)
  out.write('DDS ', 0, 'ascii')
  out.writeUInt32LE(124, 4)
  out.writeUInt32LE(0x1007 | (blocked ? 0x80000 : 8) | (levels > 1 ? 0x20000 : 0), 8)
  out.writeUInt32LE(h, 12)
  out.writeUInt32LE(w, 16)
  out.writeUInt32LE(blocked ? levelSize(w, h, layout) : w * layout.bytes, 20)
  out.writeUInt32LE(levels, 28)
  out.writeUInt32LE(32, 76)
  out.writeUInt32LE(layout.flags, 80)
  if (blocked) {
    out.write(format, 84, 'ascii')
  } else {
    out.writeUInt32LE(layout.bytes * 8, 88)
    if (format !== 'A8') {
      out.writeUInt32LE(0xff0000, 92)
      out.writeUInt32LE(0xff00, 96)
      out.writeUInt32LE(0xff, 100)
    }
    if (format === 'A8') out.writeUInt32LE(255, 104)
    if (format === 'B8G8R8A8') out.writeUInt32LE(0xff000000, 104)
  }
  out.writeUInt32LE(levels > 1 ? 0x401008 : 0x1000, 108)
  return out
}

function nextLevel({ w, h, pixels }) {
  const out = new Raster(half(w), half(h))
  let pos = 0
  for (let y = 0; y < out.h; y++) {
    for (let x = 0; x < out.w; x++) {
      const i = 2 * (y * w + x)
      const k = h === 1 ? i : i + w
      const step = w === 1 ? 0 : 1
      const a = pixels[i], b = pixels[i + step], c = pixels[k], d = pixels[k + step]
      let pixel = 0
      for (let shift = 0; shift <= 24; shift += 8) {
        const total = (a >>> shift & 255) + (b >>> shift & 255) +
          (c >>> shift & 255) + (d >>> shift & 255)
        pixel |= ((total + 2) >> 2) << shift
      }
      out.pixels[pos++] = pixel
    }
  }
  return out
}

function writeRaw(out, pos, pixels, format) {
  for (const c of pixels) {
    if (format !== 'A8') {
      out[pos++] = c
      out[pos++] = c >>> 8
      out[pos++] = c >>> 16
    }
    if (format !== 'B8G8R8') out[pos++] = c >>> 24
  }
  return pos
}

function rgb565(c) {
  return (c >>> 8 & 0xf800) | (c >>> 5 & 0x7e0) | (c >>> 3 & 31)
}

function writeColors(out, pos, block) {
  let low = Infinity, high = -1, p, q
  for (let i = 0; i < 16; i++) {
    const c = block[i]
    const light = (c >>> 16 & 255) + 2 * (c >>> 8 & 255) + (c & 255)
    if (light < low) {
      low = light
      p = c
    }
    if (light > high) {
      high = light
      q = c
    }
  }
  if (rgb565(p) < rgb565(q)) [p, q] = [q, p]
  out.writeUInt16LE(rgb565(p), pos)
  out.writeUInt16LE(rgb565(q), pos + 2)
  if (rgb565(p) === rgb565(q)) return
  const r = p >>> 16 & 255, g = p >>> 8 & 255, b = p & 255
  const dr = (q >>> 16 & 255) - r, dg = (q >>> 8 & 255) - g, db = (q & 255) - b
  const factor = 3 / (dr * dr + dg * dg + db * db)
  let selectors = 0
  for (let i = 0; i < 16; i++) {
    const c = block[i]
    const t = (((c >>> 16 & 255) - r) * dr + ((c >>> 8 & 255) - g) * dg +
      ((c & 255) - b) * db) * factor
    const selector = t < 0.5 ? 0 : t < 1.5 ? 2 : t < 2.5 ? 3 : 1
    selectors |= selector << (2 * i)
  }
  out.writeUInt32LE(selectors >>> 0, pos + 4)
}

function writeDxt5Alpha(out, pos, block) {
  let high = 0, low = 255
  for (let i = 0; i < 16; i++) {
    const a = block[i] >>> 24
    high = Math.max(high, a)
    low = Math.min(low, a)
  }
  out[pos] = high
  out[pos + 1] = low
  if (high === low) return
  for (let group = 0; group < 2; group++) {
    let selectors = 0
    for (let i = 0; i < 8; i++) {
      const a = block[8 * group + i] >>> 24
      const q = Math.floor((high - a) * 7 / (high - low) + 0.5)
      const selector = q === 0 ? 0 : q === 7 ? 1 : q + 1
      selectors |= selector << (3 * i)
    }
    out.writeUIntLE(selectors, pos + 2 + group * 3, 3)
  }
}

function writeBlocks(out, pos, image, k, format) {
  const { w, h, pixels } = image
  const bytes = layouts[format].bytes
  const block = new Uint32Array(16)
  for (let y = 0; y < h * k; y += 4) {
    for (let x = 0; x < w * k; x += 4) {
      const colors = pos + bytes - 8
      if (k >= 4) {
        const c = pixels[Math.floor(y / k) * w + Math.floor(x / k)]
        if (format === 'DXT3') out.fill((c >>> 28) * 17, pos, colors)
        if (format === 'DXT5') out[pos] = c >>> 24
        out.writeUInt16LE(rgb565(c), colors)
        out.writeUInt16LE(rgb565(c), colors + 2)
      } else {
        for (let j = 0; j < 4; j++) {
          const row = Math.floor(Math.min(y + j, h * k - 1) / k) * w
          for (let i = 0; i < 4; i++) {
            const column = Math.floor(Math.min(x + i, w * k - 1) / k)
            block[j * 4 + i] = pixels[row + column]
          }
        }
        if (format === 'DXT3') {
          for (let i = 0; i < 8; i++) {
            out[pos + i] = (block[2 * i] >>> 28) | (block[2 * i + 1] >>> 28) << 4
          }
        }
        if (format === 'DXT5') writeDxt5Alpha(out, pos, block)
        writeColors(out, colors, block)
      }
      pos += bytes
    }
  }
  return pos
}

export function encodeDDS(row, image) {
  checkLayout(row)
  const { w, h, levels, format } = row
  const blocked = layouts[format].flags === 4
  let k = w / image.w
  if (k !== h / image.h || ![1, 2, 4, 8, 16].includes(k) || (!blocked && k !== 1) ||
      image.pixels.length !== image.w * image.h) {
    throw new RangeError('Invalid source dimensions or unresolved surface')
  }
  const out = makeFile(row)
  let pos = 128
  for (let level = 0; level < levels; level++) {
    pos = blocked ? writeBlocks(out, pos, image, k, format) : writeRaw(out, pos, image.pixels, format)
    if (level + 1 === levels) break
    if (k > 1) k /= 2
    else image = nextLevel(image)
  }
  if (pos !== out.length) throw new Error('DDS length mismatch')
  return out
}

function parseRow(line, previous, number) {
  const cells = line.split('\t')
  const [path, role, w, h, levels, format, source] = cells
  const safe = /^\/[a-z0-9_./ -]+\.dds$/.test(path) &&
    path.slice(1).split('/').every(part => part && part.trim() === part && !part.endsWith('.'))
  if (cells.length !== 7 || !safe || path <= previous ||
      !['load', 'stat'].includes(role) || ![w, h, levels].every(n => /^[1-9][0-9]*$/.test(n)) ||
      !/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.tsv$/.test(source)) {
    throw new Error(`Invalid or unordered inventory line ${number}`)
  }
  const name = path.slice(path.lastIndexOf('/') + 1, -4)
  if (!name) throw new Error(`Missing image name at line ${number}`)
  const row = { path, name, role, w: Number(w), h: Number(h), levels: Number(levels), format, source }
  checkLayout(row)
  return row
}

export function parseInventory(text) {
  const lines = text.replaceAll('\r\n', '\n').replace(/\n$/, '').split('\n')
  if (lines[0] !== 'path\trole\tw\th\tlevels\tformat\tsource' || lines.length !== 3536) {
    throw new Error('Expected inventory header and 3535 rows')
  }
  const rows = []
  for (let i = 1; i < lines.length; i++) {
    rows.push(parseRow(lines[i], rows.at(-1)?.path ?? '', i + 1))
  }
  const count = predicate => rows.filter(predicate).length
  if (count(r => r.path.startsWith('/textures/ui/')) !== 1550 ||
      count(r => r.role === 'load') !== 1680 || count(r => r.levels > 1) !== 1787 ||
      Object.entries(layouts).some(([format, layout]) => count(r => r.format === format) !== layout.count)) {
    throw new Error('Inventory totals differ from the brief')
  }
  return rows
}

export const defaultBrief = fileURLToPath(new URL('../', import.meta.url))

export async function renderManifest(brief = defaultBrief) {
  const rows = parseInventory(readFileSync(resolve(brief, 'images.tsv'), 'utf8'))
  const { draw } = await import(pathToFileURL(resolve(brief, 'art', 'illustrations.mjs')))
  const lines = ['path\tbytes\tsha256']
  for (const row of rows) {
    try {
      const file = encodeDDS(row, draw(row, Raster))
      const hash = createHash('sha256').update(file).digest('hex')
      lines.push(`${row.path}\t${file.length}\t${hash}`)
    } catch (cause) {
      throw new Error(`Failed to render ${row.path}`, { cause })
    }
  }
  return lines.join('\n') + '\n'
}

if (import.meta.main) {
  const [brief, output] = process.argv.slice(2)
  const manifest = await renderManifest(brief)
  if (output) writeFileSync(output, manifest, { flag: 'wx' })
  else process.stdout.write(manifest)
}
