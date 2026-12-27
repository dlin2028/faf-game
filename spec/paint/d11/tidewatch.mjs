import { alpha, amber, clamp, coral, frost, ink, ivory, jade, mix, randomSequence, rgba } from '../art/colors.mjs'
import { armor, noise } from '../art/materials.mjs'
import { scorch } from '../art/blast.mjs'

function evening(c, random) {
  const { w, h } = c
  const wash = noise(random)
  c.shade((x, y) => {
    const u = x / w, n = wash(u, y / h) - 0.5
    if (y >= 512) {
      const t = (y - 512) / 256
      const glitter = clamp(1 - Math.abs(x - 856 + 63 * n) / (126 + 105 * t)) ** 2
      return mix(mix(0xff427d82, ink, 0.16 + 0.91 * t + n * 0.32),
        0xffff9853, glitter * (0.85 - t))
    }

    const dx = x - 845, dy = y - 199
    const radius = Math.hypot(dx, dy)
    const height = y / 512 + n * 0.17
    const high = mix(0xff07182d, 0xff305675, height * 1.69)
    const haze = mix(0xff9b5362, 0xffff9b55, (height - 0.48) * 2.8)
    const sky = mix(high, haze, (height - 0.23) * (0.6 + 1.18 * u))
    const halo = clamp(1 - radius / 373) ** 2
    let color = mix(sky, 0xffffac68, halo * 0.68 + clamp((height - 0.85) * 3))
    if (radius < 79 && Math.hypot(x - 815, y - 178) > 83)
      return mix(0xfffff6ce, 0xffffb250, (dy + 70) / 147 + n * 0.45)
    const orbit = Math.hypot((dx - 0.32 * dy) / 3.2, dy + 0.32 * dx)
    if (radius > 81)
      color = mix(color, 0xffffc288, 0.51 * clamp(1 - Math.abs(orbit - 54) / 1.5))
    return color
  })

  for (let i = 0; i < 325; i++) {
    const x = random() * w, y = random() * 291, light = (1 - y / 350) * random()
    if (light < 0.15 || Math.hypot(x - 845, y - 199) < 87) continue
    const color = mix(0xff285469, ivory, light)
    c.disk(x, y, light + 0.43, color)
    if (light > 0.81) {
      c.box(x - 3, y - 0.5, 6, 1, color)
      c.box(x - 0.5, y - 4, 1, 8, color)
    }
  }
  for (let i = 0; i < 83; i++) {
    const x = random() * 1150 - 170, y = 298 + random() * 163
    const length = 46 + random() * 185
    const cloud = mix(0xff9d5b65, 0xffffc276, (y - 321) / 144 + random() * 0.39)
    c.polygon(cloud, x, y, x + 0.27 * length, y - 4 * random(), x + length, y - 5, x + 0.56 * length, y)
  }
}

function horizon(c, random) {
  const ridges = [
    [0xff985261, [0,355, 148,390, 235,361, 381,432, 522,404, 646,450, 748,393, 811,412, 953,333, 1024,350]],
    [0xff623d56, [0,421, 154,414, 302,450, 361,435, 523,477, 627,458, 764,479, 893,427, 957,434, 1024,396]],
    [0xff26344c, [0,434, 133,451, 225,481, 318,459, 410,482, 756,512, 830,502, 912,496, 983,467, 1024,455]],
  ]
  for (const [color, line] of ridges) {
    const points = [0, 512]
    for (let i = 0; i < line.length - 2; i += 2) {
      const x = line[i], y = line[i + 1], dx = line[i + 2] - x, dy = line[i + 3] - y
      for (let j = 0; j < dx; j += 6) {
        points.push(x + j, Math.min(512, y + dy * j / dx + (random() - 0.5) * 11))
      }
    }
    c.polygon(color, ...points, 1024, line.at(-1), 1024, 512)
  }
  for (let i = 0; i < 51; i++) {
    const x = 870 + random() * 158, y = 487 + random() * 22
    c.box(x, y, 0.8 + random() * 3, 1.5, random() < 0.26 ? amber : 0xffb06d58)
  }
  for (let i = 0; i < 780; i++) {
    const t = random(), x = random() * c.w
    const light = mix(0xff407e88, ink, t * 0.86 + random() * 0.24)
    c.box(x, 512 + 256 * t, 4 + random() * (24 + 68 * t), 1 + 2.8 * t * random(), light)
  }
  for (let i = 0; i < 296; i++) {
    const t = random(), dx = (random() - 0.5) * (118 + 237 * t)
    const light = clamp(1 - Math.abs(dx) / (82 + t * 55)) * (1 - t)
    const color = mix(0xff295364, i % 6 ? 0xffffac57 : ivory, light * (random() + 0.56))
    const width = 3 + random() * (25 + 39 * t)
    c.box(856 + dx - width / 2, 513 + 247 * t, width, 1 + 2.8 * random(), color)
  }
}

function crossing(c) {
  for (const [x, y, s] of [[633,142,1], [711,116,0.67], [670,78,0.44]]) {
    const hull = (color, ...pairs) =>
      c.polygon(color, ...pairs.map((v, i) => i % 2 ? y + s * v : x + s * v))
    hull(0xffba7964, -34, 4, -211, 33, -36, 6)
    hull(0xff83c8c7, -34, 7, -175, 30, -35, 9)
    hull(ink, -38, 3, -51, -8, -20, -3, -4, -4, 5, -10, 22, -10, 48, -6,
      21, 1, -3, 3, -31, 26, -21, 6, -38, 9)
    hull(0xff486477, -28, 0, 39, -6, -7, 1, -26, 20, -16, 3)
    hull(0xfff5c490, 7, -9, 19, -9, 30, -7, 1, -6)
    c.box(x - 39 * s, y + 4 * s, 8 * s, 2.6 * s, jade)
  }
}

function station(c) {
  const steel = 0xff183448, trim = 0xff406278, lit = 0xffca6c48
  // Slender aerials and sagging support cables behind the gallery.
  for (const [x, y, end] of [[90,278,322], [168,298,34], [128,234,0]]) {
    c.box(x - 2, y, 4, 344 - y, ink)
    const points = []
    for (let i = 0; i <= 16; i++) {
      const t = i / 16
      points.push(x + (end - x) * t, y + 14 + (560 - y) * t + t * (1 - t) * 209)
    }
    c.stroke(ink, 1.7, ...points)
    c.box(x - 4, y + 6, 8, 5, steel)
    c.disk(x, y, x === 128 ? 5 : 3, amber)
  }
  c.polygon(ink, 70,553, 93,493, 113,308, 123,264, 133,264, 145,307, 167,490, 208,565)
  c.polygon(steel, 127,282, 142,310, 164,488, 187,539, 138,493)
  c.polygon(lit, 142,304, 147,309, 167,488, 158,461)
  for (let i = 0; i < 4; i++) {
    c.box(101 - 3*i, 284 + 9*i, 55 + i*6, 5, ink)
    c.box(143, 284 + 9*i, 12 + i*3, 2, lit)
  }
  for (const dx of [0, 17, 29]) {
    c.polygon(steel, 61 + dx,545, 102 + dx,399, 111 + dx,402, 89 + dx,534)
    c.polygon(ink, 67 + dx,546, 107 + dx,405, 81 + dx,541)
  }
  for (let i = 0; i < 6; i++) {
    c.box(112 - 3*i, 398 + 14*i, 17, 5, trim)
    c.box(151 + i, 398 + 14*i, 6, 3, i % 3 ? lit : jade)
  }
  c.polygon(ink, 51,325, 101,313, 163,313, 211,331, 184,365, 151,384, 102,384, 78,355)
  c.polygon(steel, 72,329, 99,319, 158,319, 201,332, 174,346, 89,345)
  c.polygon(trim, 82,326, 100,319, 158,319, 182,326)
  c.polygon(lit, 161,316, 207,331, 195,343, 181,336)
  c.polygon(steel, 86,353, 186,353, 149,374, 100,371)
  c.box(67, 345, 139, 7, ink)
  for (let i = 0; i < 10; i++) c.box(84 + i*11, 335, 8, 6, i % 4 ? jade : trim)
  c.box(97, 356, 72, 3, trim)
  c.box(170, 356, 12, 3, amber)
  c.box(67, 347, 13, 2, coral)
  for (const [x, y] of [[37,467], [211,508], [258,533]]) {
    c.box(x - 2, y, 4, 583 - y, ink)
    c.box(x - 6, y + 5, 12, 6, steel)
    c.disk(x, y, 3, jade)
  }

  c.polygon(ink, 0,516, 136,517, 170,536, 190,536, 216,553, 275,553,
    298,572, 367,578, 357,601, 281,607, 250,657, 218,658, 212,611, 0,636)
  c.polygon(steel, 0,531, 136,531, 172,553, 0,547)
  c.polygon(steel, 0,560, 270,565, 298,577, 324,579, 170,586, 0,583)
  c.polygon(lit, 191,554, 273,554, 284,563, 271,559)
  for (let i = 0; i < 10; i++) {
    c.box(33 + 25 * i, 572, 15, 4, i % 3 ? trim : amber)
    c.polygon(steel, 28 + 18*i,597, 40 + 18*i,597, 28 + 18*i,612, 16 + 18*i,612)
  }
  c.polygon(ink, 0,602, 183,610, 168,646, 94,665, 73,696, 0,707)
  c.polygon(0xff0b2332, 0,680, 159,644, 87,716, 35,726, 0,744)
  c.polygon(ink, 1024,594, 951,645, 911,651, 889,699, 798,710, 740,768, 1024,768)
  c.polygon(steel, 1024,610, 963,656, 917,664, 951,671, 1024,648)
  c.polygon(0xff153246, 878,719, 941,682, 961,683, 927,714, 792,762)
}

function harbor({ w, h, Raster }) {
  const c = new Raster(w, h)
  const random = randomSequence('Evening crossing')
  evening(c, random)
  horizon(c, random)
  crossing(c)
  station(c)
  return finish(c, random)
}

function finish(c, random, soft = false) {
  const { w, h } = c
  // Film grain is last so even the quiet control field breaks up after RGB565 packing.
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const dx = Math.max(0, Math.abs(x + 0.5 - 512) - 190)
    const dy = Math.max(0, Math.abs(y + 0.5 - 384) - 206)
    const t = clamp(1 - Math.hypot(dx, dy) / (soft ? 104 : 194))
    const a = c.pixels[i]
    let shade = 0.72 * t * t * (3 - 2 * t)
    if (soft) {
      // Dim colors can taper across the whole scene. Keep luminous details at the edges.
      const luma = ((a >> 16 & 255) + 2*(a >> 8 & 255) + (a & 255)) / 4
      const v = clamp(1 - Math.hypot((x - 511.5) / 315, (y - 383.5) / 450))
      shade += (0.72 * v * v * (3 - 2 * v) - shade) * clamp((235 - luma) / 205) ** 2
    }
    const p = mix(a, ink, shade)
    const d = (random() - 0.5) * 12 + 0.5
    c.pixels[i] = rgba((p >> 16 & 255) + d, (p >> 8 & 255) + d, (p & 255) + d)
  }
  return c
}

function polarSky(c, random) {
  const wash = noise(random)
  c.shade((x, y) => {
    const n = wash(x / c.w, y / c.h) - 0.5
    if (y >= 520) {
      const t = (y - 520) / 248
      const sparkle = clamp(1 - Math.abs(x - 164 + 88*n) / (106 + 210*t))
      const sea = mix(0xff72bec2, 0xff0a2545, 0.15 + t + n*0.68)
      return mix(sea, jade, sparkle * (0.3 + n))
    }
    const r = Math.hypot(x - 164, y - 163)
    if (r < 37 || Math.hypot(x - 231, y - 137) < 10)
      return mix(ivory, 0xffa9ecf7, (y - 140) / 70 + n)
    const night = mix(0xff081531, 0xff4391ad, (y / 511) ** 1.8 + n * 0.26)
    const u = x - y * 0.22
    const edge = 197 + 64*Math.cos(u / 119) + 26*Math.sin(u / 58) + n*81
    const beam = 0.79 + 0.14*Math.sin(u/7) + 0.07*Math.cos(u/2)
    const veil = (v, spread) => Math.exp(-Math.abs(v) / (v > 0 ? 8 : spread))
    const light = beam * (veil(y - edge, 101) + 0.53*veil(y - edge - 67, 65))
    const polar = mix(0xff37bfa3, 0xff91fbce, light * light)
    const sky = mix(night, polar, 0.81 * light)
    return mix(sky, 0xffb5e7fe, 0.33 * clamp(1 - r / 207) ** 2)
  })
  for (let i = 0; i < 354; i++) {
    const x = random() * c.w, y = random() * 320
    if (Math.hypot(x - 164, y - 163) < 42 || Math.hypot(x - 231, y - 137) < 13) continue
    c.disk(x, y, 0.43 + random(), mix(0xff457a9c, ivory, random()))
  }
}

function ice(c, random) {
  for (const [x, y, span] of [[0,294,183], [116,346,153], [271,284,192],
    [405,364,175], [550,295,161], [717,315,184], [868,364,143], [1016,236,196]]) {
    const roof = x + 0.24 * span, shoulder = y + 61
    c.polygon(0xff326384, x-span,520, x-span*0.35,y+52, x,y,
      roof,shoulder, x+0.49*span,y+73, x+span,520)
    c.polygon(0xff8ccbd0, x-span*0.56,y+106, x,y, x+7,y+37,
      x-11,y+31, x-49,y+113, x-44,y+71)
    c.polygon(0xff4e89a4, x,y, roof,shoulder, x+0.49*span,y+73,
      x+span*0.8,494, x+0.39*span,y+94, x+29,y+104)
    c.polygon(0xffa5e7ea, x,y, roof,shoulder, x+0.49*span,y+73,
      roof-8,shoulder+4, x+20,y+44)
    for (let i = 0; i < 16; i++) {
      const a = x + random() * 110 - 60, b = y + 115 + random()*76
      if (b > 470) continue
      c.polygon(0xff447497, a,b, a+8,b+4, a-23,b+39)
    }
  }
  c.polygon(0xff1b4064, 0,342, 93,406, 151,393, 241,462, 296,453, 484,520, 0,520)
  c.polygon(0xff132e50, 0,414, 83,472, 115,469, 184,520, 0,520)
  c.polygon(0xff133553, 564,520, 741,485, 836,432, 896,444, 1024,363, 1024,520)
  for (let i = 0; i < 246; i++) {
    const x = random()*1100 - 80, y = 520 + 248*random()
    const w = 11 + random() * (y - 388) * 0.52
    const tone = mix(0xff8adcd9, 0xff153253, (y - 552) / 208 + random() * 0.5)
    c.polygon(tone, x,y, x+w*0.61,y-2, x+w,y+1, x+w*0.28,y+2)
  }
  for (const [x, y, s] of [[101,560,0.62], [332,598,0.43], [169,626,0.92], [422,686,0.8], [56,743,1.8]]) {
    c.polygon(0xff132c4b, x-118*s,y, x+79*s,y-2, x+49*s,y+18*s, x-57*s,y+14*s)
    c.polygon(0xff65b2c1, x-118*s,y, x-66*s,y-19*s, x-32*s,y-17*s,
      x+79*s,y-2, x+19*s,y+4*s, x-15*s,y, x-34*s,y+5*s)
    c.polygon(0xff2d6682, x-65*s,y-11*s, x+15*s,y-9*s, x-18*s,y-2*s)
  }
}

function tram(c) {
  const slate = 0xff20415a, light = 0xff588aa0
  for (const dy of [0, 8])
    c.stroke(ink, 2.6, 0,497+dy, 480,399+dy, 776,328+dy, 914,279+dy, 1024,252+dy)
  c.polygon(ink, 798,652, 855,569, 902,284, 927,284, 971,552, 1024,609, 1024,663)
  c.polygon(slate, 895,358, 911,350, 899,561, 850,609)
  c.polygon(light, 901,330, 876,560, 866,576)
  c.polygon(slate, 938,411, 965,558, 1004,605, 939,567)
  c.box(911, 242, 6, 45, ink)
  c.box(900, 254, 28, 6, slate)
  c.disk(914, 242, 5, amber)
  c.polygon(ink, 837,284, 990,248, 1004,274, 933,301, 881,314)
  c.polygon(light, 849,284, 990,251, 973,262, 868,288)
  for (let k = 0; k < 8; k++) {
    c.box(867 + k*15, 294 - k*3.6, 9, 4, k % 3 ? light : jade)
    c.box(908, 322 + k*17, 17, 6, slate)
  }
  // The rider hangs from both runners, clear of the pylon.
  c.stroke(ink, 6, 753,339, 792,327)
  c.stroke(ink, 5, 763,338, 774,353, 774,366)
  c.stroke(ink, 5, 787,333, 774,353)
  c.polygon(ink, 735,368, 747,357, 801,357, 821,373, 815,406, 805,416, 746,416, 735,402)
  c.polygon(slate, 742,370, 750,362, 796,362, 809,370)
  c.polygon(light, 750,359, 799,359, 807,366, 783,363, 745,363)
  c.box(743, 375, 46, 17, amber)
  c.box(745, 376, 43, 4, ivory)
  c.box(759, 374, 5, 20, ink)
  c.polygon(0xffbd5243, 795,375, 814,375, 811,392, 795,392)
  c.box(744, 399, 65, 6, slate)
  c.box(744, 399, 11, 3, jade)
  c.polygon(ink, 594,768, 777,661, 790,615, 854,602, 888,588, 1024,564, 1024,768)
  c.polygon(slate, 756,688, 794,619, 853,607, 896,590, 1024,571, 938,622, 835,631)
  c.polygon(0xff36607a, 778,649, 794,619, 854,607, 889,590, 944,583, 852,622)
}

function frostline({ w, h, Raster }) {
  const c = new Raster(w, h)
  const random = randomSequence('Frostline')
  polarSky(c, random)
  ice(c, random)
  tram(c)
  return finish(c, random, true)
}

function eclipse(c, random) {
  const wash = noise(random)
  c.shade((x, y) => {
    const n = wash(x / c.w, y / c.h) - 0.5
    if (y >= 510) {
      const t = (y - 510) / 258
      return mix(0xffda8259, 0xff552b40, t + n * 0.42)
    }
    const dx = x - 170, dy = y - 195, r = Math.hypot(dx, dy)
    if (r < 73) return mix(0xff1a1735, 0xff482444, (r / 73) ** 5)
    if (r < 82) return mix(0xfffff6ca, amber, (r - 73) / 8)
    const t = y / 510 + 0.26*n
    const sky = t < 0.58 ? mix(0xff25153e, 0xffa24262, t / 0.58)
      : mix(0xffa24262, 0xffffa355, (t - 0.58) / 0.42)
    const a = Math.atan2(dy, dx)
    const plume = 12*Math.sin(13*a) + 9*Math.cos(37*a) + 5*Math.sin(81*a)
    const corona = Math.exp((82 - r) / (59 + plume + 26*n))
    const flare = Math.exp(-Math.abs(dy + dx*0.08) / 3) * clamp(1 - r / 385)
    return mix(sky, 0xfffca653, 0.91*corona + 0.95*flare)
  })
  for (let i = 0; i < 112; i++) {
    const x = 300 + random()*740, y = random()*238
    c.disk(x, y, 0.6 + random()*0.7, mix(0xff653759, ivory, random()*0.72))
  }
  for (let i = 0; i < 64; i++) {
    const x = random()*1260-225, y = 292 + random()*127, length = 50 + 151*random()
    c.polygon(mix(0xff8a3752, 0xffffac56, random()), x,y, x+length*0.46,y-6,
      x+length*0.85,y-6, x+length,y-9, x+length*0.76,y-3)
  }
}

function sandstone(c, random) {
  for (const [x, top, w] of [[48,339,98], [227,382,87], [327,356,28], [398,363,59],
    [615,335,131], [780,362,51], [842,324,62], [995,266,98]]) {
    c.polygon(0xff9c4252, x-w*2,510, x-w,top+74, x-w*0.73,top+58,
      x-w*0.6,top+5, x+w*0.69,top, x+w*0.76,top+47, x+w,top+55, x+w*2,510)
    c.polygon(0xffce6150, x-w*1.27,top+116, x-w,top+74, x-w*0.73,top+58,
      x-w*0.6,top+5, x-w*0.12,top+5, x-w*0.48,top+88)
  }
  c.polygon(0xff713447, 0,353, 80,356, 93,421, 157,446, 239,462,
    266,431, 354,428, 366,449, 525,510, 0,510)
  c.polygon(0xff743649, 435,510, 724,438, 779,408, 787,382, 840,381,
    853,416, 937,427, 970,341, 1024,314, 1024,510)
  c.polygon(0xff421f36, 0,385, 39,391, 61,438, 103,462, 116,488, 244,510, 0,510)
  for (let i = 0; i < 190; i++) {
    const x = random()*1080-40, y = 510 + random()*258
    const tone = mix(0xffde9062, 0xff4d2840, random()*0.61 + (y-510)/450)
    c.polygon(tone, x,y, x+36,y-3, x+113,y, x+49,y+1)
  }
  // The eroded track has a wide, sharp near bend and vanishes at the pass.
  c.polygon(0xffe38c53, 68,768, 161,699, 507,612, 425,587, 293,564,
    316,542, 553,510, 589,510, 375,546, 359,560, 533,588, 600,623,
    281,718, 233,768)
  c.polygon(0xfff6c071, 96,768, 198,698, 536,614, 433,586, 305,562, 339,547,
    551,512, 347,548, 325,562, 478,589, 556,617, 218,706, 141,768)
  c.polygon(0xff2c1b32, 0,535, 116,585, 244,605, 267,644, 136,671, 0,745)
  c.polygon(0xff713347, 0,545, 119,592, 227,607, 195,632, 97,602, 0,589)
  c.polygon(0xff25172f, 383,768, 602,655, 653,577, 756,528, 1024,532, 1024,768)
  c.polygon(0xff572943, 600,663, 663,583, 752,537, 914,542, 790,566, 699,628)
  c.polygon(0xffac4b47, 639,623, 660,578, 753,531, 791,533, 705,565)
}

function receiver(c, cx, cy, s) {
  const poly = (color, ...points) => c.polygon(color,
    ...points.map((v, i) => (i % 2 ? cy : cx) + s*v))
  const steel = 0xff253556, cool = 0xff71a7b6
  poly(ink, 11,40, 49,18, 62,57, 98,203, 144,237, -64,237, -9,192)
  poly(steel, 12,65, 22,66, 18,174, -26,209)
  poly(steel, 39,75, 49,68, 86,201, 61,187)
  poly(cool, 10,58, 15,66, -7,192)
  for (let i = 0; i < 7; i++) c.box(cx+23*s, cy+(84+i*15)*s, 17*s, 6*s, i%3 ? steel : coral)
  c.disk(cx+34*s, cy+37*s, 30*s, ink)
  // Cross-section of the dish. Split the back into machined ribs.
  const bowl = (u, depth) => [cx+s*(0.72*u+0.69*depth), cy+s*(-0.69*u+0.72*depth)]
  const focus = [cx-68*s, cy-70*s]
  for (let i = 0; i < 16; i++) {
    const a = (i-8)*13, b = a+13
    const d = v => 48*(1-(v/104)**2)
    c.polygon(i%4===0 ? cool : 0xff395375, ...bowl(a,0), ...bowl(b,0),
      ...bowl(b,d(b)), ...bowl(a,d(a)))
    c.polygon(i%2 ? steel : 0xff526f8e, ...bowl(a,d(a)*0.52), ...bowl(b,d(b)*0.52),
      ...bowl(b,d(b)), ...bowl(a,d(a)))
  }
  for (const u of [-98, 0, 98]) c.stroke(ink, 3.5*s, ...focus, ...bowl(u,0))
  c.stroke(ink, 10*s, ...bowl(-106,0), ...bowl(106,0))
  c.stroke(frost, 4*s, ...bowl(-104,-2), ...bowl(104,-2))
  c.disk(...focus, 10*s, ink)
  c.disk(...focus, 6*s, amber)
}

function copperPass({ w, h, Raster }) {
  const c = new Raster(w, h)
  const random = randomSequence('Copper pass')
  eclipse(c, random)
  sandstone(c, random)
  receiver(c, 725, 456, 0.36)
  receiver(c, 1004, 412, 0.57)
  receiver(c, 892, 311, 1)
  return finish(c, random, true)
}

function currents({ w, h, Raster }) {
  const c = new Raster(w, h, 4)
  c.disk(30, 30, 27, ink)
  c.disk(30, 30, 25.5, coral)
  c.disk(30, 30, 22.5, 0xff331b36)
  c.disk(20, 16, 4, amber)
  c.polygon(ivory, 12,24, 24,24, 31,28, 40,20, 48,20, 48,26,
    43,26, 34,35, 29,35, 22,31, 12,31)
  c.polygon(coral, 12,34, 22,34, 31,39, 41,30, 48,30, 48,36,
    44,36, 34,45, 28,45, 20,41, 15,41)
  return c.resolve()
}

function mapLight({ w, h, Raster }) {
  const c = new Raster(w, h, 3)
  c.shade((x, y) => {
    const u = Math.min(x, w - x), v = Math.min(y, h - y)
    const d = Math.min(u - 9, v - 9, (u + v - 34) * Math.SQRT1_2)
    const color = mix(frost, jade, clamp(1 - Math.abs(u - v) / 42))
    return alpha(color, 227 * clamp(1 - Math.abs(d) / 8) ** 2)
  })
  return c.resolve()
}

function rail({ w, h, Raster }, side, glow) {
  const c = new Raster(w, h, 3)
  c.shade((x, y) => {
    const d = Math.min(x - 11, y - 11, (x + y - 46) * Math.SQRT1_2)
    const end = Math.min(112 - x, 172 - y)
    const joint = Math.abs(x - y), arm = Math.max(x, y)
    if (glow) {
      const color = mix(0xff49ccfa, ivory, clamp(1 - joint / 26))
      return alpha(color, 230 * clamp(1 - Math.abs(d) / 9) ** 2 * clamp(end / 14))
    }
    if (Math.abs(d) > 6 || end < d + 6) return 0
    if (Math.abs(d) > 4.6 || end < d + 8) return ink
    if (joint < 14) return Math.abs(d) < 2.8 ? amber : 0xffa14c38
    if (joint < 18) return ink
    if (d < -2.4) return frost
    if (d > 3) return 0xff4f8ba0
    if (end < 23) return d < 0 ? jade : 0xff235969
    if (arm >= 44 && arm < 68 && (arm - d + 12) % 8 < 3) return ink
    return d < -0.8 ? 0xff3b667b : 0xff17354c
  })
  const tile = c.resolve()
  if (side === 'ul') return tile
  const copy = new Raster(w, h)
  for (let y = 0; y < h; y++) {
    const j = side[0] === 'l' ? h - 1 - y : y
    for (let x = 0; x < w; x++) {
      const i = side[1] === 'r' ? w - 1 - x : x
      copy.pixels[y * w + x] = tile.pixels[j * w + i]
    }
  }
  return copy
}

const designs = new Map()
function add(stem, w, h, levels, format, paint) {
  designs.set(stem + '.dds', { name: stem.split('/').at(-1), w, h, levels, format, paint })
}

const ui = '/textures/ui/common/'
const brackets = ui + 'scx_menu/panel-brackets/bracket-'
add(ui + 'faction_icon-lg/cybran_ico', 60, 60, 1, 'DXT5', currents)
add(ui + 'menus02/background-paint02_bmp', 1024, 768, 11, 'DXT5', frostline)
add(ui + 'menus02/background-paint04_bmp', 1024, 768, 1, 'DXT5', copperPass)
add(ui + 'menus02/background-paint05_bmp', 1024, 768, 1, 'DXT5', harbor)
add(ui + 'scx_menu/gameselect/map-panel-glow_bmp', 260, 260, 1, 'DXT5', mapLight)
for (const side of ['ul', 'ur', 'll', 'lr']) {
  add(brackets + side + '_bmp', 120, 180, 1, 'DXT5', row => rail(row, side, false))
  add(brackets + 'glow-' + side + '_bmp', 120, 180, 1, 'DXT5', row => rail(row, side, true))
}
add('/env/common/splats/scorch_010_albedo', 128, 128, 8, 'DXT5', scorch)
add('/units/urb5101/urb5101_lod1_albedo', 64, 64, 7, 'DXT1', armor)
add('/units/urb5101/urb5101_lod1_specteam', 64, 64, 7, 'DXT3', armor)
for (const unit of ['urc1101', 'urc1301', 'urc1401'])
  add('/units/' + unit + '/' + unit + '_lod1_specteam', 256, 256, 9, 'DXT3', armor)

export function draw(row, Raster) {
  const spec = designs.get(row.path)
  if (!spec || row.source !== 'fixtures/D11/textures-extra.tsv' || row.role !== 'load' ||
      row.name !== spec.name || row.w !== spec.w || row.h !== spec.h ||
      row.levels !== spec.levels || row.format !== spec.format)
    throw new Error('Unmeasured D11 texture or layout for ' + row.path)
  return spec.paint({ ...row, Raster })
}
