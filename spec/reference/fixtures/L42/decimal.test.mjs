import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'
import { decimal, predict } from './decimal.mjs'

const table = file => records(readFileSync(new URL(file + '.tsv', import.meta.url), 'utf8'))
const rows = table('comparisons')
const ids = table('identities')
const classes = table('classes')
const coverage = table('coverage')
const distinct = (list, key) => new Set(list.map(row => row[key])).size
const sum = (list, key) => list.reduce((n, row) => n + Number(row[key]), 0)

test('round at the last retained digit before deciding whether plain notation is available', () => {
  assert.equal(decimal(125n, 100n, 2), '1.2')
  assert.equal(decimal(135n, 100n, 2), '1.4')
  assert.equal(decimal(9995n, 1000n, 3), '10')
  assert.equal(decimal(9995n, 10n, 3), null)
  assert.equal(decimal(9995n, 100000000n, 3), '0.0001')
  assert.equal(decimal(9994n, 100000000n, 3), null)
  assert.equal(decimal(10100n, 100n, 4), '101')
  assert.equal(decimal(100000n, 1n, 6), '100000')
  assert.equal(decimal(100000n, 1n, 5), null)
})

test('near 0.1 the two predicted messages differ before and after binary64 conversion', () => {
  assert.throws(() => predict(0.1))
  assert.throws(() => predict(Infinity))
  assert.deepEqual(predict(0), { kind: 'integer' })
  assert.deepEqual(predict(-0.5), { kind: 'negative' })
  assert.deepEqual(predict(2 ** -149), { kind: 'exponential' })
  assert.deepEqual(predict(1 / 4096), { kind: 'exponential' })
  assert.deepEqual(predict(7.5), { kind: 'fraction', plain: '7.5', text: '7.05', fraction: '7.05' })
  assert.equal(predict(1 / 32).text, '0.003125')
  const sample = predict(Math.fround(0.1))
  assert.deepEqual(sample, {
    kind: 'fraction', plain: '0.10000000149012',
    text: '0.010000000149012', fraction: '0.0100000001490116'
  })
  assert.notEqual(+sample.text, +sample.fraction)
  assert.equal(Math.fround(+sample.text), Math.fround(+sample.fraction))
})

test('the two rules fit every previously published L40 example exactly', () => {
  const given = table('../L40/differences')
  assert.equal(given.length, 18)
  assert.equal(distinct(given, 'sync'), 17)
  for (const row of given) {
    const values = predict(Number(row.sync))
    assert.equal(values.text, row.live)
    assert.equal(values.fraction, row.live)
    assert.notEqual(Number(values.plain), Number(row.live))
  }
})

test('18 unfocused reads retain their own recording, sender, result clocks and report counts', () => {
  const games = table('../L39/pairs')
  const names = ['L40-W32','L40-W34','L41-W32','L41-W34','early','local',
    ...games.flatMap(g => [g.article + '-host', g.article + '-guest'])]
  assert.deepEqual(rows.map(r => r.id), names)
  assert.deepEqual(ids.map(r => r.id), names)
  assert.equal(distinct(ids, 'fileSha256'), 15)
  assert.equal(distinct(ids, 'syncSha256'), 8)
  assert.equal(distinct(ids, 'readerSealSha256'), 18)
  for (const [i, r] of rows.entries()) {
    const f = ids[i]
    for (const [k, hash] of Object.entries(f)) {
      if (k.endsWith('Sha256')) assert.match(hash, /^[0-9a-f]{64}$/)
    }
    const peer = i >= 6
    assert.equal(r.socket, peer ? 'equal' : '-')
    assert.deepEqual([+r.defeated, +r.winner], peer ? [2, 1] : [1, 2])
    assert.equal(+r.states, +r.end + 3)
    assert.equal(+r.reports, (1 + Math.floor(r.end / 50)) * (peer ? 2 : 1))
    if (peer) {
      const [article, role] = r.id.split('-')
      const game = games.find(g => g.article === article)
      const reader = table('../L34/reads').find(v => v.article === article)
      assert.equal(f.fileSha256, game[role + 'Sha256'])
      assert.equal(f.bytes, game[role + 'Bytes'])
      assert.equal(r.late, game.later)
      assert.deepEqual([r.loss, r.win, r.end], [reader.defeat, reader.victory, game.end])
    } else if (r.study === 'L35') {
      const reader = table('../L35/readers').find(v => v.id === r.id)
      const start = table('../L35/starts').find(v => v.id === r.id)
      assert.equal(f.bytes, start.bytes)
      assert.equal(r.reports, start.checks)
      assert.deepEqual([r.loss, r.win, r.end, r.changed], [reader.loss, reader.win, reader.end, reader.numericDifferences])
    } else {
      const name = r.id.slice(4)
      const reader = table('../' + r.study + '/readers').find(v => v.id === name + 'O')
      for (const field of ['fileSha256', 'syncSha256', 'laneSha256', 'stateSha256']) {
        assert.equal(f[field], reader[field])
      }
      assert.deepEqual([r.loss, r.win, r.end, r.changed], [reader.lossBeat, reader.winBeat, reader.firstEnd, reader.unequal])
    }
    if (!peer) assert.equal(r.late, '0')
  }
})

test('the repeated score classes predict every aggregate and both subunit counterexamples', () => {
  assert.equal(rows.map(row => row.class).join(''), 'AAAABCDDEEFFGGFFHH')
  for (const [i, r] of rows.entries()) {
    const selected = classes.filter(group => group.class === r.class)
    const separating = selected.filter(group => group.separates === '1')
    assert.equal(+r.changed, sum(selected, 'count'))
    assert.equal(+r.changed, +r.text)
    assert.equal(+r.changed - Number(r.fraction), sum(separating, 'count'))
    assert.equal(+r.changed - Number(r.fraction), Number(r.study === 'L35'))
    assert.equal(+r.plain, 0)
    for (const rule of ['text','fraction','plain']) assert.equal(r[rule], r[rule + 'Value'])
    for (const [j, other] of rows.entries()) {
      assert.equal(r.class === other.class, ids[i].syncSha256 === ids[j].syncSha256)
    }
  }
  const separate = classes.filter(group => group.separates === '1')
  assert.deepEqual(separate.map(c => [c.class, c.subunit, c.firstZero, c.count]),
    [['B','1','0','1'], ['C','1','0','1']])
  assert.deepEqual(coverage.map(r => r.category), ['L40','L41','L35','L34','L36','L37','sockets','holdouts','all'])
  for (const r of coverage) {
    const list = rows.filter(row => {
      if (r.category === 'all') return true
      if (r.category === 'holdouts') return !['L40','L41'].includes(row.study)
      if (r.category === 'sockets') return row.socket === 'equal'
      return row.study === r.category
    })
    const selected = list.flatMap(v => classes.filter(group => group.class === v.class))
    assert.equal(+r.rows, list.length)
    assert.equal(+r.files, distinct(ids.filter(f => list.some(v => v.id === f.id)), 'fileSha256'))
    assert.equal(+r.direct, distinct(list, 'class'))
    assert.equal(+r.leaves, sum(list,'integers') + sum(list,'strings') + sum(list,'changed'))
    assert.equal(+r.fractional, sum(list,'changed'))
    for (const [group, key] of [['subunit','belowOne'],['firstZero','zeroAlready'],['separates','distinguishing']]) {
      assert.equal(+r[key], sum(selected.filter(c => c[group] === '1'), 'count'))
    }
    assert.equal(+r.distinctBits, Number(+r.distinguishing > 0))
    assert.equal(+r.distinctPaths, +r.distinctBits)
    assert(+r.bits <= +r.pathBitPairs && +r.paths <= +r.pathBitPairs && +r.pathBitPairs <= +r.fractional)
  }
  assert.deepEqual(['integers','strings','text','fraction','plain'].map(key => sum(rows,key)), [2464,72,176,174,0])
  assert.deepEqual(coverage.slice(-3).map(r => [+r.bits, +r.paths, +r.pathBitPairs]), [[15,7,19],[26,11,34],[43,18,52]])
})
