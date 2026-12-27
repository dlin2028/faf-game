import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import test from 'node:test'

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8')
const rows = name => read(name).trimEnd().split(/\r?\n/).slice(1).map(r => r.split('\t'))
const phases = ['level', 'oblique', 'reserve']
const predictions = rows('predictions.tsv')
const events = rows('events.tsv')

function bits(v) {
  const b = Buffer.alloc(4)
  assert.match(v, /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i)
  b.writeFloatLE(Number(v))
  assert(Number.isFinite(b.readFloatLE()))
  return b.readUInt32LE()
}

function verify(actual) {
  assert.equal(predictions.length, 27)
  assert.equal(actual.length, 270)
  let index = 0
  for (const phase of phases) {
    const subset = predictions.filter(p => p[0] === phase)
    assert.equal(subset.length, 9)
    for (const role of ['server', 'reader']) {
      for (let tick = 8; tick <= 12; tick++) {
        for (let slot = 0; slot < 9; slot++) {
          const [name, ...xyz] = subset[slot].slice(2)
          assert.equal(subset[slot][1], String(slot))
          const row = actual[index++]
          assert.deepEqual(row.slice(0, 5), [phase, role, String(tick), String(slot), name])
          const expected = xyz.map(bits)
          assert.deepEqual(row.slice(5).map(bits), expected.concat(expected))
        }
      }
    }
  }
}

test('T95 each named and indexed point agrees exactly with the frozen binary32 table', () => {
  const digest = createHash('sha256').update(read('predictions.tsv').replaceAll('\r\n', '\n')).digest('hex')
  assert.equal(digest, 'b04751f0ffdb3c5964f20356d4bb866de0e9a17357f912f8bbffddc7ae1e05d4')
  verify(events)
  assert.throws(() => verify(events.slice(1)))
  for (const [i, j, value] of [[2, 5, '67'], [2, 8, '67'], [119, 3, '1'], [247, 1, 'server'], [269, 2, '13']]) {
    const bad = structuredClone(events)
    bad[i][j] = value
    assert.throws(() => verify(bad))
  }
})

test('T95 the zero offset cannot explain the direct and split differences', () => {
  for (const [i, phase] of phases.entries()) {
    const sample = name => events.find(r => r[0] === phase && r[4] === name).slice(5, 8).map(bits)
    assert.deepEqual(sample('padded'), sample('direct'))
    const split = sample('split')
    assert.deepEqual(sample('direct').map((v,j) => v - split[j]), [[1,1,1],[0,1,1],[0,1,0]][i])
  }
  const level = events.find(r => r[0] === 'level' && r[4] === 'tip')
  assert.equal(bits(level[6]) - bits('1.1249990463256836'), 16)
})

test('T95 keeps live states, the first report and later coverage distinct', () => {
  const runs = rows('runs.tsv')
  assert.deepEqual(runs.map(r => r[0]), phases)
  for (const r of runs) {
    assert.equal(r.length, 13)
    for (const k of [1,2,4,12]) assert.match(r[k], /^[0-9a-f]{64}$/)
    assert.equal(+r[3] + 3, 33 + Number(r[7]))
    assert.deepEqual(r.slice(5, 7), ['33', '192'])
    assert(+r[8] >= +r[7] && +r[9] >= +r[8])
    assert.match(r[10], /^[0-9a-f]{32}$/)
    assert.equal(+r[11], 7)
  }
  for (const k of [1,4]) assert.equal(new Set(runs.map(r => r[k])).size, 3)
  for (const k of [10,12]) assert.equal(new Set(runs.map(r => r[k])).size, 1)
})
