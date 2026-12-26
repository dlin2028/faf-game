import { mix, alpha, clamp, tau, seed, randomSequence } from './colors.mjs'
import { noise } from './materials.mjs'

// Stops describe birth, sustained color and cooling. The particle emitter controls elapsed time.
const palettes = {
  blue: [0xffecffff, 0xff43bcfd, 0xff1437c1],
  brown: [0xffffca8c, 0xff9b6145, 0xff38262b],
  fire: [0xfffffac8, 0xffff952f, 0xff9a1518],
  fire_smoke: [0xffffdeb2, 0xffe77929, 0xff423d43],
  flare: [0xffffffff, 0xffffdf8e, 0xffff7943],
  grey: [0xffe2e8eb, 0xff979da5, 0xff515864],
  orang_blue: [0xffffda80, 0xfff38141, 0xff267aff],
  nuke: [0xffffffff, 0xffffc455, 0xffc74922],
  quantum: [0xfffdffff, 0xff7cdde4, 0xff6950ed],
  quantum_warhead_flash: [0xffffffff, 0xffbeedff, 0xff9173df],
  red: [0xffffc6ad, 0xffff4732, 0xff7c0a35],
  ser: [0xfffffdcf, 0xffffc253, 0xffa082ff],
  smoke: [0xffcbc6b7, 0xff787372, 0xff303640],
  smoke_exhaust: [0xffe9e8dc, 0xffa0adb3, 0xff4b5761],
  white: [0xffffffff, 0xfff2f5f7, 0xffbdcad5],
  white_premod: [0xffffffff, 0xffe5e5e5, 0xffa7a7a7],
}

function gradient({ w, h, name, Raster }, stops) {
  const c = new Raster(w, h)
  const [birth, sustain, tail] = stops
  if (name.endsWith('_even')) {
    c.shade(x => {
      const t = (x - 0.5) / (w - 1)
      return mix(0xffffffff, 0, t)
    })
    return c
  }
  const random = randomSequence(name)
  const knee = 0.21 + random() * 0.32
  const decay = 0.52 + random() * 1.52
  const hold = 0.02 + random() * 0.29
  const slope = 0.9 + random() * 0.46
  const premultiply = name.includes('premod')
  c.shade((x, y) => {
    const t = (x - 0.5) / (w - 1)
    const color = t <= knee ? mix(birth, sustain, t / knee) : mix(sustain, tail, (t - knee) / (1 - knee))
    const fade = clamp((1 - t) / (1 - hold)) ** decay
    const opacity = fade * (h < 16 ? 1 : 1 - 0.22 * (y / h) ** slope)
    return alpha(premultiply ? mix(0xff000000, color, opacity) : color, opacity * 255)
  })
  return c
}

function sprites({ w, h, name, Raster }, shade) {
  const c = new Raster(w, h)
  const count = h / w
  const field = noise(randomSequence(name))
  const phase = (seed(name) % 1021) * tau / 1021
  c.shade((px, py) => {
    const frame = Math.floor(py / w)
    const t = count === 1 ? 0.5 : frame / (count - 1)
    const u = px / w, v = py / w - frame
    const x = 2 * u - 1, y = 2 * v - 1
    const d = Math.sqrt(x * x + y * y)
    if (d >= 0.99) return 0
    const n = field(u, v * 0.72 + t * 0.28) - 0.5
    const color = shade(x, y, d, n, t, phase)
    return alpha(color, (color >>> 24) * clamp((0.99 - d) * 9))
  })
  return c
}

function smoke(x, y, d, n, t, phase) {
  const a = Math.atan2(y, x)
  const billow = 0.063 * Math.cos(a * 5 + phase + 1.5 * t) + 0.041 * Math.sin(a * 9 + phase)
  const edge = 0.48 + t * 0.26 + billow + n * 0.55
  const coverage = clamp((edge - d) * 3.5)
  const light = clamp(0.5 - y * 0.24 - x * 0.08 + n * 1.42)
  const density = clamp(0.78 + n * 1.32 - 0.28 * t)
  return alpha(mix(0xff53616b, 0xfff2f2e7, light), coverage * density * 255)
}

function fire(x, y, d, n, t, phase) {
  const drift = (0.09 * Math.sin(y * 8 + phase + 4 * t) + n * 0.65) * (0.8 - y * 0.4)
  const width = Math.max(0.05, 0.29 + y * 0.21 + 0.05 * t)
  const r = Math.hypot((x + drift) / width, (y - 0.12 + t * 0.27) * 1.16)
  const hot = clamp(1.53 - r + 0.66 * n - 0.5 * d)
  const color = mix(0xffcc3521, 0xfffff7c3, hot ** 1.65)
  return alpha(mix(0xff000000, color, clamp(hot * 3)), 255 * hot)
}

function fireCloud(x, y, d, n, t, phase) {
  const ridge = d - 0.46 + 0.46 * n + 0.055 * Math.sin(6 * Math.atan2(y, x) + phase)
  const burst = clamp((1 - d) ** 2 + 0.77 * Math.exp(-ridge * ridge * 38) + 0.32 * n)
  return alpha(mix(0xff000000, mix(0xffd54319, 0xffffecb2, burst), clamp(burst * 4)), 255 * burst)
}

function debris({ w, h, name, Raster }) {
  const c = new Raster(w, h, 3)
  const random = randomSequence(name)
  const ash = name.startsWith('ash')
  const dirt = name.startsWith('dirt')
  const count = ash ? 7 : h > w ? 1 : 38
  for (let frame = 0; frame < h / w; frame++) {
    for (let i = 0; i < count; i++) {
      const t = random() * tau
      const radius = count === 1 ? 0 : Math.sqrt(random()) * 0.36
      const x = w * (0.5 + radius * Math.cos(t)), y = w * (frame + 0.5 + radius * Math.sin(t))
      const r = w * (count === 1 ? 0.29 : ash ? 0.042 : 0.012 + random() * 0.066)
      const angle = random() * tau
      const points = []
      for (let j = 0; j < 6; j++) {
        const phi = angle + j * tau / 6
        const size = r * (0.47 + random() * 0.72)
        points.push(x + Math.cos(phi) * size, y + Math.sin(phi) * size)
      }
      const color = dirt ? 0xff967355 : ash ? 0xffccc6bb : 0xff667481
      c.polygon(mix(0xff16181e, color, random() * 0.56 + 0.33), ...points)
      c.polygon(mix(color, 0xffffeace, 0.42), ...points.slice(0, 6), x, y)
    }
  }
  return c.resolve()
}

function ring(row) {
  const random = randomSequence(row.name)
  const radius = 0.57 + 0.23 * random(), width = 0.028 + random() * 0.069
  const ripple = row.name.includes('white') ? 0 : 0.02 + 0.11 * random()
  return sprites(row, (x, y, d, n) => {
    const r = (d - radius + ripple * n) / width
    const ridge = Math.exp(-r * r)
    const wash = Math.exp(-0.21 * (r + 1.6) ** 2) * 0.25
    const halo = clamp(ridge * (0.9 + n * ripple * 9) + wash)
    return alpha(mix(0xff000000, 0xfff3fbff, clamp(halo * 2)), halo * 255)
  })
}

function streak(x, y, d, n, t, phase) {
  const thickness = 0.023 + 0.015 * Math.cos(phase + t)
  const pulse = Math.exp(-((x - (t - 0.5) * 1.2) ** 2) * 9)
  const a = clamp(1 - Math.abs(x)) ** 0.6
  const core = Math.exp(-((y / thickness) ** 2))
  const strength = clamp((core + 0.44 * Math.exp(-Math.abs(y) * 15)) * (0.68 + pulse * 0.47)) * a
  return alpha(mix(0xff000000, 0xffffffff, strength), 255 * strength)
}

function flare(x, y, d, n, t, phase) {
  const spines = Math.abs(Math.cos(Math.atan2(y, x) * 2 + phase)) ** 46
  const light = clamp(Math.exp(-d * 4.8) + (1 - d) * spines + 0.22 * Math.exp(-((d - 0.48) ** 2) * 140))
  return alpha(mix(0xff000000, 0xffffffff, Math.sqrt(light)), 255 * light)
}

function plasma(x, y, d, n) {
  const ribbons = Math.sin(3 * Math.atan2(y, x) + 8 * d + n * 5)
  const hot = clamp((1 - d) ** 2 * 1.8 + (1 - d) * Math.max(0, ribbons) ** 5)
  return alpha(mix(0xff000000, mix(0xff9e56ff, 0xffffdf94, hot), hot), 255 * hot)
}


// Constrain RGB as well as opacity so additive blends cannot expose square corners.
function discharge(row, blades, twist, radius, color) {
  return sprites(row, (x, y, d, n, t, phase) => {
    const angle = Math.atan2(y, x) + phase
    const pulse = Math.cos(angle * blades + twist * d + n * 4)
    const strand = Math.max(0, pulse) ** 10
    const wave = radius + Math.sin(angle * (blades - 1) - twist * d) * 0.05 + n * 0.13
    const arc = Math.exp(-((d - wave) ** 2) * 620)
    const charge = clamp((1 - d) * (0.86 * strand + 0.92 * arc + 0.18) + Math.exp(-14 * d * d))
    const tint = mix(color, 0xfffff5c4, clamp(charge - d * 0.45))
    return alpha(mix(0xff000000, tint, Math.sqrt(charge)), charge * 255)
  })
}

function glow(x, y, d) {
  const halo = Math.exp(-d * d * 5.5)
  const core = Math.exp(-d * d * 37)
  const value = 0.55 * core + 0.45 * halo
  return alpha(mix(0xff000000, 0xffffffff, Math.sqrt(value)), value * 255)
}

export function particle(row) {
  const { name, w, h, Raster } = row
  const ramp = name.match(/^ramp_(.+)_\d+(?:_even)?$/)
  if (ramp) {
    if (/^ramp_(white_0[234]|blue_0[126]|blue_13)$/.test(name)) return
    const stops = palettes[ramp[1]]
    if (stops) return gradient(row, stops)
  }
  if (/^ring_/.test(name) && name !== 'ring_white_01') return ring(row)
  if (/^line_white_add/.test(name)) return sprites(row, streak)
  if (/^(ash_|debris_|dirt_debris)/.test(name)) return debris(row)
  if (/^fire_cloud/.test(name)) return sprites(row, fireCloud)
  if (/^fire_flame/.test(name)) return sprites(row, fire)
  if (/cloud/.test(name) && name !== 'cloud_smoke_alpha_10') return sprites(row, smoke)
  if (/^sparkle_\d+|^flare_lens_add_03/.test(name)) return sprites(row, flare)
  if (name === 'smoke') return sprites(row, smoke)
  if (name === 'glow_alpha_03') return sprites(row, glow)
  if (name === 'quantum_generator_add_03') return discharge(row, 6, -3, 0.63, 0xff59c8ff)
  if (name === 'ser_plasma03') return discharge(row, 3, 8, 0.46, 0xfff38346)
  if (name === 'ser_plasma04') return discharge(row, 4, -5, 0.53, 0xffdd70aa)
  if (name === 'ser_plasma05') return discharge(row, 5, 4, 0.65, 0xffad71f9)
  if (name === 'ser_plasma12') return discharge(row, 2, 10, 0.39, 0xff9481f6)
  if (name === 'ser_plasma13') return discharge(row, 3, -11, 0.58, 0xffffae55)
  if (name.startsWith('ser_plasma')) return sprites(row, plasma)
  if (name.startsWith('beam_white')) {
    const c = new Raster(w, h)
    c.shade((px, py) => {
      const y = (py / h - 0.5) * 2
      if (name === 'beam_white_02') {
        const core = 0.76 * Math.exp(-235 * y * y)
        const filaments = 0.35 * Math.exp(-1180 * (Math.abs(y) - 0.19) ** 2)
        const glow = 0.24 * Math.exp(-14 * y * y)
        const value = core + filaments * (0.65 + 0.35 * Math.cos(tau * px / w)) + glow
        return alpha(mix(0xff000000, 0xffffffff, Math.sqrt(value)), 255 * value)
      }
      const beam = (0.92 + 0.08 * Math.cos(tau * 6 * px / w)) * Math.exp(-32 * y * y)
      return alpha(mix(0xff000000, 0xffffffff, beam), 255 * beam)
    })
    return c
  }
}
