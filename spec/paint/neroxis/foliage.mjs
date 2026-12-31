import { alpha, clamp, mix, randomSequence, tau } from '../art/colors.mjs'

// A tapered leaf with a bowed midrib, a lit side and a narrow vein.
function leaf(pixels, w, cx, cy, angle, length, width, shade, light, binary) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const left = Math.max(0, Math.floor(cx - length)), right = Math.min(w, Math.ceil(cx + length))
  const top = Math.max(0, Math.floor(cy - length)), bottom = Math.min(w / 2, Math.ceil(cy + length))
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy
      const u = (dx * c + dy * s) / length
      const v = dy * c - dx * s + 0.33 * width * u * u
      const edge = width * (1 - u * u) - Math.abs(v)
      if (edge <= -0.5) continue
      const opacity = binary ? Number(edge >= 0) : clamp(edge + 0.5)
      const sheen = Math.abs(v) < 0.7 ? 1 : 0.42 + 0.24 * u + (v < 0 ? 0.2 : -0.15)
      const i = y * w + x
      const ink = mix(shade, light, sheen)
      pixels[i] = alpha(mix(pixels[i], ink, opacity), Math.max(pixels[i] >>> 24, Math.round(255 * opacity)))
    }
  }
}

export function foliage({ name, w }) {
  const random = randomSequence(name)
  const pixels = new Uint32Array(w * w)
  const gold = name.startsWith('carotenoid')
  const shadow = gold ? 0xff49432a : 0xff512438
  const sun = gold ? 0xffffc15d : 0xffee7640
  const binary = name === 'redtree01_group2_lod2_albedo'
  // Keep pigment in uncovered texels for straight-channel filtering at distance.
  pixels.fill(alpha(shadow, 0), 0, w * w / 2)
  const step = w / 26
  for (let j = 0; j < 13; j++) {
    for (let i = 0; i < 26; i++) {
      const x = (i + random()) * step, y = (j + random()) * step
      const angle = random() * tau
      const tone = random() * 0.28 + (i >= 13 ? 0.27 : 0.08)
      for (let k = -1; k <= 1; k++) {
        const a = angle + k * 1.4
        const r = step * (0.85 + 0.53 * random())
        leaf(pixels, w, x + 0.48 * r * Math.cos(a), y + 0.48 * r * Math.sin(a),
          a, r, r * (0.21 + 0.13 * random()), mix(shadow, sun, tone), mix(shadow, sun, tone + 0.51), binary)
      }
    }
  }
  for (let y = w / 2, i = w * w / 2; y < w; y++) {
    for (let x = 0; x < w; x++, i++) {
      const u = (x + 0.5) / w, v = (y + 0.5) / w
      const grain = 15 * u + 0.24 * Math.sin(tau * (4 * v + 3 * u)) + 0.06 * Math.sin(tau * 11 * v)
      const ridge = Math.abs(Math.sin(tau * grain))
      const light = 0.46 * ridge + 0.13 * Math.sin(tau * grain * 3) + 0.25 * random()
      pixels[i] = alpha(mix(0xff33242d, 0xff996043, light), 255)
    }
  }
  return pixels
}
