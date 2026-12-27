import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'
import { interval } from './clock.mjs'

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const sha = data => hash('sha256', data)
const digest = rows => sha(rows.map(r => r.join('\t') + '\n').join(''))
const table = name => records(read(name + '.tsv'), name)
const series = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const numbers = (row, names) => names.split(' ').map(key => Number(row[key]))
const evidence = JSON.parse(read('evidence.json'))
const files = ['runs', 'traces', 'clocks', 'markers', 'requests', 'counts']
const [runs, traces, clocks, markers, requests, counts] = files.map(table)
const order = 'JO BO JS BS JM BM RO HO RS HS RM HM'.split(' ')
const arms = ['J', 'B', 'R', 'H']
const earlier = name => table('../T130/' + name)
const record = (table, arm) => table.find(r => r.arm === arm && (!r.role || r.role === 'observer'))
const [inputs, models, writers, deliveries, streams, warnings, access, queries, selectors] =
  'inputs arms recordings reports streams warnings access queries requests'.split(' ').map(earlier)
const empty = sha('')

test('the published files identify the scripts, tools and order at the independent review', () => {
  const names = ['evidence.json', ...files.map(f => f + '.tsv')].sort()
  const bytes = names.map(read).join('')
  assert.equal(sha(bytes), 'a52a5c0881dea9fa40b3be65766cbb5d9e02b522c799567b5ad70175a0f6f4be')
  assert.doesNotMatch(bytes, /[\\/@]|(?:^|\s)[a-z]:/i)
  assert.equal(sha(read('method.md')), evidence.method)
  for (const name of ['clock.lua', 'clock.mjs', 'clock.test.mjs']) {
    const data = read(name)
    assert.deepEqual(evidence.inputs[name], { bytes: Buffer.byteLength(data), sha256: sha(data) })
  }
  const observer = inputs.find(r => r.item === 'observer')
  assert.deepEqual(evidence.tools['observe-bones.exe'], { bytes: +observer.bytes, sha256: observer.sha256 })
  const stub = JSON.parse(read('../../../reproduction/pins.json')).tools.find(t => t.name === 'scfa-lua.nx2')
  assert.deepEqual(evidence.tools[stub.name], { bytes: stub.bytes, sha256: stub.sha256 })
  const site = table('../../../atlas/fields').find(r => r.id === 'outer_beacon')
  assert.equal(site.title, 'Outer Beacon')
  assert.equal(evidence.scripts.O.sha256, site.script_sha256)
  assert.deepEqual(evidence.scripts.S, evidence.inputs['clock.lua'])
  const marked = read('clock.lua').replace('local probe = false', 'local probe = true')
  assert.deepEqual(evidence.scripts.M, { bytes: Buffer.byteLength(marked), sha256: sha(marked) })
  for (const rows of [runs, traces, clocks]) assert.deepEqual(rows.map(r => r.run), order)
  assert.equal(evidence.proofs, order.length * 12)
  assert.equal(evidence.admissions.length, order.length)
  const receipts = [...evidence.admissions, evidence.primary, evidence.release, evidence.final, evidence.plan, evidence.reviewer]
  assert.equal(new Set(receipts).size, receipts.length)
  for (const s of receipts) assert.match(s, /^[0-9a-f]{64}$/)
  const release = {
    seal: evidence.plan, last: evidence.admissions[5], order: order.slice(0, 6),
    accepted: true, checker: evidence.reviewer, report: evidence.primary
  }
  assert.equal(sha(JSON.stringify(release, null, 2) + '\n'), evidence.release)
})

function replay(row) {
  const arm = row.run[0]
  const model = record(models, arm)
  const writer = record(writers, arm)
  const stream = record(streams, arm)
  const warn = record(warnings, arm)
  const reads = record(access, arm)
  assert.equal(row.manifest_sha256, model.manifest_sha256)
  assert.equal(row.model_sha256, model.model_sha256)
  assert.equal(row.recording_sha256, writer.sha256)
  assert.equal(row.positions_sha256, writer.positions_sha256)
  assert.deepEqual(numbers(row, 'advances reports missing'), [14451, 289, 14450])
  assert.equal(deliveries.length, +row.reports + 1)
  assert.equal(row.delivery_14400, deliveries.at(-2)[arm])
  assert.deepEqual([deliveries.at(-1).beat, deliveries.at(-1)[arm]], [row.missing, '-'])
  assert.equal(digest(deliveries.slice(0, -1).map(r => [r.beat, r[arm]])), row.positions_sha256)
  for (const key of ['states', 'checks', 'states_sha256', 'checks_sha256', 'tail_sha256']) {
    assert.equal(row[key], stream[key], key)
  }
  assert.deepEqual(numbers(row, 'states checks registrations'), [14454, 290, 5334])
  assert.equal(row.warnings, warn.total)
  assert.equal(row.selector_ordinals, warn.selector_ordinals)
  assert.equal(row.order_sha256, warn.order_sha256)
  assert.equal(row.registry_sha256, reads.registry_sha256)
  assert.equal(+row.operations, +reads.operations + +row.stat_delta)
  assert.equal(row.distinct, reads.distinct)
  assert.deepEqual(numbers(row, 'distinct private changed_reads'), [20230, 6, 0])
  assert.ok(+row.changed_stat_keys >= 0 && +row.changed_stat_keys <= 4)
}

test('all twelve runs match the previous observer histories including the tail', () => {
  for (const r of runs) replay(r)
  assert.throws(() => replay({ ...runs[0], tail_sha256: runs[1].tail_sha256 }), /tail_sha256/)
  assert.throws(() => replay({ ...runs[1], delivery_14400: runs[0].delivery_14400 }))
  assert.equal(runs.filter(r => +r.changed_stat_keys).length, 10)
})

test('each load and collection sample and each dispatch has the same clock in every reader', () => {
  const load = digest(series(1446, i => [10 * i, 10 * i + 1, 10 * i + 1]))
  const collection = digest(series(206, i => [70 * i + 69, 70 * i + 70, 70 * i + 70]))
  const dispatch = digest(series(14452, i => [i + 1, i + 1]))
  for (const r of clocks) {
    assert.deepEqual(numbers(r, 'loads collections dispatches'), [1446, 206, 14452])
    assert.deepEqual([r.load_sha256, r.collection_sha256, r.dispatch_sha256], [load, collection, dispatch])
  }
})

function checkMarkers(rows, arm) {
  assert.equal(rows.length, 500)
  for (const [i, row] of rows.entries()) {
    assert.equal(+row.tick, 14200 + Math.floor(i / 2))
    assert.equal(row.phase, i % 2 ? 'Z' : 'A')
    assert.ok(Number.isSafeInteger(+row[arm]) && +row[arm] > (i ? +rows[i - 1][arm] : 0), 'marker order')
  }
  return digest(rows.map(r => [r[arm], r.phase, r.tick]))
}

test('only M adds 500 native rows and all four projections restore their entire T130 trace', () => {
  const identities = new Set()
  for (const r of traces) {
    const [arm, role] = r.run
    const q = record(queries, arm)
    const probes = role === 'M' ? 500 : 0
    assert.equal(+r.markers, role === 'O' ? 0 : 500)
    if (role === 'O') assert.equal(r.identities_sha256, empty)
    else identities.add(r.identities_sha256)
    assert.equal(+r.probes, probes)
    assert.equal(r.probes_sha256, probes ? checkMarkers(markers, arm) : empty)
    if (probes) {
      assert.ok(+markers.at(-1)[arm] <= +r.raw_rows)
      const gaps = series(249, i => +markers[i * 2 + 2][arm] - +markers[i * 2 + 1][arm] - 1)
      assert.equal(gaps.reduce((a, b) => a + b), { J: 4667, B: 4661, R: 4663, H: 4667 }[arm])
    }
    assert.deepEqual([r.rows, r.bytes, r.sha256, r.target], [q.rows, q.bytes, q.sha256, q.target])
    assert.equal(+r.raw_rows, +q.rows + probes)
    assert.equal(+r.raw_bytes, +q.bytes + 84 * probes)
    assert.equal(r.raw_sha256 === r.sha256, !probes)
  }
  assert.equal(identities.size, 1)
  assert.ok(!identities.has(empty))
  assert.throws(() => checkMarkers(markers.with(1, { ...markers[1], J: markers[0].J }), 'J'), /marker order/)
})

const emitter = 'cfunc_CreateAttachedEmitterL'
const projectile = 'cfunc_UnitWeaponCreateProjectileL'
function measure(row) {
  const arm = row.run[0]
  assert.ok(arms.includes(arm) && row.run[1] === 'M')
  const natural = selectors.filter(r => r.arms.includes(arm) && r.api === row.api && r.selector === row.selector)
  if (row.chronology === 'absent') {
    assert.equal(natural.length, 0, 'natural request present')
    assert.deepEqual(Object.values(row), ['BM', projectile, 'Turret_Muzzle04', '0', ...Array(11).fill('-'), 'absent'])
    return
  }
  assert.equal(natural.length, 1, 'missing request')
  const [r] = natural
  assert.deepEqual([r.blueprint, r.model, r.arg, r.rule, r.kind],
    ['uaa0203', 'uaa0203_lod0.scm', '2', 'extended', 'string'])
  assert.deepEqual([row.slot, row.status], [r.slot, r.status], 'resolution')
  assert.equal(+r.occurrences, 2)
  assert.equal(digest([[r.first], [r.last]]), r.positions_sha256)
  assert.ok([1, 2].includes(+row.occurrence))
  assert.equal(row.original, row.occurrence === '1' ? r.first : r.last, 'projection')
  const i = markers.findIndex(m => +m[arm] > +row.raw)
  assert.ok(i > 0 && +markers[i - 1][arm] < +row.raw, 'strictly bracketed')
  assert.equal(i, +row.preceding)
  assert.equal(+row.raw, +row.original + i, 'ordinal')
  const fromOriginal = markers.findIndex((m, j) => +m[arm] - (j + 1) >= +row.original)
  assert.equal(fromOriginal, i, 'upper marker from T130')
  const [a, z] = markers.slice(i - 1, i + 1)
  assert.deepEqual([a[arm], z[arm], a.phase, z.phase], [row.before, row.after, row.phase_before, row.phase_after])
  assert.deepEqual([a.phase, z.phase], ['A', 'Z'])
  const { lower, upper, relation } = interval({ tick: +a.tick }, { tick: +z.tick })
  assert.deepEqual(numbers(row, 'lower upper'), [lower, upper], 'measured interval')
  assert.equal(lower, upper)
  assert.equal(relation === 'by check' ? 'by-check' : relation === 'later' ? 'after-check' : 'open', row.chronology)
}

test('62 natural requests fall strictly inside same-tick brackets and one method is absent', () => {
  const missing = requests.filter(r => r.chronology === 'absent')
  assert.equal(missing.length, 1)
  for (const r of requests) measure(r)
  for (const arm of arms) {
    const actual = requests.filter(r => r.run[0] === arm && r.chronology !== 'absent')
    const expected = []
    for (const occurrence of [1, 2]) {
      for (const muzzle of [1, 2, 3, 4]) {
        const beat = 14396 + muzzle + 7 * (occurrence - 1)
        const name = 'Turret_Muzzle0' + muzzle
        const failure = arm === 'B' && muzzle === 4
        for (const api of failure ? [emitter] : [emitter, projectile]) {
          expected.push([name, occurrence, api, beat, failure ? 'error' : 'hit', failure ? '-' : String(6 + muzzle)])
        }
      }
    }
    assert.deepEqual(actual.map(r => [r.selector, +r.occurrence, r.api, +r.lower, r.status, r.slot]), expected)
    for (let i = 1; i < actual.length; i++) assert.ok(+actual[i].raw > +actual[i - 1].raw)
  }
  assert.equal(requests.length, 63)
  const fourth = requests.filter(r => r.selector === 'Turret_Muzzle04' && r.occurrence !== '0')
  assert.equal(fourth.filter(r => r.chronology === 'by-check').length, 7)
  assert.equal(fourth.filter(r => r.chronology === 'after-check').length, 7)
  assert.throws(() => measure({ ...missing[0], run: 'JM' }), /natural request present/)
  const first = fourth[0]
  assert.throws(() => measure({ ...first, status: 'error' }), /resolution/)
  assert.throws(() => measure({ ...first, raw: first.after }), /strictly bracketed/)
  assert.throws(() => measure({ ...first, original: first.raw }), /projection/)
  assert.throws(() => measure({ ...first, upper: '14401' }), /measured interval/)
})

test('three sampled population histories distinguish fewer cases than the full states', () => {
  assert.equal(counts.length, 7 * arms.length)
  const groups = new Map()
  const populations = {}
  for (const arm of arms) {
    const subset = clocks.filter(r => r.run[0] === arm)
    const key = subset[0].population_sha256
    assert.ok(subset.every(r => r.population_sha256 === key))
    groups.set(key, (groups.get(key) ?? '') + arm)
    const rows = counts.filter(r => r.arm === arm)
    assert.deepEqual(rows.map(r => numbers(r, 'index beat tick')),
      series(7, i => [14390 + i * 10, 14391 + i * 10, 14391 + i * 10]))
    populations[arm] = rows.map(r => numbers(r, 'units entities'))
  }
  assert.deepEqual([...groups.values()], ['JH', 'B', 'R'])
  assert.equal(new Set(runs.map(r => r.states_sha256)).size, 4)
  assert.deepEqual(populations.J, populations.H)
  const difference = arm => populations[arm].map((r, i) => r.map((n, j) => n - populations.J[i][j]))
  assert.deepEqual(difference('B'), [[0, 0], [0, -1], [-1, 2], [0, 3], [0, 3], [0, 1], [0, 0]])
  assert.deepEqual(difference('R'), [[0, 0], [0, 0], [0, -1], [0, -1], [0, -2], [0, 1], [0, 1]])
})
