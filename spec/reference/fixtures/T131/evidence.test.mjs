import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const expectedDigests = {
  "attempts": "a7ba235c300fe1e0dab3a523bbbb9b68f339e2086243098aa9b5c2a9c23106fe",
  "geometry": "61d3827b981e1d8814083bb298fd870bcdb360f378a547bbba4298155a0573b8",
  "roles": "271026c6d105ee76b600cfffff5a8f47afa509739d6c01482a546bc33fbf0811",
  "samples": "3e03967f6c0adbde0398d943e5d95c6b95ce8ca5353ea8f2d693be94d5db6139",
  "calls": "adb19189281f5a3cd103954b49384826ee841c15304c3b4ce0ddc08187839491",
  "predictions": "67d7d9b4cd710f44ac4cf9388a477c85b013d3c8c972331806da457f3839f8e4",
  "reports": "7f55b0a2eec039de9fad8668f4206415226422a3f51801b32a878cdb318f026c",
  "recordings": "a13f4e4998b3f3951901ce26ac43d5dcf49d01a76a5b59743ac101b111988395",
  "differences": "00768105cb2a00263b0b6698ab322a852cad9d9c873e224c857b56421644cffb",
  "refusals": "54841a0ce07f78fffe8fb0d4f8a49a0b17e36e6440f363794cdc3f58a1b551d9"
}
const scope = 11
function read(name) {
  const text = readFileSync(new URL(name + '.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  assert.doesNotMatch(text, /[\\/:|]/)
  assert.equal(createHash('sha256').update(text).digest('hex'), expectedDigests[name], name)
  const [header, ...rows] = text.trimEnd().split('\n')
  const fields = header.split('\t')
  return rows.map(row => {
    const cells = row.split('\t')
    assert.equal(cells.length, fields.length)
    return Object.fromEntries(fields.map((key, i) => [key, cells[i]]))
  })
}
const labels = 'U-00 U-H2 U-H3 U-C3 U-E5 EE18-00 EE18-H2 EE18-H3 DD63-00 DD63-H2 DD63-H3'.split(' ').slice(0, scope)
const attempts = read('attempts')
const sites = read('geometry')
const roles = read('roles')
const samples = read('samples')
const calls = read('calls')
const predictions = read('predictions')
const reports = read('reports')
const recs = read('recordings')
const diffs = read('differences')
const refusals = read('refusals')
const forTrial = (rows, trial) => rows.filter(r => r.trial === trial)
const sum = (rows, key) => rows.reduce((total, row) => total + Number(row[key]), 0)
const yes = condition => condition ? 'yes' : 'no'
const list = text => text === '-' ? [] : text.split(',').map(Number)
const indices = text => {
  if (!text.includes('..')) return list(text)
  const [first, last] = text.split('..').map(Number)
  return Array.from({ length: last - first + 1 }, (_, i) => first + i)
}

test('Each attempt accounts for all 34 roles, with no credit from either refusal', () => {
  assert.equal(new Set(attempts.map(a => a.seal)).size, 3)
  for (const a of attempts) assert.equal(+a.launched + Number(a.unopened), 34)
  assert.deepEqual(attempts.map(a => [+a.launched, +a.creditedCases]), [[1, 0], [3, 0], [scope * 3 + 1, scope]])
  assert.deepEqual(recs.map(r => r.trial), labels)
  assert.deepEqual(samples.map(r => r.trial), labels)
  assert.equal(roles.length, scope * 3 + 1)
  assert.equal(calls.length, scope * 6)
  assert.equal(predictions.length, scope * 4)
  assert.equal(diffs.length, scope * 8)
  assert.equal(reports.length, scope * 5)
  assert.equal(new Set(refusals.map(r => r.test)).size, 36)
  assert.ok(refusals.every(r => r.rejected === 'yes'))
})

test('Each intervention retains the original separation and its planned footprint', () => {
  const geometry = { '00': [0, 0], H2: [1, 64], H3: [1, 64], C3: [5, 573], E5: [5, 573] }
  assert.equal(sites.length, 30)
  assert.equal(new Set(sites.map(s => s.saveSha256)).size, 5)
  for (const [variant, change] of Object.entries(geometry)) {
    const rows = sites.filter(r => r.variant === variant)
    assert.deepEqual(rows.map(r => +r.home), [1, 2, 3, 4, 5, 6])
    assert.equal(new Set(rows.map(r => r.saveSha256)).size, 1)
    for (const r of rows) {
      assert.deepEqual([+r.moved, +r.vertices], change)
      assert.ok(+r.minSeparation >= 8)
      assert.equal(r.farHydro, yes(+r.hydroSquared > 102 ** 2))
      assert.equal(r.farCenter, yes(+r.centerSquared > 170 ** 2))
      const x = [125, 413, variant === 'C3' ? 241 : 238, 266, variant === 'E5' ? 405 : 411, 131]
      assert.equal(r.east, yes(x[+r.home - 1] > 409.6))
    }
  }
  const at = (variant, home) => sites.find(r => r.variant === variant && +r.home === home)
  assert.deepEqual([+at('00', 2).hydroSquared, +at('H2', 2).hydroSquared], [10480.5, 10166.5])
  assert.deepEqual([+at('00', 3).hydroSquared, +at('H3', 3).hydroSquared], [10208.5, 10606.5])
  assert.equal(+at('C3', 3).centerSquared, 29125)
})

test('Each process reproduces its live history and each reader reproduces its own recording tail', () => {
  for (const rec of recs) {
    const group = forTrial(roles, rec.trial)
    const expected = ['server', 'reader', 'observed']
    if (rec.trial === 'U-00') expected.push('legacy')
    assert.deepEqual(group.map(r => r.role), expected)
    const base = forTrial(roles, rec.base)[0]
    for (const r of group) {
      assert.deepEqual([+r.exit, +r.checks, +r.profileFaults, +r.otherFaults], [0, 5, 1, 0])
      assert.equal(r.liveSha256, group[0].liveSha256)
      assert.equal(r.selected, base.selected)
      assert.equal(+r.states, 234 + Number(r.extraStates))
      assert.equal(+r.stacks, 1 + Number(r.targetFaults))
      if (r.role === 'server') assert.equal(+r.states, 234)
      else {
        assert.equal(+r.states, +rec.currentAdvances + 3)
        assert.equal(+r.registrations, 5334)
        assert.equal(r.extraSha256, group[1].extraSha256)
        assert.equal(r.targetFaults, group[1].targetFaults)
        assert.equal(r.buildWarnings, group[1].buildWarnings)
      }
    }
  }
})

test('The 45 centers and timing qualify separately from the observed calls', () => {
  for (const r of samples) {
    assert.deepEqual([+r.mass, +r.hydro, +r.unique], [42, 3, 45])
    assert.ok(+r.sampleTick > 0 && +r.sampleTick <= +r.firstBuild)
    assert.notEqual(r.nativeOrderSha256, r.reversedOrderSha256)
    assert.equal(r.reversedRanksMatch, 'yes')
    assert.equal(r.staleOrdinalsRefused, 'yes')
    const bins = forTrial(calls, r.trial)
    assert.deepEqual(bins.map(a => +a.home), [1, 2, 3, 4, 5, 6])
    assert.equal(sum(bins, 'choices') + sum(bins, 'placements') + sum(bins, 'permissions'), +r.callsThrough233)
    for (const a of bins) {
      assert.equal(list(a.sequence).length, +a.shortEnergyWithBuilder)
      assert.equal(list(a.ticks).length, +a.shortEnergyWithBuilder)
      assert.ok(list(a.ticks).every(t => t >= +r.firstBuild && t <= 233))
      assert.ok(list(a.sequence).every(n => n > 0 && n <= +r.callsThrough233))
      assert.ok(+a.shortEnergyWithBuilder <= +a.shortTriples && +a.shortTriples <= +a.placements)
    }
  }
})

test('The four rules score observed membership, multiplicity, faults and build warnings separately', () => {
  for (const trial of labels) {
    const [roster, tag] = trial.split('-')
    const homes = sites.filter(s => s.variant === tag && (roster === 'U' || [2, 5].includes(+s.home)))
    const bins = forTrial(calls, trial)
    const actual = bins.filter(a => +a.shortEnergyWithBuilder > 0).map(a => +a.home)
    const [server, reader] = forTrial(roles, trial)
    const rows = forTrial(predictions, trial)
    assert.deepEqual(rows.map(r => r.rule), ['hydro', 'center', 'east', 'unchanged'])
    for (const r of rows) {
      const key = { hydro: 'farHydro', center: 'farCenter', east: 'east' }[r.rule]
      const predicted = key ? homes.filter(h => h[key] === 'yes').map(h => +h.home) : [2, 5]
      assert.deepEqual(list(r.expected), predicted)
      assert.deepEqual(list(r.observed), actual)
      assert.equal(r.setMatch, yes(String(actual) === String(predicted)))
      assert.equal(r.countMatch, yes(sum(bins, 'shortEnergyWithBuilder') === predicted.length))
      assert.equal(r.perHomeMatch, yes(bins.every(a => +a.shortEnergyWithBuilder === Number(predicted.includes(+a.home)))))
      for (const role of [server, reader]) {
        assert.equal(r[role.role + 'FaultsMatch'], yes(+role.targetFaults === predicted.length))
        assert.equal(r[role.role + 'WarningsMatch'], yes(+role.buildWarnings === 2 * predicted.length))
        const extra = role.role === 'server' ? r.extraServerFaults : r.extraReaderFaults
        assert.equal(+extra, Math.max(0, +role.targetFaults - predicted.length))
      }
    }
  }
})

test('Recorded delivery and digest changes agree with the comparison indices', () => {
  for (const rec of recs) {
    const rows = forTrial(reports, rec.trial)
    assert.deepEqual(rows.map(r => +r.beat), [0, 50, 100, 150, 200])
    assert.equal(rec.sameBytes, yes(rec.priorSha256 === rec.currentSha256))
    for (const r of rows) {
      const lag = +r.currentAdvances - Number(r.beat)
      assert.ok(+r.beat === 0 ? lag === 0 : lag >= 0 && lag <= 127)
      assert.equal(r.inWindow, yes(lag > 0 && lag <= 128))
      assert.equal(r.deliveryChanged, yes(r.currentAdvances !== r.priorAdvances))
      assert.equal(r.digestChanged, yes(r.currentDigest !== r.priorDigest))
    }
    const details = forTrial(diffs, rec.trial)
    const positions = k => indices(details.find(r => r.metric === k).changedIndices)
    const changed = k => rows.filter(r => r[k] === 'yes').map(r => +r.beat)
    assert.deepEqual(positions('deliveries'), changed('deliveryChanged'))
    assert.deepEqual(positions('checks'), changed('digestChanged'))
    assert.equal(positions('calls').length, +rec.permissionPositionChanges + Number(rec.placementPositionChanges) + Number(rec.otherCallChanges))
    for (const r of details) {
      const set = indices(r.changedIndices)
      assert.equal(+r.common, Math.min(+r.original, +r.current))
      assert.equal(+r.removed, +r.original - Number(r.common))
      assert.equal(+r.added, +r.current - Number(r.common))
      assert.equal(set.length, +r.changed)
      assert.equal(String(set.at(0) ?? '-'), r.first)
      assert.equal(String(set.at(-1) ?? '-'), r.last)
      assert.ok(set.every((v, i) => !i || v > set[i - 1]))
    }
  }
})

test('Home-specific events are separate from the unattributed warning totals', () => {
  for (const t of labels) {
    const events = forTrial(calls, t).flatMap(a => list(a.ticks).map(tick => [+a.home, tick]))
    assert.deepEqual(events, [[2, 131], [5, 127]])
    for (const role of forTrial(roles, t)) assert.deepEqual([+role.targetFaults, +role.buildWarnings], [2, 4])
  }
  for (const [rule, failures] of Object.entries({
    hydro: ['U-H2', 'U-H3', 'U-C3', 'EE18-H2', 'DD63-H2'],
    center: ['U-C3'], east: ['U-E5'], unchanged: []
  })) {
    for (const metric of ['setMatch', 'countMatch', 'perHomeMatch', 'serverFaultsMatch', 'serverWarningsMatch', 'readerFaultsMatch', 'readerWarningsMatch']) {
      assert.deepEqual(predictions.filter(p => p.rule === rule && p[metric] === 'no').map(p => p.trial), failures)
    }
  }
})

test('Within-roster changes keep event identities even when call arguments differ', () => {
  assert.deepEqual(forTrial(roles, 'U-00').map(r => +r.states), [234, 245, 245, 245])
  assert.equal(reports.filter(r => r.deliveryChanged === 'yes').length, 40)
  assert.equal(reports.filter(r => r.digestChanged === 'yes').length, 8)
  for (const r of recs) {
    const tag = r.trial.split('-')[1]
    const change = Object.fromEntries(forTrial(diffs, r.trial).map(d => [d.metric, indices(d.changedIndices)]))
    const home = ['C3', 'E5'].includes(tag)
    const hydro = ['H2', 'H3'].includes(tag)
    assert.equal(r.sameBytes, 'no')
    assert.deepEqual(change.states, home ? Array.from({ length: 234 }, (_, i) => i) : hydro ? [0] : [])
    assert.deepEqual(change.checks, home ? [50, 100, 150, 200] : [])
    assert.equal(+r.permissionPositionChanges, home ? 432 : 0)
    assert.equal(+r.placementPositionChanges, tag === 'C3' ? 1 : tag === 'E5' ? 2 : 0)
    assert.equal(+r.otherCallChanges + Number(r.returnChanges), 0)
    assert.deepEqual(change.ai, [])
    assert.deepEqual(change.warnings, [])
    assert.deepEqual(change.extra, [])
    const current = forTrial(samples, r.trial)[0], base = forTrial(samples, r.base)[0]
    assert.equal(current.liveCallsSha256 === base.liveCallsSha256, !home)
    if (hydro) assert.notEqual(current.nativeOrderSha256, base.nativeOrderSha256)
  }
})
