import { amber, frost, ink, ivory, jade, mix } from './colors.mjs'

const edges = {
  ul: 'tl', horz_um: 't', ur: 'tr',
  vert_l: 'l', m: '', vert_r: 'r',
  ll: 'bl', lm: 'b', lr: 'br',
}

function dropdown(c, sides) {
  // Leave the inner ten pixels of each tile connected after the atlas crop.
  c.shade((x, y) => {
    const dx = sides.includes('l') ? x - 1 : sides.includes('r') ? 11 - x : Infinity
    const dy = sides.includes('t') ? y - 1 : sides.includes('b') ? 11 - y : Infinity
    const d = Math.min(dx, dy, (dx + dy - 3) * Math.SQRT1_2)
    if (d < -0.5) return 0
    if (d < 1) return ink
    if (d < 2) return (dx < dy ? x : y) < 6 ? 0xff6bbab3 : 0xff4c8194
    if (d < 3) return 0xff234857
    return !sides && Math.hypot(x - 6, y - 6) < 1 ? 0xff193445 : 0xff0c1e2d
  })
}

const digits = {
  no: [[5, 8, 11, 8]],
  1: [[5.5, 6, 8.5, 3.5, 8.5, 12], [5.5, 12, 11, 12]],
  2: [[5, 5, 6.5, 3.5, 9.5, 3.5, 11, 5, 11, 6.5, 5, 12, 11, 12]],
  3: [[5, 3.5, 10.5, 3.5, 7.5, 7.5, 9.5, 7.5, 11, 9, 11, 10.5, 9.5, 12, 5, 12]],
  4: [[9.5, 12, 9.5, 3.5, 4.5, 9.5, 11.5, 9.5]],
}

function team(c, strokes) {
  c.polygon(ink, 4, 1, 12, 1, 15, 4, 15, 12, 12, 15, 4, 15, 1, 12, 1, 4)
  for (const points of strokes) c.stroke(ivory, 2.1, ...points)
}

function bar(c, color) {
  c.shade((x, y) => {
    if (y < 2 || y > 6) return ink
    if (!color) return y < 3 ? 0xff38556b : 0xff1a3040
    const tick = (x - 1) % 14.6 < 1.2
    const face = y < 3 ? mix(color, ivory, 0.35) : y > 5 ? mix(color, ink, 0.3) : color
    return tick ? mix(face, ink, 0.3) : face
  })
}

function commander(c) {
  c.polygon(ink, 8, 1, 15, 12, 10, 11, 10, 15, 6, 15, 6, 11, 1, 12)
  c.polygon(0xffffffff, 8, 3, 12.5, 10, 9, 9, 9, 14, 7, 14, 7, 9, 3.5, 10)
}

function beacon(c) {
  c.disk(64, 64, 49, ink, 31)
  c.disk(64, 64, 46, frost, 37)
  c.disk(64, 64, 37, ivory, 34)
  for (const s of [-1, 1]) {
    for (const [color, width] of [[ink, 16], [ivory, 9]]) {
      c.stroke(color, width, 64 + s * 32, 64, 64 + s * 54, 64)
      c.stroke(color, width, 64, 64 + s * 32, 64, 64 + s * 54)
    }
  }
}

const controls = new Map()
function add(path, w, h, levels, paint) {
  controls.set('/textures/ui/common/' + path + '.dds', { w, h, levels, paint })
}

for (const [name, sides] of Object.entries(edges)) {
  add('widgets/drop-down/drop-box_brd_' + name, 12, 12, 1, c => dropdown(c, sides))
}
for (const [name, strokes] of Object.entries(digits)) {
  add('lobby/team_icons/team_' + name + '_icon', 16, 16, 5, c => team(c, strokes))
}
add('game/unit_bmp/bar-back_bmp', 148, 8, 1, bar)
add('game/unit_bmp/bar-01_bmp', 148, 8, 1, c => bar(c, jade))
add('game/unit_bmp/bar-02_bmp', 148, 8, 8, c => bar(c, amber))
add('dialogs/mapselect02/commander_alpha', 16, 16, 5, commander)
add('game/beacons/beacon-quantum-gate_btn_up', 128, 128, 1, beacon)

export function lobby({ path, role, w, h, levels, format, Raster }) {
  const control = controls.get(path)
  if (!control || role !== 'load' || format !== 'DXT5' ||
      control.w !== w || control.h !== h || control.levels !== levels) {
    throw new Error('Unmeasured lobby texture or layout for ' + path)
  }
  const c = new Raster(w, h, 3)
  control.paint(c)
  return c.resolve()
}
