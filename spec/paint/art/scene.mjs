import { mix, ink, amber, ivory, jade, randomSequence, clamp } from './colors.mjs'

function flightDeck(c) {
  const { w, h } = c
  const steel = 0xff162b39, stripe = 0xffbd7446
  c.polygon(ink, 0, 724, 167, 753, 196, 794, 428, 815, 612, 924, 957, 904, 1199, 836, w, 826, w, h, 0, h)
  c.polygon(steel, 0, 732, 161, 760, 189, 799, 0, 784)
  c.polygon(0xff0c2030, 0, 804, 390, 833, 539, 927, 0, 886)
  c.polygon(steel, 0, 815, 292, 841, 354, 880, 0, 850)
  for (let j = 0; j < 8; j++) {
    const x = j * 35, y = 848 + j * 3
    c.polygon(ink, x, y, x + 15, y + 1, x - 3, y - 38, x - 17, y - 40)
    c.polygon(stripe, x + 8, y - 3, x + 20, y - 2, x + 11, y - 18, x, y - 19)
  }
  for (const [x, y, length, slope] of [[185, 795, 245, 0.08], [1000, 895, 310, -0.28]]) {
    const line = i => y + i * slope
    for (let i = 0; i < length; i += 35) {
      c.box(x + i, line(i) - 19, 3, 26, ink)
      if (i % 105 === 0) c.box(x + i - 1, line(i) - 24, 5, 5, amber)
    }
    for (const dy of [-17, -7, 0]) c.stroke(ink, 3, x, y + dy, x + length, line(length) + dy)
  }
  c.polygon(steel, 1031, 905, 1280, 837, 1280, 862, 1111, 909)
  c.polygon(steel, 1110, 917, 1280, 870, 1280, 1002, 1177, 931)
  for (let i = 0; i < 5; i++) c.box(1152 + 27 * i, 885 - 7.4 * i, 17, 3, i === 4 ? ivory : jade)
}

export function loadingScene(w, h, Raster) {
  const c = new Raster(w, h)
  const random = randomSequence('Sounding')
  const x0 = 849, y0 = 444
  const horizon = 660
  c.shade((x, y) => {
    const t = y / horizon
    const distance = Math.hypot(x - x0, y - y0)
    const sky = t < 0.68 ? mix(0xff071725, 0xff407886, t / 0.68) : mix(0xff407886, 0xffffbf81, (t - 0.68) * 3.1)
    const halo = clamp(1 - distance / 420) ** 2
    if (y < horizon) {
      if (distance < 103) return mix(0xfffff9d1, 0xffffb868, (y - y0 + 103) / 206)
      return mix(sky, amber, halo * 0.81 + random() * 0.02)
    }
    const reflection = clamp(1 - Math.abs(x - x0) / (90 + 130 * random())) ** 2
    return mix(mix(0xff468085, ink, (t - 1) * 2.1), amber, reflection * random() * (1.5 - t))
  })
  for (let i = 0; i < 430; i++) {
    const x = random() * w, y = random() * 328
    const brightness = random() * (1 - y / 400)
    if (brightness < 0.24) continue
    c.disk(x, y, 0.5 + random() * 1.1, mix(0xff67a6b5, ivory, brightness))
    if (brightness > 0.83) {
      c.stroke(0xff8abaca, 0.8, x - 3, y, x + 3, y)
      c.stroke(0xff82b9cd, 0.9, x, y - 4, x, y + 4)
    }
  }
  for (let i = 0; i < 120; i++) {
    const x = random() * w, y = 420 + random() * 203
    c.polygon(mix(0xff61969a, 0xffffcb95, (y - 380) / 245), x, y, x + 52, y - 3, x + 109 + random() * 180, y + 2, x + 42, y + 1)
  }
  for (let layer = 0; layer < 4; layer++) {
    const points = [0, horizon]
    for (let x = 0; x <= w + 15; x += 14) {
      const ridge = 2 * Math.sin(x / 173 + layer * 9) + Math.sin(x / 67 - layer) + 0.6 * Math.cos(x / 41)
      const y = 538 + layer * 36 - (ridge + 0.6 * random()) * (25 - layer * 3) * Math.min(1, Math.abs(x - x0) / 400)
      points.push(x, y)
    }
    c.polygon(mix(0xffa7a897, 0xff193d4a, layer / 3), ...points, w, horizon)
  }
  for (let i = 0; i < 440; i++) {
    const y = horizon + random() * 260
    c.box(random() * w, y, 9 + random() * 85, 1 + random() * 2, mix(0xff659295, ink, (y - horizon) / 240))
  }
  for (const [x, bottom, s] of [[525, 686, 0.32], [1104, 712, 0.53], [294, 846, 1.13]]) {
    for (let i = 0; i < 31; i++) {
      const width = random() * 135 * s
      const y = bottom + i * 1.8
      c.box(x - width * 0.5 + (random() - 0.5) * 45, y, width, 2.4, mix(0xff102535, 0xff39616e, i / 31))
    }
    const face = mix(0xff365e66, ink, s * 0.85)
    const metal = mix(0xff49747a, 0xff173448, s * 0.73)
    const poly = (color, ...points) => c.polygon(color, ...points.map((v, i) => v * s + (i % 2 ? bottom : x)))
    poly(face, -160, 0, -134, -26, -70, -26, -42, -128, -36, -402, -22, -442, 25, -442, 42, -128, 70, -26, 134, -26, 160, 0)
    poly(metal, 12, -438, 28, -427, 42, -122, 66, -28, 38, -33, 17, -166)
    poly(face, -106, -328, -35, -371, 45, -371, 106, -328, 93, -279, -77, -279)
    poly(metal, -95, -325, -31, -361, 51, -361, 100, -325, 74, -309, -73, -309)
    poly(mix(metal, amber, 0.45), 52, -361, 100, -325, 74, -309, 67, -309, 88, -326)
    poly(metal, -70, -278, -42, -250, -41, -268)
    poly(metal, 70, -278, 40, -250, 40, -268)
    for (let j = 0; j < 5; j++) {
      c.box(x + (-28 + 12 * j) * s, bottom - 355 * s, 7 * s, 19 * s, face)
    }
    for (let j = 0; j < 6; j++) {
      c.box(x - 29 * s, bottom - (271 - j * 22) * s, 52 * s, 7 * s, metal)
      c.box(x + (j * 23 - 62) * s, bottom - 299 * s, 16 * s, 5 * s, j % 3 ? jade : ivory)
    }
    for (const dx of [-16, -6, 16]) {
      const y = bottom - (485 + dx * 2) * s
      c.box(x + dx * s, y, 3 * s, 83 * s, face)
      c.disk(x + dx * s, y, 2.8 * s, amber)
    }
    for (const side of [-1, 1]) {
      c.stroke(face, s * 3, x + side * 28 * s, bottom - 410 * s, x + side * 65 * s, bottom - 350 * s)
      c.stroke(metal, s * 2, x + side * 72 * s, bottom - 323 * s, x + side * 85 * s, bottom - 339 * s)
      for (let j = 0; j < 7; j++) {
        c.box(x + side * 36 * s, bottom - (130 + j * 19) * s, 4 * s, 6 * s, j % 3 === 0 ? amber : metal)
      }
    }
    c.stroke(face, s * 3, x - 94 * s, bottom - 314 * s, x - 155 * s, bottom - 6 * s)
    c.stroke(face, s * 3, x + 92 * s, bottom - 314 * s, x + 150 * s, bottom - 6 * s)
  }
  for (const [x, y, s] of [[868, 374, 0.63], [758, 316, 0.86], [660, 392, 1.23]]) {
    c.polygon(ink, x - 55*s, y, x - 76*s, y - 18*s, x + 10*s, y - 8*s, x + 68*s, y + 2*s,
      x + 20*s, y + 8*s, x - 25*s, y + 35*s, x - 14*s, y + 9*s, x - 52*s, y + 6*s)
    c.polygon(0xff2b4656, x - 46*s, y - 10*s, x + 37*s, y, x - 3*s, y, x - 17*s, y + 25*s, x - 9*s, y)
    c.polygon(0xff8fb7b7, x - 63*s, y - 14*s, x - 11*s, y - 9*s, x - 29*s, y - 7*s)
    c.box(x - 47*s, y, 10*s, 2*s, jade)
    c.stroke(amber, 2.3*s, x - 54*s, y + 3*s, x - 108*s, y + 4*s)
    c.stroke(0xff89b2ad, 2.5*s, x + 5*s, y - 7*s, x + 32*s, y - 3*s)
  }
  flightDeck(c)
  return c
}
