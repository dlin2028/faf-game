import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { commanderTravel } from '../tools/neroxis-orders.mjs'

const dir = new URL('../spec/reference/fixtures/T688/', import.meta.url)
const file = name => readFileSync(new URL(name, dir))
function table(name) {
  const [heading, ...rows] = file(name + '.tsv').toString().trimEnd().split(/\r?\n/)
  const keys = heading.split('\t')
  return rows.map(line => {
    const values = line.split('\t')
    assert.equal(values.length, keys.length)
    return Object.fromEntries(keys.map((k, i) => [k, values[i]]))
  })
}

const trials = table('trials')
const select = (name, id) => table(name).filter(row => row.id === id)
const reportHash = reports => hash('sha256', reports.map(r => r.beat + ' ' + r.digest + '\r\n').join(''))

test('T688 binds all 20 reader outputs to the scheduled native report bytes', () => {
  let checked = 0
  for (const t of trials) {
    const reports = select('checks', t.id)
    const expected = reportHash(reports)
    for (const r of select('readers', t.id)) {
      assert.equal(r.reports, expected)
      checked++
    }
    const last = reports.at(-1)
    last.digest = (last.digest[0] === '0' ? '1' : '0') + last.digest.slice(1)
    assert.notEqual(reportHash(reports), expected)
  }
  assert.equal(checked, 20)
})

function exercise(t) {
  return {
    scope: t.scope, end: +t.end,
    order: { source: +t.source, priorAdvances: +t.finish },
    moves: [{ source: +t.source, priorAdvances: +t.move, entity: +t.entity,
      position: t.xyz.split(' ').map(s => Buffer.from(s, 'hex').readFloatBE()) }],
  }
}

test('T688 pins the changed Player and keeps the original inputs, field and controller steps', () => {
  assert.equal(hash('sha256', file('move.steps')), '35e5af3de2a3e86b4b54ee57b730558dca8b2d0bf02f9f82b26eb8baa2c03ffb')
  assert.equal(hash('sha256', file('observe.lua')), 'c494ecdbe295dbdefe3f22bf9ad16ac86d9892a0e7103e1188bab0784a0c8009')
  const inputs = table('inputs')
  assert.deepEqual(inputs.slice(1), table('../T533/inputs').slice(1))
  assert.equal(inputs[0].required_sha256, 'dea3699f02c0fe32a3ae5865dece5ef7ed09f8f62c8ce94719e00c7e9f9b4e55')
  assert.equal(inputs[0].observed_sha256, inputs[0].required_sha256)
  assert.equal(inputs.filter(r => r.status === 'match').length, 49)
})

function checkPlayback(id, plays, readers) {
  const exchange = ['m02', 'm05'].includes(id)
  assert.deepEqual(plays.map(p => [p.writer, p.reader]).sort(), exchange
    ? [['guest', 'host'], ['host', 'guest']] : [])
  assert.deepEqual(readers.map(r => [r.profile, r.writer]).sort(), [
    ['original', 'guest'], ['original', 'host'], ['player', 'guest'], ['player', 'host']
  ])
}

test('T688 rejects duplicated playback directions and unknown reader profiles', () => {
  for (const id of ['m02', 'm05']) {
    const plays = select('opposite', id)
    const readers = select('readers', id)
    checkPlayback(id, plays.toReversed(), readers.toReversed())
    for (const p of plays) assert.throws(() => checkPlayback(id, [p, p], readers), assert.AssertionError)
    const unknown = [{ ...readers[0], profile: 'unverified' }, ...readers.slice(1)]
    assert.throws(() => checkPlayback(id, plays, unknown), assert.AssertionError)
  }
})

test('T688 retains both writers, all scheduled reports and the directional scope of every attempt', () => {
  assert.deepEqual(trials.map(t => t.id), ['m01', 'm02', 'm03', 'm04', 'm05'])
  let states = 0
  for (const t of trials) {
    const recordings = select('recordings', t.id)
    const reports = select('checks', t.id)
    const readers = select('readers', t.id)
    const plays = select('opposite', t.id)
    assert.equal(t.scope, 'one-seat')
    assert.equal(t.version, '3840')
    assert.equal(+t.source, t.player === 'host' ? 0 : 1)
    assert.equal(+t.entity, +t.source << 20)
    assert.equal(+t.loser, +t.source + 1)
    assert.equal(+t.winner, 3 - +t.loser)
    const ticks = [t.move, t.finish, t.defeat, t.victory, t.end, t.advances].map(Number)
    assert(ticks.every((n, i) => i === 0 || n > ticks[i - 1]))
    assert.deepEqual(recordings.map(r => r.writer), ['host', 'guest'])
    assert.equal(new Set(recordings.map(r => r.sha256)).size, 2)
    for (const r of recordings) {
      assert.equal(r.bind, r.writer === t.player ? '127.0.0.1' : '0.0.0.0')
    }
    assert.equal(reports.length, +t.checks)
    assert.equal(reports.length, 1 + Math.floor(+t.end / 50))
    for (const [i, r] of reports.entries()) {
      assert.equal(+r.beat, 50 * i)
      assert.match(r.digest, /^[0-9a-f]{32}$/)
      for (const pos of [+r.host, +r.guest]) assert(pos >= +r.beat && pos - +r.beat < 128 && pos < +t.advances)
    }
    checkPlayback(t.id, plays, readers)
    for (const r of readers) {
      assert.equal(r.pre, recordings.find(w => w.writer === r.writer).sha256)
      assert.equal(r.post, r.pre)
      assert.equal(+r.states, +t.end + 3)
      assert.equal(+r.checks, reports.length)
      assert.deepEqual([+r.errors, +r.desync, +r.warnings, +r.traces], [0, 0, 7, 1])
      states += +t.end + 1
    }
    for (const k of ['reader', 'state', 'reports', 'sync', 'lanes', 'registry', 'trace']) {
      assert.equal(new Set(readers.map(r => r[k])).size, 1)
    }
    for (const p of plays) {
      assert.equal(p.source, recordings.find(r => r.writer === p.writer).sha256)
      assert.equal(p.executable, recordings.find(r => r.writer === p.reader).executable)
      assert(p.score === 'true' && p.endEvents === '2' && p.errors === '0' && p.desync === '0')
    }
  }
  assert.equal(states, 8704)
})

test('T688 verifies displacement in both roles without inferring peer input or arrival', () => {
  const observed = trials.filter(t => t.lastScriptTick !== '-')
  assert.deepEqual(observed.map(t => t.player), ['host', 'guest'])
  for (const t of observed) {
    const rows = select('motion', t.id)
    const input = exercise(t)
    const [r] = commanderTravel(input, rows)
    assert.deepEqual(r, { entity: +t.entity, first: +t.first, closest: +t.closest,
      initialSquared: +t.initialSquared, closestSquared: +t.closestSquared })
    assert(r.closestSquared > 0 && r.closestSquared < 1)
    assert.equal(Math.max(...rows.map(row => +row.last)), +t.lastScriptTick)
    assert(select('readers', t.id).every(row => +row.observed === 2 * +t.lastScriptTick))
    assert.throws(() => commanderTravel(input, rows.slice(1)))
    assert.throws(() => commanderTravel({ ...input, scope: 'two-seat' }, rows))
    const wrong = structuredClone(input)
    const start = rows.find(row => row.entity === t.entity && +row.first <= +t.move && +row.last >= +t.move)
    wrong.moves[0].position = start.xyzWxyz.split(' ').slice(0, 3).map(s => Buffer.from(s, 'hex').readFloatBE())
    assert.throws(() => commanderTravel(wrong, rows), /approach/)
    const gap = rows.map(row => row.entity === t.entity && +row.first === r.first ? { ...row, unit: 'absent', xyzWxyz: '-' } : row)
    assert.throws(() => commanderTravel(input, gap), /Missing commander/)
  }
})
