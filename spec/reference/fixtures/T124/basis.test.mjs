import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'
import { error, fixed, lengths, product, rank, unscaled, value } from '../T123/rotations.mjs'
import { helper, observations, predict } from '../T123/search.mjs'
import { axes, group, limits, offsets, refine, rotation, terminal, turn } from './basis.mjs'

const table = file => records(readFileSync(new URL(file, import.meta.url), 'utf8'))
const counts = table('counts.tsv')
const {pitch, distinct, results} = observations()
const vectors = axes.map((_, i) => axes.map((_, k) => Number(k === i)))
const same = (a, b) => a.every((x, i) => x === b[i])
const single = q => q.map(x => [rank(x), rank(x)])
const permute = (q, axis) => terminal(single(q), axis).map(([lo]) => value(lo))
const fixture = [Math.fround(Math.sqrt(1 - 21/256)), .25, -.0625, .125]

test('the permutations preserve the fixed products for basis vectors and mixed signs', () => {
  for (const n of [-32768, -1000, 0, 13700, 32768, 'pitch', 'inverse']) {
    const a = helper(n, pitch)
    for (const [i, axis] of axes.entries()) {
      const g = vectors[i], inverse = g.map((v, j) => j ? -v : v)
      const actual = turn(a, axis)
      assert(same(actual, product(a, g)))
      for (const q of [...vectors, fixture, [1, 0, -value(1), -1]]) {
        const b = permute(q, axis)
        assert(same(b, product(inverse, q)))
        assert(same(product(product(pitch, a), q), product(product(pitch, actual), b)))
        assert(same(predict(vectors[0], pitch, a, q), predict(vectors[0], pitch, actual, b)))
      }
    }
  }
  const box = [[1, 2], [-1, 1], [-6, -3], [2, 5]]
  assert.deepEqual(terminal(box, 'Y'), [[-6, -3], [-5, -2], [-2, -1], [-1, 1]])
  assert.throws(() => terminal(box, 'W'))
  assert.throws(() => turn(pitch, '-X'))
})

test('the tighter length bound changes its decision after permutation', () => {
  const q = [1, 2**-11, 1.25*2**-27, 1.25*2**-27]
  for (const [i, axis] of axes.entries()) {
    const box = terminal(single(q), axis)
    assert.equal(error(permute(q, axis)), limits[1] + (i < 2 ? 0 : 2**-52))
    assert.equal([...lengths(box, limits[1])].length, i < 2 ? 1 : 0)
    assert.equal([...lengths(box, limits[0])].length, 1)
  }
})

test('neighborhoods include endpoints, merge repeated ranks and use the refined X', () => {
  const edge = 2**-9
  const points = refine([-edge, 0, 0, edge])
  assert.equal(points.length, 1027)
  assert.deepEqual(points.filter(x => Math.abs(x) < 1e-8).map(rank), Array.from({length: 513}, (_, i) => i - 256))
  assert.equal(points[0], -edge)
  assert.equal(points.at(-1), edge)
  const x = edge * .75
  assert.equal(refine([x, x + 2**-24]).length, 1025)
  assert.deepEqual(offsets.map(n => rank(rotation(x, n)[0]) - rank(rotation(x, 0)[0])), offsets)
  for (const x of refine([20066*2**-24])) {
    const [w, b] = rotation(x, 0)
    assert.equal(b, x)
    assert.equal(w, Math.fround(Math.sqrt(1-x*x)))
  }
})

test('every basis admits a synthetic fit and rejects a reversed final direction', () => {
  const x = 13700*2**-24
  const a = rotation(x, 0)
  for (const axis of axes) {
    const b = permute(fixture, axis)
    const targets = results.map(({heading, key}) => {
      const q = predict(heading, pitch, turn(a, axis), b)
      return {key, heading, target: [q, q]}
    })
    const rows = distinct.map(s => targets.find(t => t.key === s.key))
    const run = () => group({pitch, distinct: rows, results: targets}, 0, 'grid', [x], 0)
      .rows.find(r => r.axis === axis).stages
    assert(run().at(-1).every(s => s.pairs > 0n))
    rows.at(-1).target = rows.at(-1).target.map(q => q.map(v => -v))
    assert(run().at(-1).every(s => s.pairs === 0n))
    const wrong = b.map((n, i) => i === 1 ? -n : n)
    assert(!same(predict(rows[1].heading, pitch, turn(a, axis), wrong), rows[1].target[0]))
  }
})

test('one front example changes partial sums at an oblique heading in each new basis', () => {
  const r = counts[0]
  const a = rotation(+r.first_x, 0)
  const q = [r.w, r.x, r.y, r.z].map(Number)
  assert.equal(a[1], 7223*2**-24)
  for (const axis of ['X', 'Y', 'Z']) {
    const changed = distinct.find(({heading}) => !same(predict(heading, pitch, a, q),
      predict(heading, pitch, turn(a, axis), permute(q, axis))))
    assert.equal(changed.key, axis === 'Y' ? 'east43' : 'west43')
  }
})

test('all published first choices belong to eligible boxes and fit both objects at repeated headings', () => {
  assert.equal(counts.length, 1024)
  const keys = new Set()
  let witnesses = 0, readings = 0
  const raw = [0, 2].map(id => unscaled(distinct[0].target[id]))
  for (const r of counts) {
    const i = distinct.findIndex(d => d.key === r.through)
    const id = ['front', 'aft'].indexOf(r.pair)
    const bound = ['mesh', 'tight'].indexOf(r.bound)
    assert(i >= 0 && id >= 0 && bound >= 0 && axes.includes(r.axis))
    const fine = r.test === 'fine'
    assert(fine ? r.family === 'grid' && offsets.includes(+r.offset) :
      r.test === 'base' && ['grid','pitch','inverse'].includes(r.family) && r.offset === '0')
    keys.add([r.pair, r.test, r.family, r.offset, r.axis, r.bound, r.through].join('/'))
    assert.equal(+r.tried, fine ? [7695, 45141][id] : r.family === 'grid' ? 65537 : 1)
    assert(+r.helpers <= +r.tried && +r.helpers <= +r.pairs)
    const q = [r.w, r.x, r.y, r.z]
    if (r.first_x === '-') {
      assert.equal(r.helpers, '0')
      assert.equal(r.pairs, '0')
      assert(q.every(k => k === '-'))
      continue
    }
    assert(+r.helpers > 0 && i < (id ? 6 : 3))
    witnesses++
    const base = r.family === 'grid' ? rotation(+r.first_x, +r.offset) : helper(r.family, pitch)
    assert.equal(base[1], +r.first_x)
    const a = turn(base, r.axis), b = q.map(Number)
    assert([...a, ...b].every(n => Math.fround(n) === n))
    assert(error(a) <= limits[0] && error(b) <= limits[bound])
    const boxes = [...fixed(product(pitch, base), raw[id])].map(box => terminal(box, r.axis))
    assert.equal(boxes.filter(box => box.every(([lo, hi], k) => lo <= rank(b[k]) && rank(b[k]) <= hi)).length, 1)
    for (const {heading, target} of results) {
      if (!distinct.slice(0, i+1).some(r => same(r.heading, heading))) continue
      for (const n of [2*id, 2*id+1]) {
        assert(same(predict(heading, pitch, a, b), target[n]))
        readings++
      }
    }
  }
  assert.deepEqual([keys.size, witnesses, readings], [1024, 334, 3000])
})

test('the coarse identity rows retain all 96 original counts and first examples', () => {
  const current = counts.filter(r => r.test === 'base' && r.axis === 'I')
  const old = table('../T123/counts.tsv')
  assert.equal(current.length, old.length)
  for (const [i, row] of current.entries()) {
    const {axis, offset, first_x, test, ...rest} = row
    const {first, ...prior} = old[i]
    assert.deepEqual(rest, prior)
    const x = first === '-' ? '-' : String(helper(row.family === 'grid' ? +first : first, pitch)[1])
    assert.equal(first_x, x)
  }
})
