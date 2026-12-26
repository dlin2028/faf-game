import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const digest = text => createHash('sha256').update(text).digest('hex')
const sha = /^[a-f0-9]{64}$/
const tables = ['sources', 'inputs', 'passes', 'orders', 'warnings', 'deltas', 'entries', 'checks']
const streams = ['states', 'checks', 'views', 'beam', 'other', 'events', 'economy', 'activity',
  'samples', 'focus', 'creations', 'birth_updates', 'later_updates', 'remaining', 'first_helpers', 'before_birth']
const cases = {
  travel: [560, 30, 176, 177],
  auditfour: [560, 30, 181, 182],
  short: [620, 167, 169, 170],
  long: [620, 196, 198, 199],
}
function parse(text) {
  const [header, ...body] = text.trimEnd().split('\n')
  const fields = header.split('\t')
  assert.equal(new Set(fields).size, fields.length)
  return body.map(line => {
    const values = line.split('\t')
    assert.equal(values.length, fields.length)
    return Object.fromEntries(fields.map((key, i) => [key, values[i]]))
  })
}
export function load(dir) {
  const pins = JSON.parse(read(join(dir, 'native-pins.json')))
  return Object.fromEntries(tables.map(name => {
    const filename = 'native-' + name + '.tsv'
    const text = read(join(dir, filename))
    assert.equal(digest(text), pins[filename], filename)
    assert(/^[A-Za-z0-9_\t\n-]+$/.test(text))
    return [name, parse(text)]
  }))
}
function unique(rows, ...keys) {
  const indexed = new Map(rows.map(row => [keys.map(k => row[k]).join('/'), row]))
  assert.equal(indexed.size, rows.length, 'duplicate rows for ' + keys.join(', '))
  return (...values) => {
    const key = values.join('/')
    assert(indexed.has(key), 'missing ' + key)
    return indexed.get(key)
  }
}
const sum = (rows, col) => rows.reduce((n, row) => n + Number(row[col]), 0)
const columns = ['prior', 'next', 'fixed', 'gained', 'both', 'changed', 'missing', 'extra']
function checkDelta(row, stop) {
  for (const name of columns) {
    assert.match(row[name], /^\d+$/)
    const first = row['first_' + name]
    if (+row[name]) assert(+first >= 0 && +first <= stop, 'first failing beat')
    else assert.equal(first, '-')
  }
  assert.equal(+row.prior, +row.fixed + +row.both, 'prior failure count')
  assert.equal(+row.next, +row.gained + +row.both, 'current failure count')
  assert(+row.changed <= +row.both)
  assert.equal(+row.direct, +row.fixed + +row.gained + +row.changed, 'direct difference count')
  assert.equal(+row.exact + +row.next, +row.rows)
  assert(+row.fixed + +row.gained + +row.both <= +row.rows)
  assert.equal(+row.missing + +row.extra, 0, 'unexpected absent or extra row')
}
function checkPair(id, stop, baseline, arm, data, delta, pass, check) {
  const row = key => delta(id, baseline, arm, key)
  for (const key of streams) {
    const r = row(key)
    checkDelta(r, stop)
    const left = baseline === 'control' ? 0 : +delta(id, 'control', baseline, key).next
    assert.equal(+r.prior, left, 'failure count before change')
    assert.equal(r.next, delta(id, 'control', arm, key).next, 'failure count after change')
  }
  for (const key of ['rows', 'direct', 'exact', ...columns]) {
    const parts = ['birth_updates', 'later_updates', 'remaining'].map(row)
    assert.equal(sum(parts, key), +row('other')[key], 'other entry partition')
  }
  for (const [key, stream] of Object.entries({ state: 'states', checks: 'checks', views: 'views', events: 'events' })) {
    const same = pass(id, baseline)[key] === pass(id, arm)[key]
    assert.equal(same, +row(stream).direct === 0, key + ' identity')
  }
  const sameEntries = pass(id, baseline).entries === pass(id, arm).entries
  assert.equal(sameEntries, +row('beam').direct + +row('other').direct === 0)
  const entries = data.entries.filter(r => r.case === id && r.baseline === baseline && r.arm === arm)
  for (const k of ['beam', 'other']) {
    const group = entries.filter(r => r.stream === k)
    assert.equal(sum(group, 'count'), +row(k).direct, 'ordered entry count')
    for (const r of group) {
      assert.equal(r.lane, 'e')
      assert.match(r.entity, k === 'beam' ? /^50000000$/ : /^0000000[23]$/)
      assert(+r.first >= 0 && +r.last <= stop && +r.last - +r.first + 1 >= +r.count)
    }
  }
  const checks = []
  for (let beat = 0; beat <= stop; beat += 50) {
    const c = check(id, baseline, arm, beat)
    for (const key of ['prior', 'next', 'direct']) assert.match(c[key], /^[01]$/)
    if (c.prior !== c.next || c.next === '0') assert.equal(+c.direct, +(c.prior !== c.next))
    checks.push(c)
  }
  for (const key of ['prior', 'next', 'direct']) assert.equal(sum(checks, key), +row('checks')[key], 'scheduled ' + key)
  assert.equal(+row('checks').rows, checks.length)
  assert.equal(+row('states').rows, stop + 1)
  assert.equal(+row('views').rows, stop + 1)
  assert.equal(+row('economy').rows, stop - 29)
  for (const key of ['focus', 'economy', 'activity', 'events', 'creations', 'remaining']) {
    assert.equal(+row(key).direct, 0, key)
  }
}


export function checkTables(data) {
  const pass = unique(data.passes, 'case', 'arm')
  const order = unique(data.orders, 'case', 'arm')
  const warning = unique(data.warnings, 'case', 'arm', 'pass')
  const delta = unique(data.deltas, 'case', 'baseline', 'arm', 'stream')
  const check = unique(data.checks, 'case', 'baseline', 'arm', 'beat')
  unique(data.entries, 'case', 'baseline', 'arm', 'lane', 'entity')
  assert.deepEqual(data.sources.map(r => r.name), ['reader', 'registry', 'model', 'G0', 'G1', 'G2', 'G3', 'G4', 'A', 'B'])
  assert.equal(new Set(data.sources.map(r => r.sha256)).size, 10)
  for (const r of data.sources) assert.match(r.sha256, sha)
  assert.deepEqual(data.inputs.map(r => r.case), Object.keys(cases))
  assert.equal(data.passes.length, 36)
  assert.equal(data.orders.length, 36)
  assert.equal(data.warnings.length, 108)
  assert.equal(data.deltas.length, 72 * streams.length)
  assert.equal(data.checks.length, 900)
  const pairs = new Set()
  for (const input of data.inputs) {
    const id = input.case
    const [stop, build, start, birth] = cases[id]
    const delayed = stop === 620
    assert.equal(+input.stop, stop)
    assert.equal(+input.build, build)
    for (const key of ['match', 'map', 'save', 'scenario', 'clean', 'army', 'units', 'recording']) assert.match(input[key], sha)
    const arms = ['control', 'model', 'G0', 'G1', delayed ? 'empty' : 'G2', 'G3', 'G4', 'A', 'B']
    for (const arm of arms) {
      const p = pass(id, arm)
      assert.equal(p.source, ['A', 'B'].includes(arm) || delayed && arm === 'G3' ? 'new' : 'saved')
      assert.equal(p.recording, input.recording)
      assert.equal(p.read, ['control', 'empty'].includes(arm) ? 'RR' : arm === 'model' ? 'GR' : 'GG', 'read provider')
      assert.equal(+p.registry, 5334)
      for (const key of ['state', 'checks', 'views', 'entries', 'events', 'activity']) assert.match(p[key], sha)
      const expected = digest([p.state, p.checks, p.views, p.entries].join('\n') + '\n')
      for (const key of ['clean', 'army', 'ids']) {
        assert.equal(p[key], expected, 'observer identity')
        const w = warning(id, arm, key)
        assert.deepEqual([+w.previous, +w.current, +w.checks_before, +w.checks_after, +w.added, +w.removed, +w.status],
          [7, 7 + +p.check_fail, 0, +p.check_fail, 0, 0, +!!Number(p.check_fail)], 'reader diagnostic')
      }
      if (delayed) {
        assert.match(p.prefix, sha)
        assert.equal(p.prefix, pass('short', arm).prefix, 'scheduled prefix')
      } else assert.equal(p.prefix, '-')
      const o = order(id, arm)
      assert.deepEqual([o.first_move, o.last_move], [input.first_move, input.last_move])
      assert.deepEqual([o.order, o.first_build, o.first_focus, o.factory, o.helper_2, o.helper_3, o.first_seen, o.accepted].map(Number),
        [build, start, birth, birth, birth, birth, birth + 1, 1], 'birth and timing')
      if (arm === 'control') {
        assert.equal(+p.check_fail + +o.birth_fail + +o.first_fail + +o.helper_fail, 0)
        continue
      }
      const d = key => delta(id, 'control', arm, key)
      assert.equal(+p.check_fail, +d('checks').next)
      assert.equal(+o.prior_beams, 10)
      assert.equal(+o.prior_beam_fail, +d('before_birth').next)
      assert.equal(+o.birth_fail, +d('birth_updates').next)
      assert.equal(+o.first_fail, +d('first_helpers').next)
      assert.equal(+o.helper_rows, +d('birth_updates').rows + +d('later_updates').rows)
      assert.equal(+o.helper_fail, +d('birth_updates').next + +d('later_updates').next)
      assert.equal(+d('birth_updates').rows, 2)
      assert.equal(+d('first_helpers').rows, 2)
      assert.equal(+d('samples').rows, delayed ? 4 : 5)
      if (arm === 'empty') assert.equal(p.clean, pass(id, 'control').clean)
    }
    const proposals = ['model', 'G0', 'G3', 'A', 'B']
    for (const baseline of ['control', ...proposals]) {
      const next = baseline === 'control' ? arms.slice(1) : proposals.slice(proposals.indexOf(baseline) + 1)
      for (const arm of next) {
        pairs.add([id, baseline, arm].join('/'))
        checkPair(id, stop, baseline, arm, data, delta, pass, check)
      }
    }
  }
  for (const r of data.entries) {
    assert(pairs.has([r.case, r.baseline, r.arm].join('/')))
    assert(['beam', 'other'].includes(r.stream))
  }
}
export function validate(dir, siblings = false) {
  const data = load(dir)
  checkTables(data)
  if (!siblings) return
  const earlier = name => parse(read(join(dir, name + '.tsv')))
  const src = unique(data.sources, 'name')
  for (const v of earlier('variants')) assert.equal(src(v.arm).sha256, v.sha256)
  for (const r of [...earlier('../T38/travel-receipts'), ...earlier('../T39/sources'), ...earlier('../T30/pins')]) {
    if (data.sources.some(s => s.name === r.name)) assert.equal(src(r.name).sha256, r.sha256)
  }
  assert.deepEqual(data.inputs, earlier('../T39/inputs').filter(r => r.case !== 'calibration'))
  const pass = unique(data.passes, 'case', 'arm')
  const order = unique(data.orders, 'case', 'arm')
  const saved = new Set()
  for (const before of [...earlier('../T38/travel-passes'), ...earlier('../T39/passes')]) {
    const actual = pass(before.case, before.arm)
    assert.equal(actual.source, 'saved')
    saved.add(before.case + '/' + before.arm)
    for (const [key, value] of Object.entries(before)) assert.equal(actual[key], value)
  }
  assert.equal(saved.size, 26)
  for (const o of earlier('../T39/orders')) assert.deepEqual(order(o.case, o.arm), o)
}
if (import.meta.main) {
  validate(process.argv[2] ?? import.meta.dirname, true)
  console.log('T55 native observations agree with T30, T38 and T39.')
}

