import { ivory, ink, amber, frost, jade, coral, lime, clamp, alpha, mix } from './colors.mjs'
import { accentFor, symbol } from './symbols.mjs'
import { cursor } from './cursors.mjs'
import { loadingScene } from './scene.mjs'
import { orbitalScene } from './orbital.mjs'
import { lobby } from './lobby.mjs'
import { resultControl } from './result.mjs'
import { playbackControl } from './playback.mjs'

const skins = {
  common: [0xff2b5360, jade],
  aeon: [0xff28594f, 0xff95efd0],
  uef: [0xff285165, 0xff75dff7],
  cybran: [0xff454554, 0xffff976b],
  seraphim: [0xff454765, 0xffefc589],
}

function bevel(c, skin, edges, cut, state = '', glow = false, inset = 0, sideInset = 0) {
  const [steel, lamp] = skins[skin]
  const { w, h } = c
  const hover = /_over|_on/.test(state), down = /_down/.test(state)
  const selected = /_sel/.test(state), disabled = /_dis/.test(state)
  const button = state !== ''
  const highlight = selected ? amber : lamp
  const rim = disabled ? mix(steel, lamp, 0.14) : selected || hover || down ? highlight : mix(steel, ivory, button ? 0.35 : 0.21)
  const top = down ? 0xff061622 : disabled ? mix(ink, steel, 0.52) : hover ? mix(steel, lamp, 0.3) : steel
  const bottom = down ? steel : disabled ? 0xff101a20 : selected ? 0xff382c21 : 0xff0c202d
  const left = edges.includes('l'), right = edges.includes('r')
  const upper = edges.includes('t'), lower = edges.includes('b')
  c.shade((x, y) => {
    const dx = Math.min(left ? x - 1 - sideInset : 999, right ? w - x - 1 - sideInset : 999)
    const dy = Math.min(upper ? y - 1 - inset : 999, lower ? h - y - 1 - inset : 999)
    const edge = Math.min(dx, dy, (dx + dy - cut) * 0.707)
    if (glow) return alpha(highlight, 225 * clamp(1 - Math.abs(edge - 3) / 9) ** 2)
    if (edge < -0.5 || (inset && dy < 0)) return 0
    if (edge < 1) return 0xff050e16
    if (edge < 2.15) return rim
    const bright = (dx < dy ? x < w / 2 : y < h / 2)
    if (edge < 3.2) return bright ? mix(top, ivory, 0.19) : 0xff0d1e29
    if (edge < 4.1) return button ? mix(top, ink, 0.4) : ink
    if (!button) {
      const depth = edges.includes('t') && edges.includes('b') ? 1 - y / h : 0.35
      const face = mix(0xff091722, steel, 0.06 + 0.18 * depth + clamp((8 - edge) / 4) * 0.19)
      return alpha(face, edges.length === 4 ? 242 : 229)
    }
    const t = y / h
    const shine = t < 0.46 ? 0.052 : 0
    const sheen = clamp(1 - Math.abs(x / w - 0.4) * 2) * 0.035
    return mix(mix(top, bottom, t), ivory, shine + sheen)
  })
  if (button && w >= 28 && h >= 24) {
    const width = selected ? w * 0.64 : w * 0.28
    c.box((w - width) * 0.5, h - 5 - inset, width, 2, selected || hover ? highlight : mix(rim, ink, 0.37))
  }
}

function cornerDetail(c, edges, lamp, inset = 0) {
  const x = edges.includes('l') ? 1 : -1, y = edges.includes('t') ? 1 : -1
  const a = x > 0 ? 0 : c.w, b = y > 0 ? inset : c.h - inset
  c.stroke(ink, 4, a + x * 9, b + y * 14, a + x * 14, b + y * 9)
  c.stroke(lamp, 1.7, a + x * 9, b + y * 14, a + x * 14, b + y * 9)
}

function border(c, skin, group, name) {
  const edge = name.split('_brd_').at(-1)
  const edges = {
    ul: 'tl', ur: 'tr', ll: 'bl', lr: 'br', horz_um: 't', horz_uml: 't', horz_umr: 't',
    lm: 'b', horz_lm: 'b', vert_l: 'l', vert_r: 'r', m: '',
  }[edge]
  const glow = group.includes('glow')
  const mini = group.includes('mini-map')
  const inset = group === 'options-panel' ? Math.max(0, c.h - 28) : 0
  bevel(c, skin, edges, mini ? 7 : 9, '', glow, inset)
  if (!glow && edges.length === 2 && c.w >= 20 && c.h >= 20) cornerDetail(c, edges, skins[skin][1], inset)
  if (edge === 'horz_uml' || edge === 'horz_umr') {
    const x = edge === 'horz_uml' ? 1 : c.w - 1
    c.stroke(skins[skin][1], 1.2, x, 3, c.w - x, 4.5)
  }
  if (!mini && edge === 'm') {
    const fill = c.pixels[0]
    const deep = group.includes('chat') ? 0xff34536c : 0xff366453
    c.shade((x, y) => alpha(mix(fill, deep, Math.abs(x - y) < 1.25 ? 0.09 : 0), 229))
  }
  if (mini && !glow && edge === 'm') {
    // The map is composited by the client. Keep the center unobstructed.
    c.shade((x, y) => alpha(skins[skin][0], (x < 2 || y < 2) ? 18 : 8))
  }
}

function bracket(c, skin, group, name) {
  const right = /right/.test(group) || /-r_bmp/.test(name)
  const [steel, lamp] = skins[skin]
  const top = name.endsWith('_t'), bottom = name.endsWith('_b')
  const thin = /energy/.test(group + name)
  const band = thin ? 4.6 : 6.4
  c.shade((u, v) => {
    const x = (right ? c.w - u : u) - 1
    const y = (bottom ? c.h - v : v) - 1
    const tip = (top || bottom) && x > 9 ? clamp((c.w - 1 - x) / 9) : 1
    const edge = top || bottom ? Math.min(x, y, (x + y - 8) * 0.707) : x
    if (Math.abs(edge - band / 2) > band / 2 * tip) return 0
    if (edge < 1 || edge > band - 1.1) return ink
    if (edge < 2.2) return mix(lamp, steel, 0.28)
    return mix(steel, ink, (edge - 2.4) / band)
  })
}

function bar(c, name, skin) {
  const back = /back|_bg/.test(name)
  const color = back ? 0xff0a1824 : name.includes('red') ? coral : name.includes('energy') ? 0xffffb840 : name.includes('shield') ? frost
    : name.includes('mass') ? lime : name.includes('fuel') ? amber : 0xff66eb96
  c.shade((x, y) => {
    const t = y / c.h
    const edge = Math.min(t, 1 - t) * c.h
    if (edge < 1 && c.h > 4) return ink
    if (edge < 2 && c.h > 6) return back ? 0xff44647a : mix(color, ink, 0.5)
    if (back) return mix(ink, skins[skin][0], t * 0.67)
    const face = mix(color, ink, t * 0.34 + (x % 12 < 1 ? 0.22 : 0))
    if (t < 0.25) return mix(face, skins[skin][1], 0.25)
    return t < 0.43 ? mix(face, ivory, 0.27) : face
  })
}

function handle(c, skin, name) {
  const edge = name.match(/handle-(..)_/)[1]
  const right = edge[1] === 'r', bottom = edge[0] === 'l'
  const lamp = name.includes('over') ? ivory : skins[skin][1]
  const factor = name.includes('down') ? 2 : 0
  c.shade((x, y) => {
    const u = (right ? c.w - x : x) - 1
    const v = (bottom ? c.h - y : y) - 1
    const dist = u + v
    if (dist < 8 || dist > 34 || u < 0 || v < 0) return 0
    if (dist < 10 || dist > 32 || u < 2 || v < 2) return ink
    if (dist < 12) return lamp
    if (dist > 14 + factor && dist < 29 && (dist - factor) % 5 < 2 && u > 4 && v > 4) return lamp
    return skins[skin][0]
  })
}

export function selection(c, name) {
  const color = /enemy/.test(name) ? coral : /neutral/.test(name) ? ivory : jade
  const bright = /highlighted/.test(name)
  const size = c.w
  if (name === 'selection') {
    c.disk(size / 2, size / 2, size * 0.48, ink, size * 0.435)
    c.disk(size / 2, size / 2, size * 0.47, ivory, size * 0.445)
    return
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const u = f => size * (0.5 + x * f), v = f => size * (0.5 + y * f)
    const points = [u(0.24), v(0.45), u(0.395), v(0.45), u(0.45), v(0.395), u(0.45), v(0.24)]
    c.stroke(ink, size * 0.077, ...points)
    c.stroke(bright ? ivory : color, size * (bright ? 0.054 : 0.037), ...points)
    if (bright) c.disk(u(0.34), v(0.34), size * 0.045, color)
  }
}

function buttonIcon(group, name) {
  const id = name.split('_btn')[0].replace(/^arrow-(up|down)_.*/, '$1').replace(/_(off|on)$/, '')
  if (group === 'widgets02' || /empty/.test(id)) return null
  if (group === 'filter-arrow_btn') return 'down'
  if (group === 'avatar-arrow_btn') return id.endsWith('open') ? 'left' : 'right'
  if (id.startsWith('tab-')) {
    const open = id.endsWith('open')
    if (group === 'tab-t-btn') return open ? 'down' : 'up'
    return (group === 'tab-l-btn') === open ? 'right' : 'left'
  }
  return id
}

function buildTab(c, skin, name) {
  const line = { top: 0, mid: 1, bot: 2 }[name.split('_')[0]]
  const selected = name.includes('_sel')
  const disabled = name.includes('_dis')
  const lamp = disabled ? 0xff536473 : selected ? amber : skins[skin][1]
  const cy = 24 + (name.includes('_down') ? 1 : 0)
  bevel(c, skin, 'lrtb', 7, name, false, 7)
  for (let i = 2; i >= 0; i--) {
    const y = cy + (i - 1) * 6
    const color = line === i ? lamp : disabled ? 0xff313c46 : 0xff638391
    c.polygon(ink, 20, y, 38, y - 7.8, 56, y, 56, y + 5, 38, y + 13, 20, y + 5)
    c.polygon(color, 22, y, 38, y - 6, 54, y, 38, y + 6)
    c.polygon(mix(color, ink, 0.42), 22, y + 0.5, 38, y + 6, 38, y + 10, 22, y + 4)
    c.polygon(mix(color, ink, 0.25), 54, y + 0.5, 38, y + 6, 38, y + 10, 54, y + 4)
  }
  for (let j = 0; j < 3; j++) {
    const y = cy + 2 + (j - 1) * 6
    c.box(10, y, 4, 2, line === j ? lamp : 0xff536979)
  }
  if (line !== 0) {
    const y = cy + (line - 1) * 6
    c.stroke(lamp, 2.4, 23, y + 3, 38, y + 9, 53, y + 3)
  }
}

function buildPanel(c, skin, name) {
  const edges = 'tb' + (name.endsWith('_l') ? 'l' : name.endsWith('_r') ? 'r' : '')
  bevel(c, skin, edges, 7)
  if (name.includes('panel_s_bmp')) c.box(0, c.h - 4, c.w, 1.1, skins[skin][1])
  if (c.h !== 140) return
  if (name.endsWith('_m2')) {
    const stride = c.w * c.scale
    for (let y = 0; y < 29 * c.scale; y++) for (let x = 0; x < stride; x++) {
      const i = y * stride + x
      const u = (stride - x - 0.5) / c.scale - 1, v = (y + 0.5) / c.scale - 1
      const edge = Math.min(u, (u + v - 8) * 0.707)
      if (edge < 0) c.pixels[i] = 0
      else if (edge < 1 || (edge >= 2.5 && edge < 4)) c.pixels[i] = ink
      else if (edge < 2.5) c.pixels[i] = skins[skin][1]
    }
  }
  c.box(0, 28, c.w, 1.4, ink)
  c.box(0, 29.4, c.w, 1, 0xff355366)
}

function button(c, skin, group, name) {
  const { w, h } = c
  const id = buttonIcon(group, name)
  const disabled = name.includes('_dis') || name.endsWith('_off')
  const base = disabled ? 0xff758a94 : ivory
  const accent = disabled ? 0xff617783 : accentFor(id ?? name)
  const cy = h * 0.5 + (name.includes('_down') ? 1.4 : -0.5)
  const side = group === 'options_tab' ? 2.9 : group === 'mfd_btn' ? 4.3 : group === 'filter-arrow_btn' ? 3.8 : 0
  const inset = group === 'mfd_btn' || group === 'filter-arrow_btn' ? 1.3 : 0
  bevel(c, skin, 'lrtb', Math.min(7, w * 0.16), name, false, inset, side)
  if (id === null) {
    if (group === 'orders') {
      c.disk(w / 2, cy, 9, 0xff102734)
      c.disk(w / 2, cy, 8, 0xff355362, 6.5)
      if (/advanced/.test(name)) c.disk(w / 2, cy, 3, 0xff385565)
      if (name.endsWith('_slot')) c.box(w / 2 - 6, h - 11, 12, 1, 0xff567078)
    }
    return
  }
  if (/^t[1-4]$/.test(id)) {
    const count = Number(id[1])
    const width = count === 4 ? 3 : 4
    const left = (w - count * (width + 2) + 2) / 2
    for (let i = 0; i < count; i++) c.box(left + i * (width + 2), cy - 7, width, 14, i === count - 1 ? accent : base)
    return
  }
  if (group === 'avatar-arrow_btn') {
    const direction = id === 'left' ? -1 : 1
    c.polygon(base, w / 2 - direction * 2.5, cy - 5, w / 2 + direction * 2.7, cy, w / 2 - direction * 2.5, cy + 5)
    return
  }
  if (group === 'camera-btn') c.disk(w / 2, cy, 8.5, skins[skin][1], 7.4)
  if (name.startsWith('tab-open')) {
    const left = group === 'tab-l-btn'
    if (group !== 'tab-t-btn') c.box(left ? w - 5 : 4, h / 2 - 4, 1, 8, disabled ? base : skins[skin][1])
  }
  const size = Math.min(w, h) * (w < 28 ? 0.64 : 0.655)
  symbol(c, id, w / 2, cy + 1.3, size, ink, ink)
  symbol(c, id, w / 2, cy, size, base, accent)
}

export function badge(c, name) {
  const id = name.split('_')[0]
  const k = Math.min(c.w, c.h)
  c.disk(c.w / 2, c.h / 2, k * 0.46, alpha(ink, 208))
  c.disk(c.w / 2, c.h / 2, k * 0.44, accentFor(id), k * 0.405)
  symbol(c, id, c.w / 2, c.h / 2, k * 0.64)
}

function powerPlant(c) {
  const alloy = 0xff9dbac2, shade = 0xff3c6374
  c.polygon(ink, 8, 33, 20, 24, 40, 24, 54, 33, 54, 44, 40, 53, 20, 53, 8, 44)
  c.polygon(alloy, 9, 33, 20, 26, 40, 26, 52, 33, 52, 39, 40, 46, 20, 46, 9, 39)
  c.polygon(shade, 14, 34, 22, 28, 39, 28, 47, 34, 47, 37, 39, 42, 22, 42, 14, 37)
  c.box(23, 15, 16, 23, ink)
  c.box(25, 16, 12, 20, 0xff237f81)
  c.box(26, 17, 5, 18, jade)
  for (const y of [16, 20, 28, 35]) c.box(23, y, 16, 1.5, ink)
  c.polygon(ivory, 22, 15, 26, 11, 36, 11, 40, 15, 36, 18, 26, 18)
  c.polygon(shade, 26, 14, 28, 12, 35, 12, 37, 14, 35, 16, 28, 16)
  for (const x of [13, 43]) {
    const top = x === 13 ? 19 : 37
    c.polygon(alloy, x, 38, top, 21, top + 6, 21, x + 6, 38)
    c.polygon(ivory, x, 38, top, 21, top + 2.5, 21, x + 2.5, 38)
  }
  c.polygon(ivory, 28, 45, 29, 31, 34, 31, 35, 45)
  c.disk(47, 44, 12, ink)
  symbol(c, 'energy', 47, 44, 21)
}

function common(c, group, name) {
  const cx = c.w / 2, cy = c.h / 2, size = Math.min(c.w, c.h)
  switch (group) {
    case 'resources': {
      const id = name.split('_')[0]
      symbol(c, id, cx + 0.3, cy + 1.8, size * 0.7, ink, ink)
      symbol(c, id, cx, cy - 0.5, size * 0.665)
      break
    }
    case 'orderline':
      c.box(0, cy - 4, c.w, 8, alpha(ink, 175))
      c.box(0, cy - 1.5, c.w, 3, ivory)
      if (name.includes('arrow')) symbol(c, 'right', cx, cy, name.includes('big') ? 60 : 40)
      if (name.includes('generic')) c.disk(cx, cy, 8, ivory, 5)
      break
    case 'waypoints':
      badge(c, name)
      break
    case 'selection':
      selection(c, name)
      break
    case 'icons': {
      const id = name.replace('comm_', '')
      const color = skins[id]?.[1] ?? amber
      c.disk(cx, cy, 51, ink)
      c.disk(cx, cy, 48, mix(color, ink, 0.78))
      c.disk(cx, cy, 47, color, 44)
      symbol(c, id, cx, cy, 73, ivory, color)
      break
    }
    case 'units':
      bevel(c, 'aeon', 'lrtb', 8, '_over')
      powerPlant(c)
      break
    case 'faction-icons-alpha_bmp':
      symbol(c, name.split('_')[0], cx, cy, 21, 0xffffffff, 0xffffffff)
      break
    default: {
      const id = name.replace(/^icon-/, '').split('_')[0]
      symbol(c, id, cx, cy + 0.9, size - 3, ink, ink)
      symbol(c, id, cx, cy - 0.4, size - (group === 'build-ui' ? 2 : 3))
      break
    }
  }
}

export function ui(row) {
  if (row.source === 'fixtures/D10/textures-extra.tsv') return playbackControl(row)
  if (row.source === 'fixtures/D08/textures-extra.tsv') return lobby(row)
  if (row.source === 'fixtures/D09/textures-extra.tsv') return resultControl(row, button)
  const { path, name, w, h, Raster } = row
  const parts = path.split('/')
  const skin = parts[3], group = parts.at(-2)
  if (group === 'cursors') return cursor(name, Raster)
  if (name === 'uef_load') return loadingScene(w, h, Raster)
  if (/^(cybran|aeon|seraphim)_load$/.test(name)) return orbitalScene(name.split('_')[0], Raster)
  const c = new Raster(w, h, w * h < 24000 ? 3 : 1)
  if (name.includes('_brd_')) border(c, skin, group, name)
  else if (group === 'drag-handle') handle(c, skin, name)
  else if (group === 'construct-tab_btn') buildTab(c, skin, name)
  else if (/glow/.test(name)) bevel(c, skin, 'lrtb', 6, '', true)
  else if (name === 'autocast_bmp') {
    c.disk(37, 11, 9, ink)
    symbol(c, 'patrol', 37, 11, 15)
  } else if (group === 'orders' || group === 'construct-sm_btn' || group === 'widgets02' ||
      (/_(btn|scr)_/.test(name) && !/waypoints|resources/.test(group) && !/^(bar-|back_)/.test(name))) {
    button(c, skin, group, name)
  } else if (group === 'construct-panel') {
    buildPanel(c, skin, name)
  } else if (group === 'small-vert_scroll') {
    bevel(c, skin, 'lr' + (name.includes('top') ? 't' : name.includes('bot') ? 'b' : ''), 3, name)
  } else if (name.includes('bracket') && group !== 'selection') bracket(c, skin, group, name)
  else if (/bar/.test(name)) bar(c, name, skin)
  else if (name.includes('panel') || name.endsWith('back_bmp') || name === 'divider_bmp') {
    bevel(c, skin, 'lrtb', 7)
    if (w >= 160) {
      cornerDetail(c, 'tl', name.includes('alert') ? coral : name.includes('build-over') ? amber : skins[skin][1])
      cornerDetail(c, 'br', skins[skin][1])
    }
  } else if (name.includes('avatar')) {
    bevel(c, skin, 'lrtb', 8, '_up')
    symbol(c, skin, w / 2, h / 2, w * 0.65)
  } else common(c, group, name)
  return c.resolve()
}
