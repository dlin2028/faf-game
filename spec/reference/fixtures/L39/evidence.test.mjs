import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const table = file => records(readFileSync(new URL(file, import.meta.url), 'utf8'))
const pairs = table('pairs.tsv')
const reports = table('reports.tsv')

test('six controls have distinct writers’ bytes and a common command region per pair', () => {
  const ids = new Set()
  assert.deepEqual(pairs.map(r => r.article), ['a003', 'a004', 'a011', 'a012', 'a016', 'a017'])
  assert.deepEqual(pairs.map(r => +r.end), [275, 271, 311, 311, 311, 315])
  for (const [i, r] of pairs.entries()) {
    assert.equal(r.hostBytes, r.guestBytes)
    assert.equal(+r.headerBytes + +r.commandBytes, +r.hostBytes)
    assert(+r.byteDifferences > 0 && +r.firstDifference + +r.byteDifferences <= +r.headerBytes)
    assert.equal(+r.reorderedTables, i < 2 ? 6 : 5)
    for (const digest of [r.hostSha256, r.guestSha256, r.hostHeaderSha256, r.guestHeaderSha256, r.commandSha256]) {
      assert.match(digest, /^[0-9a-f]{64}$/)
      assert(!ids.has(digest))
      ids.add(digest)
    }
    assert(+r.advances >= +r.end && +r.advances <= +r.end + 98)
    assert(+r.move > 0 && +r.move <= +r.end && +r.toggle > 0 && +r.toggle <= +r.end)
    assert.equal(+r.toggle < +r.move, i < 2)
    const selectionsAndAdvances = 3 * +r.advances
    const setup = 2 * 2
    const ordersAndEnvelopes = 2 + 11
    assert.equal(+r.records, selectionsAndAdvances + setup + ordersAndEnvelopes + +r.reports)
  }
})

test('every source supplies one report per scheduled beat with six late positions in total', () => {
  const delayed = []
  let offset = 0
  for (const r of pairs) {
    let sameBeat = 0
    const start = offset
    for (let beat = 0; beat <= +r.end; beat += 50) {
      const s = reports[offset++]
      assert.equal(s.article, r.article)
      assert.equal(+s.beat, beat)
      assert.match(s.digest, /^[0-9a-f]{32}$/)
      for (const [source, position] of [+s.prior0, +s.prior1].entries()) {
        assert(position >= beat && position < +r.advances)
        if (position === beat) sameBeat++
        else delayed.push([r.article, beat, source, position - beat])
      }
    }
    assert.equal(2 * (offset - start), +r.reports)
    assert.equal(sameBeat, +r.sameBeat)
    assert.equal(+r.later, +r.reports - sameBeat)
  }
  assert.equal(offset, reports.length)
  assert.equal(offset, 40)
  assert.deepEqual(delayed, [
    ...[100, 150, 200, 250, 300].map(beat => ['a011', beat, 1, 1]),
    ['a012', 300, 1, 1],
  ])
})
