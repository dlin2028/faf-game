import assert from 'node:assert/strict'
import { error, fixed, lengths, matching, product, rank, size, unscaled, value } from '../T123/rotations.mjs'
import { helper, predict } from '../T123/search.mjs'

export const axes = ['I', 'X', 'Y', 'Z']
export const limits = [1e-4, 2**-22]
export const offsets = [0, -1, 1, -2, 2]
const step = 2**-24
const half = step / 2

export function turn([a, b], axis) {
  switch (axis) {
    case 'I': return [a, b, 0, 0]
    case 'X': return [-b, a, 0, 0]
    case 'Y': return [0, 0, a, b]
    case 'Z': return [0, 0, -b, a]
    default: throw new RangeError('Unknown helper axis')
  }
}

const reverse = ([lo, hi]) => [-hi, -lo]
export function terminal([w, x, y, z], axis) {
  switch (axis) {
    case 'I': return [w, x, y, z]
    case 'X': return [x, reverse(w), z, reverse(y)]
    case 'Y': return [y, reverse(z), reverse(w), x]
    case 'Z': return [z, y, reverse(x), reverse(w)]
    default: throw new RangeError('Unknown terminal axis')
  }
}

export function refine(centers) {
  const points = new Set()
  for (const x of centers) {
    const n = rank(x)
    for (let i = n - 256; i <= n + 256; i++) {
      const v = value(i)
      if (Math.abs(v - x) <= half && Math.abs(v) <= step * 32768) points.add(v)
    }
  }
  return [...points].sort((a, b) => a - b)
}

export const coarse = () => Array.from({length: 65537}, (_, i) => (i - 32768) * step)

export function rotation(x, offset) {
  const w = Math.fround(Math.sqrt(1 - x*x))
  const a = value(rank(w) + offset)
  assert(a > 0)
  return [a, x, 0, 0]
}

function earlier(left, right) {
  for (let i = 0; i < 4; i++) if (left[i] !== right[i]) return left[i] < right[i]
  return false
}

function stage() {
  return {count: 0, pairs: 0n, first: null}
}

function include(summary, boxes, x) {
  if (!boxes.length) return
  summary.count++
  let best = null
  for (const box of boxes) {
    summary.pairs += size(box)
    if (!summary.first) {
      const q = box.map(([lo]) => value(lo))
      if (!best || earlier(q, best)) best = q
    }
  }
  if (best) summary.first = {x, q: best}
}

const measured = (r, id, pitch, a, b) => {
  const actual = predict(r.heading, pitch, a, b)
  return [id, id+1].every(i => r.target[i].every((x, k) => x === actual[k]))
}

export function verify(samples, id, family, offset, axis, stages) {
  const {pitch, results, distinct} = samples
  for (const [i, row] of stages.entries()) {
    for (const [k, {first}] of row.entries()) {
      if (!first) continue
      const {x, q} = first
      const basis = family === 'grid' ? rotation(x, offset) : helper(family, pitch)
      assert.equal(basis[1], x)
      const a = turn(basis, axis)
      assert(error(a) <= limits[0] && error(q) <= limits[k])
      for (const r of results) {
        if (distinct.slice(0, i+1).some(s => s.heading.every((v, n) => v === r.heading[n]))) {
          assert(measured(r, id, pitch, a, q))
        }
      }
    }
  }
}

export function group(samples, id, family, points, offset, select = false) {
  const {pitch, distinct} = samples
  const raw = unscaled(distinct[0].target[id])
  const rows = axes.map(axis => ({axis, stages: distinct.map(() => limits.map(stage)), tried: 0}))
  const centers = []
  const parents = distinct.map(row => product(row.heading, pitch))
  for (const x of points) {
    const basis = family === 'grid' ? rotation(x, offset) : helper(family, pitch)
    assert(basis[1] === x)
    const boxes = [...fixed(product(pitch, basis), raw)]
    for (const row of rows) {
      const {axis, stages} = row
      const a = turn(basis, axis)
      row.tried++
      if (error(a) > limits[0]) continue
      let live = boxes.flatMap(box => [...lengths(terminal(box, axis), limits[0])])
      for (let i = 0; i < distinct.length && live.length; i++) {
        if (i) {
          const parent = product(parents[i], a)
          const target = distinct[i].target[id]
          live = live.flatMap(box => [...matching(box, parent, target)])
        }
        if (!live.length) break
        if (select && i === 2 && axis === 'I') centers.push(x)
        include(stages[i][0], live, x)
        include(stages[i][1], live.flatMap(box => [...lengths(box, limits[1])]), x)
      }
    }
  }
  for (const {axis, stages} of rows) verify(samples, id, family, offset, axis, stages)
  return {rows, centers}
}
