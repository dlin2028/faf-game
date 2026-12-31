import { clamp, ink, ivory, jade, mix, randomSequence, rgba } from '../art/colors.mjs'
import { noise } from '../art/materials.mjs'

function dawn(c, random) {
  const wash = noise(random)
  c.shade((x, y) => {
    const u = x / c.w, v = y / c.h, n = wash(u, v) - 0.5
    const t = y / 440 + 0.13 * n
    const night = mix(0xff0c1636, 0xff315a88, t * 1.8)
    const morning = mix(0xffb7748c, 0xffffc58a, (t - 0.48) * 2)
    const dx = (x - 172) / 114, dy = (y - 170) / 114
    const r = Math.sqrt(dx * dx + dy * dy)
    if (r < 1) {
      const z = Math.sqrt(1 - r * r)
      const latitude = dy - 0.35 * dx + 0.22 * z + 0.12 * n
      const gas = 0.52 + 0.18 * Math.sin(19 * latitude) + 0.1 * Math.cos(51 * latitude) + n
      const lit = mix(0xffff9668, ivory, gas)
      const dark = mix(0xff2c2d61, 0xff905078, gas * 0.54 + v)
      return mix(mix(dark, lit, 1.5 * (dx - dy - 0.36 * z)), ivory, (1 - z) ** 6)
    }
    const sky = mix(night, morning, (t - 0.2) * 1.4)
    const bloom = clamp(1.6 - 0.65 * r) ** 3
    if (y < 216 && random() > 0.998) return mix(sky, ivory, random())
    return mix(sky, 0xffffb289, bloom * 0.65)
  })
  for (let i = 0; i < 62; i++) {
    const x = random() * 1180 - 170, y = 208 + random() * 174
    const span = 40 + random() * 162
    const color = mix(0xff926081, 0xffffc58a, (y - 202) / 163 + random() * 0.22)
    c.polygon(color, x, y, x + span * 0.37, y - 4, x + span, y - 6, x + span * 0.58, y)
  }
}

// Rolls of cloud rise from the same shelf. Only the highest edges catch the sun.
function clouds(c, random, base, size, top, shadow) {
  const billows = []
  for (let x = -size; x < c.w + size; x += size * (0.18 + random() * 0.4)) {
    const r = size * (0.22 + random() * 0.65)
    billows.push([x, base + 0.24 * size * Math.cos(x / 101 + base), r])
  }
  const wash = noise(random)
  for (let x = 0; x < c.w; x++) {
    let crest = base
    for (const [cx, cy, r] of billows) {
      const d = r * r - (x - cx) ** 2
      if (d > 0) crest = Math.min(crest, cy - Math.sqrt(d) * 0.8)
    }
    const n = wash(x / c.w, 0.5) - 0.5
    crest += size * (0.39 * n + 0.022 * Math.sin(x / 13 + n * 16))
    for (let y = Math.max(0, Math.floor(crest)); y < c.h; y++) {
      const wisp = wash(x / c.w, y / c.h) - 0.5
      const depth = (y - crest) / size
      const edge = clamp(1 - depth * 10 + n * 1.8)
      const light = 0.24 - depth * 0.34 + wisp * 0.64 + edge * 0.71
      c.pixels[y * c.w + x] = mix(shadow, top, light)
    }
  }
}

function terrace(c, random, x, y, scale, haze) {
  const tint = color => mix(color, 0xffcb8d90, haze)
  const edge = tint(0xff14314c), flank = tint(0xff26556c), rock = tint(0xff0d1b36)
  const light = tint(jade), gold = tint(0xffffa353)
  const shape = (color, ...points) => c.polygon(color, ...points.map((n, i) =>
    (i % 2 ? y : x) + scale * n))
  const box = (l, t, w, h, color) => c.box(x + l * scale, y + t * scale, w * scale, h * scale, color)

  shape(rock, -134, 0, 134, 0, 105, 56, 65, 66, 41, 137, 12, 127, -8, 169, -33, 88, -89, 72)
  shape(edge, -134, 0, -41, 8, -8, 169, -33, 88, -89, 72)
  shape(flank, -134, 0, -102, 2, -60, 79, -89, 72)
  shape(edge, 74, 14, 128, 12, 105, 56, 65, 66, 41, 137)
  for (let i = 0; i < 4; i++) {
    const w = 145 - 23 * i, t = 9 - 15 * i
    shape(edge, -w, t - 7, w, t - 7, w - 19, t + 5, 8, t + 13, 12 - w, t + 5)
    shape(flank, -w, t - 7, 7, t, 8, t + 13, 12 - w, t + 5)
    shape(tint(0xff519486), -w, t - 7, -w + 34, t - 20, w - 32, t - 20, w, t - 7, 7, t)
    shape(light, -w, t - 7, 7, t - 2, w, t - 7, 7, t + 1)
    for (let k = 15; k < w - 18; k += 9) {
      if (random() > 0.45) box(k, t + 4 - k * 0.05, 5, 2, gold)
    }
  }
  for (let i = 0; i < 21; i++) {
    const l = random() * 100 - 55, h = 9 + random() ** 3 * 66
    box(l, -47 - h, 5 + random() * 9, h, rock)
    box(l, -47 - h, 2.5, h, flank)
    box(l, -47 - h, 6, 2, gold)
  }
  if (scale > 1) {
    // Suspended receiver, seen in profile behind the high mast.
    for (const r of [54, 61]) {
      c.disk(x, y - 139 * scale, r * scale, edge, (r - 2) * scale)
    }
    for (const side of [-1, 1]) {
      box(59 * side - 4, -142, 8, 6, gold)
      box(59 * side - 3, -136, 6, 39, rock)
      box(59 * side - 3, -136, 2, 39, flank)
    }
  }
  shape(rock, -24, -44, -17, -120, -4, -145, 10, -141, 14, -58, 28, -44)
  shape(flank, -24, -44, -17, -120, -4, -145, -7, -59)
  box(-4, -172, 3, 33, rock)
  box(-6, -173, 7, 5, gold)
  box(-22, -125, 40, 7, edge)
  box(-22, -125, 40, 2, light)
  box(-4, -114, 3, 37, light)
  for (const l of [-80, -72, 43]) {
    const h = 85 + random() * 97
    shape(tint(0xff49afbd), l, 7, l + 7, 7, l + 6, h, l, h * 0.7)
    box(l, 7, 2, 0.66 * h, light)
  }
}

function glider(c, x, y, scale) {
  const wing = (color, ...points) => c.polygon(color, ...points.map((n, i) =>
    (i % 2 ? y : x) + scale * n))
  wing(0xff697695, -162, 47, -12, 0, -10, 2)
  wing(0xff7f82a0, -100, 32, -12, 4, -10, 5)
  wing(0xff11203d, -52, -23, 13, -8, 44, -13, 10, 2, -18, 28, -10, 2)
  wing(0xffffae67, -52, -23, 13, -8, 2, -6)
  wing(0xff4ea8ab, -18, 28, -10, 3, 9, 0)
  wing(0xff739ab0, -6, -5, 44, -13, -10, 1)
  c.disk(x - 10 * scale, y + scale, 3 * scale, jade)
}

function cloudSteps(c) {
  const random = randomSequence('cloud-steps')
  dawn(c, random)
  clouds(c, random, 386, 87, 0xffffda9b, 0xffdf8480)
  terrace(c, random, 380, 336, 0.27, 0.67)
  terrace(c, random, 702, 341, 0.4, 0.59)
  clouds(c, random, 477, 139, 0xfff9a278, 0xff925674)
  terrace(c, random, 148, 445, 0.84, 0.18)
  clouds(c, random, 598, 173, 0xffb0758e, 0xff494678)
  terrace(c, random, 885, 392, 1.28, 0)
  clouds(c, random, 757, 232, 0xff4b5e80, 0xff1e3054)
  clouds(c, random, 848, 214, 0xff2a4569, 0xff101f3d)
  glider(c, 253, 534, 0.36)
  glider(c, 177, 580, 0.72)
  glider(c, 80, 568, 0.49)

  // Cool the center behind the lobby, feathering towards the two near terraces.
  for (let y = 0, i = 0; y < c.h; y++) for (let x = 0; x < c.w; x++, i++) {
    const dx = Math.max(0, Math.abs(x - 511.5) - 190)
    const dy = Math.max(0, Math.abs(y - 383.5) - 206)
    const t = clamp(1 - Math.hypot(dx, dy) / 221)
    const a = c.pixels[i]
    const luma = ((a >>> 16 & 255) + 2 * (a >>> 8 & 255) + (a & 255)) / 4
    const p = mix(a, ink, (0.32 + 0.4 * clamp((luma - 68) / 144)) * t * t * (3 - 2 * t))
    const d = 10 * random() - 4.5
    c.pixels[i] = rgba((p >>> 16 & 255) + d, (p >>> 8 & 255) + d, (p & 255) + d)
  }
  return c
}

export function* hostSurfaces(dds, Raster) {
  const name = 'background-paint01_bmp'
  const path = '/textures/ui/common/menus02/' + name + '.dds'
  const row = { path, role: 'load', format: 'DXT5', name, w: 1024, h: 768, levels: 1 }
  const file = dds(row, cloudSteps(new Raster(row.w, row.h)))
  file.writeUInt32LE(0, 28)
  yield [path, file]
}
