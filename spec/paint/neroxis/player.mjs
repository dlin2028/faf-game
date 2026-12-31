import { scorch } from '../art/blast.mjs'
import { alpha, clamp, mix, randomSequence } from '../art/colors.mjs'
import { noise } from '../art/materials.mjs'

function evening(c, random) {
  const wash = noise(random)
  c.shade((x, y) => {
    const u = x / c.w, v = y / c.h
    const n = wash(u, v) - 0.5
    if (y >= 456) {
      const t = (y - 456) / 312
      const center = 541 + 237 * t * Math.sin(8 * t + 0.28) - 116 * t * t
      const width = 7 + 10 * t + 122 * t * t
      const ripple = Math.sin(1.7 * y + 0.013 * x + 7 * n)
      const d = Math.abs(x - center - 63 * n - ripple * t * 6) / width
      if (d < 1) {
        const water = mix(0xff70d5cb, 0xff125670, t * 0.81 + 0.36 * d + n + ripple * 0.09)
        return mix(water, 0xffffe1a7, 1.04 - 2.1 * t + ripple * 0.22)
      }
      const land = mix(0xffb7795d, 0xff20273c, 0.19 + 0.84 * t + 0.43 * n)
      return mix(land, 0xfff7bc78, 0.64 * clamp(5 - d * 4))
    }

    const dx = (x - 812) / 142, dy = (y - 166) / 142
    const d = Math.sqrt(dx * dx + dy * dy)
    const t = y / 456 + n * 0.09
    const high = mix(0xff0c1534, 0xff495387, t * 1.65)
    const low = mix(0xff995375, 0xffffca7d, (t - 0.54) * 2.25)
    let color = mix(high, low, (t - 0.24) * 1.6)
    color = mix(color, 0xffffab80, 0.45 * clamp(2.35 - d) ** 2)
    const latitude = dy + 0.29 * dx
    if (d < 1) {
      const z = Math.sqrt(1 - d * d)
      const cloud = latitude - 0.17 * z + n * 0.17
      const bands = 0.53 + 0.14 * Math.sin(29 * cloud) + 0.08 * Math.sin(105 * cloud) + n
      const marble = mix(0xffdf7056, 0xffffe3a6, bands)
      color = mix(0xff322952, marble, 0.31 - 0.8 * dx + 0.44 * dy - 0.1 * z)
      color = mix(color, 0xffffc882, (1 - z) ** 5)
    }
    const orbit = Math.sqrt(((dx - 0.29 * dy) / 2.12) ** 2 + (latitude / 0.25) ** 2)
    if (d >= 1 || latitude > 0) {
      const ring = clamp(1 - Math.abs(1 - orbit) * 6)
      color = mix(color, 0xffffdca3, ring * (0.72 + 0.26 * Math.sin(orbit * 94)))
    }
    if (d > 1.15 && t < 0.66 && random() > 0.99835) color = mix(color, 0xffdaeaff, random() - t)
    return color
  })
}

function plains(c, random) {
  for (let i = 0; i < 87; i++) {
    const x = random() * 1100 - 90, y = 310 + random() * 117, span = 35 + random() * 136
    c.polygon(mix(0xffae6070, 0xffffcf91, (y - 304) / 137 + random() * 0.24),
      x, y, x + span * 0.32, y - random() * 5, x + span, y - 5, x + span * 0.6, y)
  }
  for (const [base, height, color] of [[401, 60, 0xffaa6165], [429, 38, 0xff795069], [450, 27, 0xff423958]]) {
    const ridge = [0, 456]
    let elevation = 0.5
    for (let x = 0; x <= 1024; x += 8) {
      elevation = clamp(elevation + (random() - 0.5) * 0.18)
      const rise = elevation + 0.34 * Math.cos(0.018 * x + base)
      ridge.push(x, Math.min(455, base - height * rise + (random() - 0.5) * 5))
    }
    c.polygon(color, ...ridge, 1024, 456)
  }
  // Low clusters at the waterline, leaving the river mouth open.
  for (const [center, spread] of [[118, 89], [402, 48], [707, 25], [968, 62]]) {
    for (let i = 0; i < 31; i++) {
      const x = center + (random() - 0.5) * 2 * spread
      const w = 2 + 8 * random(), h = 2 + 11 * random() ** 3
      c.box(x, 456 - h, w, h, 0xff332e4b)
      if (h > 8) c.box(x, 449 - h, 1.4, 9, 0xff332e4b)
      c.box(x + 1, 457 - h, w * random(), 1, 0xfff7b478)
    }
  }
  for (let i = 0; i < 540; i++) {
    const t = random(), x = random() * c.w
    const y = 459 + 235 * t
    const under = c.pixels[Math.floor(y) * c.w + Math.floor(x)]
    const tint = random() < 0.74 ? 0xff192d42 : 0xffffbd78
    c.box(x, y, 3 + random() * (22 + t * 54), 0.6 + t * random(), mix(under, tint, 0.11 + random() * 0.22))
  }
}

// Each wing is held by a bridle and two sagging lines to a ground winch.
function kite(c, x, y, size, tilt, anchorX, anchorY) {
  const dark = 0xff0b1830, blue = 0xff246b80, light = 0xff8cf1d5, trim = 0xffff9f4f
  const wing = (color, ...xy) => c.polygon(color, ...xy.map((n, i) =>
    i % 2 ? y + size * (n + xy[i - 1] * tilt) : x + size * n))
  for (const side of [-1, 1]) {
    const rope = [x + side * 91 * size, y + side * (91 * tilt - 13) * size]
    for (let i = 0; i <= 15; i++) {
      const t = i / 15
      rope.push(x + (anchorX - x) * t + size * (side * 9 - 113 * t * (1 - t)),
        y + 48 * size * (1 - t) + (anchorY - y) * t)
    }
    c.stroke(0xff30263c, 1.45 * size, ...rope)
  }
  const base = (color, ...xy) => c.polygon(color, ...xy.map((n, i) => n * size + (i % 2 ? anchorY : anchorX)))
  base(dark, -39, 32, -36, 22, -21, 19, -8, 2, 8, 2, 17, 19, 39, 23, 45, 32)
  base(blue, -17, 19, -6, 3, -2, 9, -7, 19)
  base(blue, 9, 12, 17, 19, 36, 24, 12, 23)
  c.box(anchorX - 31 * size, anchorY + 24 * size, 25 * size, 2 * size, light)
  c.disk(anchorX, anchorY, size * 10, dark)
  c.disk(anchorX, anchorY, size * 6, trim, 3 * size)
  wing(dark, -173, 55, -91, -8, 0, -45, 108, -43, 167, -15, 93, -5, 16, 30, -85, 20)
  wing(blue, -168, 51, -91, -6, -5, -40, -69, 9)
  wing(0xff498da1, -6, -40, 104, -39, 158, -16, 69, -20, 13, 18)
  wing(trim, -173, 55, -91, -8, 0, -45, 108, -43, 0, -38, -88, -3)
  wing(dark, -19, -36, 0, -68, 8, -34, 23, 22, 7, 52, -7, 31)
  wing(0xff34788b, 0, -62, 6, -22, 9, 43, 0, 26)
  wing(light, -91, 7, -28, -1, -39, 6, -95, 13)
  wing(light, 29, 9, 68, -17, 109, -14, 66, -10)
  for (let i = 0; i < 5; i++) {
    const k = i * 7
    wing(blue, 24 + k, -33, 27 + k, -33, 38 + k, -23, 35 + k, -23)
    wing(dark, -88 - k, 0.7 * k, -95 - k, 0.7 * k, -82 - k, -6 + 0.5 * k)
  }
  c.disk(x, y + 6 * size, 7 * size, light)
  c.disk(x, y + 6 * size, 4 * size, dark)
}

function kiteFields({ w, h, Raster }) {
  const c = new Raster(w, h), random = randomSequence('kite-fields')
  evening(c, random)
  plains(c, random)
  kite(c, 417, 279, 0.37, -0.19, 351, 467)
  kite(c, 828, 362, 0.5, 0.4, 918, 544)
  kite(c, 209, 184, 1.07, 0, 98, 539)
  c.polygon(0xff17223b, 0, 545, 145, 580, 191, 626, 234, 631, 389, 768, 0, 768)
  c.polygon(0xff0d182e, 0, 611, 160, 657, 274, 768, 0, 768)
  c.polygon(0xff192943, 1024, 546, 897, 573, 824, 651, 735, 685, 671, 768, 1024, 768)
  c.polygon(0xff0c192e, 1024, 625, 885, 694, 808, 768, 1024, 768)
  for (let i = 0; i < c.pixels.length; i++) c.pixels[i] = alpha(c.pixels[i], 255)
  return c
}

export function* playerSurfaces(dds, Raster) {
  const designs = [
    ['/env/common/splats/', 'scorch_004_albedo', 128, 128, 8, scorch],
    ['/textures/ui/common/menus02/', 'background-paint03_bmp', 1024, 768, 11, kiteFields]
  ]
  for (const [directory, name, w, h, levels, draw] of designs) {
    const path = directory + name + '.dds'
    const row = { path, role: 'load', format: 'DXT5', name, w, h, levels }
    yield [path, dds(row, draw({ ...row, Raster }))]
  }
}

export function* guestScorch(dds, Raster) {
  const name = 'scorch_003_albedo'
  const path = '/env/common/splats/' + name + '.dds'
  const row = { path, role: 'load', format: 'DXT5', name, w: 128, h: 128, levels: 1 }
  const file = dds(row, scorch({ ...row, Raster }))
  // This single-level provider uses the absent mip-count convention.
  file.writeUInt32LE(0, 28)
  yield [path, file]
}
