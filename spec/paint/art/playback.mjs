import { amber, frost, ink, ivory } from './colors.mjs'

const steel = 0xff426579
const dark = 0xff19394c
const trim = 0xff98b6bf

function track(c) {
  c.polygon(ink,1,9,6,4,190,4,195,9,195,13,192,16,4,16,1,13)
  c.box(5,8,186,5,dark)
  c.box(6,9,184,2,steel)
  c.box(8,10,180,1,frost)
  for (let i=-5;i<=5;i++) {
    const x = 98+18*i
    const h = i===0 ? 12 : i%5===0 ? 9 : 5
    c.box(x-1,10-h/2,2,h,i ? trim : amber)
  }
}

function thumb(c) {
  c.polygon(ink,3,4,7,1,25,1,29,5,29,15,24,19,19,19,16,23,13,19,8,19,3,15)
  c.polygon(frost,5,5,8,3,24,3,27,6,27,14,23,17,18,17,16,21,14,17,9,17,5,14)
  c.polygon(dark,7,6,9,5,23,5,25,7,25,13,22,15,10,15,7,13)
  for (const x of [12,16,20]) c.box(x-1,7,2,6,ivory)
}

function beacon(c) {
  c.polygon(ink,30,1,55,15,55,44,30,59,5,44,5,15)
  c.polygon(frost,30,4,53,17,53,43,30,56,7,43,7,17)
  c.polygon(dark,30,7,50,19,50,41,30,53,10,41,10,19)
  for (const side of [-1,1]) {
    const x = d=>30+side*d
    c.polygon(frost,x(5),29,x(10),29,x(10),23,x(16),23,x(16),39,x(5),45)
    c.box(x(13)-2,28,4,7,steel)
    c.stroke(steel,2,x(5),14,x(10),18,x(10),20)
  }
  c.disk(30,18,5,amber)
  c.polygon(ivory,28,25,32,25,33,46,30,48,27,46)
}

function swatches(c) {
  c.polygon(ink,1,7,6,2,38,2,43,7,43,25,38,30,6,30,1,25)
  c.polygon(steel,3,8,7,4,37,4,41,8,41,24,37,28,7,28,3,24)
  c.polygon(dark,4,9,8,5,36,5,40,9,40,23,36,27,8,27,4,23)
  c.disk(17,14,7,0xff79919d)
  c.disk(26,18,8,ink)
  c.disk(26,18,6,0xff657486)
  c.stroke(ink,5,14,24,30,8)
  c.stroke(trim,2,14,24,30,8)
}

const controls = new Map([
  ['/textures/ui/common/dialogs/options/slider-back_bmp.dds', [196,20,track]],
  ['/textures/ui/common/slider02/slider_btn_up.dds', [32,24,thumb]],
  ['/textures/ui/common/faction_icon-lg/uef_ico.dds', [60,60,beacon]],
  ['/textures/ui/uef/game/mfd_btn/team-color_btn_dis.dds', [44,32,swatches]],
])

export function playbackControl(row) {
  const { path, name, w, h, levels, format, role, Raster } = row
  const [width,height,draw] = controls.get(path) ?? []
  if (!draw || w!==width || h!==height || levels!==1 || format!=='DXT5' ||
      role!=='load' || !path.endsWith('/'+name+'.dds'))
    throw new Error('Unexpected D10 playback control or layout for '+path)
  const c = new Raster(w,h,3)
  draw(c)
  return c.resolve()
}
