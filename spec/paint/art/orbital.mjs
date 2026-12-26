import { mix, ink, ivory, randomSequence, clamp, tau } from './colors.mjs'

const palettes = {
  cybran: [0xff140f21, 0xff883747, 0xffffa66a, 0xffff6848],
  aeon: [0xff061725, 0xff256e74, 0xffb3f5c9, 0xff89f2cf],
  seraphim: [0xff180e27, 0xff665189, 0xffffcea0, 0xfff9aa54],
}

export function orbitalScene(family, Raster) {
  const c = new Raster(1280, 1024)
  const rand = randomSequence('Terminus ' + family)
  const [night, middle, dawn, lamp] = palettes[family]
  const horizon = 690
  const sunX = family === 'cybran' ? 440 : 810
  const sunY = family === 'seraphim' ? 352 : 434
  c.shade((x, y) => {
    const t = y / horizon
    const dx = x - sunX, dy = y - sunY
    const dist = Math.sqrt(dx * dx + dy * dy)
    const sky = t < 0.65 ? mix(night, middle, (t / 0.65) ** 1.5) : mix(middle, dawn, (t - 0.65) / 0.35)
    const view = mix(sky, dawn, Math.exp(-dist / 190) * 1.4 + 0.014 * rand())
    if (dist > 192) return view
    const edge = (dist / 192) ** 11
    const cloud = 0.5 + 0.3 * Math.cos(dy / 9 + dx / 14) + 0.2 * Math.cos(dy / 2.3 + dx / 4)
    const body = mix(night, middle, 0.15 + cloud * 0.22 + 0.35 * clamp(t))
    return mix(body, mix(dawn, ivory, 0.45), edge * clamp(0.35 + (dy - 0.35 * dx) / 185))
  })
  for (let i = 0; i < 680; i++) {
    const x = rand() * c.w, y = rand() * 444, light = rand() * (1 - y / 460)
    if (Math.hypot(x - sunX, y - sunY) < 194 || light < 0.22) continue
    c.disk(x, y, 0.6 + light * 1.2, mix(middle, ivory, light))
  }
  for (let j = 0; j < 19; j++) {
    const r = 250 + rand() * 148
    let last = null
    for (let i = 0; i <= 220; i++) {
      const a = i * tau / 220
      const x = r * Math.cos(a), y = r * 0.21 * Math.sin(a)
      if (y < 0 && Math.hypot(x, y) < 194) {
        last = null
        continue
      }
      const point = [sunX + x * 0.94 + y * 0.34, sunY - x * 0.34 + y * 0.94]
      if (last) c.stroke(mix(middle, dawn, 0.15 + 0.32 * (j % 3)), 0.85 + j % 4 * 0.46, ...last, ...point)
      last = point
    }
  }
  for (let i = 0; i < 176; i++) {
    const x = rand() * 1390 - 127, y = 520 + rand() * 160, w = 44 + rand() * 249
    const color = mix(middle, dawn, (y - 530) / 200 + rand() * 0.14)
    c.polygon(color, x, y, x + w * 0.32, y - 4, x + w, y + 1, x + w * 0.88, y + 2)
  }
  for (let i = 0; i < 5; i++) {
    const color = mix(middle, ink, 0.15 + i * 0.175)
    const y = 655 + i * 47
    c.box(0, y - 2, c.w, c.h - y + 2, color)
    for (let x = -40; x < c.w; x += 18 + rand() * 13) {
      const w = 17 + rand() * 45, h = (11 + rand() ** 3 * 114) * (0.46 + i / 6)
      c.box(x, y - h, w, h, color)
      if (h < 25) continue
      c.box(x + w / 2, y - h * 1.34, 1 + i / 2, h * 0.35, color)
      if (rand() < 0.5) c.disk(x + w / 2, y - h * 1.34, 1 + i / 3, lamp)
      for (let k = 0; k < 4; k++) c.box(x + 3 + k * 5, y - h + 9, 3, 2, rand() < 0.6 ? color : dawn)
    }
  }
  const tower = (cx, base, s, near) => {
    const baseColor = near ? ink : mix(ink, middle, 0.42)
    const panel = mix(baseColor, middle, 0.29)
    const outline = mix(panel, lamp, 0.45)
    const poly = (color, ...pts) => c.polygon(color, ...pts.map((v, i) => v * s + (i % 2 ? base : cx)))
    const line = (color, width, ...pts) => c.stroke(color, width*s, ...pts.map((v, i) => v * s + (i % 2 ? base : cx)))
    for (const sign of [-1, 1]) {
      const x = sign * 95
      poly(baseColor, x * 2, 0, x * 1.2, -180, x, -368, x * 1.45, -422, x * 1.18, -550, x * 0.65, -477, x * 0.53, -165, x * 0.5, 0)
      poly(panel, x * 1.2, -530, x * 1.33, -421, x, -381, x * 0.74, -471)
      poly(outline, x * 1.22, -522, x * 1.31, -435, x * 1.25, -450)
      line(baseColor, 3, x, -484, x, -587)
      c.disk(cx + x*s, base - 587*s, 2.7*s, lamp)
      line(lamp, 4, x * 0.75, -446, x * 0.73, -410)
      for (let j = 0; j < 9; j++) {
        line(panel, 10, x * 0.67, -344 + j * 26, x * 1.02, -355 + j * 24)
        line(outline, 2, x * 0.67, -348 + j * 26, x * 0.88, -355 + j * 24)
      }
      for (let k = 0; k < 4; k++) line(baseColor, 2.4, x, -402 + 21 * k, x * 1.7, -271 + 24 * k, x * 3.4, -165 + k * 18)
      line(baseColor, 12, x * 1.7, -310, x * 1.7, -10)
      line(baseColor, 6, x * 3.4, -185, x * 3.4, -10)
    }
    for (let k = 0; k < 4; k++) {
      const y = -235 + 64 * k
      poly(baseColor, -58, y, 58, y, 58, y + 32, -58, y + 32)
      for (let j = 0; j < 7; j++) line(j % 4 ? lamp : panel, 4, -47 + j * 14, y + 10, -40 + j * 14, y + 10)
    }
    line(baseColor, 22, -61, -377, 61, -377)
    c.disk(cx, base - 372*s, 56*s, baseColor)
    c.disk(cx, base - 372*s, 43*s, panel)
    c.disk(cx, base - 372*s, 38*s, lamp)
    c.disk(cx, base - 372*s, 33*s, baseColor)
    c.disk(cx, base - 372*s, 19*s, outline)
    c.disk(cx, base - 372*s, 13*s, dawn)
    c.disk(cx, base - 372*s, 7*s, ivory)
  }
  const cx = sunX < 640 ? 973 : 300
  tower(1280 - cx, 816, 0.43, false)
  tower(cx, 961, 1.21, true)
  c.polygon(ink, 0, 803, 360, 824, 666, 952, 930, 918, 1280, 854, 1280, 1024, 0, 1024)
  for (const [x, y, s] of [[sunX-59, 375, 0.74], [sunX+83, 322, 0.53], [sunX+54, 455, 1.27]]) {
    c.polygon(ink, x - 82*s, y - 16*s, x - 28*s, y - 14*s, x + 22*s, y - 31*s, x + 63*s, y - 28*s,
      x + 45*s, y - 13*s, x + 97*s, y - 7*s, x + 83*s, y + 5*s, x + 38*s, y + 11*s,
      x - 10*s, y + 39*s, x - 24*s, y + 34*s, x - 13*s, y + 9*s, x - 62*s, y + 6*s)
    c.stroke(lamp, 2*s, x - 74*s, y - 5*s, x - 152*s, y - 5*s)
    c.stroke(middle, 3*s, x - 32*s, y - 9*s, x + 44*s, y - 6*s)
    c.stroke(dawn, 2*s, x + 66*s, y - 4*s, x + 81*s, y - 3*s)
  }
  return c
}

