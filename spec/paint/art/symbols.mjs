import { ivory, ink, amber, jade, coral, frost, lime, violet, tau, mix } from './colors.mjs'

export function accentFor(name) {
  if (/attack|charge|nuke|missile|sacrifice|launch|stop|kills|alert|weapon|fire|retaliate|close|redcross/.test(name)) return coral
  if (/repair|mass|assist|reclaim|production|economy|enhancement/.test(name)) return lime
  if (/intel|stealth|omni|sonar|skry|teleport|vision|jamming|radar/.test(name)) return violet
  if (/guard|shield|load|transport|ferry|dock|dive/.test(name)) return frost
  if (/energy|construct|build|template|pause|clock|idle|time/.test(name)) return amber
  return jade
}

const aliases = {
  'ping-attack': 'attack', 'ping-move': 'move', 'ping-marker': 'marker', 'ping-alert': 'alert',
  'military-radar': 'radar', pinned: 'pin', time: 'clock', build: 'construct',
  capture: 'convert', default: 'control', observer: 'vision',
  missiles: 'tactical', message: 'radio', allied: 'diplomacy',
  'attack-coordinated': 'attack', attack_coordinated: 'attack', launch: 'launch-tactical',
}

export function symbol(canvas, id, cx, cy, size, base = ivory, accent = accentFor(id), dark = ink) {
  const k = size / 24
  const map = pts => pts.map((v, i) => (i % 2 ? cy : cx) + v * k)
  const p = (col, ...pts) => canvas.polygon(col, ...map(pts))
  const l = (col, w, ...pts) => canvas.stroke(col, w * k, ...map(pts))
  const o = (col, x, y, radius, stroke = radius) =>
    canvas.disk(cx + x * k, cy + y * k, radius * k, col, Math.max(0, radius - stroke) * k)
  const b = (col, x, y, w, h) => canvas.box(cx + x * k, cy + y * k, w * k, h * k, col)
  const arc = (col, w, x, y, r, from, to) => {
    const points = []
    for (let i = 0; i <= 20; i++) {
      const t = tau * (from + (to - from) * i / 20)
      points.push(x + r * Math.cos(t), y + r * Math.sin(t))
    }
    l(col, w, ...points)
  }
  const sub = (name, x, y, width) => symbol(canvas, name, cx + k * x, cy + k * y, k * width, base, accent, dark)
  const chevron = (color, dx, dy, x, y) => l(color, 3, x - dx + dy, y - dy - dx, x, y, x - dx - dy, y - dy + dx)
  const name = aliases[id] ?? id
  const enabled = name.replace(/-disabled?$/, '')
  switch (enabled) {
    case 'attack':
      o(accent, 0, 0, 9.6, 2.6)
      o(accent, 0, 0, 2.2)
      for (const s of [-1, 1]) {
        l(base, 2.2, 4.8 * s, 0, 11 * s, 0)
        l(base, 2.2, 0, 4.8 * s, 0, 11 * s)
      }
      break
    case 'area-assist':
    case 'assist':
      o(base, 0, 0, 11, 1.8)
      sub('redcross', 0, 0, 15)
      break
    case 'move':
      p(base, -7, -6, 10, -10, 6, 7, 2, 1, -4, 7, -7, 4, -1, -2)
      l(accent, 2.3, -10, 2, -10, 10, -2, 10)
      break
    case 'stop':
      p(accent, -4, -10, 4, -10, 10, -4, 10, 4, 4, 10, -4, 10, -10, 4, -10, -4)
      b(dark, -6, -2.5, 12, 5)
      b(base, -5.5, -1.7, 11, 3.4)
      break
    case 'shield':
    case 'shield-personal':
    case 'guard':
      p(base, -10, -8, 0, -11, 10, -8, 9, 3, 6, 7, 0, 11.5, -6, 7, -9, 3)
      p(dark, -7, -6, 0, -8, 7, -6, 6, 2, 4, 5, 0, 8, -4, 5, -6, 2)
      if (enabled === 'guard') l(accent, 2.7, -4, -1, -1, 2, 4, -4)
      else if (enabled === 'shield-personal') o(accent, 0, -1, 3.7)
      else p(accent, 0, -6, 5, -4, 4, 2, 0, 6)
      break
    case 'shield-dome':
      arc(base, 2.5, 0, 2, 10, 0.5, 1)
      b(base, -11, 5, 22, 2.5)
      sub('shield', 0, 0, 10)
      break
    case 'construct':
      p(base, -11, -5, -6, -10, 4, -10, 5, -8, 9, -8, 9, -2, 5, -2, 4, 0, -3, 0, -3, -5)
      p(accent, -2, 1, 3, 1, 2, 10, -3, 11)
      b(accent, -10, 4, 6, 2)
      b(accent, -8, 2, 2, 6)
      break
    case 'repair':
      p(base, -11, 6, 0, -4, 1, -8, 5, -11, 7, -11, 4, -6, 6, -4, 11, -7, 11, -5, 8, -1, 4, 0, -6, 11, -10, 10)
      o(dark, -7, 7, 1.7)
      sub('redcross', 6.5, 6.5, 11)
      break
    case 'redcross':
      b(accent, -3.5, -10, 7, 20)
      b(accent, -10, -3.5, 20, 7)
      break
    case 'reclaim':
      arc(base, 2.4, 0, 0, 9, 0.06, 0.45)
      arc(base, 2.4, 0, 0, 9, 0.56, 0.95)
      p(base, 3, -4, 10, -1, 11, -9)
      p(base, -3, 4, -10, 1, -11, 9)
      sub('mass', 0, 0, 11)
      break
    case 'mass':
      p(accent, -10, -5, 0, -11, 10, -5, 10, 5, 0, 11, -10, 5)
      p(base, -9, -5, 0, -10, 9, -5, 0, 0)
      p(mix(accent, dark, 0.34), 1, 1, 9, -4, 9, 4, 1, 9)
      l(dark, 1.4, -10, -5, 0, 0.5, 10, -5)
      l(dark, 1.4, 0, 1, 0, 10)
      break
    case 'energy':
    case 'overcharge':
      if (enabled === 'overcharge') o(base, 0, 0, 10, 2.1)
      p(accent, 2, -11, 9, -11, 2, -2, 8, -2, -6, 12, -2, 2, -8, 2)
      p(base, 3, -10, 6, -10, -4, 0, -5, 0)
      break
    case 'clock':
    case 'idle':
      o(base, 0, 0, 10.4, 2.2)
      if (enabled === 'idle') sub('pause', 0, 0, 14)
      else l(accent, 2.5, 0, -5, 0, 0, 4, 3)
      break
    case 'patrol':
      arc(base, 3, 0, 0, 8, 0.75, 1.26)
      arc(accent, 3, 0, 0, 8, 0.25, 0.76)
      p(base, 1, 3, -5, 8, 1, 12)
      p(accent, -1, -3, 5, -8, -1, -12)
      o(base, 0, 0, 2)
      break
    case 'convert':
      p(base, -10, -10, 9, -10, 5, -5, 9, 0, -7, 0, -7, 11, -10, 11)
      l(accent, 2.4, -2, 6, 8, 6)
      chevron(accent, 3.5, 0, 9, 6)
      break
    case 'deploy':
    case 'unload':
    case 'unload02':
    case 'load': {
      const dir = enabled === 'load' ? -1 : 1
      l(base, 2.8, -10, 2, -10, 8, 10, 8, 10, 2)
      l(accent, 3.3, 0, -3 - 6 * dir, 0, -3 + 6 * dir)
      chevron(accent, 0, 5 * dir, 0, -3 + 6 * dir)
      if (enabled === 'unload02') b(accent, -5, 10, 10, 2)
      if (enabled === 'deploy') for (const x of [-10, 10]) b(base, x - 1, -10, 2, 6)
      break
    }
    case 'transport':
      p(base, -11, -2, -5, -7, 7, -7, 11, -3, 11, 4, -11, 4)
      b(dark, -7, -3, 5, 3)
      b(accent, 1, -3, 7, 3)
      for (const x of [-6, 6]) o(accent, x, 7, 2.5)
      break
    case 'ferry':
      for (const s of [-1, 1]) {
        const col = s > 0 ? base : accent
        l(col, 3, -9 * s, -5 * s, 8 * s, -5 * s)
        chevron(col, 4.5 * s, 0, 10 * s, -5 * s)
      }
      break
    case 'dive':
      l(base, 2, -11, -5, -7, -8, -3, -5, 1, -8, 5, -5, 9, -8)
      l(accent, 3, 0, -1, 0, 9)
      chevron(accent, 0, 5, 0, 9)
      break
    case 'dock':
      o(base, 0, -7, 3.5, 2)
      l(base, 2.4, 0, -4, 0, 10)
      b(accent, -6, -3, 12, 2)
      l(base, 2.4, -10, 2, -6, 7, 0, 10, 6, 7, 10, 2)
      for (const s of [-1,1]) p(accent, s * 11, 7, s * 11, 0, s * 5, 2)
      break
    case 'drone':
    case 'toggle-weapon-air':
      p(base, -11, 2, -3, -4, -2, -9, 0, -11, 2, -9, 3, -4, 11, 2, 11, 6, 2, 3, 1, 7, -1, 7, -2, 3, -11, 6)
      if (enabled === 'drone') for (const s of [-1,1]) o(accent, 8 * s, -6, 3, 1.7)
      else b(accent, -4, 8, 8, 2)
      break
    case 'enhancement':
      for (const y of [3, 10]) p(y === 3 ? base : accent, -10, y, 0, y - 8, 10, y, 10, y - 5, 0, y - 13, -10, y - 5)
      break
    case 'toggle-weapon':
    case 'toggle-weapon-direct':
    case 'activate-weapon':
    case 'toggle-weapon-aa':
    case 'hold-fire':
    case 'stand-ground':
    case 'return-fire':
    case 'retaliate':
      p(base, -10, 7, -10, 2, -6, -2, -2, -2, 7, -11, 11, -7, 2, 2, 2, 7)
      b(accent, -11, 8.5, 17, 2.5)
      if (enabled === 'hold-fire') {
        l(dark, 5, -9, -9, 9, 9)
        l(accent, 3, -9, -9, 9, 9)
      } else if (enabled === 'stand-ground') b(base, 7, 0, 3, 11)
      else if (enabled === 'return-fire' || enabled === 'retaliate') {
        l(accent, 2.4, 0, -9, -9, -9, -6, -5)
        if (enabled === 'retaliate') b(accent, 8, 0, 3, 7)
      } else if (enabled === 'toggle-weapon-aa') sub('toggle-weapon-air', -6, -7, 10)
      else if (enabled === 'activate-weapon') sub('redcross', -6, -7, 11)
      else if (enabled === 'toggle-weapon-direct') l(accent, 2.5, -10, -8, -1, -8)
      break
    case 'radar':
    case 'intel':
    case 'intel-counter':
    case 'omni':
    case 'sonar':
    case 'jamming':
      if (enabled === 'radar' || enabled === 'omni' || enabled === 'sonar') {
        o(base, 0, 0, 10.7, 2.1)
        o(accent, 0, 0, 2)
        if (enabled !== 'radar') o(accent, 0, 0, 6.1, 1.5)
        if (enabled !== 'sonar') {
          p(accent, 0, 0, 1, -8, 4, -7, 7, -4)
          o(base, -4, 4, 1.6)
        }
      } else {
        for (const side of [0, 0.5]) for (const r of [6.4, 10.7]) arc(base, 2, 0, -1, r, side - 0.10, side + 0.10)
        if (enabled === 'jamming') sub('energy', 0, 0, 16)
        else {
          o(accent, 0, -1, 3)
          p(accent, -4, 10, 0, -1, 4, 10)
          if (enabled === 'intel-counter') b(accent, -4, -10, 8, 3)
        }
      }
      break
    case 'stealth':
    case 'stealth-personal':
    case 'stealth-field':
      sub('vision', 0, 1, enabled === 'stealth' ? 23 : 18)
      l(dark, 5, -9, 9, 8, -8)
      l(accent, 2.5, -9, 9, 8, -8)
      if (enabled === 'stealth-field') arc(base, 1.8, 0, 0, 11, 0.53, 0.93)
      if (enabled === 'stealth-personal') o(accent, -6, -7, 2.5)
      break
    case 'skry-target':
    case 'skry-toggle':
    case 'vision':
      p(base, -12, 0, -6, -6, 0, -8, 6, -6, 12, 0, 6, 6, 0, 8, -6, 6)
      o(dark, 0, 0, 6)
      o(accent, 0, 0, 3.7)
      o(base, -1, -1, 1.5)
      if (enabled === 'skry-target') for (const y of [-10, 10]) b(accent, -1.5, y - 2, 3, 4)
      if (enabled === 'skry-toggle') b(accent, -6, 9, 12, 2.5)
      break
    case 'tactical':
    case 'launch-tactical':
    case 'silo-build-tactical':
      p(base, -3, 4, -8, 8, -8, 3, -4, -1, -4, -7, 0, -12, 4, -7, 4, -1, 8, 3, 8, 8, 3, 4)
      b(accent, -3, -6, 6, 3)
      if (enabled === 'launch-tactical') p(accent, -2.5, 5, 2.5, 5, 0, 12)
      if (enabled === 'silo-build-tactical') b(accent, -10, 9, 20, 2)
      break
    case 'nuke':
    case 'launch-nuke':
    case 'silo-build-nuke': {
      const center = enabled === 'nuke' ? 0 : -2
      for (let j = 0; j < 3; j++) {
        const a = j / 3 + 1 / 6
        arc(base, 5.3, 0, center, 7, a, a + 0.16)
      }
      o(accent, 0, center, 3)
      if (enabled === 'silo-build-nuke') b(accent, -10, 9, 20, 2)
      if (enabled === 'launch-nuke') for (const x of [-9, 9]) chevron(accent, 0, -3, x, 6)
      break
    }
    case 'production':
      p(base, -10, -1, -3, -6, -3, -2, 4, -7, 4, -2, 6, -2, 6, -10, 10, -10, 10, 9, -10, 9)
      b(dark, -7, 2, 14, 5)
      for (const x of [-6, -1, 4]) b(accent, x, 3, 2, 3)
      break
    case 'sacrifice':
      p(base, -10, -3, -4, -4, 0, -11, 4, -4, 10, -3, 5, 2, 6, 9, 0, 6, -6, 9, -5, 2)
      p(accent, -4, -1, 0, -5, 4, -1, 0, 5)
      break
    case 'teleport':
      arc(base, 2.8, 0, 0, 9.5, 0.31, 0.69)
      arc(base, 2.8, 0, 0, 9.5, -0.19, 0.19)
      p(accent, -5, 0, 0, -10, 5, 0, 0, 10)
      break
    case 'play':
      p(base, -6, -10, 10, 0, -6, 10)
      break
    case 'pause':
      b(base, -7, -9, 5, 18)
      b(base, 2, -9, 5, 18)
      break
    case 'left':
    case 'right':
    case 'up':
    case 'down':
      chevron(base, enabled === 'left' ? -7 : enabled === 'right' ? 7 : 0,
        enabled === 'up' ? -7 : enabled === 'down' ? 7 : 0,
        enabled === 'left' ? -4 : enabled === 'right' ? 4 : 0,
        enabled === 'up' ? -4 : enabled === 'down' ? 4 : 0)
      break
    case 'back':
    case 'forward':
    case 'fforward':
    case 'rewind': {
      const s = enabled === 'back' || enabled === 'rewind' ? -1 : 1
      if (enabled === 'back' || enabled === 'forward') p(base, -6 * s, -8, 7 * s, 0, -6 * s, 8)
      else for (const x of [-10, 0]) p(base, x * s, -8, (x + 10) * s, 0, x * s, 8)
      break
    }
    case 'mid':
    case 'menu':
      for (const y of [-7, 0, 7]) b(base, -10, y - 1.5, 20, 3)
      break
    case 'infinite':
      for (const s of [-1, 1]) o(base, s * 5.5, 0, 6.5, 2.8)
      break
    case 'team-color':
      o(base, -4, -4, 6)
      o(accent, 5, -2, 6)
      o(mix(coral, base, 0.12), -1, 5, 6)
      break
    case 'close':
      l(base, 3.2, -7, -7, 7, 7)
      l(base, 3.2, 7, -7, -7, 7)
      break
    case 'pin':
      p(base, -10, 10, -4, 0, -7, -3, -1, -4, 3, -8, 2, -10, 5, -11, 11, -5, 10, -2, 8, -3, 4, 1, 3, 7, 0, 4)
      break
    case 'alert':
      p(accent, -12, 9, 0, -11, 12, 9)
      b(dark, -1.4, -4, 2.8, 7)
      o(dark, 0, 6, 1.5)
      break
    case 'marker':
      o(base, 0, -3, 8)
      p(base, -7, 0, 7, 0, 0, 12)
      o(dark, 0, -3, 4)
      o(accent, 0, -3, 2)
      break
    case 'config':
      o(base, 0, 0, 8.5, 4)
      for (let i = 0; i < 8; i++) l(base, 3, 0, 0, 9.5 * Math.cos(i * tau / 8), 9.5 * Math.sin(i * tau / 8))
      o(dark, 0, 0, 4)
      o(accent, 0, 0, 1.8)
      break
    case 'economy':
      for (let i = 0; i < 3; i++) b(i === 2 ? accent : base, -10 + 7 * i, 1 - i * 5, 5, 8 + i * 5)
      break
    case 'radio':
      p(base, -10, -9, 10, -9, 10, 5, -2, 5, -8, 11, -8, 5, -10, 5)
      b(dark, -7, -5, 14, 2)
      b(dark, -7, -1, 9, 2)
      break
    case 'control':
    case 'template':
      for (const x of [-9, 1]) for (const y of [-9, 1]) b(x === 1 && y === -9 ? accent : base, x, y, 8, 8)
      break
    case 'diplomacy':
      for (const s of [-1, 1]) {
        const col = s === 1 ? base : accent
        o(col, s * 5, -5, 4)
        p(col, s, 9, s, 2, 5 * s, 0, 10 * s, 2, 11 * s, 9)
      }
      break
    case 'fuel':
      p(base, 0, -12, 7, -2, 8, 4, 5, 9, 0, 11, -5, 9, -8, 4, -7, -2)
      l(dark, 2, -5, 2, -4, 5, -2, 7)
      break
    case 'kills':
      o(base, 0, -2, 9)
      b(base, -5, 2, 10, 8)
      for (const s of [-1,1]) {
        o(dark, s * 3.5, -1, 2.6)
        b(dark, 2 * s - 0.6, 6, 1.2, 5)
      }
      break
    case 'tank':
      b(base, -11, 3, 20, 6)
      b(accent, -8, -3, 11, 5)
      l(base, 2.5, 0, -2, 10, -6)
      for (const x of [-8, -2, 4]) o(dark, x, 6, 1.5)
      break
    case 'question-mark':
      arc(base, 3, 0, -4, 5.4, 0.54, 1.2)
      l(base, 3, 3, 0, 0, 3, 0, 4)
      o(accent, 0, 9, 1.8)
      break
    case 'aeon':
      o(base, 0, 0, 11, 2.4)
      p(base, 0, -7, 5, 1, 0, 7, -5, 1)
      break
    case 'cybran':
      for (const s of [-1, 1]) p(base, 10 * s, -9, 3 * s, -4, 3 * s, 4, 10 * s, 9, 6 * s, 0)
      b(base, -1.5, -11, 3, 22)
      break
    case 'uef':
      for (const s of [-1, 1]) p(base, 2 * s, 10, 2 * s, -8, 11 * s, -8, 11 * s, -2, 6 * s, -2, 6 * s, 6)
      break
    case 'seraphim':
      for (const s of [-1, 1]) p(base, -10 * s, -7 * s, 3 * s, -11 * s, 0, -5 * s, 9 * s, -3 * s, -5 * s, -1 * s)
      break
    default: throw new Error('Unknown symbol ' + name)
  }
  if (enabled !== name) {
    l(dark, 5, 9, -9, -9, 9)
    l(accent, 2.4, 9, -9, -9, 9)
  }
}
