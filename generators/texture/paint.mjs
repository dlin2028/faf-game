import {clamp,rgba} from '../../spec/paint/art/colors.mjs'
import {draw} from '../../spec/paint/art/illustrations.mjs'

export const paint = row => draw(row,Raster)

const ceil = x => Math.ceil(x - 0.5)
export class Raster {
  constructor(w, h, scale = 1) {
    this.w = w
    this.h = h
    this.scale = scale
    this.pixels = new Uint32Array(w * h * scale * scale)
  }

  shade(sample) {
    const s = this.scale
    for (let y = 0, k = 0; y < this.h * s; y++) {
      for (let x = 0; x < this.w * s; x++) {
        this.pixels[k++] = sample((x + 0.5) / s, (y + 0.5) / s)
      }
    }
  }

  box(x, y, w, h, color) {
    const s = this.scale, stride = this.w * s
    const start = clamp(ceil(x * s), stride)
    const end = clamp(ceil((x + w) * s), stride)
    const bottom = Math.min(this.h * s, ceil((y + h) * s))
    for (let row = Math.max(0, ceil(y * s)); row < bottom; row++) {
      this.pixels.fill(color, row * stride + start, row * stride + end)
    }
  }

  polygon(color, ...points) {
    const s = this.scale, stride = this.w * s
    let top = this.h * s, bottom = 0
    for (let i = 1; i < points.length; i += 2) {
      top = Math.min(top, ceil(points[i] * s))
      bottom = Math.max(bottom, ceil(points[i] * s))
    }
    const cuts = []
    for (let y = Math.max(0, top); y < Math.min(this.h * s, bottom); y++) {
      cuts.length = 0
      const v = (y + 0.5) / s
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const a = points[i + 1], b = points[j + 1]
        if ((a > v) === (b > v)) continue
        const x = points[i] + (points[j] - points[i]) * (v - a) / (b - a)
        cuts.push(clamp(ceil(x * s), stride))
      }
      cuts.sort((a, b) => a - b)
      for (let i = 0; i < cuts.length; i += 2) {
        this.pixels.fill(color, y * stride + cuts[i], y * stride + cuts[i + 1])
      }
    }
  }

  disk(cx, cy, radius, color, inner = 0) {
    const s = this.scale, stride = this.w * s
    for (let j = Math.max(0, ceil((cy - radius) * s)); j < Math.min(this.h * s, ceil((cy + radius) * s)); j++) {
      const dy = (j + 0.5) / s - cy
      const r = Math.sqrt(radius * radius - dy * dy)
      const hole = Math.sqrt(Math.max(0, inner * inner - dy * dy))
      const start = j * stride
      const pos = x => start + clamp(ceil(x * s), stride)
      if (inner === 0) this.pixels.fill(color, pos(cx - r), pos(cx + r))
      else {
        this.pixels.fill(color, pos(cx - r), pos(cx - hole))
        this.pixels.fill(color, pos(cx + hole), pos(cx + r))
      }
    }
  }

  stroke(color, width, ...points) {
    const r = width / 2
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i], y = points[i + 1]
      this.disk(x, y, r, color)
      if (i === 0) continue
      const a = points[i - 2], b = points[i - 1]
      const ratio = r / (Math.hypot(y - b, x - a) || 1)
      const dx = (y - b) * ratio, dy = (a - x) * ratio
      this.polygon(color, a + dx, b + dy, x + dx, y + dy, x - dx, y - dy, a - dx, b - dy)
    }
  }

  resolve() {
    const s = this.scale
    if (s === 1) return this
    const output = new Raster(this.w, this.h)
    for (let y = 0, k = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        let a = 0, r = 0, g = 0, b = 0
        for (let j = 0; j < s; j++) {
          const row = ((s * y + j) * this.w + x) * s
          for (let i = 0; i < s; i++) {
            const c = this.pixels[row + i], weight = c >>> 24
            a += weight
            r += (c >> 16 & 255) * weight
            g += (c >> 8 & 255) * weight
            b += (c & 255) * weight
          }
        }
        output.pixels[k++] = a ? rgba(r / a, g / a, b / a, a / (s * s)) : 0
      }
    }
    return output
  }
}
