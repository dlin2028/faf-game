import { clamp, rgba, mix, alpha, seed, amber, ink } from './colors.mjs'

export function materialCanvas({ w, h, format, Raster }) {
  const scale = format.startsWith('DXT') ? Math.max(1, Math.max(w, h) / 256) : 1
  return new Raster(w / scale, h / scale)
}

export function normal(dx, dy, opacity) {
  const f = 127 / Math.sqrt(1 + dx * dx + dy * dy)
  const x = 128 + dx * f
  return rgba(x, 128 + dy * f, 128 + f, opacity ?? x)
}

const ceramic = { a: 0xffdee8d6, e: 0xffc8d8dd, r: 0xffadadae, s: 0xffe4caa0 }
const optics = { a: 0xff78efb3, e: 0xff56dce5, r: 0xff60eddf, s: 0xff79c8f7 }

export function armor(row) {
  const c = materialCanvas(row)
  const { name, path } = row
  const id = name.replace(/(_lod\d+)?_(albedo|specteam|normalsts|normals)$/, '')
  const key = seed(id)
  const faction = path.startsWith('/units/') ? id[1] : ''
  const isNormal = /_normals(ts)?$/.test(name), isSpec = name.endsWith('_specteam')
  const isBorder = name.startsWith('map-border')
  const metal = ceramic[faction] ?? 0xffb1c5c5
  const light = optics[faction] ?? 0xff65e2e4
  const bevel = 19 + key % 14, panel = 72 + ((key >> 6) & 15)
  const stripe = 19 + ((key >> 11) & 15)
  const flip = key & 4
  c.shade((u, v) => {
    const px = u * 256 / c.w, py = v * 256 / c.h
    const x = flip ? 127 - (px & 127) : px & 127, y = py & 127
    const q = (px >= 128 ? 1 : 0) + (py >= 128 ? 2 : 0)
    const team = q === 0 && !isBorder
    const distance = Math.min(x, 127 - x, y, 127 - y)
    const chamfer = (Math.min(x, 127 - x) + Math.min(y, 127 - y) - bevel) * 0.7
    const channel = Math.min(distance - 9, chamfer)
    const seam = Math.abs(y - panel - clamp((x - 74) / 28) * 16) - 0.9
    const panelEdge = q < 2 ? Math.min(channel, seam) : channel
    const stud = (Math.min(x, 127 - x) - 18) ** 2 + (Math.min(y, 127 - y) - 19) ** 2
    const slot = q === 2 && y > 20 && y < 108 && Math.abs(x - 63) < 31 + Math.min(y - 32, 96 - y, 0)
    const vent = slot && y % 11 < 5
    const groove = panelEdge < 1 || vent || stud <= 7
    const accent = q < 2 && x > stripe && x < stripe + 9 && y > 11 && y < panel - 4 && !groove
    const serial = q < 2 && x > 68 && x < 98 && y > 18 && y < 25 && ((key >>> ((x - 68) >> 1)) & 1)
    const lens = q === 3 && !groove
    const glow = lens ? clamp(1 - Math.abs(y - 64) / 56) * (x % 23 < 2 ? 0.73 : 1) : 0
    const grain = ((((x * 37 + y * 73 + key) ^ Math.imul(x * y + 1, key)) >>> 11) & 7) - 3
    const slope = (panelEdge > 0 && panelEdge < 4 ? 1 : 0) * (panelEdge < 2 ? 0.72 : 0.35)
    if (isNormal) {
      const nx = Math.min(x, 127 - x) < Math.min(y, 127 - y) && panelEdge !== seam
      const lip = (accent || serial) ? 0.125 : 0
      const dx = (nx ? slope * (x < 64 ? -1 : 1) : 0) + grain * 0.008 + lip
      const dy = slot ? (y % 11 < 2 ? 0.6 : y % 11 < 6 ? -0.45 : 0)
        : nx ? 0 : slope * (y < 64 ? -1 : 1)
      return normal(flip ? -dx : dx, dy)
    }
    const paint = team && !groove && !accent && !serial ? 239 + grain : 0
    if (isSpec) {
      if (groove) return rgba(30, 38 + grain, 0, 0)
      return rgba(q === 2 ? 143 : 73 + grain, lens ? 168 : 98 + grain,
        isBorder ? 0 : glow * 155, paint)
    }
    let color = [0xffb2bfc5, metal, 0xff364657, 0xff13434f][q]
    if (isBorder) color = q === 3 ? 0xff224254 : 0xff344754
    if (groove) color = vent || stud < 7 ? ink : 0xff263644
    else if (serial || (accent && y < 33 && (x + y) % 10 < 5)) color = 0xff22313c
    else if (accent) color = faction === 'a' ? 0xff327869 : amber
    else if (lens && !isBorder) color = mix(0xff186372, light, glow)
    else if (slot) color = 0xff667686
    const sheen = grain + (127 - y) * 0.12 - (y > panel ? 23 : 6) + slope * 54
    return rgba((color >> 16 & 255) + sheen, (color >> 8 & 255) + sheen, (color & 255) + sheen,
      faction === 's' ? paint : 255)
  })
  return c
}

function lattice(n, random) {
  const cells = Float32Array.from({ length: n * n }, () => random())
  return (u, v) => {
    const i = u * n, j = v * n
    const x = Math.floor(i), y = Math.floor(j)
    const x1 = (x + 1) % n, next = ((y + 1) % n) * n
    const a = i - x, b = j - y
    const t = a * a * (3 - 2 * a), s = b * b * (3 - 2 * b)
    return (1 - s) * ((1 - t) * cells[y * n + x] + t * cells[y * n + x1]) +
      s * ((1 - t) * cells[next + x] + t * cells[next + x1])
  }
}

export function noise(random) {
  const broad = lattice(5, random), fine = lattice(14, random)
  const fleck = lattice(43, random), grain = lattice(119, random)
  return (u, v) => broad(u, v) * 0.5 + fine(u, v) * 0.25 + fleck(u, v) * 0.17 + grain(u, v) * 0.08
}

export function terrain(row, field) {
  const c = materialCanvas(row)
  const { name, path } = row
  const decal = path.includes('/decals/')
  const rock = /rock|boulder|stone|crack|cliff/.test(name)
  const plant = /bush|pine|fern|tree|kelp|ficus|cactus|palm|brch|carotenoid|manzanita/.test(name)
  const colors = /cryst|ice|massdeposit/.test(name) ? [0xff155062, 0xffa7f4e9]
    : /scorch/.test(name) ? [0xff160f12, 0xff533829]
    : /hydrocarbon|lava|vent/.test(name) ? [0xff392128, 0xffe0833a]
    : plant ? [0xff19343b, 0xff9da454]
    : /red barrens|redrocks|desert/.test(path) ? [0xff482c2c, 0xffd69866]
    : [0xff293943, 0xffa49978]
  const heights = new Float32Array(c.w * c.h)
  for (let y = 0, i = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const n = field(x / c.w, y / c.h)
    heights[i++] = rock ? Math.abs(n - 0.52) * 1.8 + n * 0.46 : n
  }
  c.shade((x, y) => {
    const u = x / c.w, v = y / c.h
    const i = (y | 0) * c.w + (x | 0), n = heights[i]
    const radius = Math.sqrt((u - 0.5) ** 2 + (v - 0.5) ** 2)
    let opacity = decal ? clamp((0.47 - radius) * 5 + (n - 0.5) * 1.3) : 1
    if (name.includes('treadmark')) {
      const line = Math.abs(Math.abs(u - 0.5 + (name.includes('cu') ? (v - 0.5) ** 2 * 0.4 : 0)) - 0.19)
      opacity *= line < 0.075 && (v * 17 + line * 3) % 1 < 0.74 ? 0.75 : 0.08
    }
    if (/_normal/.test(name)) {
      const dx = n - heights[x + 1 >= c.w ? i - (c.w - 1) : i + 1]
      const dy = n - heights[(i + c.w) % heights.length]
      return normal(dx * 5, dy * 5, decal ? opacity * 255 : undefined)
    }
    if (/_spec/.test(name)) return rgba(48 + n * 59, 52 + n * 81, 0, decal ? opacity * 255 : 0)
    if (name.includes('noise')) return rgba(255 * n, 255 * n, 255 * n, 255 * n)
    return alpha(mix(colors[0], colors[1], (n - 0.5) * 1.7 + 0.5), opacity * 255)
  })
  return c
}
