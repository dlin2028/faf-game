import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const table = file => records(readFileSync(new URL(file, import.meta.url), 'utf8'))
const coverage = table('coverage.tsv')
const tails = table('tails.tsv')
const focus = table('focus.tsv')
const pairs = table('../L39/pairs.tsv')
const reports = table('../L39/reports.tsv')

test('each through-end interval joins the independent end, move and ordered report grid', () => {
  assert.deepEqual(coverage.map(r => r.article), ['a011', 'a016', 'a017'])
  assert.deepEqual(coverage.map(r => +r.bytes), [14400180, 14399556, 14397595])
  assert.deepEqual(coverage.map(r => +r.motion), [538, 538, 546])
  assert.deepEqual(coverage.map(r => +r.dirtyTotal), [161, 160, 153])
  const scheduled = [50, 100, 150, 200, 250, 300]
  assert.deepEqual(coverage.map(r => scheduled.map(beat => +r['dirty' + beat])), [
    [4, 4, 4, 4, 69, 76],
    [4, 4, 4, 4, 68, 76],
    [4, 4, 4, 4, 69, 68]
  ])
  for (const r of coverage) {
    const p = pairs.find(p => p.article === r.article)
    assert.equal(+r.throughEnd, +p.end + 1)
    assert.equal(r.tickMarkers, p.end)
    assert.equal(+r.moveHeader, +p.move + 1)
    assert.equal(+r.initialHealth, 18)
    const grid = reports.filter(s => s.article === r.article)
    assert.deepEqual(grid.map(s => +s.beat), [0, ...scheduled])
    const bytes = Buffer.concat(grid.map(s => Buffer.from(s.digest, 'hex')))
    assert.equal(hash('sha256', bytes), r.checksSha256)
    assert.equal(grid.slice(1).reduce((n, s) => n + +r['dirty' + s.beat], 0), +r.dirtyTotal)
    if (+r.liveDesktops) for (const s of grid) assert(s.beat === s.prior0 && s.beat === s.prior1)
  }
})

test('the control has no live stream and different shutdown lengths stay outside game end', () => {
  const ends = {
    a011: [318, 316],
    a016: [316, 316, 316, 316, 316, 316, 317, 317, 317, 316],
    a017: [320, 322, 321, 322, 320, 320, 323, 321, 320, 320]
  }
  let through = 0, later = 0, empty = 0, cleanup = 0
  for (const r of coverage) {
    const rows = tails.filter(t => t.article === r.article)
    const control = r.article === 'a011'
    const writers = control ? ['guest'] : ['host', 'guest']
    const kinds = control ? ['desktop/-', 'reader/-1'] : ['live/-', 'desktop/-', 'reader/-1', 'reader/0', 'reader/1']
    assert.deepEqual(rows.map(t => [t.writer, t.capture + '/' + t.focus]), writers.flatMap(w => kinds.map(k => [w, k])))
    assert.deepEqual(rows.map(t => +t.lastIndex), ends[r.article])
    assert.equal(rows.length, +r.streams)
    assert.equal(rows.filter(t => t.capture === 'live').length, +r.liveDesktops)
    for (const t of rows) {
      through += +r.throughEnd
      later += +t.lastIndex + 1 - +r.throughEnd
      assert.equal(t.lastType, t.capture === 'reader' ? 'empty' : 'cleanup')
      if (t.lastType === 'empty') empty++
      else cleanup++
      const last = Math.max(+rows[0].lastIndex, +t.lastIndex)
      if (t.firstDifference === '-') {
        assert.equal(+t.differences, 0)
        assert.equal(t.lastIndex, rows[0].lastIndex)
        assert.equal(t.lastType, rows[0].lastType)
      } else {
        assert.notEqual(t.capture, 'live')
        assert.equal(+t.firstDifference, +r.throughEnd + 4)
        assert.equal(+t.differences, last - +t.firstDifference + 1)
      }
      assert.equal(t.termination, +t.lastIndex > 321 ? '321' : '-')
    }
  }
  assert.equal(tails.length, 22)
  assert.deepEqual([through, later, empty, cleanup], [6904, 124, 13, 9])
  assert.equal(tails.filter(t => t.termination !== '-').length, 3)
})

test('all three focus changes affect every state row and different subsets of updates and Sync', () => {
  assert.equal(focus.length, 6)
  for (const r of coverage.slice(1)) {
    const rows = focus.filter(f => f.article === r.article)
    assert.deepEqual(rows.map(f => [+f.left, +f.right]), [[-1, 0], [-1, 1], [0, 1]])
    const reverse = r.article === 'a017'
    assert.deepEqual(rows.map(f => +f.laneRows), [reverse ? 236 : 233, +r.throughEnd, 104])
    assert.deepEqual(rows.map(f => +f.syncRows), reverse ? [18, 20, 17] : [17, 19, 17])
    for (const f of rows) {
      assert.equal(f.stateRows, r.throughEnd)
      assert.deepEqual([+f.laneFirst, f.laneKey], f.left === '0' ? [+r.moveHeader, 'command_new'] : [0, 'new_units'])
      assert.deepEqual([+f.syncFirst, f.syncKey], f.left === '0' ? [11, 'Score'] : [1, 'RecallRequest'])
      assert.equal(+f.laterLaneRows, f.right === '1' ? 2 : 0)
    }
  }
})
