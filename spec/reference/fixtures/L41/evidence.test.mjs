import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const text = file => readFileSync(new URL(file + '.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const sha = value => createHash('sha256').update(value).digest('hex')

function table(name) {
  const [keys, ...rows] = text(name).trimEnd().split('\n').map(line => line.split('\t'))
  return rows.map(values => {
    assert.equal(values.length, keys.length)
    return Object.fromEntries(keys.map((key, i) => [key, /^-?\d{1,9}$/.test(values[i]) ? Number(values[i]) : values[i]]))
  })
}

const desktops = table('desktops')
const writers = table('writers')
const windows = table('windows')
const prior = name => table('../L40/' + name)
const find = (rows, id) => rows.find(row => row.id === id)

test('L41 seals the six screened tables in publication order', () => {
  const tables = ['desktops', 'writers', 'readers', 'providers', 'windows', 'helpers']
  assert.equal(sha(tables.map(text).join('')), '7aa01e2712646aa10caaf904daa5b626e10b2894f011420d943e5fc782a56448')
})

function verifyWindow(w, d) {
  const times = w.sampleMs.split('.').map(Number)
  assert.deepEqual([w.sameWindow, w.sameOwner, w.sameParent, w.initial, w.posted], [1, 1, 1, 0, 1])
  assert(Math.abs(w.observed - d.resultMs) <= 1)
  assert(w.before - w.observed >= 90000 && w.stable >= w.before)
  assert.equal(w.minimized, 'Y'.repeat(times.length))
  assert.equal(times[0], w.stable)
  assert(times.every((t, i) => i === 0 || t > times[i - 1]))
  assert(times.at(-1) - w.stable >= 1000 && times.at(-1) <= w.ready)
  assert(w.ready <= w.request && w.request - w.before <= 10000)
  assert(d.elapsedMs >= w.request && d.elapsedMs - w.request <= 10000)
  assert(w.clocks >= 2 && d.scoreLine < w.minimizeLine && w.minimizeLine < w.sessionEndLine && w.sessionEndLine < w.elapsedLine)
  assert.deepEqual([d.stop, d.requested, d.accepted, d.killed, d.ownerKilled, d.exit, d.ownerExit, d.restore, d.quitLine],
    ['request', 1, 1, 0, 0, 0, 0, 0, '-'])
}

test('L41 keeps the three L40 failures separate and verifies both new close requests', () => {
  assert.deepEqual(prior('desktops').filter(d => d.killed).map(d => [d.id, d.stop, d.exit]),
    [['W32', 'result', -1], ['W34', 'result', -1], ['P32a', 'interrupted', -1]])
  assert.deepEqual(windows.map(w => w.id), ['W32', 'W34'])
  for (const w of windows) {
    const d = find(desktops, w.id)
    verifyWindow(w, d)
    assert.deepEqual([d.sends, d.cap, d.warnings, d.traces], [2, 18000, 9, 2])
    assert.notEqual(d.logSha256, find(prior('desktops'), w.id).logSha256)
  }
  for (const d of desktops) {
    assert.deepEqual([d.filesBefore, d.filesAfter], Array(2).fill(d.build === 'sim-32' ? 6481 : 6500))
    assert(d.elapsedMs <= 2400000 && d.diagnosticRows > 0 && d.samples > 0)
  }
})

test('L41 rejects ownership changes, insufficient samples, early requests and false clean exits', () => {
  const w = windows[0], d = desktops[0]
  for (const patch of [{ sameOwner: 0 }, { sameWindow: 0 }, { sameParent: 0 }, { before: w.observed + 89999 },
    { request: w.observed - 1 }, { sampleMs: String(w.stable), minimized: 'Y' }]) {
    assert.throws(() => verifyWindow({ ...w, ...patch }, d), assert.AssertionError)
  }
  for (const patch of [{ scoreLine: w.minimizeLine + 1 }, { stop: 'timer' }, { killed: 1 }, { ownerExit: -1 }]) {
    assert.throws(() => verifyWindow(w, { ...d, ...patch }), assert.AssertionError)
  }
})

test('L41 preserves the two L40 recording hashes, results, report grid and reader histories', () => {
  const reports = prior('reports')
  for (const [i, r] of reports.entries()) assert.deepEqual([r.source, r.beat, r.prior], [0, 50 * i, 50 * i])
  const grid = sha(reports.map(r => r.beat + '\t' + r.checkSha256 + '\n').join(''))
  assert.deepEqual(writers.map(w => w.id), ['W32', 'W34'])
  for (const w of writers) {
    const old = find(prior('writers'), w.id)
    for (const key of Object.keys(old)) if (!key.endsWith('Line')) assert.equal(w[key], old[key], key)
    assert(w.lossLine < w.winLine && w.winLine < w.statsLine && w.statsLine < w.endLine && w.endLine < find(desktops, w.id).scoreLine)
    assert.deepEqual([w.defeated, w.lossBeat, w.winner, w.winBeat, w.gridSha256], [1, 2301, 2, 2353, grid])
    assert.equal(w.records, w.advances + reports.length + prior('commands').length)
  }
  const readers = table('readers')
  assert.deepEqual(readers, prior('readers'))
  for (const r of readers) {
    assert.deepEqual([r.checks, r.gridSha256, r.firstEnd, r.states, r.exit, r.unequal], [reports.length, grid, 2383, 2386, 0, prior('differences').length])
  }
})

test('L41 preserves physical data operations and records the extra metadata query relative to L40', () => {
  const current = table('providers')
  assert.deepEqual(current.map(row => row.id), ['W32O', 'W32X', 'W34O', 'W34X'])
  for (const p of current) {
    const old = find(prior('providers'), p.id)
    assert.equal(p.physicalSha256, old.physicalSha256)
    assert.equal(p.virtualSha256, old.virtualSha256)
    assert.notEqual(p.orderSha256, old.orderSha256)
    assert.equal(p.stat - old.stat, Number(p.id === 'W34O'))
    assert.equal(p.statSha256, current[0].statSha256)
  }
})

function verifyPlayback(d, h, source, old) {
  const input = find(writers, source)
  assert.equal(d.input, source)
  assert.notEqual(d.build, find(desktops, source).build)
  const end = table('readers').find(r => r.input === source && r.build === d.build).firstEnd
  assert(d.cap === end && end <= input.advances && d.quitTick === end)
  assert.deepEqual([d.stop, d.exit, d.ownerExit, d.requested, d.killed, d.ownerKilled, d.restore, d.sends],
    ['timer', 0, 0, 0, 0, 0, 0, 0])
  assert.deepEqual([h.id, h.seen, h.verified, h.exit, h.cleared, h.closedInputSha256], [d.id, 1, 1, 0, 1, input.fileSha256])
  assert(h.samples > 0 && h.logBytes > 0 && d.scoreLine + 1 === d.quitLine)
  assert.deepEqual([d.echoLines, d.scoreLine, d.quitLine], [old.echoLines, old.scoreLine, old.quitLine])
  assert.equal(h.echoLines, find(prior('helpers'), old.id).echoLines)
  assert.notEqual(d.logSha256, old.logSha256)
}

test('L41 checks each opposite playback against its own L40 timeline even when the files match', () => {
  const helpers = table('helpers')
  assert.deepEqual(desktops.map(d => d.id), ['W32', 'W34', 'P32', 'P34'])
  assert.deepEqual(helpers.map(h => h.id), ['P32', 'P34'])
  for (const [id, source, former] of [['P32', 'W34', 'P32b'], ['P34', 'W32', 'P34']]) {
    const d = find(desktops, id), h = find(helpers, id), old = find(prior('desktops'), former)
    verifyPlayback(d, h, source, old)
    const other = writers.find(w => w.id !== source)
    assert.equal(other.fileSha256, h.closedInputSha256)
    assert.throws(() => verifyPlayback({ ...d, input: other.id }, h, source, old), assert.AssertionError)
    assert.throws(() => verifyPlayback(d, { ...h, verified: 0 }, source, old), assert.AssertionError)
  }
})
