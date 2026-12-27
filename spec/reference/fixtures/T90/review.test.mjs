import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'

function table(name) {
  const path = new URL('review-' + name + '.tsv', import.meta.url)
  const [header, ...rows] = readFileSync(path, 'utf8').trimEnd().split(/\r?\n/)
  const fields = header.split('\t')
  return rows.map(line => {
    const cells = line.split('\t')
    assert.equal(cells.length, fields.length)
    return Object.fromEntries(fields.map((key, i) => [key, cells[i]]))
  })
}

const pairs = table('pairs')
const sites = table('sites')
const sum = (rows, key) => rows.reduce((n, r) => n + Number(r[key]), 0)
const series = (r, key) => r[key].split(',').map(Number)
const v2 = sites.filter(r => r.revision === '2')

test('the first setup failed in both roles, despite matching state counts', () => {
  const [failed, ...qualified] = pairs
  assert.deepEqual([failed.admission, failed.revision, failed.warnings], ['rejected', '1', '9'])
  assert.deepEqual(sites.filter(r => r.revision === '1').map(r => [r.spawn, r.armed, r.wake]),
    [['5', '7', '9']])
  assert.equal(pairs.length, 15)
  for (const p of pairs) {
    assert.equal(p.live_states, '33')
    assert.equal(p.checks, '1')
    assert.equal(Number(p.advances) + 3, 33 + Number(p.state_tail))
  }
  for (const p of qualified) {
    assert.deepEqual([p.admission, p.revision, p.warnings], ['exception', '2', '7'])
  }
  const totals = rows => ['events', 'live_states', 'checks', 'state_tail', 'view_tail'].map(k => sum(rows, k))
  assert.deepEqual(totals(qualified.slice(0, 10)), [449, 330, 10, 40, 50])
  assert.deepEqual(totals(qualified.slice(10)), [60, 132, 4, 12, 29])
  assert.deepEqual(qualified.map(p => [p.phase, p.variant]), [
    ['clock', 'U'], ...[...'UHAM'].map(v => ['first', v]),
    ...[...'UHAM'].map(v => ['controls', v]), ['attach', 'H'],
    ...[...'UHAM'].map(v => ['reserve', v])
  ])
})

test('both clock starts identify only one request for three elapsed ticks', () => {
  const rows = table('clock')
  assert.equal(rows.length, 9)
  for (const start of [5, 11]) {
    const group = rows.filter(r => Number(r.start) === start)
    assert.deepEqual(group.map(r => Number(r.request)), start === 5 ? [2,3,4,5] : [2,3,4,5,7])
    assert.deepEqual(group.filter(r => r.elapsed === '3').map(r => r.request), ['4'])
    for (const r of group) {
      assert.equal(Number(r.finish) - start, Number(r.elapsed))
      assert.equal(Number(r.elapsed), Number(r.request) - 1)
    }
  }
})

test('the cue continues under the mask and stops on disable', () => {
  assert.equal(v2.length, 33)
  for (const r of v2) {
    assert.deepEqual([r.spawn, r.armed, r.wake], ['5', '8', '10'])
    assert.equal(r.mask, r.variant === 'M' ? '1' : '0')
    assert.equal(r.disable, r.site === 'disable' ? '1' : '0')
    const expected = r.site === 'disable' ? [4,0,0,0] :
      r.site === 'cargo' ? [4,8,8,8,8,8] : [4,8,8,8]
    assert.deepEqual(series(r, 'cue_x'), expected)
  }
})

test('the negative slide predicts all four variant offsets on the reserved site', () => {
  const variants = site => v2.filter(r => r.site === site)
  const taps = site => variants(site).map(r => series(r, 'tap_x'))
  const expected = {
    basic: [6,4,5,6],
    overwrite: [6,0,1,6],
    slider: [4,4,5,4],
    rest: [2,0,1,2],
    neutral: [0,0,1,0],
    late: [6,4,5,6],
    disable: [6,0,1,6],
    reserve: [-1,-3,-2,-1]
  }
  for (const [site, first] of Object.entries(expected)) {
    assert.deepEqual(variants(site).map(r => r.variant), [...'UHAM'])
    const observed = taps(site)
    assert.deepEqual(observed.map(v => v[0]), first)
    for (const [i, row] of observed.entries()) {
      const held = site === 'disable' ? 6 : first[i] + Number(i === 2)
      assert.deepEqual(row.slice(1), [held, held, held])
    }
  }
  for (const r of variants('reserve')) assert.equal(r.slide_x, '-3')
  assert.deepEqual(taps('reserve'), taps('basic').map(v => v.map(x => x - 7)))
})

test('release follows the tick 12 sample and only the retained child moves', () => {
  const rows = table('release')
  assert.deepEqual(rows.map(r => Number(r.tick)), [9,10,11,12,13,14])
  assert.deepEqual(rows.filter(r => r.detach_after === '1').map(r => r.tick), ['12'])
  assert.deepEqual(rows.map(r => Number(r.tap_x)), [0,0,0,0,6,6])
  assert.deepEqual(v2.filter(r => r.site === 'cargo').map(r => series(r, 'tap_x')),
    [rows.map(r => Number(r.tap_x))])
  for (const r of rows) {
    assert.equal(r.retained_parent, 'owner')
    assert.equal(r.retained_x, r.tap_x)
    assert.equal(r.released_parent, Number(r.tick) < 13 ? 'owner' : 'self')
    assert.equal(r.released_x, '0')
  }
})
