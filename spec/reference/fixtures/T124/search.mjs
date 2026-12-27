import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { records } from '../../audit.mjs'
import { helper, observations } from '../T123/search.mjs'
import { coarse, group, offsets, refine } from './basis.mjs'

const bounds = ['mesh', 'tight']
const previous = records(readFileSync(new URL('../T123/counts.tsv', import.meta.url), 'utf8'))
const columns = 'pair test family offset axis bound through tried helpers pairs first_x w x y z'.split(' ')

function checkIdentity(pair, family, row, samples) {
  const prior = previous.filter(r => r.pair === pair && r.family === family)
  assert.equal(prior.length, samples.distinct.length*2)
  for (const [i, r] of prior.entries()) {
    const s = row.stages.flat()[i]
    const x = s.first ? helper(family === 'grid' ? +r.first : r.first, samples.pitch)[1] : '-'
    assert.deepEqual([row.axis, row.tried, samples.distinct[i >> 1].key, bounds[i % 2], s.count, s.pairs],
      ['I', +r.tried, r.through, r.bound, +r.helpers, BigInt(r.pairs)])
    assert.deepEqual(s.first, x === '-' ? null : {x, q: [r.w, r.x, r.y, r.z].map(Number)})
  }
}

function* rowsFor(samples, pair, test, family, offset, rows) {
  for (const {axis, stages, tried} of rows) {
    for (const [i, stage] of stages.entries()) for (const [k, s] of stage.entries()) {
      const witness = s.first ? [s.first.x, ...s.first.q] : Array(5).fill('-')
      const key = samples.distinct[i].key
      yield [pair, test, family, offset, axis, bounds[k], key, tried, s.count, s.pairs, ...witness]
    }
  }
}

export function* search(samples, pair) {
  assert(['front', 'aft'].includes(pair))
  const id = pair === 'front' ? 0 : 2
  let fine
  for (const family of ['grid', 'pitch', 'inverse']) {
    const grid = family === 'grid'
    const choices = grid ? coarse() : [helper(family, samples.pitch)[1]]
    const {rows, centers} = group(samples, id, family, choices, 0, grid)
    checkIdentity(pair, family, rows[0], samples)
    if (grid) {
      assert.equal(centers.length, id === 0 ? 15 : 88)
      fine = refine(centers)
      assert(centers.every(x => fine.includes(x)))
    }
    yield* rowsFor(samples, pair, 'base', family, 0, rows)
  }
  for (const offset of offsets) {
    const {rows} = group(samples, id, 'grid', fine, offset)
    yield* rowsFor(samples, pair, 'fine', 'grid', offset, rows)
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  assert(args.length <= 1 && (!args.length || ['front', 'aft', '--check'].includes(args[0])))
  const checking = args[0] === '--check'
  const expected = checking ? readFileSync(new URL('counts.tsv', import.meta.url), 'utf8').trimEnd().split(/\r?\n/) : null
  const samples = observations()
  let count = 0
  const emit = row => {
    const line = row.join('\t')
    if (checking) assert.equal(line, expected[count])
    else console.log(line)
    count++
  }
  emit(columns)
  for (const pair of checking || !args.length ? ['front', 'aft'] : args) {
    for (const row of search(samples, pair)) emit(row)
  }
  if (checking) {
    assert.equal(count, expected.length)
    console.log('Verified all T124 counts and first examples.')
  }
}
