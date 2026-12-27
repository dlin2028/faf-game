import assert from 'node:assert/strict'

const f = Math.fround
const bits = new Uint32Array(1)
const floats = new Float32Array(bits.buffer)
export function rank(x) {
  floats[0] = Math.abs(x)
  return x < 0 ? -bits[0] : bits[0]
}
export function value(index) {
  bits[0] = Math.abs(index)
  return index < 0 ? -floats[0] : floats[0]
}

const domain = [rank(-2), rank(2)]
const width = ([lo, hi]) => hi - lo + 1
const negate = ([lo, hi]) => [-hi, -lo]

function lower([lo, hi], test) {
  let end = hi + 1
  while (lo < end) {
    const mid = Math.floor((lo + end) / 2)
    if (test(value(mid))) end = mid
    else lo = mid + 1
  }
  return lo
}

function possible(interval, goal, minimum, maximum = minimum) {
  if (!interval) return
  const lo = lower(interval, x => maximum(x) >= goal)
  const hi = lower(interval, x => minimum(x) > goal) - 1
  if (lo <= hi) return [lo, hi]
}

export function product([a, b, c, d], [w, x, y, z]) {
  return [
    f(f(f(f(w*a) - f(x*b)) - f(y*c)) - f(z*d)),
    f(f(f(f(z*c) + f(w*b)) + f(x*a)) - f(y*d)),
    f(f(f(f(x*d) + f(w*c)) + f(y*a)) - f(z*b)),
    f(f(f(f(y*b) + f(w*d)) + f(z*a)) - f(x*c)),
  ]
}

function factor(q) {
  const sum = q.reduce((s, x) => f(s + f(x*x)), 0)
  return f(1 / f(Math.sqrt(sum)))
}

export function unit(q) {
  const k = factor(q)
  return q.map(x => f(x*k))
}

export function corners(box) {
  let points = [[]]
  for (const [lo, hi] of box) {
    const values = lo === hi ? [value(lo)] : [value(lo), value(hi)]
    points = points.flatMap(p => values.map(x => [...p, x]))
  }
  return points
}

export function unscaled(target, wider = false) {
  const begin = wider ? rank(.99994) - 1 : rank(1) - 16
  const end = wider ? rank(1.00006) + 1 : rank(1) + 16
  const result = []
  for (let n = begin; n <= end; n++) {
    const k = value(n)
    const scaled = x => f(k*x)
    const axes = target.map(t => {
      const span = possible(domain, t, scaled)
      if (!span) return
      const [lo, hi] = span
      assert(width(span) <= 2)
      assert(scaled(value(lo)) === t && scaled(value(hi)) === t)
      assert(lo === domain[0] || scaled(value(lo-1)) < t)
      assert(hi === domain[1] || scaled(value(hi+1)) > t)
      return span
    })
    if (axes.every(Boolean)) {
      for (const q of corners(axes)) if (factor(q) === k) result.push(q)
    }
  }
  return result
}

export function plane(a, b, r, s, U = domain, V = domain) {
  assert(a > 0)
  if (b > 0) {
    return plane(a, -b, r, -s, U, negate(V)).map(([u, v]) => [u, negate(v)])
  }
  if (b === 0) {
    const u = possible(U, r, x => f(a*x))
    const v = possible(V, s, y => f(a*y))
    return u && v ? [[u, v]] : []
  }
  const first = (x, y) => f(f(a*x) - f(b*y))
  const second = (x, y) => f(f(b*x) + f(a*y))
  for (let step = 0; step < 12 && Math.min(width(U), width(V)) > 4; step++) {
    const v0 = value(V[0]), v1 = value(V[1])
    U = possible(U, r, x => first(x, v0), x => first(x, v1))
    if (!U) return []
    const u0 = value(U[0]), u1 = value(U[1])
    V = possible(V, s, y => second(u1, y), y => second(u0, y))
    if (!V) return []
  }
  const result = []
  if (width(U) < width(V)) {
    for (let i = U[0]; i <= U[1]; i++) {
      const x = value(i)
      const v = possible(possible(V, r, y => first(x, y)), s, y => second(x, y))
      if (v) result.push([[i, i], v])
    }
  } else {
    for (let j = V[0]; j <= V[1]; j++) {
      const y = value(j)
      const u = possible(possible(U, r, x => first(x, y)), -s, x => -second(x, y))
      if (u) result.push([u, [j, j]])
    }
  }
  return result
}

export function* fixed(parent, raw) {
  const [a, b, c, d] = parent
  assert(c === 0 && d === 0)
  for (const [w, x, y, z] of raw) {
    const left = plane(a, b, w, x)
    if (!left.length) continue
    const right = plane(a, b, y, z)
    for (const wx of left) for (const yz of right) yield [...wx, ...yz]
  }
}

const nearest = ([a, b]) => a <= 0 && b >= 0 ? 0 : Math.min(Math.abs(a), Math.abs(b))
const farthest = ([a, b]) => Math.max(Math.abs(a), Math.abs(b))
export const error = q => Math.abs(q.reduce((s, x) => s + x*x, 0) - 1)

function halves(box) {
  let best = 0
  for (let i = 1; i < box.length; i++) if (width(box[i]) > width(box[best])) best = i
  const [lo, hi] = box[best]
  assert(lo < hi)
  const mid = Math.floor((lo + hi) / 2)
  const left = box.slice(), right = box.slice()
  left[best] = [lo, mid]
  right[best] = [mid+1, hi]
  return [left, right]
}

export function* lengths(box, limit) {
  const spans = box.map(axis => axis.map(value))
  const norm = pick => spans.reduce((s, axis) => s + pick(axis) ** 2, 0) - 1
  const low = norm(nearest), high = norm(farthest)
  if (high < -limit || low > limit) return
  if (low >= -limit && high <= limit) yield box
  else for (const part of halves(box)) yield* lengths(part, limit)
}

export function* matching(box, parent, target) {
  const rows = corners(box).map(q => product(parent, q))
  const spans = target.map((_, i) => {
    const coordinates = rows.map(q => q[i])
    return [Math.min(...coordinates), Math.max(...coordinates)]
  })
  const low = factor(spans.map(farthest)), high = factor(spans.map(nearest))
  let exact = true
  for (const [i, [a, b]] of spans.entries()) {
    const lo = f(a * (a < 0 ? high : low))
    const hi = f(b * (b < 0 ? low : high))
    if (target[i] < lo || target[i] > hi) return
    if (lo !== hi) exact = false
  }
  if (exact) yield box
  else for (const part of halves(box)) yield* matching(part, parent, target)
}

export const size = box => box.reduce((count, axis) => count * BigInt(width(axis)), 1n)
