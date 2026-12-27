import assert from 'node:assert/strict'
import test from 'node:test'
import { read } from '../T33/revision.mjs'
import { loadSeries, seriesPlan, verifySeries } from '../T52/verify.mjs'

const prior = loadSeries(new URL('../T86/', import.meta.url))
const data = loadSeries(import.meta.url)
for (const file of ['access', 'selectors', 'streams', 'tails']) data[file] = read(import.meta.url, file)
const values = (row, keys) => keys.map(k => row[k])
const total = (rows, key) => rows.reduce((n, r) => n + Number(r[key]), 0)
const hex = /^[a-f0-9]{64}$/

function histories(d) {
  const { fresh, runs, compare, outcome, armies, streams, tails } = d
  assert.deepEqual(verifySeries(d, 34, prior.fresh), {
    games: 54, armies: 277, winners: {2: 54, 3: 0}, passed: 46, incomplete: 8, boundary: 0,
    states: 606700, checks: 12162, reports: 12164, covered: 12159, frames: 606808, built: 85308,
    changedWinner: 1, changedEnd: 1
  })
  assert.deepEqual(streams.map(r => r.case), fresh.map(r => r.case))
  assert.deepEqual(tails.map(r => [r.case, r.lane]), fresh.flatMap(r => [[r.case, 'state'], [r.case, 'check']]))
  for (const [i, r] of fresh.entries()) {
    const a = prior.fresh[i], x = compare[i], p = prior.outcome[i], y = outcome[i], z = streams[i]
    const outer = r.case === 'A29'
    assert.equal(+runs[i].extra_advances, +r.advances - r.live_states)
    assert.equal(y.frames, y.reader_beats)
    assert.deepEqual([p.dump_sha256, p.lanes_sha256], [z.prior_sync, z.prior_lanes])
    for (const key of ['dump_sha256', 'lanes_sha256', 'dump_bytes', 'sync_bytes', 'lanes_bytes']) {
      assert.equal(y[key] !== p[key], outer, r.case + ' receipt ' + key)
    }
    for (const k of ['states', 'checks', 'reader_states', 'reader_checks']) {
      const earlier = z['prior_' + k + '_sha256']
      const current = z[(k.startsWith('reader') ? '' : 'live_') + k + '_sha256']
      assert.match(earlier, hex)
      assert.match(current, hex)
      assert.equal(current !== earlier, outer, r.case + ' ' + k)
    }
    for (const k of ['old_last', 'last']) assert.match(z[k], /^[a-f0-9]{16}$/)
    assert.equal(z.old_last !== z.last, outer)
    assert.equal(z.live_checks_sha256 !== z.reader_checks_sha256, r.tail_checks === '1')
    assert.equal(z.prior_checks_sha256 !== z.prior_reader_checks_sha256, a.tail_checks === '1')
    const [state, check] = tails.slice(2 * i, 2 * i + 2)
    for (const [column, start, game] of [['prior', 'old_start', a], ['current', 'new_start', r]]) {
      assert.equal(state[start], game.live_states)
      assert.equal(+check[start], 50 * game.live_checks)
      assert.match(state[column], /^[a-f0-9]{16},[a-f0-9]{16}$/)
      assert.match(check[column], game.tail_checks === '1' ? /^[a-f0-9]{32}$/ : /^-$/)
    }
    assert.equal(state.prior !== state.current, outer)
    assert.equal(check.prior, check.current)
    const counts = ['changed_results', 'moved_results', 'changed_builds']
    const rows = armies.filter(t => t.case === r.case)
    const deltas = ['result', 'beat', 'builds'].map(k => rows.filter(t => t[k] !== t['old_' + k]).length)
    assert.deepEqual(deltas, values(x, counts).map(Number))
    assert.deepEqual(deltas, outer ? [5, 8, 8] : [0, 0, 0])
    assert.equal(rows.map(t => t.old_builds).join(','), a.built)
    assert.equal(rows.map(t => t.builds).join(','), r.built)
    for (const lane of ['state', 'check']) {
      const first = x['first_' + lane], last = x['last_' + lane], changed = +x['changed_' + lane + 's']
      const stride = lane === 'state' ? 1 : 50
      if (outer) {
        assert.equal(+first, stride === 1 ? 21518 : 21550)
        assert.equal(+last, stride * Math.floor(+r.last / stride))
        assert.equal(changed, (+last - first) / stride + 1)
      } else assert.deepEqual([first, last, changed], ['-', '-', 0])
    }
    if (outer) {
      assert.deepEqual([a.last, r.last, a.winner, r.winner], ['49427', '36031', '3', '2'])
      assert.equal(r.built, '1628,511,521,532,527,441,629,394')
      assert.deepEqual(rows.map(t => +t.beat), [36001,25777,36001,35949,36001,29345,36001,27349])
      assert.deepEqual(rows.filter(t => t.result === 'victory 10').map(t => +t.army), [1, 3, 5, 7])
      assert.deepEqual([z.old_last, z.last], ['e7f481efbbcd45c2', '9ded54626012a4ce'])
    } else assert.deepEqual([a.last, a.winner], [r.last, r.winner])
  }
  assert.deepEqual(armies.map(r => [r.case, r.army, r.team, r.old_beat, r.old_result]),
    prior.armies.map(r => [r.case, r.army, r.team, r.beat, r.result]))
  assert.deepEqual(['capture_bytes', 'frames', 'sync_bytes', 'dump_bytes', 'lanes_bytes'].map(k => total(outcome, k)),
    [4682659, 606808, 229507163, 234361627, 47850099])
}

function diagnostics(d) {
  const warnings = d['fresh-warnings']
  const names = ['Muzzle_02', 'Front_Left_Leg01_B02', 'Left_Turret_Muzzle02', 'Right_Turret_Muzzle02']
  const roles = ['server', 'reader']
  assert.deepEqual(d.selectors, roles.flatMap(role => names.map((selector, i) =>
    ({case: 'A29', role, selector, occurrences: '1', first: String(i + 1)}))))
  assert.deepEqual(d.access.map(r => r.case), prior.fresh.map(r => r.case))
  for (const r of d.access) {
    assert.equal(r.registrations, '5334')
    assert.equal(r.registry_sha256, 'bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0')
    assert.ok(+r.content >= +r.models && +r.models > 0)
    const loads = values(r, ['ura0104', 'urs0201', 'xea0306']).map(Number)
    assert.deepEqual(loads, r.case === 'A29' ? [12, 1, 1] : r.case === 'A30' ? [1, 0, 0] : [0, 0, 0])
  }
  for (const [i, w] of warnings.entries()) {
    const a = prior['fresh-warnings'][i]
    assert.deepEqual([w.case, w.role, w.previous], [a.case, a.role, a.total])
    assert.deepEqual(values(w, ['missingMesh', 'preferences', 'appData', 'emptyPreferences']), ['0', '1', '1', '2'])
    const effects = ['selector', 'aiFault', 'locationLookup', 'discardedObject', 'otherFault']
    assert.deepEqual(values(w, effects), w.case === 'A29' ? ['4', '9', '4', '392', '4'] : values(a, effects))
  }
  assert.deepEqual(roles.map(role => total(warnings.filter(r => r.role === role), 'total')), [2313, 2277])
}

test('T111 repeats the eight Atlas batches on sim-34 and compares them to sim-32', () => {
  assert.deepEqual(seriesPlan(34), {prior: 32, schedule: seriesPlan(32).schedule})
  for (const invalid of [33, '34', 34.5, 35]) assert.throws(() => seriesPlan(invalid))
  histories(data)
  diagnostics(data)
})

for (const [key, change] of [
  ['dropped rejection', d => d.fresh.splice(1, 1)],
  ['swapped field', d => d.runs.reverse()],
  ['unpaired army', d => d.armies.pop()],
  ['first changed state', d => d.compare[0].first_state = '21519'],
  ['shifted final army result', d => d.armies[4].beat = '36000'],
  ['invalid end', d => d.outcome[1].end = '24160'],
  ['mixed edition', d => d.outcome[1].manifest_sha256 = prior.outcome[1].manifest_sha256],
  ['changed matching file', d => d.streams[1].live_states_sha256 = d.streams[0].live_states_sha256],
  ['invented shutdown value', d => d.tails[1].current = '0'.repeat(32)],
  ['missing model access', d => d.access[0].urs0201 = '0'],
  ['removed selector', d => d.selectors.pop()]
]) {
  test('T111 rejects ' + key, () => {
    const copy = structuredClone(data)
    change(copy)
    assert.throws(() => { histories(copy); diagnostics(copy) }, assert.AssertionError)
  })
}
