import { alpha, clamp, mix, randomSequence, rgba, tau } from '../art/colors.mjs'
import { normal } from '../art/materials.mjs'

const ease = t => t * t * (3 - 2 * t)
const smooth = t => ease(clamp(t))
const ridge = x => 1 - Math.abs(x)

// Repeat the lattice itself, including when a warped coordinate crosses a seam.
function field(random, w, h = w) {
  const grid = Float32Array.from({ length: w * h }, () => 2 * random() - 1)
  return (u, v) => {
    const x = (u - Math.floor(u)) * w, y = (v - Math.floor(v)) * h
    const i = Math.floor(x), j = Math.floor(y)
    const east = (i + 1) % w, south = (j + 1) % h * w, north = j * w
    const t = ease(x - i), s = ease(y - j)
    return (1 - s) * ((1 - t) * grid[north + i] + t * grid[north + east]) +
      s * ((1 - t) * grid[south + i] + t * grid[south + east])
  }
}

// Gap between the nearest two mineral grains. Narrow gaps give hairline cracks.
function plates(random, n) {
  const points = Float32Array.from({ length: 2 * n * n }, () => 0.18 + 0.64 * random())
  return (u, v) => {
    const x = u * n, y = v * n
    const i = Math.floor(x), j = Math.floor(y)
    let first = Infinity, second = Infinity
    for (let b = j - 1; b <= j + 1; b++) {
      const row = (b + n) % n * n
      for (let a = i - 1; a <= i + 1; a++) {
        const k = 2 * (row + (a + n) % n)
        const d = (a + points[k] - x) ** 2 + (b + points[k + 1] - y) ** 2
        if (d < first) {
          second = first
          first = d
        } else if (d < second) second = d
      }
    }
    return Math.sqrt(second) - Math.sqrt(first)
  }
}

function relief(random, name) {
  const drift = field(random, 4), fold = field(random, 9), chip = field(random, 37)
  const grit = field(random, 103), dust = field(random, 241)
  const cracked = name.includes('cracked'), rock = name.includes('rock')
  const crater = name.startsWith('crater'), erosion = name.startsWith('erosion')
  const vents = name.startsWith('gt_'), mud = name.includes('redmud')
  const gap = cracked || rock ? plates(random, cracked ? 10 : 6) : null
  const azimuth = random() * tau, c = Math.cos(azimuth), s = Math.sin(azimuth)
  const flute = field(random, 7, 29)
  return (u, v) => {
    const a = drift(u, v), b = fold(u, v), d = chip(u, v)
    const x = u + 0.043 * a + 0.008 * b + 0.003 * d
    const y = v + 0.036 * b - 0.013 * a + 0.002 * d
    const fine = 0.058 * grit(u, v) + 0.026 * dust(u, v)
    if (crater) {
      const r = Math.sqrt((u - 0.5) ** 2 + 1.21 * (v - 0.5) ** 2) + 0.022 * a + 0.013 * b + 0.004 * d
      const rim = Math.exp(-(((r - 0.261) * 36) ** 2))
      const bowl = smooth((0.25 - r) * 8)
      return rim * (0.92 + 0.19 * d) - bowl * 0.54 + 0.12 * b + 0.08 * d + fine
    }
    if (erosion) {
      const channel = flute(c * x - s * y, s * x + c * y)
      return 0.32 * a + 0.13 * b + 0.11 * d - 0.49 * ridge(channel) ** 3 + 0.7 * fine
    }
    if (vents) return 0.34 * ridge(d) + 0.27 * ridge(flute(x, y)) + 0.25 * b + 1.9 * fine
    if (cracked) {
      const distance = gap(x, y)
      return 0.23 * a + 0.19 * b + 0.09 * d + fine + 0.17 * distance - 0.58 * smooth(1 - distance * 13)
    }
    if (rock) {
      const ledge = smooth(gap(x, y) * 4)
      const strata = Math.sin(tau * (5 * x + 11 * y + 0.11 * d))
      return 0.31 * a + 0.22 * b + 0.14 * d + 0.09 * strata + 0.37 * (ledge - 0.6) + 1.4 * fine
    }
    if (mud) return 0.27 * a + 0.18 * b + 0.21 * flute(x, y) + 0.09 * d + fine
    const ripple = Math.sin(tau * (3 * u + 13 * v + 0.62 * a + 0.14 * b))
    return 0.21 * a + 0.1 * b + 0.13 * ripple + 0.055 * d + 0.78 * fine
  }
}

const pigments = {
  rb_cracked_albedo: [0xff53332f, 0xffca9162],
  rb_redmud_albedo: [0xff6a3830, 0xffbf7050],
  rb_rock02_albedo: [0xff43363a, 0xffa47158],
  rb_sandwet: [0xff65423c, 0xffb57953],
  rb_sandwet_albedo: [0xff765146, 0xffe2b178]
}

export function ground({ w, name, kind }) {
  const random = randomSequence(name.replace(/_(albedo|normal)$/, ''))
  const height = relief(random, name)
  const pixels = new Uint32Array(w * w)
  const palette = pigments[name]
  const heights = palette ? null : new Float32Array(w * w)
  for (let y = 0, i = 0; y < w; y++) {
    for (let x = 0; x < w; x++, i++) {
      const level = height((x + 0.5) / w, (y + 0.5) / w)
      if (palette) pixels[i] = alpha(mix(...palette, 0.5 + 0.84 * level + 0.105 * (random() - 0.5)), 255)
      else heights[i] = level
    }
  }
  if (palette) return pixels

  const decal = kind === 'decal'
  const slope = w * (decal ? 0.009 : 0.0045)
  for (let y = 0, i = 0; y < w; y++) {
    const north = ((y + w - 1) % w) * w, south = ((y + 1) % w) * w
    for (let x = 0; x < w; x++, i++) {
      const dx = slope * (heights[y * w + (x + w - 1) % w] - heights[y * w + (x + 1) % w])
      const dz = slope * (heights[north + x] - heights[south + x])
      if (decal) {
        const radius = ((x + 0.5) / w - 0.5) ** 2 + ((y + 0.5) / w - 0.5) ** 2
        const mask = smooth((0.226 - radius) * 8)
        // Leave room for BC3 to quantize X and Z independently within the unit disk.
        const f = 80 * mask / Math.sqrt(1 + dx * dx + dz * dz)
        pixels[i] = rgba(219 * mask, 128 + dz * f, 255, 128 + dx * f)
      } else pixels[i] = normal(dx, dz, 255)
    }
  }
  return pixels
}

export function water({ w, h, kind, name }) {
  const pixels = new Uint32Array(w * h)
  if (kind === 'water') {
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1)
      const color = u < 0.27 ? mix(0xffb4c2a0, 0xff468c88, u / 0.27)
        : mix(0xff468c88, 0xff132f49, (u - 0.27) / 0.73)
      pixels[x] = alpha(color, Math.round(255 * smooth(u)))
    }
    for (let y = 1; y < h; y++) pixels.copyWithin(w * y, 0, w)
    return pixels
  }
  const random = randomSequence(name)
  const swell = field(random, 6), ripple = field(random, 17)
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      const u = (x + 0.5) / w, v = (y + 0.5) / h
      const a = tau * (3 * u + 5 * v + 0.38 * swell(u, v))
      const b = tau * (9 * u - 4 * v + 0.13 * ripple(u, v))
      const crest = smooth(2.2 * (Math.sin(a) + 0.53 * Math.sin(b) - 0.84))
      pixels[i] = normal(0.2 * Math.cos(a) + 0.24 * Math.cos(b),
        0.34 * Math.cos(a) - 0.11 * Math.cos(b), name === 'waves000' ? 0 : 255 * crest)
    }
  }
  return pixels
}

export function sky({ w, h, name }) {
  const random = randomSequence(name)
  const haze = field(random, 4), cloud = field(random, 18), speck = field(random, 69)
  const pixels = new Uint32Array(w * h)
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      const u = (x + 0.5) / w, v = (y + 0.5) / h
      const light = 0.4 + 0.28 * haze(u, v) + 0.11 * cloud(u, v) + 0.05 * speck(u, v)
      const band = ridge(Math.sin(tau * (v + u + light * 0.18))) ** 3
      const star = 129 * smooth((random() - 0.99925) / 0.00075)
      pixels[i] = rgba(7 + 19 * light + 14 * band + star, 11 + 26 * light + 4 * band + star,
        24 + 33 * light + 5 * band + star)
    }
  }
  return pixels
}
