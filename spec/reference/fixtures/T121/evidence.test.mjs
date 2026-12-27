
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const table = name => records(readFileSync(new URL(name + '.tsv', import.meta.url), 'utf8'), name)
const values = (r, keys) => keys.split(' ').map(k => r[k])
const check = (r, keys, expected) => assert.deepEqual(values(r, keys), expected.map(String), keys)
const one = (rows, pick) => {
  const found = rows.filter(pick)
  assert.equal(found.length, 1)
  return found[0]
}
const fields = ['final2', 'final4', 'final3', 'final1']
const plan = table('plan'), controls = table('controls'), sources = table('sources')
const readers = table('readers'), observations = table('observations'), queries = table('queries')
const sameOrder = (rows, r) => rows.filter(x => x.order === r.order)
const forField = (rows, field) => rows.filter(x => x.test === field)
const entry = 'unit api arg rule kind selector'

test('the twelve failed effect calls lead to ten distinct model and name pairs', () => {
  const a29 = table('../T110/a29-errors').filter(r => r.edition === 'sim-34')
  const actors = table('../T113/selector-errors').filter(r => r.trial.endsWith('-34') && r.context === 'autonomous')
  const runs = table('../T113/runs'), faults = table('../T113/writer-faults')
  const reads = table('../T113/model-reads')
  assert.deepEqual([a29.length, actors.length, sources.length, plan.length], [4, 8, 12, 10])
  assert.equal(new Set(plan.map(p => p.model + ' ' + p.selector)).size, 10)
  for (const [i, r] of [...a29, ...actors].entries()) {
    const s = sources[i], p = plan[+s.probe - 1]
    check(p, entry, values(r, entry))
    if (r.edition) {
      check(s, 'source trial seed query context warning writer_line after_sample',
        ['T110', 'A29', 4165, r.query, r.caller, r.warning, '-', '-'])
      check(p, 'registration test seq', [r.registration, r.field, r.seq])
      check(r, 'status index reads', ['error', '-', r.unit === 'ura0104' ? 12 : 1])
    } else {
      const run = one(runs, x => x.trial === r.trial)
      const fault = one(faults, x => x.trial === r.trial && x.selector === r.selector)
      const model = one(reads, x => x.trial === r.trial && x.unit === r.unit)
      check(model, 'model origin clean sampled observer', [p.model, 'sim-34', 1, 1, 1])
      check(r, 'model result', [p.model.split('/').at(-1), 'error'])
      check(s, 'source trial seed query context warning writer_line after_sample',
        ['T113', r.trial, run.seed, r.ordinal, r.context, '-', fault.line, fault.afterSample])
    }
  }
  const units = table('../T06/actors'), registry = table('../T02/registry'), limits = table('../../model-limits')
  for (const [i, p] of plan.entries()) {
    const actor = one(units, a => a.test === p.test && a.seq === p.seq)
    const model = one(limits, m => m.vpath === p.model)
    check(actor, 'unit model', [p.unit, p.model])
    check(registry[+p.registration], 'ordinal class identifier', [p.registration, 'unit', p.unit])
    check(p, 'order bound calls sim34 reference',
      [i + 1, model.bone_count, sources.filter(s => s.probe === p.order).length, 'miss', 'hit'])
  }
})

test('the provider arm keeps the original recordings and checks every target and control read', () => {
  const history = table('../T114/inputs'), inputs = table('inputs'), reads = table('models')
  assert.deepEqual(inputs.map(x => x.test), fields)
  assert.equal(new Set(inputs.map(x => x.probe_script_sha256)).size, 4)
  for (const x of inputs) {
    const original = one(history, r => r.test === x.test)
    check(x, 'recording_sha256 bytes command_bytes commands_sha256 advances original_script_sha256',
      values(original, 'recording_sha256 recording_bytes command_bytes commands_sha256 advances script_sha256'))
    assert.match(x.probe_script_sha256, /^[0-9a-f]{64}$/)
    assert(![x.original_script_sha256, original.probe_script_sha256].includes(x.probe_script_sha256))
  }
  const expected = []
  for (const r of readers) {
    const targets = new Set(forField(plan, r.test).map(p => p.unit))
    const names = new Set([...targets, ...forField(controls, r.test).map(c => c.unit)])
    for (const unit of names) expected.push([r.order, unit, targets.has(unit) ? 'sim-34' : 'units.nx2', '1', '1'])
  }
  assert.equal(expected.length, 36)
  assert.deepEqual(reads.map(r => values(r, 'order unit origin stats reads')), expected)
})

test('sixteen complete histories retain all mismatch exits and count later views separately', () => {
  const scheduled = table('passes').filter(p => p.provider === 'sim-34')
  const profiles = [...table('../T80/streams'), ...table('../T85/ordinary-streams')]
  const history = table('../T114/readers'), packets = table('../T114/packets')
  assert.equal(scheduled.length, 16)
  assert.equal(readers.length, 16)
  assert.equal(readers.filter(r => r.exit === '1').length, 8)
  assert.equal(readers.filter(r => r.equal_F === 'false').length, 2)
  for (const [i, r] of readers.entries()) {
    const p = scheduled[i]
    const streams = one(profiles, x => x.profile === p.profile)
    const control = one(history, x => x.test === p.test && x.provider === 'sim-34' && x.role === 'ordinary' && x.trial === '1')
    const first = one(readers, x => x.test === p.test && x.role === 'first')
    const counts = one(packets, x => x.series === 'T114' && x.order === control.order)
    const copy = 'order test role profile exit mismatches reports warnings'
    check(r, copy, values(p, copy))
    check(r, 'startup tracebacks ended crash spawns', [1, 1, false, false, control.spawns])
    const initial = 'states_sha256 checks_sha256 registry_sha256'
    check(r, initial, values(streams, initial))
    check(p, 'views entries live later', [streams.views, streams.entries, 61, +streams.states - 61])
    check(r, 'events events_sha256', [first.events, first.events_sha256])
    assert.match(r.events_sha256, /^[0-9a-f]{64}$/)
    const extra = ({4: 1, 12: 2})[r.order] ?? 0
    const start = +p.views, end = start + extra, excess = extra * +counts.terminal_entries
    check(r, 'views entries equal_F first_extra last_extra extra_entries',
      [end, +p.entries + excess, !extra, extra ? start : '-', extra ? end - 1 : '-', excess])
    for (const key of ['views_sha256', 'entries_sha256']) {
      assert.match(r[key], /^[0-9a-f]{64}$/)
      assert.equal(r[key] === streams[key], !extra)
    }
  }
})

test('each of the 24 comparisons includes any unmatched terminal packets', () => {
  const expected = []
  for (const b of readers) for (const a of forField(readers, b.test)) {
    if (+a.order >= +b.order) continue
    const exact = ['states', 'checks', 'registry', 'views', 'entries'].every(k => a[k + '_sha256'] === b[k + '_sha256'])
    const [short, long] = +a.views < +b.views ? [a, b] : [b, a]
    expected.push([a.test, a.order, b.order, exact, exact ? '-' : long.order, exact ? '-' : short.views,
      exact ? '-' : +long.views - 1, +long.entries - +short.entries].map(String))
  }
  assert.equal(expected.length, 24)
  assert.equal(expected.filter(r => r[3] === 'false').length, 6)
  assert.deepEqual(table('within').map(r => values(r, 'test first second exact longer first_unmatched last_unmatched unmatched_entries')), expected)
})

test('the ten probe misses account for every added native row', () => {
  const history = table('../T114/statuses').filter(r => r.provider === 'sim-34')
  assert.deepEqual(queries.map(r => r.order), readers.filter(r => ['baseline', 'probe'].includes(r.role)).map(r => r.order))
  const probes = observations.filter(r => r.probe !== '-')
  assert.deepEqual(probes.map(r => r.probe), plan.map(r => r.order))
  for (const q of queries) {
    const baseline = one(queries, x => x.test === q.test && x.role === 'baseline')
    const calls = sameOrder(observations, q)
    const pass = one(readers, r => r.order === q.order)
    check(q, 'test role', [pass.test, pass.role])
    const added = q.role === 'probe' ? forField(plan, q.test) : []
    check(q, 'probes calls non_probe miss non_probe_sha256',
      [added.length, +baseline.calls + added.length, baseline.calls, +baseline.miss + added.length, baseline.non_probe_sha256])
    const other = 'hit special count callback present absent invalid error'
    check(q, other, values(baseline, other))
    assert.equal(+q.calls, values(q, 'miss ' + other).reduce((a, b) => a + Number(b), 0))
    assert.match(q.non_probe_sha256, /^[0-9a-f]{64}$/)
    assert.match(q.native_sha256, /^[0-9a-f]{64}$/)
    if (added.length) assert.notEqual(q.native_sha256, baseline.native_sha256)
    if (['final3', 'final1'].includes(q.test)) {
      const previous = one(history, h => h.test === q.test)
      check(q, 'non_probe non_probe_sha256', [previous.non_probe_rows, previous.non_probe_sha256])
    }
    let last = 0
    for (const row of calls) {
      assert(+row.ordinal > last && +row.ordinal <= +q.calls)
      last = +row.ordinal
    }
    const additions = calls.filter(r => r.probe !== '-')
    assert.deepEqual(additions.map(r => r.probe), added.map(p => p.order))
    for (const [i, p] of added.entries()) {
      const r = additions[i]
      check(r, 'seq unit model api arg rule kind selector index status script_event',
        [p.seq, p.unit, p.model.split('/').at(-1), p.probe_api, p.probe_arg, p.probe_rule,
          p.probe_kind, p.selector, '-', p.sim34, false])
    }
  }
})

test('every natural control keeps its multiplicity and position after removing only the probes', () => {
  assert.equal(observations.length, 36)
  for (const field of fields) {
    const [base, probe] = forField(queries, field)
    const before = sameOrder(observations, base)
    const after = sameOrder(observations, probe)
    const natural = after.filter(x => x.probe === '-').map(x => {
      const prior = after.filter(p => p.probe !== '-' && +p.ordinal < +x.ordinal)
      return {...x, order: base.order, ordinal: String(+x.ordinal - prior.length)}
    })
    assert.deepEqual(natural, before)
    let total = 0
    for (const c of forField(controls, field)) {
      const rows = before.filter(x => x.unit === c.unit && x.selector === c.selector)
      const n = c.count === 'baseline' ? (c.selector === 'Exhaust_01' ? 3 : 1) : +c.count
      assert.equal(rows.length, n)
      total += n
      for (const row of rows) {
        check(row, 'seq model probe script_event', [c.seq, c.model.split('/').at(-1), '-', '-'])
        const keys = entry + ' index status'
        check(row, keys, values(c, keys))
      }
    }
    assert.equal(before.length, total)
  }
})

test('the recorded rejections include all eighteen alterations in every field', () => {
  const kinds = ['model', 'blueprint', 'method', 'argument', 'rule', 'kind', 'case', 'boolean', 'bound',
    'negative-index', 'drop-probe', 'extra-call', 'drop-control', 'packet-total', 'lane-count',
    'terminal-entry', 'registry-order', 'missing-state']
  assert.deepEqual(table('mutations'), fields.flatMap(field => kinds.map(k => ({case: field + '-' + k, outcome: 'rejected'}))))
})
