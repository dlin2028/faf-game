import { ivory, ink, coral, jade, tau, mix } from './colors.mjs'
import { accentFor, symbol } from './symbols.mjs'

const frames = {
  attack: 11, capture: 9, construct02: 14, guard: 10, load: 14, message: 11,
  move: 12, overcharge: 8, patrol: 5, reclaim02: 23, repair: 7,
  sacrifice: 13, selectable: 7, unload: 14,
}
const axes = { n_s: [0, 1], w_e: [1, 0], ne_sw: [0.8, -0.8], nw_se: [0.8, 0.8] }

function resize(c, vectors) {
  for (const [color, w] of [[ink, 5.5], [ivory, 2.5]]) {
    for (const [x, y] of vectors) {
      c.stroke(color, w, 16 - 13 * x, 16 - 13 * y, 16 + 13 * x, 16 + 13 * y)
      for (const s of [-1, 1]) c.stroke(color, w,
        16 + 8 * s * x + 4 * y, 16 + 8 * s * y - 4 * x,
        16 + 13 * s * x, 16 + 13 * s * y,
        16 + 8 * s * x - 4 * y, 16 + 8 * s * y + 4 * x)
    }
  }
  c.disk(16, 16, 3, ink)
  c.disk(16, 16, 1.8, jade)
}

function pointer(c, color, pulse) {
  c.polygon(ink, 0, 0, 22, 14, 14, 16, 20, 25, 13.5, 29, 8, 19, 1, 25)
  c.polygon(ivory, 1.6, 2.8, 18.5, 13.5, 11.5, 15, 17.5, 24.5, 14, 26.5, 8.3, 16.5, 2.7, 21)
  c.polygon(0xff226274, 4, 7, 14, 13, 10, 14, 8.5, 14.8, 4.6, 18)
  c.polygon(color, 4, 7, 14, 13, 9, 13.8)
  c.stroke(ink, 4, 15, 4, 23 + pulse, 4, 23 + pulse, 9)
  c.stroke(color, 2, 15, 4, 23 + pulse, 4, 23 + pulse, 9)
}

export function cursor(name, Raster) {
  const c = new Raster(32, 32, 4)
  const alt = /^attack\d/.test(name)
  const family = name.replace(/-?\d\d$|-invalid$/, '')
  const action = family.replace(/02$/, '')
  const invalid = name.endsWith('-invalid')
  const frame = Number(name.match(/\d\d$/)?.[0] ?? 0)
  const phase = frame ? (frame - 1) * tau / (alt ? 8 : frames[family]) : 0
  const color = invalid ? coral : accentFor(action)
  if (axes[name]) resize(c, [axes[name]])
  else if (name === 'move_window' || name === 'waypoint-drag') {
    resize(c, [axes.n_s, axes.w_e])
    if (name === 'waypoint-drag') c.disk(16, 16, 7, jade, 5.5)
  }
  else if (action === 'selectable' || action === 'waypoint-hover') {
    pointer(c, color, frame ? Math.sin(phase + 0.34) * 2.5 : 0)
    if (action === 'waypoint-hover') symbol(c, 'marker', 24, 23, 14)
  } else {
    const r = 12 + Math.sin(phase) * 0.6
    c.disk(16, 16, r + 1.5, 0xa6071320)
    c.disk(16, 16, r + 1.5, ink, r - 2.5)
    c.disk(16, 16, r + 0.2, color, r - 1.1)
    for (let i = 0; i < 4; i++) {
      const t = i * tau / 4 + (alt || action === 'attack_coordinated' ? tau / 8 : 0)
      const x = Math.cos(t), y = Math.sin(t)
      c.stroke(ink, 4, 16 + x * 10, 16 + y * 10, 16 + x * 14, 16 + y * 14)
      c.stroke(ivory, 2, 16 + x * 10, 16 + y * 10, 16 + x * 14, 16 + y * 14)
    }
    if (frame) {
      const x = 16 + Math.cos(phase) * 12, y = 16 + Math.sin(phase) * 12
      c.disk(x, y, 2.8, ink)
      c.disk(x, y, 1.9, mix(ivory, color, 0.2))
    }
    if (action.includes('coordinated')) c.disk(16, 16, 8.9, ivory, 8.1)
    symbol(c, action, 16, 16, 16.5)
  }
  if (invalid) {
    c.disk(24, 24, 8, ink)
    c.disk(24, 24, 6.6, coral)
    c.stroke(ink, 2.3, 21, 21, 27, 27)
    c.stroke(ink, 2.3, 27, 21, 21, 27)
  }
  return c.resolve()
}
