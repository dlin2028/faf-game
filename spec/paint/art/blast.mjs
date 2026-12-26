import { rgba, alpha, mix, clamp, tau, seed, randomSequence } from './colors.mjs'
import { noise, normal } from './materials.mjs'

const bell = x => Math.exp(-x * x)

function relief(c, heights) {
  const { w, h } = c
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      const dx = x === 0 || x === w - 1 ? 0 : heights[i - 1] - heights[i + 1]
      const dy = y === 0 || y === h - 1 ? 0 : heights[i - w] - heights[i + w]
      c.pixels[i] = normal(dx, dy, c.pixels[i] >>> 24)
    }
  }
  return c
}

export function scorch({ w, h, name, Raster }) {
  const id = name.replace(/_(albedo|normals)$/, '')
  const c = new Raster(w, h)
  const random = randomSequence(id)
  const field = noise(random)
  const crater = id.startsWith('crater')
  const broad = id.startsWith('nuke')
  const radius = crater ? 0.49 : broad ? 0.58 : 0.38 + 0.13 * random()
  const spokes = 13 + Math.floor(17 * random())
  const tilt = 0.87 + 0.25 * random()
  const phase = tau * random()
  const heights = name.endsWith('_normals') ? new Float32Array(w * h) : null

  c.shade((px, py) => {
    const u = px / w, v = py / h
    const x = 2 * u - 1, y = 2 * v - 1
    const d = Math.sqrt(x * x + y * y)
    const angle = Math.atan2(y, x) + phase
    const noise = field(u, v) - 0.5
    const grain = random() - 0.5
    const ejecta = Math.sin(angle * 7 + phase) + Math.cos(angle * 13 + phase * 2)
    const rays = Math.max(0, Math.cos(angle * spokes + ejecta * 1.45 + noise * 2.2)) ** 3
    const edge = Math.hypot(x * tilt, y / tilt) + noise * 0.19 + 0.027 * Math.sin(angle * 8)
    const halo = bell((edge - radius) / (crater ? 0.063 : 0.096))
    const streak = rays * bell((edge - radius - 0.016) / (0.18 + ejecta * 0.061))
    const core = clamp((radius + 0.14 - edge) * 3)
    const fade = clamp((1 - d) * 6) * clamp((1 - edge) * 5)
    const opacity = clamp(core * 0.79 + halo * 0.4 + streak * 0.38 + noise * 0.33 + grain * 0.08)
    if (heights) {
      heights[Math.floor(py) * w + Math.floor(px)] =
        (4.8 * halo - core * 6 + noise * 1.3 + 0.75 * streak + grain * 0.1) * fade
      return alpha(0, 255 * opacity * fade)
    }
    const char = mix(0xff16181e, 0xff514038, 0.37 + noise * 1.8 + grain * 0.24)
    const rim = crater ? 0xffb49570 : broad ? 0xff9c6040 : 0xff785041
    const color = mix(char, rim, halo * (crater ? 0.64 : 0.26) * (1 + noise * 1.6) - 0.11 * streak)
    return alpha(color, 255 * opacity * fade)
  })
  return heights ? relief(c, heights) : c
}

function plume({ w, h, name, Raster }) {
  const c = new Raster(w, h)
  const field = noise(randomSequence('plume02'))
  const grayscale = name.endsWith('_alpha')
  c.shade((px, py) => {
    const u = px / w, v = py / h, x = 2 * u - 1
    const n = field(u, v) - 0.5
    const cap = bell(Math.hypot(x * 1.68, (v - 0.29) * 6.2) + n * 0.78)
    const column = bell((x + n * 0.34) * (6.4 - 1.8 * Math.cos(v * tau * 2))) * bell((v - 0.61) * 3)
    const dust = 0.61 * bell(x * 1.65) * bell((v - 0.86) * 11)
    const fade = clamp((1 - Math.abs(x)) * 8) * clamp(Math.min(v, 1 - v) * 22)
    const heat = clamp((cap + column + dust) * (1 + n * 1.24)) * fade
    if (grayscale) return rgba(255 * heat, 255 * heat, 255 * heat)
    const hot = mix(0xffcc421f, 0xfffff0b0, heat ** 1.4)
    return alpha(mix(0xff080205, hot, clamp(2 * heat)), 255 * heat)
  })
  return c
}

export function discharge(row) {
  const { w, h, name, Raster } = row
  if (name.startsWith('plume02_')) return plume(row)
  const c = new Raster(w, h)
  const id = name.replace(/_(alpha|albedo|normals)$/, '')
  const field = noise(randomSequence(id))
  const emp = id.startsWith('emp')
  const quantum = id.startsWith('quantum')
  const mask = name.endsWith('_alpha')
  const frequency = 3 + seed(id + '_albedo') % 5
  const heights = name.endsWith('_normals') ? new Float32Array(w * h) : null
  c.shade((px, py) => {
    const u = px / w, v = py / h
    const x = 2 * u - 1, y = 2 * v - 1
    const d = Math.sqrt(x * x + y * y), angle = Math.atan2(y, x)
    const n = field(u, v) - 0.5
    const edge = clamp((1 - d) * 7)
    const wave = Math.sin(frequency * 5 * d)
    const filament = Math.cos(angle * 9 + n * 6 - d * 2.2)
    const arc = bell((d - 0.64 + 0.052 * filament + 0.13 * n) * 46)
    const corona = Math.max(0, filament) ** 8 * bell((d - 0.59) * 3.5)
    const core = bell(d * (emp ? 3.4 : 2.3))
    const heat = clamp(emp ? core + arc * 0.75 + corona * 0.64 + 0.16 * edge
      : core + bell((d - 0.44 + n * 0.39) * 7.3) * 0.48 + corona * 0.13 + n * 0.53)
    const opacity = quantum ? clamp((1 - d) * 1.6 + wave * 0.09) : clamp(heat * 1.56) * edge
    if (heights) {
      heights[Math.floor(py) * w + Math.floor(px)] = quantum ? wave * edge : 4.5 * heat * edge
      return alpha(0, opacity * 255)
    }
    if (mask) return rgba(255 * opacity, 255 * opacity, 255 * opacity, opacity * 255)
    const glow = emp ? mix(0xff6238ce, 0xff60ddf3, heat) : mix(0xff9e2318, 0xffffb53e, heat)
    return alpha(mix(glow, 0xfffff8e5, heat ** 3), opacity * 255)
  })
  return heights ? relief(c, heights) : c
}
