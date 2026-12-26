import { amber, ink, ivory, jade, mix } from './colors.mjs'

function panel(c, side) {
  c.shade((x, y) => {
    const dx = side === 'l' ? x - 1 : side === 'r' ? c.w - 1 - x : Infinity
    const dy = Math.min(y, c.h - y) - 1
    const edge = Math.min(dx, dy, (dx + dy - 7) * Math.SQRT1_2)
    if (edge < 0) return 0
    if (edge < 1) return ink
    if (edge < 2) return y < c.h / 2 ? 0xff639fba : 0xff48798c
    if (edge < 3) return 0xff26485a
    if (dx < 4 && Math.abs(y - c.h / 2) < 6) return jade
    return mix(0xff172e40, 0xff091825, y / c.h)
  })
}

function energy(c) {
  c.polygon(ink, 5, 1, 11, 1, 8, 9, 11, 9, 4, 23, 2, 23, 4, 14, 1, 14)
  c.polygon(amber, 6, 2, 9.5, 2, 6.5, 10, 9.5, 10, 3.5, 21, 5.5, 13, 2.5, 13)
  c.polygon(0xffffdd6a, 6, 2, 7.5, 2, 4, 11)
}

function skull(c) {
  c.polygon(ink, 2, 7, 7, 2, 17, 2, 22, 7, 22, 15, 18, 17, 18, 22, 6, 22, 6, 17, 2, 15)
  c.polygon(ivory, 4, 8, 8, 4, 16, 4, 20, 8, 20, 14, 16, 16, 8, 16, 4, 14)
  c.polygon(ink, 6, 9, 11, 10.5, 10, 13, 7, 13, 6, 12)
  c.polygon(ink, 18, 9, 13, 10.5, 14, 13, 17, 13, 18, 12)
  c.polygon(ink, 12, 12.5, 14, 16, 10, 16)
  for (const x of [8, 11, 14]) c.box(x, 17, 2, 3, ivory)
}

const tabs = '/textures/ui/common/dialogs/time-units-tabs/'
const controls = new Map([
  [tabs + 'energy_bmp.dds', [12, 24, energy]],
  [tabs + 'panel-tracking_bmp_l.dds', [24, 44, c => panel(c, 'l')]],
  [tabs + 'panel-tracking_bmp_m.dds', [4, 44, c => panel(c, 'm')]],
  [tabs + 'panel-tracking_bmp_r.dds', [24, 44, c => panel(c, 'r')]],
  ['/textures/ui/common/game/unit-over/icon-skull_bmp.dds', [24, 24, skull]],
])
for (const id of ['alert', 'attack', 'marker', 'move']) {
  controls.set('/textures/ui/uef/game/mfd_btn/ping-' + id + '_btn_dis.dds', [44, 32])
}

export function resultControl(row, button) {
  const { path, w, h, levels, format, role, name, Raster } = row
  const [width, height, draw] = controls.get(path) ?? []
  if (!width || w !== width || h !== height || levels !== 1 || format !== 'DXT5' ||
      role !== 'load' || !path.endsWith('/' + name + '.dds')) {
    throw new Error('Unexpected D09 control or layout for ' + path)
  }
  const c = new Raster(w, h, 3)
  if (draw) draw(c)
  else button(c, 'uef', 'mfd_btn', name)
  return c.resolve()
}
