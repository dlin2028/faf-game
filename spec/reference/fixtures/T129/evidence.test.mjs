import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const digests = {
  attempts: '7eb422434ec91083933b966bef1f0d250eaf61d68a7808371af0dc8fa7f7636e',
  histories: '4138e3a8086cab4cc4bb7aee2124caba5f48880f17c938ac95f5e662163878e7',
  reports: '17f3ac3d3795bab31603cb78f403045883d2864bd3dc65b63c5a70a7a0221f92',
  probes: '17b85301c8977cedd11719fa6d5700716ce2ab06a938d7b2edcf19c604e2c385',
  calls: '9027fd5b957f4fa9bfb5f13b6b5037a7e6e9fb817b6ccc34127da68c3bb00927',
  armies: 'd74840b77019edef008d6a7ad7a93be7b23544090714740bb43651af4d6d2ff4',
  events: 'd63aa696fc633d62df94d4a0dd8e15bf0b8ccf86d15c3b6bdde9c360ffa80e05',
  markers: '1b98f4b91df9579d1d2776bb16690c20f0032fb2e5e0c6f19ecbb58cd99f977b',
  refusals: '06be7072885a432b0a8e67ec7b0873b18bbb0f7a39b592f7dda81bc8d1359cdf'
}
function read(name) {
  const text = readFileSync(new URL(name + '.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  assert.equal(createHash('sha256').update(text).digest('hex'), digests[name], name)
  assert.doesNotMatch(text, /[\\/:|]/)
  const [header, ...rows] = text.trimEnd().split('\n')
  const names = header.split('\t')
  return rows.map(row => {
    const fields = row.split('\t')
    assert.equal(fields.length, names.length)
    return Object.fromEntries(names.map((key, i) => [key, fields[i]]))
  })
}
const attempts = read('attempts')
const revised = attempts.filter(r => r.plan === 'revised')
const calls = read('calls')
const armies = read('armies')
const events = read('events')
const sum = (rows, field) => rows.reduce((n, row) => n + Number(row[field]), 0)
const sameRun = (a, b) => a.trial === b.trial && a.role === b.role
const list = s => s === '-' ? [] : s.split(',').map(Number)
const code = trial => trial.slice(3)
const roster = 'EE02-00 R-00 EE02-S R-S EE00-00 EE16-00 EE18-00 DD63-00 EE18-33 DD63-33 U-00 U-33 U-I16'.split(' ')
const fresh = 'EE02-00 R-00 EE02-S R-S EE16-00 DD63-00'.split(' ')
function forecast(trial) {
  const name = code(trial)
  if (name === 'EE02-00') return [2]
  if (name === 'R-S') return [6]
  if (name === 'EE16-00') return [5]
  if (/^(EE18|DD63|U)-/.test(name)) return [2, 5]
  return []
}

test('Both schedules retain the early refusal and all 19 unrun rows', () => {
  const first = attempts.filter(r => r.plan === 'first')
  const initial = [...roster.slice(0, 2), ...roster.slice(0, 2), roster[0], ...roster.slice(2), ...fresh]
  for (const [rows, names] of [[first, initial], [revised, initial.toSpliced(2, 0, ...roster.slice(0, 2))]]) {
    assert.deepEqual(rows.map(r => r.trial), names.map((n, i) => String(i + 1).padStart(2, '0') + '-' + n))
    for (const r of rows) assert.deepEqual(list(r.forecastSlots), forecast(r.trial))
  }
  assert.deepEqual(first.map(r => r.admission), ['passed', 'passed', 'refused', ...Array(19).fill('unrun')])
  assert.deepEqual(first.slice(0, 3).map(r => [+r.readerExit, +r.readerStates, +r.matchedRequiredStates, +r.readerChecks]),
    [[0, 245, 245, 5], [0, 246, 246, 5], [0, 34, 0, 1]])
  for (const r of revised) {
    assert.equal(r.admission, 'passed')
    assert.equal(+r.readerExit, 0)
    assert.equal(+r.registrations, 5334)
    assert.equal(+r.readerChecks, 5)
    assert.equal(r.archetypes.split(',').length, 6)
    assert.equal(+r.buildWarnings, 2 * Number(r.targetFaults))
    assert.equal(+r.warningLines, 7 + Number(r.buildWarnings) + Number(r.targetFaults))
    if (r.stage === 'live') {
      assert.deepEqual([+r.serverExit, +r.serverStates, +r.serverChecks, +r.matchedRequiredStates], [0, 234, 5, 234])
      assert.equal(r.serverTargetFaults, r.targetFaults)
      assert.equal(r.serverBuildWarnings, r.buildWarnings)
    } else assert.equal(r.matchedRequiredStates, r.readerStates)
  }
})

test('Every phase has six matching indices and three native callable types', () => {
  const rows = read('probes')
  assert.equal(rows.length, 36)
  for (const trial of ['03-EE02-00', '04-R-00']) {
    for (const phase of [1, 2, 3]) {
      const samples = rows.filter(r => r.trial === trial && +r.phase === phase)
      assert.deepEqual(samples.map(r => +r.slot), [1, 2, 3, 4, 5, 6])
      for (const r of samples) {
        assert.equal(r.army, r.slot)
        assert.equal(+r.tick, 0)
        assert.deepEqual([r.choice, r.placement, r.permission], Array(3).fill('cfunction'))
      }
    }
  }
})

test('Delivery positions change independently of the live states and check values', () => {
  const reports = read('reports'), histories = read('histories')
  assert.deepEqual([histories.length, reports.length], [19, 95])
  assert.deepEqual(histories.filter(r => r.recording === 'source').map(r => r.trial), roster)
  const changed = [], added = []
  for (const h of histories) {
    const rows = reports.filter(r => r.trial === h.trial)
    const name = h.recording === 'fresh' ? code(h.trial) : h.trial
    const original = histories.find(r => r.trial === name)
    assert.equal(h.liveSha256, original.liveSha256)
    assert.equal(+h.tailStates, +h.readerStates - 234)
    assert.equal(+h.advances + 3, +h.readerStates)
    assert.equal(h.removed, '-')
    changed.push(...list(h.changedOverlap))
    added.push(...list(h.added))
    assert.deepEqual(rows.map(r => +r.beat), [0, 50, 100, 150, 200])
    for (const r of rows) {
      const source = reports.find(s => s.trial === name && s.beat === r.beat)
      const lag = +r.priorAdvances - Number(r.beat)
      assert.equal(+r.reporter, 0)
      assert.equal(r.originalPrior, source.priorAdvances)
      assert.equal(+r.delta, +r.priorAdvances - Number(source.priorAdvances))
      assert.ok(+r.beat === 0 ? lag === 0 : lag >= 0 && lag <= 127)
      assert.equal(r.insideWindow, lag ? 'yes' : 'no')
      assert.match(r.digest, /^[0-9a-f]{32}$/)
      assert.equal(r.digest, source.digest)
    }
  }
  assert.deepEqual([changed.length, added.length], [8, 13])
  assert.equal(reports.filter(r => +r.delta !== 0).length, 21)
  const late = reports.filter(r => r.recording === 'fresh' && +r.beat > 0 && r.insideWindow === 'no')
  assert.deepEqual(late.map(r => [r.trial, +r.beat]), [['23-EE16-00', 100]])
})

test('Per-tick tallies reproduce every army and role, including nil and boolean outcomes', () => {
  assert.deepEqual([calls.length, armies.length, events.length], [26, 156, 1878])
  for (const r of calls) {
    const seats = armies.filter(a => sameRun(a, r))
    const all = events.filter(e => sameRun(e, r))
    assert.deepEqual(seats.map(a => +a.army), [1, 2, 3, 4, 5, 6])
    for (const seat of seats) {
      const rows = all.filter(e => e.army === seat.army)
      const count = (method, value, builder) => sum(rows.filter(e => e.method === method &&
        (!value || value === e.returned) && (!builder || e.builder === builder)), 'count')
      assert.equal(+seat.choices, count('choice'))
      assert.equal(+seat.nilChoices, count('choice', 'nil'))
      assert.equal(+seat.placements, count('placement'))
      assert.equal(+seat.nilPlacements, count('placement', 'nil'))
      assert.equal(+seat.shortTriples, count('placement', 'two'))
      assert.equal(+seat.shortWithBuilder, count('placement', 'two', 'present'))
      assert.equal(+seat.permissions, count('permission'))
      assert.equal(+seat.rejections, count('permission', 'false'))
      assert.equal(+seat.predictedNil, forecast(r.trial).includes(+seat.army) ? 2 : 0)
      assert.equal(+seat.permissions, 756)
      assert.equal(+seat.rejections, 12 * revised.find(a => a.trial === r.trial).targetFaults)
    }
    for (const key of ['choices', 'placements', 'permissions', 'nilChoices', 'nilPlacements', 'unpaired', 'shortTriples', 'rejections']) {
      assert.equal(+r[key], sum(seats, key))
    }
    assert.equal(+r.before233, sum(all, 'count'))
    assert.ok(all.every(e => +e.tick >= 0 && +e.tick < 233))
    assert.equal(+r.tick233 + Number(r.after233), 0)
    assert.equal(r.paired, r.placements)
    assert.equal(+r.unpaired, 0)
    if (r.role !== 'repeat') {
      assert.equal(r.placementPrediction, seats.every(a => a.predictedNil === a.pairedNil) ? 'match' : 'miss')
      assert.equal(r.choicePrediction, seats.every(a => a.predictedNil === a.nilChoices) ? 'match' : 'miss')
    }
  }
})

test('The two predictions fail on all positive rows, separately from the exploratory shape', () => {
  for (const [role, expected] of [
    ['fixed', [13, 489, 374, 58968, 1224, 327, 3, 8, 9]],
    ['server', [6, 257, 221, 27216, 360, 205, 2, 2, 3]],
    ['fresh-reader', [6, 257, 221, 27216, 360, 205, 2, 2, 3]]
  ]) {
    const rows = calls.filter(r => r.role === role)
    const short = events.filter(e => e.role === role && e.returned === 'two' && e.builder === 'present')
    const matches = rows.filter(r => r.placementPrediction === 'match').length
    assert.equal(sum(rows, 'nilChoices') + sum(rows, 'nilPlacements'), 0)
    assert.equal(rows.filter(r => r.choicePrediction === 'match').length, matches)
    assert.ok(short.every(e => e.type === 'T1EnergyProduction' && forecast(e.trial).includes(+e.army)))
    assert.deepEqual([rows.length, ...['choices', 'placements', 'permissions', 'rejections', 'shortTriples'].map(k => sum(rows, k)),
      matches, ...[127, 131].map(t => sum(short.filter(e => +e.tick === t), 'count'))], expected)
    for (const seat of armies.filter(a => a.role === role)) assert.equal(+seat.shortWithBuilder, +seat.predictedNil / 2)
  }
})

test('The exact repeat and both fresh roles agree with each corresponding fixed call stream', () => {
  for (const row of calls) {
    const fixed = calls.find(r => r.role === 'fixed' && code(r.trial) === code(row.trial))
    assert.equal(row.callsSha256, fixed.callsSha256)
    assert.equal(row.before233, fixed.before233)
  }
  const markers = read('markers')
  assert.deepEqual(markers.map(m => [m.changed, +m.differentRows]), [['EE18-33', 216], ['DD63-33', 216], ['U-33', 216], ['U-I16', 432]])
  for (const m of markers) {
    assert.equal(m.originalCalls, m.changedCalls)
    assert.equal(m.differentRows, m.liveDifferences)
    assert.equal(+m.tailDifferences, 0)
    assert.equal(m.changedField, 'position')
    assert.equal(m.bothResults, 'true')
    const digest = name => calls.find(r => r.role === 'fixed' && code(r.trial) === name).callsSha256
    assert.notEqual(digest(m.base), digest(m.changed))
  }
})

test('The private negative-control ledger retains every distinct refusal', () => {
  const rows = read('refusals')
  assert.equal(new Set(rows.map(r => r.control)).size, 72)
  assert.ok(rows.every(r => r.rejected === 'yes'))
})
