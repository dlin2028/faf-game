export const ivory = 0xfff8f4dc
export const ink = 0xff061320
export const amber = 0xffffb350
export const jade = 0xff70f4d2
export const coral = 0xffff7559
export const frost = 0xff84e0ff
export const lime = 0xffc1f478
export const violet = 0xffcbb5ff
export const tau = 2 * Math.PI
export const clamp = (t, max = 1) => Math.max(0, Math.min(t, max))
export const rgba = (r, g, b, a = 255) =>
  (clamp(a, 255) << 24) | (clamp(r, 255) << 16) | (clamp(g, 255) << 8) | clamp(b, 255)
export const alpha = (color, a) => (color & 0xffffff) | (clamp(a, 255) << 24)
export function mix(a, b, t) {
  t = clamp(t)
  const s = 1 - t
  return rgba((a >> 16 & 255) * s + (b >> 16 & 255) * t,
    (a >> 8 & 255) * s + (b >> 8 & 255) * t,
    (a & 255) * s + (b & 255) * t, (a >>> 24) * s + (b >>> 24) * t)
}

export function seed(name) {
  let hash = 2166136261
  for (let i = 0; i < name.length; i++) hash = Math.imul(hash ^ name.charCodeAt(i), 16777619)
  return hash >>> 0
}

export function randomSequence(name) {
  let n = seed(name)
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}
