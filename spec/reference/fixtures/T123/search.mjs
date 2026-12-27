import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { records } from '../../audit.mjs'
import { world } from '../T82/frame.mjs'
import { corners, error, fixed, lengths, matching, product, size, unscaled, value } from './rotations.mjs'

const same = (a, b) => a.every((x, i) => x === b[i])
const zero = [0, 0, 0]
export const predict = (h, ...turns) => world(turns.map(rotation => ({local: zero, rotation})),
  [...zero, ...h], .085).slice(3)

export function observations() {
  const raw = readFileSync(new URL('../T83/flight-observations.tsv', import.meta.url))
  assert.equal(hash('sha256', raw), 'fc8a1f9896edf4e23dd3074c266125687886deecfff3ad2cb4781664bb3cd95b')
  const data = records(raw.toString())
  const results = []
  for (const place of ['fixed', 'near', 'east', 'west']) for (const tick of [5, 8, 43, 50]) {
    const read = (model, id) => {
      const rows = data.filter(r => r.place === place && r.model === model && +r.tick === tick && +r.id === id)
      assert.equal(rows.length, 1)
      const [r] = rows
      const ship = id === 81
      assert.deepEqual([r.parent, r.launcher, r.enabled], ship ? ['81', '-', '-'] : ['81', '81', 'false'])
      const pose = [r.x, r.y, r.z, r.qw, r.qx, r.qy, r.qz].map(v => Math.fround(+v))
      assert(pose.every(Number.isFinite))
      if (!ship && tick === 5) assert(same(pose, [0, 0, 0, 1, 0, 0, 0]))
      return pose
    }
    const ship = read('S31', 81)
    assert(same(ship, read('R', 81)))
    const objects = model => [0, 1, 2, 3].map(i => read(model, 1342177281 + i).slice(3))
    const baseline = objects('S31'), target = objects('R')
    assert(same(target[0], target[1]) && same(target[2], target[3]))
    if (tick !== 5) results.push({key: place + tick, heading: ship.slice(3), target, baseline})
  }
  const pitch = results[0].baseline[0]
  assert(same(results[0].heading, [1, 0, 0, 0]))
  for (const r of results) {
    for (const q of r.baseline) assert(same(q, predict(r.heading, pitch)))
  }
  const turned = results.find(r => r.key === 'east43')
  const distinct = []
  for (const row of [results[0], turned, ...results]) {
    const prior = distinct.find(other => same(row.heading, other.heading))
    if (!prior) distinct.push(row)
    else row.target.forEach((q, i) => assert(same(q, prior.target[i])))
  }
  assert.equal(distinct.length, 8)
  return {pitch, results, distinct}
}

export function helper(j, pitch) {
  if (j === 'pitch') return pitch
  if (j === 'inverse') return pitch.map((v, i) => i ? -v : v)
  assert(Number.isInteger(j) && Math.abs(j) <= 32768)
  const x = j * 2**-24
  return [Math.fround(Math.sqrt(1 - x*x)), x, 0, 0]
}

const before = (q, other) => {
  const i = q.findIndex((x, i) => x !== other[i])
  return i >= 0 && q[i] < other[i]
}

function add(row, boxes, j) {
  if (!boxes.length) return
  let first = null
  for (const box of boxes) {
    row.pairs += size(box)
    if (row.first === null) {
      const q = box.map(([n]) => value(n))
      if (!first || before(q, first)) first = q
    }
  }
  row.helpers++
  if (first) row.first = {j, rotation: first}
}

export function sweep({pitch, distinct}, id, choices, wider = false) {
  const raw = unscaled(distinct[0].target[id], wider)
  const stages = distinct.map(({key}) => [1e-4, 2**-22].map(limit => ({
    key, limit, helpers: 0, pairs: 0n, first: null,
  })))
  let total = 0
  for (const j of choices) {
    total++
    const a = helper(j, pitch)
    assert(error(a) <= 1e-4)
    const axis = product(pitch, a)
    let boxes = [...fixed(axis, raw)].flatMap(box => [...lengths(box, 1e-4)])
    for (const [i, row] of distinct.entries()) {
      if (!boxes.length) break
      if (i) {
        const parent = product(product(row.heading, pitch), a)
        boxes = boxes.flatMap(box => [...matching(box, parent, row.target[id])])
      }
      const [all, tight] = stages[i]
      add(all, boxes, j)
      add(tight, boxes.flatMap(box => [...lengths(box, tight.limit)]), j)
      if (boxes.length && (all.first.j === j || i === distinct.length - 1)) {
        for (const box of boxes) for (const q of corners(box)) {
          assert(same(predict(row.heading, pitch, a, q), row.target[id]))
        }
      }
    }
  }
  return {total, stages: stages.flat()}
}

export function report(sample, choices = Array.from({length: 65537}, (_, i) => i - 32768)) {
  const rows = ['pair\tfamily\ttried\tbound\tthrough\thelpers\tpairs\tfirst\tw\tx\ty\tz']
  for (const [pair, id] of [['front', 0], ['aft', 2]]) {
    for (const [name, group] of [['grid', choices], ['pitch', ['pitch']], ['inverse', ['inverse']]]) {
      const {total, stages} = sweep(sample, id, group)
      for (const {key, limit, helpers, pairs, first} of stages) {
        const bound = limit === 1e-4 ? 'mesh' : 'tight'
        const witness = first ? [first.j, ...first.rotation] : Array(5).fill('-')
        rows.push([pair, name, total, bound, key, helpers, pairs, ...witness].join('\t'))
      }
    }
  }
  return rows.join('\n') + '\n'
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  if (args.length === 0) process.stdout.write(report(observations()))
  else if (args.length === 1 && args[0] === '--check') {
    const expected = readFileSync(new URL('counts.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
    assert.equal(report(observations()), expected)
    console.log('Verified every T123 prefix count and first witness.')
  } else throw new RangeError('Use node search.mjs [--check]')
}
