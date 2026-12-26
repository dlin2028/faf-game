import { mix, alpha, clamp, randomSequence, tau } from './colors.mjs'
import { noise, normal } from './materials.mjs'

export function tarmac({ w, h, name, Raster }) {
  const family = name.match(/^tar\d+x_(aeon|cybran|seraphim)_/)?.[1]
  if (family) return factoryApron(w, h, name, family, Raster)
  const c = new Raster(w, h)
  const random = randomSequence(name.replace(/_(albedo|normals)$/, ''))
  const field = noise(random)
  const relief = new Float32Array(c.pixels.length)
  const isNormal = name.endsWith('normals')
  c.shade((x, y) => {
    const u = x / w, v = y / h
    const px = (u - 0.5) * 512, py = (v - 0.5) * 512
    const a = Math.abs(px), b = Math.abs(py)
    const along = Math.min(a, b)
    const depth = Math.min(206 - Math.max(a, b), (361 - a - b) * 0.707)
    const n = field(u, v) - 0.5
    const grain = random() - 0.5
    const alphaMask = depth >= 0 ? 221 + 24 * n :
      90 * clamp(1 + (depth + 14 * n + grain * 4) / 41) ** 2
    const seam = Math.min(Math.abs((a + 32) % 64 - 32), Math.abs((b + 32) % 64 - 32))
    const grate = depth > 14 && depth < 26 && Math.abs(along - 101) < 22
    const joint = depth > 34 ? seam < 0.95 : along % 32 < 1.3
    const gutter = depth < 3 || Math.abs(depth - 32) < 2 || Math.abs(depth - 8) < 1
    const groove = joint || gutter || (grate && along % 5 < 2.7)
    const hatch = depth > 11 && depth < 24 && along > 147
    const runway = a < 45 && b > 111 && depth > 3
    const caution = hatch && (depth + along + 4) % 16 < 8
    const dash = runway && ((a > 39 && a < 43) || (a < 2 && b % 22 < 12))
    const indicator = depth > 4 && depth < 7 && along > 112 && along < 139
    const slab = Math.sin(Math.floor(px / 64) * 3.4 + Math.floor(py / 64) * 4.5)
    const height = groove ? -0.54 : (depth < 32 ? 0.8 : 0.43) + (grate ? 0.3 : 0)
    if (isNormal) {
      relief[(y | 0) * w + (x | 0)] = height + n * 0.1 + grain * 0.035
      return alpha(0, alphaMask)
    }
    let color = mix(0xff374750, 0xff8e948d, 0.46 + n * 0.96 + slab * 0.09 + grain * 0.08)
    if (depth < 31) color = mix(color, 0xff25313b, 0.36)
    if (groove) color = mix(color, 0xff11222d, depth < 0 ? 0.83 : 0.47)
    if (depth > 32 && depth < 35) color = 0xff949b97
    if (hatch && !caution) color = 0xff25323a
    if (caution || dash) color = mix(color, caution ? 0xffe7ab53 : 0xffe8dbc0, 0.7 + n + grain * 0.27)
    if (indicator) color = 0xff9fddd4
    return alpha(color, alphaMask)
  })
  return finish(c, isNormal ? relief : null)
}

function finish(c, relief) {
  const { w, h } = c
  if (relief) {
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const dx = x > 0 && x + 1 < w ? relief[i - 1] - relief[i + 1] : 0
      const dy = y > 0 && y + 1 < h ? relief[i - w] - relief[i + w] : 0
      c.pixels[i] = normal(dx * 0.46, dy * 0.46, c.pixels[i] >>> 24)
    }
  }
  return c
}

const paving = {
  aeon: [0xff25434c, 0xff9fada4, 0xff7ce4bc, 0xffebefcd],
  cybran: [0xff252633, 0xff8d8883, 0xfff1704a, 0xffffca86],
  seraphim: [0xff3b3849, 0xffb5a589, 0xfff0c05b, 0xffffeac7],
}

function factoryApron(w, h, name, family, Raster) {
  const c = new Raster(w, h)
  const random = randomSequence(name.replace(/_(albedo|normals)$/, ''))
  const field = noise(random)
  const relief = name.endsWith('normals') ? new Float32Array(w * h) : null
  const [dark, stone, lamp, paint] = paving[family]
  c.shade((x, y) => {
    const u = x / w, v = y / h
    const a = Math.abs(u - 0.5) * 512, b = Math.abs(v - 0.5) * 512
    const n = field(u, v) - 0.5, grit = random() - 0.5
    let depth, joint, vent, track, inlay, light, stipple
    if (family === 'cybran') {
      const along = Math.min(a, b), across = Math.max(a, b)
      const inset = 13 * clamp((19 - Math.abs(along - 107)) / 7)
      depth = Math.min(210 - across - inset, (346 - a - b) * 0.707)
      joint = Math.abs(a - b) < 1 || (depth > 34 ? (a + 29) % 58 < 1.4 || (b + 29) % 58 < 1.4 : along % 38 < 1.8)
      vent = depth > 13 && depth < 28 && along > 44 && along < 90
      track = vent && along % 6 < 3
      inlay = depth > 13 && depth < 23 && along > 138 && (along + depth * 0.5) % 14 < 7
      light = depth > 6 && depth < 10 && ((along > 53 && along < 84) || (along > 126 && along < 144))
      stipple = Math.sin(Math.floor((a + 29) / 58) * 1.7 + Math.floor((b + 29) / 58) * 2.8)
    } else {
      const radius = Math.hypot(a, b), angle = Math.atan2(a, b)
      if (family === 'aeon') {
        depth = 219 - radius
        const sector = (angle * 16 / tau + 0.5) % 1
        const arc = Math.abs(sector - 0.5) * 80
        const jointArc = Math.abs((sector + (depth > 81 ? 0.5 : 0)) % 1 - 0.5)
        joint = Math.abs((radius + 9) % 49 - 24) < 1 || (radius > 23 && jointArc * radius < 2.4)
        vent = depth > 12 && depth < 26 && arc < 16
        track = vent && arc % 5 < 2.3
        inlay = Math.abs(depth - 38) < 1.6 && arc > 4
        light = depth > 5 && depth < 9 && arc > 18 && arc < 36
        stipple = Math.cos((Math.floor(radius / 49) + Math.floor(angle * 16 / tau)) * 3)
      } else {
        const petal = Math.abs((angle * 8 / tau + 0.5) % 1 - 0.5) * 2
        depth = 224 - radius - 22 * petal ** 1.45
        const arch = depth - 23 * (1 - petal)
        joint = (petal > 0.978 && radius > 30) || (arch > 0 && arch % 52 < 1.7)
        vent = depth > 18 && depth < 32 && petal > 0.64
        track = vent && (arch + 8) % 6 < 2.7
        inlay = arch > 8 && arch < 12 && petal < 0.62
        light = depth > 5 && depth < 6 + 7 * (1 - petal) && petal < 0.85
        stipple = Math.cos(Math.floor((arch + 52) / 52) * 2 + Math.floor(angle * 8 / tau + 0.5))
      }
    }
    const outer = depth < 0
    const alphaMask = outer ? 93 * clamp(1 + (depth + n * 14 + grit * 4) / 28) ** 2 : 222 + n * 28
    const edge = depth < 3 || Math.abs(depth - 34) < 1.75
    const cut = joint || track || edge || Math.abs(depth - 11) < 0.8
    const lane = a < 40 && b > 116 && depth > 4
    const guide = lane && (a > 36 || (a < 23 && (b - 0.52 * a) % 43 < 4))
    if (relief) {
      const surface = cut ? -0.5 : vent ? 0.23 : depth < 34 ? 0.93 : 0.48
      relief[(y | 0) * w + (x | 0)] = surface + n * 0.18 + grit * 0.05
      return alpha(0, alphaMask)
    }
    const variation = n * 0.8 + stipple * 0.06 + grit * 0.12
    let color = mix(dark, stone, (depth < 34 ? 0.35 : 0.52) + variation)
    if (cut) color = mix(color, 0xff0a1721, outer ? 0.87 : 0.58)
    if (!outer && !lane && ((inlay && !cut) || light)) color = mix(color, lamp, light ? 1 : 0.83 + variation)
    if (guide) color = mix(color, paint, 0.73 + variation)
    return alpha(color, alphaMask)
  })
  return finish(c, relief)
}
