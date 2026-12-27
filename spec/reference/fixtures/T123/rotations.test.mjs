import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { edition } from '../../../forms/editions.mjs'
import { encodeMesh } from '../../../forms/reproduction/reproduce.mjs'
import { records } from '../../audit.mjs'
import { corners, error, fixed, lengths, matching, plane, product, rank, size, unit, unscaled, value } from './rotations.mjs'
import { helper, observations, predict, sweep } from './search.mjs'

const samples = observations()
const {pitch, distinct, results} = samples
const f = Math.fround
const same = (a, b) => a.every((x, i) => x === b[i])
const interval = (x, radius) => [rank(x) - radius, rank(x) + radius]
const indices = ([lo, hi]) => Array.from({length: hi - lo + 1}, (_, i) => lo + i)
function expand(box) {
  return box.reduce((rows, range) => rows.flatMap(r => indices(range).map(i => [...r, i])), [[]])
}

test('the proposed eight slots are unweighted leaves of the independently generated S31 design', () => {
  const rows = edition('sim-34').meshes.split('\n').filter(s => s.includes('"/units/xes0307/xes0307_lod0.scm"'))
  assert.equal(rows.length, 1)
  const design = JSON.parse(rows[0]), bytes = encodeMesh(design)
  const [s31] = records(readFileSync(new URL('../T83/models.tsv', import.meta.url), 'utf8'))
  assert.equal(s31.label, 'S31')
  assert.equal(hash('sha256', bytes), s31.sha256)
  const vertices = bytes.readUInt32LE(16), count = bytes.readUInt32LE(24)
  assert.equal(design.joints.length, 19)
  const slots = [8, 9, 10, 16, 14, 15, 17, 18]
  assert.deepEqual(slots.map(i => design.joints[i][1]), [0, 0, 0, 0, 4, 4, 6, 6])
  for (let i = 0; i < count; i++) assert(!slots.includes(bytes[vertices + i*68 + 64]))
  for (const [, parent] of design.joints) assert(!slots.includes(parent))
})

test('the frame calculation matches all 48 S31 readings and the two T83 exclusions', () => {
  assert.equal(results.length, 12)
  const identity = helper(0, pitch)
  for (const {heading, baseline} of results) for (const expected of baseline) {
    assert(same(unit(product(heading, pitch)), expected))
    assert(same(predict(heading, pitch, identity, identity), expected))
  }
  for (const [id, count, total] of [[0, 10, 94209n], [2, 135, 8978433n]]) {
    const preimages = unscaled(distinct[0].target[id], true)
    const boxes = [...fixed(pitch, preimages)].flatMap(b => [...lengths(b, 1e-4)])
    assert.equal(boxes.length, count)
    assert.equal(boxes.reduce((n, b) => n + size(b), 0n), total)
    const turned = distinct[1], parent = product(turned.heading, pitch)
    for (const box of boxes) {
      assert.deepEqual([...matching(box, parent, turned.target[id])], [])
      for (const q of corners(box)) {
        assert(same(predict(distinct[0].heading, pitch, identity, q), distinct[0].target[id]))
        assert(same(predict(turned.heading, pitch, identity, q), unit(product(parent, q))))
      }
    }
  }
})

test('all three coefficient signs recover the exact rounded pairs around zero and near cancellation', () => {
  const a = pitch[0]
  for (const b of [pitch[1], 0, -pitch[1]]) {
    for (const [u, v] of [[0, 0], [0, 1], [1, 0], [1, -b], [b, 1], [-.375, .25]]) {
      const U = interval(u, 4), V = interval(v, 5)
      const expected = new Map()
      for (const [i, j] of expand([U, V])) {
        const q = product([a, b, 0, 0], [value(i), value(j), 0, 0]).slice(0, 2)
        const key = q.map(rank).join(',')
        if (!expected.has(key)) expected.set(key, {q, pairs: []})
        expected.get(key).pairs.push([i, j])
      }
      for (const {q, pairs} of expected.values()) {
        const actual = plane(a, b, ...q, U, V).flatMap(expand)
        assert.deepEqual(actual.map(String).sort(), pairs.map(String).sort())
      }
      assert.deepEqual(plane(a, b, 2, 2, U, V), [])
    }
  }
})

test('a direct four-axis grid agrees on norm cutoffs and post-normalization equality', () => {
  const box = [[rank(1)-3,rank(1)+2], interval(-.000622, 2), interval(0, 2), interval(1e-8, 1)]
  const choices = expand(box)
  for (const limit of [1e-4, 2**-22]) {
    const allowed = choices.filter(point => error(point.map(value)) <= limit)
    assert.deepEqual([...lengths(box, limit)].flatMap(expand).map(String).sort(), allowed.map(String).sort())
  }
  const parent = product(distinct[1].heading, pitch)
  const turns = choices.map(point => predict(distinct[1].heading, pitch, point.map(value)))
  for (let i = 0; i < turns.length; i += 37) {
    const selected = [...matching(box, parent, turns[i])].flatMap(expand)
    const literal = choices.filter((_, j) => same(turns[i], turns[j]))
    assert.deepEqual(selected.map(String).sort(), literal.map(String).sort())
  }
})

test('both length limits keep their boundaries and discard the first out-of-range neighbors', () => {
  for (const limit of [1e-4, 2**-22]) {
    for (const center of [[1, f(Math.sqrt(limit)), 0, 0], [f(Math.sqrt(1 - limit)), 0, 0, 0]]) {
      const box = center.map(x => interval(x, 1))
      const literal = expand(box).filter(row => error(row.map(value)) <= limit)
      assert(literal.length > 0 && literal.length < 81)
      const accepted = [...lengths(box, limit)].flatMap(expand)
      assert.deepEqual(accepted.map(String).sort(), literal.map(String).sort())
      if (limit === 2**-22 && center[0] === 1) {
        assert.equal(error(center), limit)
        assert(accepted.some(row => same(row.map(value), center)))
      }
    }
  }
})

test('a known synthetic pair survives every heading but fails after sign, order or arithmetic changes', () => {
  const j = 13700, a = helper(j, pitch), b = [f(Math.sqrt(1 - 21/256)), .25, -.0625, .125]
  const rows = distinct.map(({heading, key}) => ({heading, key, target: [predict(heading, pitch, a, b)]}))
  const run = () => sweep({pitch, distinct: rows}, 0, [j]).stages
  for (const {first, pairs} of run()) {
    assert(pairs > 0n)
    assert.equal(first.j, j)
  }
  const unrounded = product(product(distinct[0].heading, pitch), a)
  const boxes = [...fixed(unrounded, unscaled(rows[0].target[0]))]
  assert.equal(boxes.filter(box => box.every(([lo, hi], i) => lo <= rank(b[i]) && rank(b[i]) <= hi)).length, 1)
  const {heading, target: [q]} = rows[2]
  assert(!same(predict(heading, pitch, b, a), q))
  assert(!same(unit(product(unit(product(unit(product(heading, pitch)), a)), b)), q))
  rows[2].target[0] = q.map(x => -x)
  for (const s of run().slice(4)) assert.equal(s.pairs, 0n)
  rows[2].target[0] = q
  rows[2].heading = rows[3].heading
  for (const s of run().slice(4)) assert.equal(s.pairs, 0n)
})

test('all prefix witnesses predict both members at every repeated calibration heading', () => {
  const rows = records(readFileSync(new URL('counts.tsv', import.meta.url), 'utf8'))
  assert.equal(rows.length, 96)
  let index = 0, witnesses = 0, predictions = 0
  for (const [pair, id] of [['front', 0], ['aft', 2]]) {
    for (const family of ['grid', 'pitch', 'inverse']) {
      const checks = family === 'grid' ? null : sweep(samples, id, [family]).stages
      const seen = [], last = new Map()
      for (const [i, stage] of distinct.entries()) {
        seen.push(stage.heading)
        for (const [k, bound] of ['mesh', 'tight'].entries()) {
          const r = rows[index++]
          assert.deepEqual([r.pair, r.family, r.through, r.bound], [pair, family, stage.key, bound])
          assert.equal(+r.tried, family === 'grid' ? 65537 : 1)
          assert(+r.helpers <= +r.tried && +r.helpers <= +r.pairs)
          assert.equal(+r.helpers === 0, +r.pairs === 0)
          for (const other of [last.get(bound), k && last.get('mesh')]) {
            if (other) assert(+r.helpers <= +other.helpers && +r.pairs <= +other.pairs)
          }
          last.set(bound, r)
          if (checks) {
            const expected = checks[2*i + k]
            assert.deepEqual([+r.helpers, BigInt(r.pairs)], [expected.helpers, expected.pairs])
          }
          if (!+r.helpers) {
            assert.deepEqual([r.first, r.w, r.x, r.y, r.z], Array(5).fill('-'))
            continue
          }
          witnesses++
          const j = family === 'grid' ? +r.first : family
          const a = helper(j, pitch), b = [r.w, r.x, r.y, r.z].map(Number)
          assert(b.every(x => x === f(x)))
          assert(error(a) <= 1e-4 && error(b) <= (k ? 2**-22 : 1e-4))
          const box = [...fixed(product(pitch, a), unscaled(distinct[0].target[id]))]
          assert.equal(box.filter(ranges => ranges.every(([lo, hi], n) => lo <= rank(b[n]) && rank(b[n]) <= hi)).length, 1)
          for (const {heading, target} of results) if (seen.some(h => same(heading, h))) {
            for (const object of [id, id+1]) {
              assert(same(predict(heading, pitch, a, b), target[object]))
              predictions++
            }
          }
        }
      }
      for (const row of last.values()) assert.equal(+row.pairs, 0)
    }
  }
  assert.deepEqual([index, witnesses, predictions], [96, 24, 216])
})
