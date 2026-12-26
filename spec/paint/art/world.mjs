import { tarmac } from './tarmac.mjs'
import { discharge, scorch } from './blast.mjs'
import { particle } from './particles.mjs'
import { ink, ivory, jade, amber, frost, coral, violet, lime, mix, alpha, clamp, tau, seed, randomSequence } from './colors.mjs'
import { symbol } from './symbols.mjs'
import { badge, selection } from './interface.mjs'
import { armor, materialCanvas, noise, normal, terrain } from './materials.mjs'

function effect(row) {
  const { name } = row
  const c = materialCanvas(row)
  const random = randomSequence(name)
  const field = noise(random)
  const frequency = 3 + seed(name) % 5
  const color = /blue|energy|water/.test(name) ? frost : /disintegrator|spark|stem|plume|shock/.test(name) ? amber
    : name.includes('green') ? lime : name.includes('antimatter') ? violet : 0xffffffff
  c.shade((px, py) => {
    const u = px / c.w, v = py / c.h
    const x = 2 * u - 1, y = 2 * v - 1
    const d = Math.sqrt(x * x + y * y)
    if (name === 'blackbackground') return mix(0xff010204, 0xff060a10, d)
    if (name === 'waterramp') return mix(0xff58b9ae, 0xff0c283e, u ** 0.6)
    if (name === 'falloff_seraphim_lookup') {
      const rim = clamp(1 - u) ** 2
      return alpha(mix(0xff28314d, 0xffffe6be, rim * (0.5 + v * 0.5)), 255 * (0.16 + rim * 0.84))
    }
    if (name.includes('ramp') || name.includes('lookup')) {
      const t = (1 - u) ** (0.4 + frequency / 6)
      return alpha(mix(ink, mix(color, ivory, t ** 3), t ** 0.27), 255 * t)
    }
    if (name === 'waves') {
      const dx = Math.cos(tau * (u * 5 + v * 2)) * 0.28 + Math.cos(v * tau * 14) * 0.11
      const dy = Math.cos(tau * (v * 8 + u)) * 0.23 + Math.cos((u + v) * tau * 6) * 0.08
      return normal(dx, dy)
    }
    if (name.includes('dissolve')) return alpha(ivory, 255 * clamp(field(u,v) * 1.8 - 0.4))
    if (name.includes('cirrus')) return alpha(ivory, 180 * clamp(field(u,v) * 2.2 - 0.87))
    if (name.includes('forcefield')) {
      const strut = Math.abs((u * 8 + Math.sin(v * tau * 3) * 0.3) % 1 - 0.5)
      return name.endsWith('normalsts') ? normal(strut * 0.3, Math.sin(v * tau * 6) * 0.2) : alpha(frost, 24 + strut ** 4 * 1240)
    }
    if (name === 'beam_disruptor') {
      const center = 0.07 * Math.sin(u * tau * 3) + 0.025 * Math.sin(u * tau * 7)
      const beam = clamp(1 - Math.abs(y - center)) ** 5
      return alpha(mix(0xff252058, 0xffefffff, beam), beam * 255)
    }
    let a = clamp(1 - d) ** (/glow/.test(name) ? 1.18 + (seed(name) % 13) * 0.12 : 1.5)
    if (/swirl/.test(name)) a *= 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * frequency + d * 18)
    if (/smoke|spray|plume|stem/.test(name)) a *= clamp(3.8 * field(u, v) - 1.36)
    if (/bubble|ring|shockwave/.test(name)) a = clamp(1 - Math.abs(d - 0.73) * 6) ** 2
    if (name.includes('bubble')) a *= 0.67 - y * 0.36
    if (/flare|sparkle/.test(name)) a = clamp(a + clamp(1 - d) * clamp(1 - Math.min(Math.abs(x), Math.abs(y)) * 19))
    if (name === 'decalmask') a = clamp((1 - d) * 4)
    if (name.includes('decal_test')) {
      const ring = clamp(1 - Math.abs(d - 0.66) * 16)
      if (name.includes('glow')) return alpha(jade, ring * 216)
      return alpha(mix(ink, frost, ring), clamp((0.77 - d) * 16) * 218)
    }
    if (name.includes('specular')) a = clamp(1 - Math.abs(x + y * 0.3)) ** 2
    if (name.includes('quantumwarhead')) a = clamp((1 - d) * 1.6 + Math.sin(frequency * 5 * d) * 0.09)
    return alpha(mix(ink, color, clamp(a * 3)), a * 255)
  })
  return c
}

function crosshair(w, h, Raster) {
  const c = new Raster(w, h)
  c.shade((px, py) => {
    const x = Math.abs(px / w - 0.5), y = Math.abs(py / h - 0.5)
    const a = Math.min(x, y), b = Math.max(x, y)
    const radius = Math.hypot(x, y)
    const tick = b - a * 0.9
    if (a < 0.052 && tick > 0.085 && b < 0.475) {
      if (a > 0.028 || tick < 0.132 || b > 0.45) return ink
      return b < 0.34 ? ivory : amber
    }
    if (a < 0.081) return 0
    if (Math.abs(radius - 0.313) < 0.046) {
      return Math.abs(radius - 0.313) < 0.021 ? ivory : ink
    }
    if (b - a < 0.105 && Math.abs(radius - 0.417) < 0.031) {
      return b - a < 0.072 && Math.abs(radius - 0.417) < 0.013 ? amber : ink
    }
    return 0
  })
  return c
}

function rally(w, h, Raster) {
  const c = new Raster(w, h, 3)
  c.disk(64, 64, 60, ink)
  c.disk(64, 64, 56, amber, 51)
  c.disk(64, 64, 49, 0xff163445)
  c.disk(64, 64, 45, 0xff112838)
  c.polygon(ink, 40, 30, 68, 30, 78, 35, 103, 35, 92, 52, 103, 68, 75, 68, 64, 63, 40, 63)
  c.polygon(amber, 61, 35, 77, 39, 96, 39, 87, 52, 96, 64, 76, 64, 61, 57)
  c.polygon(0xffba6030, 65, 36, 76, 39, 76, 64, 65, 59)
  c.polygon(ivory, 45, 34, 67, 34, 72, 36, 72, 58, 66, 56, 45, 56)
  c.stroke(ink, 13, 43, 30, 43, 92)
  c.stroke(ivory, 6, 43, 30, 43, 92)
  c.disk(43, 30, 5, ivory)
  c.polygon(jade, 59, 72, 72, 78, 85, 72, 85, 81, 72, 88, 59, 81)
  return c.resolve()
}

function tracks({ name, w, h, Raster }) {
  const c = new Raster(w, h)
  const random = randomSequence(name)
  const field = noise(random)
  const short = h < w
  const pitch = short ? 20 : 23
  c.shade((x, y) => {
    const n = field(x / w, y / h) - 0.5, grit = random() - 0.5
    const lateral = Math.abs(x - w * 0.5) - w * 0.25 + n * 2.7
    const dist = Math.abs(lateral)
    const half = short ? 20 : 27
    const end = clamp((Math.min(y, h - y) + grit * 2 - 2) / 9)
    const paper = clamp(0.82 + n * 1.2 + grit * 0.39)
    const drift = short ? lateral * 0.22 : dist * 0.57
    const row = (y + pitch + drift + n * 3 + grit) % pitch
    const split = Math.abs(dist - half * 0.62) < 1.6
    const cleat = row < pitch * 0.54 && !split
    const toe = row < pitch * 0.64 && !cleat && !split
    const depth = clamp((half - dist + grit * 3) / 2.5)
    const shoulder = 40 * clamp(1 - Math.abs(half - dist) / 10)
    const coverage = (cleat ? 143 : toe ? 75 : 34) * depth + shoulder * (1 - depth)
    return alpha(toe ? 0xffa39376 : cleat ? 0xff291f1b : 0xff534532, coverage * end * paper)
  })
  return c
}

function construction({ name, w, h, Raster }) {
  const c = new Raster(w, h)
  const mint = name.startsWith('aeon')
  const red = name.startsWith('cybran')
  const tint = mint ? 0xff7ef9c9 : red ? 0xffff876b : 0xffffce68
  c.shade((x, y) => {
    const u = x / w, v = y / h
    const offset = mint ? 0.15 * Math.sin(v * tau) : red ? (v - 0.5) * 0.48 : 0.16 * Math.cos((v - 0.5) * 10) - 0.16
    const r = Math.abs(u - 0.5 + offset)
    const hot = clamp(1 - r / 0.31) ** 1.65
    const glint = clamp(1 - Math.abs(r - 0.175) * 32)
    return alpha(mix(ink, tint, Math.sqrt(hot) + glint * 0.42), 255 * clamp(hot + glint * 0.4))
  })
  return c
}

export function world(row) {
  const { path, name, w, h, Raster } = row
  if (row.source === 'fixtures/D10/textures-extra.tsv') {
    const levels = name==='scorch_002_albedo' ? 1 : name==='scorch_005_albedo' ? 8 : 0
    if (!levels || path!=='/env/common/splats/'+name+'.dds' || w!==128 || h!==128 ||
        row.levels!==levels || row.format!=='DXT5' || row.role!=='load')
      throw new Error('Unexpected D10 ground mark or layout for '+path)
    return scorch(row)
  }
  if (row.source === 'fixtures/D09/textures-extra.tsv') {
    if (path !== '/env/common/splats/scorch_006_albedo.dds' || name !== 'scorch_006_albedo' ||
        w !== 128 || h !== 128 || row.levels !== 1 || row.format !== 'DXT5' || row.role !== 'load') {
      throw new Error('Unexpected D09 ground mark or layout for ' + path)
    }
    return scorch(row)
  }
  if (path.startsWith('/textures/particles/')) return particle(row) ?? effect(row)
  if (/^(empfluxwarheadeffect|uefnukeeffect|plume02_|quantumwarheadeffect.*_normals)/.test(name)) return discharge(row)
  if (/^(crater01_|scorch_|nuke_scorch_00[13])/.test(name)) return scorch(row)
  if (path.includes('/decals/tarmacs/')) return tarmac(row)
  if (name.startsWith('tank_treads')) return tracks(row)
  if (name === 'crosshair02d_albedo') return crosshair(w, h, Raster)
  if (name === 'rally_albedo') return rally(w, h, Raster)
  if (/^(aeon|cybran|seraphim)buildspecular$/.test(name)) return construction(row)
  if (name === 'flag02d_albedo') {
    const c = new Raster(w, h)
    c.shade((x, y) => {
      const u = x / w, v = y / h
      const stripe = Math.abs(u - 0.58 + (v - 0.5) * 0.42)
      if (u < 0.07 || stripe < 0.048) return ivory
      if (stripe < 0.103) return amber
      return mix(0xff122232, 0xff247376, 0.5 + 0.31 * Math.sin(u * tau * 2) + v * 0.12)
    })
    return c
  }
  if (name === 'commanderprint_albedo') {
    const c = new Raster(w, h, 3)
    c.polygon(0x64352c2a, 10, 12, 17, 6, 47, 6, 54, 12, 51, 48, 43, 56, 20, 56, 13, 48)
    for (const x of [14, 34]) {
      for (let j = 0; j < 5; j++) {
        const y = 11 + 8 * j
        c.polygon(0x96251f21, x, y, x + 15, y, x + 14, y + 5, x + 1, y + 5)
        c.box(x + 2, y + 5, 10, 1, 0x76775e45)
      }
    }
    return c.resolve()
  }
  if (path.includes('/splats/')) {
    const c = new Raster(w, h, 4)
    const mass = name.startsWith('mass')
    c.disk(16, 16, 15, ink)
    c.disk(16, 16, 13.8, mass ? jade : amber, 12)
    symbol(c, mass ? 'mass' : 'energy', 16, 16, 21)
    return c.resolve()
  }
  if (path.includes('/selection_bracket')) {
    const c = new Raster(w, h, 3)
    selection(c, name)
    return c.resolve()
  }
  if (name === 'attack_albedo' || name === 'assist_albedo' || name === 'move_albedo') {
    const c = new Raster(w, h, 2)
    badge(c, name)
    return c.resolve()
  }
  if (name === 'gridtest' || name === 'b_fails_to_load') {
    const c = new Raster(w, h)
    c.shade((x,y) => x % 16 < 1 || y % 16 < 1 ? ivory : ((x >> 4) + (y >> 4)) % 2 ? 0xff25404e : ink)
    if (name.startsWith('b_')) symbol(c, 'alert', w / 2, h / 2, 50, ivory, coral)
    return c
  }
  if (path.startsWith('/env/') && !/bus|car_|_car\d|dock|street|truck|building|fence|bridge|uef_|walls|wreckage\d/.test(path)) {
    return terrain(row, noise(randomSequence(path.replace(/_(albedo|normalsts|normal|normals|spec|specteam)\.dds$/, ''))))
  }
  if (path.startsWith('/textures/') || path.startsWith('/effects/nuke/') || path.includes('quantumwarheadeffect') ||
      name.includes('lookup') || name.includes('forcefield')) return effect(row)
  return armor(row)
}
