import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { records } from '../../audit.mjs'

const sha = text => createHash('sha256').update(text).digest('hex')
const native = rows => sha(rows.join('\r\n') + '\r\n')
const operations = rows => sha([...rows].sort().join('\n') + '\n')
function table(name, pin) {
  const text = readFileSync(new URL(name + '.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  if (pin) assert.equal(sha(text), pin, name)
  return records(text, name)
}

const pairs = table('pairs', 'a43755a6539ab27a5d07ec33e0d84c4a82530a4b55c7f82dbe4193a1fb7dfc44')
const reserve = table('reserve', '51cccef6e1b63e4b3de9dfa8d717d4aa986c8accedb0f60856cc2209ea4fd90b')
const pilot = table('pilot', '3fe5112c3c8f38954b563c71d61f3dc3dab866cf679cbfbf8e8a251670803c18')
const changes = table('changes', 'a6c6b08d72d38a60fdc57424d80a55fb843721efd6a2fa038a5538148d55aa30')
const starts = table('../T02/starts', 'cc17c091b058472fe2d72953850fbccc1af5f0acde810d3a8957539ab126cc7b')
const states = table('../T02/states', '0a87fca7971f4da8f54faf16d0a18dcd9b2e337cf305ef93d9588c02b4a58c37')
const registry = table('../T02/registry')
const access = table('../T02/access')
const links = table('../T08/children')
const only = table('../T29/only')
const except = table('../T29/except')
const nine = table('../T25/sim-9').filter(r => r.fixture === 'T02')
const survey = table('../T25/sim-28').filter(r => r.fixture === 'T02')
const files = table('../T25/compare-14-28', '50696ca2943c8393588b6830b3229826b0dc4fac939f4ac42ba5142ffcbb4e9b')
const field = (rows, id) => rows.filter(r => r.scenario === id)
const order = native(registry.map(({ ordinal, identifier }, i) => {
  assert.equal(ordinal, String(i))
  return ordinal + ' ' + identifier
}))
const pilots = starts.filter((s, i) => starts.findIndex(t => t.startup === s.startup) === i).map(s => s.scenario)
const tails = { SCMP_016: 12, SCMP_018: 12, SCMP_020: 3, SCMP_029: 3, SCMP_035: 3 }
const threatOnly = { X1MP_003: 'M', X1MP_005: 'M', X1MP_012: 'R', X1MP_017: 'M' }
const repeats = new Set([...Object.keys(tails), 'SCMP_038', ...Object.keys(threatOnly)])

function compareStates(start, delta, readers) {
  const id = start.scenario
  const R = field(states, id).map((r, beat) => {
    assert.equal(r.beat, String(beat), id)
    return r.state_digest
  })
  assert.equal(R.length, 76)
  const M = R.slice()
  let last = -1
  for (const r of delta) {
    const i = +r.beat
    assert.equal(r.scenario, id)
    assert.match(r.beat, /^(0|[1-9]\d*)$/)
    assert.ok(i > last && i <= R.length, id + ' beat ' + i)
    last = i
    assert.match(r.candidate, /^[0-9a-f]{16}$/)
    if (i < 76) {
      if (!pilots.includes(id)) assert.equal(r.reference, R[i], id)
      assert.notEqual(r.candidate, R[i], id)
    } else {
      const reference = pilots.includes(id) ? r.candidate : r.reference
      assert.match(reference, /^[0-9a-f]{16}$/)
      R.push(reference)
    }
    M[i] = r.candidate
  }
  assert.equal(String(R.length), start.replay_packets, id)
  assert.equal(M.length, R.length)
  const changed = R.flatMap((v, i) => v === M[i] ? [] : [i])
  const live = changed.filter(i => i < 76)
  const later = changed.filter(i => i >= 76)
  assert.deepEqual(later, Array.from({ length: tails[id] ?? 0 }, (_, i) => 76 + i), id)
  assert.equal(live.includes(75), id in tails, id)
  if (id in tails) assert.equal(later.length, R.length - 76)
  const stream = values => native(values.map((v, i) => i + ' ' + v))
  const hashes = { R: stream(R), M: stream(M) }
  const checks = native(['0 ' + start.startup, '50 ' + start.beat50])
  for (const r of readers) {
    assert.deepEqual([r.scenario, r.recording, r.rows, r.states_sha256, r.checks_sha256, r.registry_sha256],
      [id, start.replay_sha256, start.replay_packets, hashes[r.arm], checks, order], id + ' ' + r.arm)
  }
  const first = live.length ? String(live[0]) : '-'
  const trial = 'm-' + id.toLowerCase()
  const old = survey.find(r => r.trial === trial)
  assert.deepEqual([old.scenario, old.replay_sha256, old.live_beats, old.reader_beats, old.live_checks, old.reader_checks],
    [id.toLowerCase(), start.replay_sha256, '76', start.replay_packets, '2', '2'], id)
  assert.deepEqual([old.first_state, +old.different_states, old.observed_state, old.first_check, old.observed_check],
    [first, live.length, M[live[0]] ?? '-', '-', '-'], id)
  assert.deepEqual([old.map_read, old.registry, old.live_end, old.reader_end, old.exit, old.native_mismatches,
    old.different_checks, old.missing_states, old.missing_checks], ['true', 'true', '-', '-', '0', '0', '0', '0', '0'], id)
  const prior = files.filter(r => r.case === trial)
  assert.deepEqual(prior.map(r => [r.lane, r.common, r.new_sha256]),
    [['state', start.replay_packets, hashes.M], ['digests', '2', checks]], id)
  for (const row of prior) {
    assert.deepEqual([row.recording, row.before_registry, row.after_registry, row.old_sha256, row.different,
      row.first, row.lost, row.added], [start.replay_sha256, order, order, row.new_sha256, '0', '-', '0', '0'], id)
  }
  return { first, live: live.length, post: R.length - 76, unequal: later.length }
}

function compareModels(start, paths, { first, live }) {
  const id = start.scenario
  const inputs = links.filter(r => paths.has(r.model))
  const parents = new Set(inputs.map(r => r.model))
  const children = new Set(inputs.map(r => r.spawned_blueprint.replace(/_prop\.bp$/, '_lod0.scm')).filter(p => paths.has(p)))
  const count = parents.size + children.size
  assert.equal(new Set([...parents, ...children]).size, count)
  if (live) assert.ok(parents.size > 0, id)
  const match = ['-', '0']
  const difference = [first, String(live)]
  for (const [rows, arm, original, full] of [[only, 'only', difference, match], [except, 'except', match, difference]]) {
    const [r] = field(rows, id)
    assert.deepEqual([r.arm, r.replay_sha256, +r.parents, +r.children, +r.override_reads],
      [arm, start.replay_sha256, parents.size, children.size, count], id)
    assert.deepEqual([r.exit, r.mismatches, r.first_check, r.check_vs_full], ['0', '0', '-', '-'], id)
    assert.deepEqual([r.first_state, r.different_states], original, id)
    assert.deepEqual([r.first_view, r.different_views], original, id)
    assert.deepEqual([r.first_vs_full, r.different_vs_full], full, id)
    assert.equal(r.first_lanes, original[0] === '-' ? '-' : 'e2', id)
  }
  return { parents: parents.size, children: children.size }
}

function compareReads(start, readers, result) {
  const id = start.scenario
  const belongs = list => list === '*' || list.split(',').includes(id)
  const data = access.filter(r => belongs(r.data_on))
  assert.equal(access.filter(r => belongs(r.seen_on)).length, +start.provider_paths)
  assert.equal(data.length, +start.data_paths)
  const map = '/maps/' + id.toLowerCase() + '/' + id.toLowerCase()
  const positive = r => r.operations.split(',').filter(op => op !== 'stat').map(op => op + ' ' + r.vpath)
  assert.deepEqual(data.filter(r => r.provider === 'folder').flatMap(positive),
    ['open ' + map + '.scmap', 'map ' + map + '_save.lua', 'map ' + map + '_script.lua'], id)
  const provider = data.filter(r => r.provider !== 'folder')
  const unique = new Set(provider.flatMap(positive))
  const grid = ['SCMP_013', 'SCMP_018', 'SCMP_036'].includes(id)
  for (const r of readers) {
    const original = r.arm === 'R'
    const extra = ['map /props/defaultwreckage/defaultwreckage_prop.bp']
    if (id === 'SCMP_038') {
      const palms = ['01_s3', '01_s4', '02_s1', '02_s2', '02_s3', '02_s4', '02_s5']
      if (!original) palms.push('01_s1', '01_s2', '01_s5')
      for (const palm of palms) extra.push('read /env/tropical/props/trees/palm' + palm + '_lod0.scm')
    }
    assert.ok(extra.every(op => unique.has(op)), id)
    const ops = [...unique, ...extra]
    assert.equal(r.residual_sha256, operations(ops), id)
    assert.deepEqual([+r.original_ops, +r.independent_ops], original ? [ops.length + 5, 0] : [0, ops.length], id)
    assert.deepEqual([r.packages, r.queries, r.empty, r.listed],
      ['7', '20', original ? '9' : '10', original ? '4791' : '4786'], id)
    assert.ok(+r.stat > +start.provider_paths && +r.faf_ops > 0)
    assert.deepEqual([+r.warnings, r.traces, r.errors, r.mismatches],
      [+start.notices + 3, grid ? '3' : '1', '0', '0'], id)
    assert.match(r.faf_sha256, /^[0-9a-f]{64}$/)
    if (pilots.includes(id)) continue
    assert.equal(r.unique_operations, operations(unique), id)
    assert.match(r.trace_sha256, /^[0-9a-f]{64}$/)
    assert.match(r.faf_without_threat, /^[0-9a-f]{64}$/)
    const mapped = id !== 'SCMP_011' && (!(id in threatOnly) || threatOnly[id] === r.arm)
    assert.deepEqual([r.threat, r.old_threat], mapped ? ['1', '1'] : ['0', '0'], id)
    assert.equal(r.faf_without_threat, r.old_faf_without_threat, id)
    assert.equal(r.faf_sha256 !== r.faf_without_threat, mapped, id)
  }
  const [R, M, ...again] = readers
  if (pilots.includes(id)) {
    assert.equal(R.faf_ops, M.faf_ops, id)
  } else {
    assert.equal(R.faf_without_threat, M.faf_without_threat, id)
    assert.equal(+R.faf_ops - +M.faf_ops, +R.threat - +M.threat, id)
  }
  assert.equal(R.faf_sha256 !== M.faf_sha256, id in threatOnly, id)
  const stable = ({ trial, stat, trace_sha256, ...rest }) => rest
  for (const r of again) assert.deepEqual(stable(r), stable(r.arm === 'R' ? R : M), id)
  return compareModels(start, new Set(provider.map(r => r.vpath)), result)
}

function verify(start, delta, readers) {
  const id = start.scenario
  const plan = ['pair R', 'pair M']
  if (repeats.has(id) || id === 'SCMP_001') plan.push('repeat R', 'repeat M')
  assert.deepEqual(readers.map(r => r.trial + ' ' + r.arm), plan, id)
  const result = compareStates(start, delta, readers)
  return { ...result, ...compareReads(start, readers, result) }
}

test('49 additional pairs and 10 repeats complete the 54 capped T02 comparisons', () => {
  assert.deepEqual(pilots, ['SCMP_001', 'SCMP_006', 'SCMP_010', 'SCMP_030', 'SCMP_033'])
  assert.deepEqual([starts.length, states.length, registry.length, only.length, except.length, survey.length],
    [54, 4104, 5334, 54, 54, 54])
  assert.deepEqual(nine, survey)
  assert.deepEqual([pairs.length, reserve.length, new Set(pairs.map(r => r.trace_sha256)).size], [118, 716, 118])
  const rest = starts.map(s => s.scenario).filter(id => !pilots.includes(id))
  for (const rows of [pairs, reserve]) assert.deepEqual([...new Set(rows.map(r => r.scenario))], rest)
  const results = starts.map(start => {
    const id = start.scenario
    assert.deepEqual([start.server_packets, start.all_states_through_75, start.registry_equal, start.game_ended],
      ['76', 'true', 'true', 'false'], id)
    const sample = pilots.includes(id)
    const delta = field(sample ? changes : reserve, id)
    const readers = field(sample ? pilot : pairs, id).filter(r => r.trial !== 'overlay')
    return { sample, ...verify(start, delta, readers) }
  })
  const total = (rows, key) => rows.reduce((n, r) => n + r[key], 0)
  const summary = rows => [rows.length * 76, rows.filter(r => r.live).length, total(rows, 'live'),
    total(rows, 'post'), total(rows, 'unequal')]
  assert.deepEqual(summary(results.filter(r => !r.sample)), [3724, 30, 444, 272, 33])
  assert.deepEqual(summary(results), [4104, 35, 486, 298, 33])
  assert.deepEqual([total(results, 'parents'), total(results, 'children'), results.filter(r => r.parents).length],
    [267, 380, 42])
})

test('equal report counts cannot hide a missing repeat, changed state, read or shutdown sample', () => {
  for (const id of ['SCMP_018', 'SCMP_038', 'X1MP_012']) {
    const [start] = field(starts, id)
    const rows = field(pairs, id)
    const delta = field(reserve, id)
    const reject = (d, r) => assert.throws(() => verify(start, d, r), assert.AssertionError)
    const change = (list, i, patch) => list.with(i, { ...list[i], ...patch })
    reject(delta, rows.slice(0, -2))
    reject(delta.slice(0, -1), rows)
    reject(change(delta, 1, { beat: delta[0].beat }), rows)
    reject(change(delta, 1, { candidate: '0'.repeat(16) }), rows)
    reject(change(delta, 0, { reference: '0'.repeat(16) }), rows)
    for (const key of ['recording', 'states_sha256', 'checks_sha256', 'registry_sha256', 'residual_sha256',
      'unique_operations', 'old_faf_without_threat', 'faf_sha256']) {
      reject(delta, change(rows, 0, { [key]: '0'.repeat(64) }))
    }
    for (const key of ['warnings', 'traces', 'independent_ops', 'faf_ops', 'mismatches']) {
      reject(delta, change(rows, 1, { [key]: String(+rows[1][key] + 1) }))
    }
    if (id === 'X1MP_012') reject(delta, change(rows, 0, { old_threat: '0' }))
    if (id === 'SCMP_038') reject(delta, change(rows, 1, { residual_sha256: rows[0].residual_sha256 }))
    if (id === 'SCMP_018') {
      reject(change(delta, delta.length - 1, { candidate: delta.at(-1).reference }), rows)
      reject(change(delta, delta.length - 1, { reference: '0'.repeat(16) }), rows)
    }
  }
})
