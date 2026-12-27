import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
const table = name => records(read(name + '.tsv'), name)
const earlier = name => table('../T85/ordinary-' + name)
const sha = data => hash('sha256', data)
const digest = (rows, eol = '\r\n') => sha(rows.map(s => s + eol).join(''))
const values = (r, fields) => fields.split(' ').map(k => r[k])
const check = (r, fields, expected) =>
  assert.deepEqual(values(r, fields), expected.map(String), (r.order ?? r.test) + ' ' + fields)
const sum = (rows, key) => rows.reduce((total, r) => total + Number(r[key]), 0)
const one = (rows, where) => {
  const found = rows.filter(where)
  assert.equal(found.length, 1)
  return found[0]
}
const cases = ['final1', 'final2', 'final3', 'final4']
const readers = table('readers'), reports = table('reports'), packets = table('packets')
const ordinary = readers.filter(r => r.role === 'ordinary')
const inputs = table('inputs'), lookup = table('../T85/lookup-reports')
const history = earlier('readers'), streams = [...table('../T80/streams'), ...earlier('streams')]
const profile = (field, series = '81') => {
  const run = one(history, r => r.wave === field && r.series === series)
  return one(streams, r => r.profile === run.profile)
}
const plan = table('../T104/plan'), controls = table('../T104/controls')
const observations = table('observations'), statuses = table('statuses')
const operations = table('operations'), metadata = table('metadata'), models = table('models')
const sameRun = (rows, run) => rows.filter(r => r.order === run.order)

test('the four command streams reconstruct from source, advances and stored checks', () => {
  const runs = table('../T06/runs')
  const script = one(earlier('inputs'), r => r.item === 'script')
  assert.deepEqual(inputs.map(r => r.test), cases)
  for (const r of inputs) {
    const recording = one(runs, x => x.test === r.test)
    const saved = lookup.filter(x => x.test === r.test)
    const advances = +recording.reader_beats - 3
    check(r, 'recording_sha256 header_bytes advances reports seed armies source player_orders script_sha256',
      [recording.replay_sha256, 1634, advances, saved.length, 9821, 1, 0, 0, script.sha256])
    const parts = [Buffer.from([1, 4, 0, +r.source])]
    const advance = Buffer.from([0, 7, 0, 1, 0, 0, 0])
    for (let count = 0; count <= advances; count++) {
      for (const report of saved.filter(x => +x.prior_advances === count)) {
        const beat = Buffer.alloc(4)
        beat.writeUInt32LE(+report.beat)
        parts.push(Buffer.from([3, 23, 0]), Buffer.from(report.digest, 'hex'), beat)
      }
      if (count < advances) parts.push(advance)
    }
    const bytes = Buffer.concat(parts)
    check(r, 'command_bytes recording_bytes commands_sha256',
      [bytes.length, +r.header_bytes + bytes.length, sha(bytes)])
    assert.equal(r.probe_script_sha256 !== '-', plan.some(p => p.test === r.test))
  }
})

test('all 24 roles use the planned readers and reproduce complete F states and checks', () => {
  const tools = table('../T85/lookup-tools'), notices = table('../T85/lookup-notices')
  const editions = ['paint/d11', 'forms/sim-34'].map(p => JSON.parse(read('../../../' + p + '/edition.json')))
  const states = [...table('../T80/states'), ...earlier('states')].reduce((beats, row) => {
    beats[row.beat] = {...beats[row.beat], ...row}
    return beats
  }, [])
  const registry = table('../T02/registry').map((r, i) => {
    assert.equal(r.ordinal, String(i))
    return i + ' ' + r.identifier
  })
  assert.equal(registry.length, 5334)
  const schedule = ['final2', 'final4', 'final3', 'final1'].flatMap(field =>
    [33, 34, 34, 33].map((edition, i) => [field, 'sim-' + edition, 'ordinary', i < 2 ? 1 : 2]))
  for (const field of ['final3', 'final1']) for (const edition of editions) {
    for (const role of ['probe-control', 'observed']) schedule.push([field, edition.name, role, 1])
  }
  assert.equal(readers.length, schedule.length)
  assert.equal(reports.length, 2 * readers.length)
  for (const [i, r] of readers.entries()) {
    check(r, 'order test provider role trial', [i + 1, ...schedule[i]])
    const f = profile(r.test), ref = profile(r.test, '01')
    const tool = one(tools, t => t.role === (r.role === 'observed' ? 'observed' : 'ordinary'))
    const edition = one(editions, e => e.name === r.provider)
    const prior = one(history, x => x.wave === r.test && x.series === '81')
    check(r, 'reader_sha256 manifest_sha256 states checks registry spawns',
      [tool.binary_sha256, edition.manifest_sha256, f.states, 2, registry.length, prior.spawns])
    const stateRows = states.slice(0, +f.states).map((row, beat) => beat + ' ' + row[f.profile])
    check(r, 'states_sha256 registry_sha256', [digest(stateRows), digest(registry)])
    check(r, 'states_sha256 checks_sha256 registry_sha256', values(f, 'states_sha256 checks_sha256 registry_sha256'))
    const actual = sameRun(reports, r)
    assert.deepEqual(actual.map(x => x.beat), ['0', '50'])
    for (const x of actual) {
      const stored = lookup.filter(s => s.test === r.test && s.beat === x.beat)
      const computed = f['check' + x.beat], reference = ref['check' + x.beat]
      assert.equal(stored.length, +(r.test !== 'final3' || x.beat === '0'))
      check(x, 'test provider source prior_advances stored computed reference vs_report vs_reference',
        [r.test, r.provider, stored.length ? 0 : '-', stored.length ? (+x.beat ? 64 : 0) : '-',
          stored[0]?.digest ?? '-', computed, reference,
          !stored.length ? 'absent' : computed === stored[0].digest ? 'equal' : 'different',
          computed === reference ? 'equal' : 'different'])
    }
    assert.equal(r.checks_sha256, digest(actual.map(x => x.beat + ' ' + x.computed)))
    const misses = actual.filter(x => x.vs_report === 'different').length
    const role = {ordinary: 'ordinary' + r.trial, 'probe-control': 'plain', observed: 'observed'}[r.role]
    const warnings = one(notices, x => x.test === r.test && x.role === role).order.split(',')
    check(r, 'exit ended crash mismatches warnings startup tracebacks errors notices_sha256 after_startup_sha256',
      [misses, false, false, misses, warnings.length, 1, 1, 0, digest(warnings, '\n'), digest(warnings.slice(1), '\n')])
    if (r.role !== 'ordinary') check(r, 'profile views entries views_sha256 entries_sha256', [f.profile, '-', '-', '-', '-'])
  }
})


test('T110 stays separate and every extra view fails full equality', () => {
  assert.deepEqual(packets.slice(0, 2).map(r => values(r, 'series order test provider views entries')), [
    ['T110', '7', 'final2', 'sim-34', '74', '18866'], ['T110', '8', 'final2', 'sim-34', '76', '19418']
  ])
  const current = packets.slice(2)
  assert.equal(current.length, ordinary.length)
  for (const [i, p] of current.entries()) {
    const r = ordinary[i], f = profile(r.test)
    check(p, 'series order test provider views entries', ['T114', ...values(r, 'order test provider views entries')])
    assert.equal(r.profile, p.exact_F === 'true' ? f.profile : '-')
    for (const k of ['views_sha256', 'entries_sha256']) assert.equal(r[k] === f[k], p.exact_F === 'true')
  }
  for (const p of packets) {
    const f = profile(p.test), extra = +p.views - +f.views
    assert(extra >= 0)
    check(p, 'live_views live_entries shutdown_views shutdown_entries terminal_beat',
      [61, f.live_entries, +f.views - 61, +f.entries - +f.live_entries, +f.views - 1])
    const entries = extra * +p.terminal_entries
    check(p, 'exact_F extra_views extra_entries first_extra last_extra entries',
      [extra === 0, extra, entries, extra ? f.views : '-', extra ? +p.views - 1 : '-', +f.entries + entries])
    const terminal = current.find(x => x.test === p.test)
    const fields = 'terminal_entries terminal_view_sha256 terminal_entries_sha256'
    check(p, fields, values(terminal, fields))
  }
  assert.deepEqual(['views', 'live_entries', 'shutdown_entries', 'extra_views', 'extra_entries', 'entries']
    .map(k => sum(current, k)), [1164, 240368, 48500, 16, 4801, 293669])
  const pairs = Object.values(Object.groupBy(packets, p => [p.series, p.test, p.provider].join('/')))
  const repeats = table('repeats')
  assert.equal(repeats.length, pairs.length)
  for (const pair of pairs) {
    assert.equal(pair.length, 2)
    const [a, b] = pair
    const r = one(repeats, x => x.series === a.series && x.first === a.order)
    const exact = a.views === b.views, [short, long] = +a.views < +b.views ? [a, b] : [b, a]
    check(r, 'test provider second exact_full longer first_unmatched last_unmatched unmatched_entries',
      [a.test, a.provider, b.order, exact, exact ? '-' : long.order, exact ? '-' : short.views,
        exact ? '-' : +long.views - 1, +long.entries - +short.entries])
    if (a.series === 'T114') for (const k of ['views_sha256', 'entries_sha256']) {
      assert.equal(readers[a.order - 1][k] === readers[b.order - 1][k], exact)
    }
  }
})

function beats(spec) {
  if (spec === '-') return []
  return spec.split(',').flatMap(span => {
    const [from, to = from] = span.split('-').map(Number)
    return Array.from({length: to - from + 1}, (_, i) => from + i)
  })
}

test('comparison rows reproduce the R and F differences on each common interval', () => {
  const coverage = earlier('coverage'), keys = earlier('keys'), comparison = table('comparison')
  const complete = table('../T80/states'), f2 = earlier('states')
  const firstRows = {final1: [283, 94], final2: [286, 160], final3: [336, 180]}
  const streams = ['states', 'checks', 'registry', 'views', 'entries']
  const intervals = ['live', 'later']
  let i = 0
  for (const r of ordinary) for (const k of streams) for (const interval of intervals) {
    const x = comparison[i++], f = profile(r.test), ref = profile(r.test, '01')
    const c = one(coverage, y => y.wave === r.test && y.interval === interval)
    const later = interval === 'later'
    const totals = {states: +c.last_state - c.first + 1, views: +c.last_view - c.first + 1,
      entries: +c.entries, checks: later ? 0 : 2, registry: later ? 0 : +r.registry}
    let wrong = [], row = '-', lane = '-', id = '-'
    if (k === 'states') {
      const data = f.profile === 'F2' ? f2 : complete
      wrong = data.flatMap((v, t) => t >= +c.first && t <= +c.last_state &&
        v[f.profile] !== complete[t][ref.profile] ? [t] : [])
      assert.deepEqual(wrong, beats(c.F_R_states))
    }
    if (k === 'views') wrong = beats(c.F_R_views)
    if (k === 'checks' && !later) wrong = sameRun(reports, r).filter(y => y.computed !== y.reference).map(y => +y.beat)
    if (k === 'entries') {
      const changed = keys.filter(y => y.wave === r.test).flatMap(key =>
        beats(later ? key.F_R_later : key.F_R).map(beat => ({beat, lane: key.lane, id: key.id_hex})))
      changed.sort((a, b) => a.beat - b.beat || a.lane.localeCompare(b.lane) || a.id.localeCompare(b.id))
      wrong = changed.map(y => y.beat)
      assert.equal(wrong.length, +c.unchanged_wrong + +c.lost + +c.third)
      if (changed.length) {
        lane = changed[0].lane
        id = changed[0].id
        row = firstRows[r.test][+later]
      }
    } else if (wrong.length) row = k === 'checks' ? 2 : wrong[0] - c.first + 1
    check(x, 'order test provider stream interval common equal restored lost unchanged_wrong third',
      [r.order, r.test, r.provider, k, interval, totals[k], totals[k] - wrong.length, 0, 0, wrong.length, 0])
    check(x, 'vs_R first_vs_R first_row_vs_R first_lane first_id vs_F first_vs_F first_row_vs_F',
      [wrong.length, wrong[0] ?? '-', row, lane, id, 0, '-', '-'])
  }
  assert.equal(comparison.length, i)
  for (const edition of ['sim-33', 'sim-34']) for (const trial of ['1', '2']) {
    const runs = ordinary.filter(r => r.provider === edition && r.trial === trial)
    const live = comparison.filter(x => x.stream === 'entries' && x.interval === 'live' && runs.some(r => r.order === x.order))
    assert.deepEqual(['common', 'equal', 'unchanged_wrong'].map(k => sum(live, k)), [60092, 58962, 1130])
  }
})


test('stat requests reconcile independently of positive package and actor reads', () => {
  const prior = earlier('operations'), names = earlier('metadata'), actors = table('../T06/actors')
  const constantStats = {final1: 9449, final2: 9405, final3: 9501, final4: 9416}
  assert.equal(operations.length, readers.length)
  assert.equal(models.length, 88)
  assert.equal(metadata.length, 48)
  for (const [i, r] of readers.entries()) {
    const op = operations[i], old = one(prior, p => p.wave === r.test)
    check(op, 'order test provider role', values(r, 'order test provider role'))
    const fixed = 'open read map list listed packages package_ops auxiliary_ops'
    assert.equal(old.recording_sha256, one(inputs, x => x.test === r.test).recording_sha256)
    check(op, fixed, values(old, fixed))
    check(op, 'content_ops reader_local_ops', [old.residual_ops, old.local_ops])
    const positives = +op.open + +op.read + +op.map
    assert.equal(positives, +op.package_ops + +op.content_ops + +op.reader_local_ops + +op.auxiliary_ops)
    const changes = sameRun(metadata, r)
    for (const m of changes) {
      assert(names.some(h => h.package === m.package && h.name_sha256 === m.name_sha256))
      assert(['1', '2'].includes(m.stats))
    }
    assert.equal(+op.stat, constantStats[r.test] + sum(changes, 'stats'))
    assert.equal(+op.operations, positives + +op.stat + +op.list + +op.listed)
    const owned = new Set(plan.map(p => p.unit))
    const units = new Set([...owned, ...controls.filter(c => c.test === r.test).map(c => c.unit)])
    const observed = sameRun(models, r)
    assert.deepEqual(observed.map(m => m.unit), [...units])
    for (const m of observed) {
      const actor = one(actors, a => a.unit === m.unit)
      const present = actor.test === r.test
      check(m, 'provider actor stats reads', [owned.has(m.unit) ? r.provider : 'units.nx2', present, 1, +present])
    }
  }
})

test('both editions retain each T104 control occurrence and the seven actor-specific calls', () => {
  const results = table('../T104/results'), limits = table('../../model-limits')
  const earlierControls = table('../T104/observed-controls'), earlierReaders = table('../T104/readers')
  const actors = table('../T06/actors')
  const observed = readers.filter(r => r.role === 'observed')
  assert.deepEqual(statuses.map(s => s.order), observed.map(r => r.order))
  assert.equal(observations.length, 26)
  assert.equal(plan.length, 7)
  assert.equal(controls.length, 5)
  for (const [i, r] of observed.entries()) {
    const s = statuses[i], rows = sameRun(observations, r)
    const probes = plan.filter(p => p.test === r.test)
    const previous = one(earlierReaders, a => a.test === r.test && a.provider === 'sim-32' && a.role === 'observed')
    const candidate = r.provider === 'sim-34'
    check(s, 'test provider calls present absent invalid error', [r.test, r.provider, previous.calls, 0, 0, 0, 0])
    const others = +s.calls - probes.length
    check(s, 'non_probe_rows non_probe_equal', [others, others])
    const positive = rows.filter(x => x.probe !== '-' && x.status === 'hit').length
    const negative = probes.length - positive
    const [hits, misses, special, callback] = r.test === 'final3' ? [2147, 51, 129, 0] : [2119, 87, 118, 5]
    check(s, 'hit miss special count callback', [hits + positive, misses + negative, special, 1, callback])
    assert.equal(+s.calls, +s.hit + +s.miss + +s.special + +s.count + +s.callback)
    if (candidate) {
      assert.equal(s.non_probe_sha256, statuses[i-1].non_probe_sha256)
      assert.notEqual(s.native_sha256, statuses[i-1].native_sha256)
    }
    assert.deepEqual(rows.filter(x => x.probe !== '-').map(x => x.probe), probes.map(p => p.order))
    let last = 0
    for (const x of rows) {
      assert(+x.ordinal > last && +x.ordinal <= +s.calls)
      last = +x.ordinal
      const actor = one(actors, a => a.test === r.test && a.seq === x.seq)
      const model = one(sameRun(models, r), m => m.unit === x.unit)
      check(model, 'actor reads', [true, 1])
      check(x, 'unit model api arg rule kind', [actor.unit, actor.model.split('/').at(-1), 'cfunc_EntityIsValidBoneL', 2, 'test', 'string'])
      if (x.probe === '-') {
        const control = one(controls, c => c.test === r.test && c.unit === x.unit && c.selector === x.selector)
        check(control, 'model seq api arg rule kind', [actor.model, ...values(x, 'seq api arg rule kind')])
        check(x, 'index status script_event', [control.index, control.status, '-'])
      } else {
        const target = one(probes, p => p.order === x.probe)
        const slot = one(results, y => y.order === x.probe)
        check(target, 'model unit seq selector probe_api probe_arg probe_rule probe_kind',
          [actor.model, ...values(x, 'unit seq selector api arg rule kind')])
        check(slot, 'test unit seq selector', values(target, 'test unit seq selector'))
        check(slot, 'reference sim32 sim32_index', ['hit', 'miss', '-'])
        const bound = one(limits, l => l.vpath === actor.model).bone_count
        assert.equal(target.bound, bound)
        assert(+slot.reference_index >= 0 && +slot.reference_index < +bound)
        check(x, 'index status script_event', candidate ? [slot.reference_index, 'hit', true] : ['-', 'miss', false])
      }
    }
    for (const c of controls.filter(c => c.test === r.test)) {
      const count = rows.filter(x => x.probe === '-' && x.unit === c.unit && x.selector === c.selector).length
      const old = earlierControls.filter(x => x.unit === c.unit && x.selector === c.selector)
      assert.deepEqual(old.map(x => +x.count), [count, count])
      assert.equal(count, c.unit === 'ueb0101' ? 2 : 1)
    }
  }
})

test('screened identities preserve facts that require the private traces to regenerate', () => {
  const pin = (rows, fields, expected) =>
    assert.equal(digest(rows.map(r => values(r, fields).join('\t')), '\n'), expected, fields)
  pin(inputs, 'test probe_script_sha256', 'befd7f605c4df0d91da3185b3b13bc48d8e53ad8b2ac05d5690933628933edea')
  pin(readers, 'order views entries views_sha256 entries_sha256', 'b7a0bee4b364d16beaa819068f8260a9f2db89c29b56c4ee54a1abcb3706332b')
  pin(packets, 'series order terminal_entries terminal_view_sha256 terminal_entries_sha256',
    '72699f988e70ca3ab2e9e28075973467fbc4b565334dc9a4ec6b2d0b94ff7685')
  pin(metadata, 'order package name_sha256 stats', 'a42b774dc8ad62e181e677e2d098fa6ec95c2c45ad9c9819b5d7b19d61339df6')
  pin(statuses, 'order native_sha256 non_probe_sha256', '6b9b79f9e7758d11de56b83f50c7038a8b993f86fe50f122d06f8138fd304e9a')
  pin(observations, 'order ordinal probe', '9fbcc9ad0cfb3ba8163319d32832b13a7ecc80d94b8c9ee69d71fbca39c47628')
})

test('findings link to every screened table and all cited files exist', () => {
  const urls = [...read('findings.md').matchAll(/\]\(([^)]+)\)/g)].map(m => m[1])
  for (const url of urls) read(url.split('#')[0])
  for (const name of ['inputs', 'readers', 'reports', 'operations', 'models', 'metadata',
    'packets', 'repeats', 'comparison', 'observations', 'statuses']) assert(urls.includes(name + '.tsv'), name)
})
