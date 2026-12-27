import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { records } from '../../audit.mjs'

const sha = text => createHash('sha256').update(text).digest('hex')
const native = rows => sha(rows.join('\r\n') + '\r\n')
const table = (name, pin) => {
  const text = readFileSync(new URL(name + '.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  if (pin) assert.equal(sha(text), pin)
  return records(text, name)
}
const attempts = table('pilot', '3fe5112c3c8f38954b563c71d61f3dc3dab866cf679cbfbf8e8a251670803c18')
const changes = table('changes', 'a6c6b08d72d38a60fdc57424d80a55fb843721efd6a2fa038a5538148d55aa30')
const starts = table('../T02/starts')
const sample = starts.filter((s, i) => starts.findIndex(t => t.startup === s.startup) === i)
const states = table('../T02/states')
const registry = table('../T02/registry')
const order = native(registry.map(({ordinal, identifier}, i) => {
  assert.equal(ordinal, String(i))
  return ordinal + ' ' + identifier
}))
const access = table('../T02/access')
const links = table('../T08/children')
const survey = table('../T25/sim-28')
const files = table('../T25/compare-14-28')
const predictions = table('../T29/only')
const byField = (rows, id) => rows.filter(r => r.scenario === id)
const split = id => ['SCMP_001', 'SCMP_033'].includes(id)
const ordinary = ['pair R', 'pair M']

function selectors(id) {
  const data = access.filter(r => r.provider !== 'folder' &&
    (r.data_on === '*' || r.data_on.split(',').includes(id)))
  const A = new Set(data.map(r => r.vpath))
  const V = new Set(data.filter(r => r.vpath.startsWith('/env/')).map(r => r.vpath))
  const G = new Set(links.filter(r => V.has(r.model)).map(r => r.model))
  const C = new Set(links.filter(r => G.has(r.model))
    .map(r => r.spawned_blueprint.replace(/_prop\.bp$/, '_lod0.scm')).filter(p => V.has(p)))
  const GC = new Set([...G, ...C])
  assert.equal(GC.size, G.size + C.size)
  const counts = byField(predictions, id)[0]
  assert.deepEqual([G.size, C.size, GC.size], [+counts.parents, +counts.children, +counts.override_reads])
  const minus = (a, b) => new Set([...a].filter(p => !b.has(p)))
  const Z = new Set()
  const sets = {R: Z, M: A, Z, V, N: minus(A, V), A, G, C, GC, W: minus(V, GC), X: minus(A, GC)}
  const ops = data.flatMap(r => r.operations.split(',').filter(op => op !== 'stat')
    .map(op => op + ' ' + r.vpath))
  ops.push('map /props/defaultwreckage/defaultwreckage_prop.bp')
  return {sets, ops, hash: sha(ops.sort().join('\n') + '\n')}
}

function verify(start, arms, delta) {
  const id = start.scenario
  const plan = [...ordinary]
  if (id === 'SCMP_001') plan.push('repeat R', 'repeat M')
  const overlays = split(id) ? ['Z','V','N','A','G','C','GC','W','X'] : ['Z','GC','X']
  assert.deepEqual(arms.map(r => r.trial + ' ' + r.arm), [...plan, ...overlays.map(a => 'overlay ' + a)])
  const base = byField(states, id).map((r, i) => {
    assert.equal(r.beat, String(i))
    return r.state_digest
  })
  assert.equal(base.length, 76)
  const values = {R: [...base], M: [...base], G: [...base], C: [...base]}
  let previous = -1
  for (const row of delta) {
    const i = +row.beat
    assert.ok(Number.isInteger(i) && i > previous && i < +start.replay_packets)
    previous = i
    for (const [arm, key] of [['M','candidate'],['G','group'],['C','child']]) {
      if (arm !== 'M' && !split(id)) {
        assert.equal(row[key], '-')
        continue
      }
      assert.match(row[key], /^[0-9a-f]{16}$/)
      if (i < 76) assert.notEqual(row[key], base[i])
      else assert.equal(row[key], row.candidate)
      values[arm][i] = row[key]
    }
    if (i >= 76) values.R.push(row.candidate)
  }
  assert.equal(values.R.length, +start.replay_packets)
  const live = delta.filter(r => +r.beat < 76)
  const old = survey.find(r => r.fixture === 'T02' && r.scenario === id.toLowerCase())
  for (const row of [old, byField(predictions, id)[0]]) {
    assert.deepEqual([row.replay_sha256, row.first_state, +row.different_states, row.first_check],
      [start.replay_sha256, live[0].beat, live.length, '-'])
  }
  assert.equal(old.observed_state, live[0].candidate)
  if (split(id)) {
    assert.deepEqual(live.filter(r => r.group === r.candidate).map(r => r.beat), id === 'SCMP_001' ? ['56'] : [])
    assert.ok(live.every(r => r.child !== r.candidate))
    assert.ok(live.every(r => r.child !== r.group))
  }
  const stream = arm => native(values[arm].map((x, i) => i + ' ' + x))
  const checks = native(['0 ' + start.startup, '50 ' + start.beat50])
  const prior = files.filter(r => r.case === old.trial)
  assert.deepEqual(prior.map(r => [r.recording, r.lane, +r.common, r.new_sha256, r.after_registry]), [
    [start.replay_sha256, 'state', values.M.length, stream('M'), order],
    [start.replay_sha256, 'digests', 2, checks, order]
  ])
  const {sets, ops, hash} = selectors(id)
  for (const row of arms) {
    const arm = row.arm
    const variant = ['M','V','A','GC'].includes(arm) ? 'M' : ['G','C'].includes(arm) ? arm : 'R'
    assert.deepEqual([row.recording, row.states_sha256, row.checks_sha256, row.registry_sha256, row.rows],
      [start.replay_sha256, stream(variant), checks, order, start.replay_packets])
    const independent = ops.filter(x => sets[arm].has(x.split(' ')[1])).length
    const metadata = arm === 'M' ? 0 : 5
    assert.deepEqual([+row.original_ops, +row.independent_ops, row.residual_sha256],
      [ops.length + metadata - independent, independent, hash])
    assert.match(row.faf_sha256, /^[0-9a-f]{64}$/)
    assert.deepEqual([row.faf_ops, row.faf_sha256, +row.packages], [arms[0].faf_ops, arms[0].faf_sha256, 7])
    assert.ok(+row.stat > +start.provider_paths)
    assert.deepEqual([+row.queries, +row.empty, +row.listed], [20, arm === 'M' ? 10 : 9, 4786 + metadata])
    assert.deepEqual([+row.warnings, row.traces, row.errors, row.mismatches], [+start.notices + 3, '1', '0', '0'])
  }
  return [live.length, values.R.length - base.length]
}

test('the five T02 classes retain both reports despite 42 live differences', () => {
  assert.equal(registry.length, 5334)
  assert.equal(attempts.length, 39)
  assert.equal(changes.length, 68)
  assert.deepEqual(sample.map(r => r.scenario), ['SCMP_001','SCMP_006','SCMP_010','SCMP_030','SCMP_033'])
  assert.deepEqual(sample.map(s => verify(s, byField(attempts, s.scenario), byField(changes, s.scenario))),
    [[9,3], [12,3], [7,3], [6,3], [8,14]])
})

test('a matching interval or clean exit cannot hide an altered stream, origin count or missing arm', () => {
  const start = sample[0]
  const rows = byField(attempts, start.scenario)
  const delta = byField(changes, start.scenario)
  const reject = (a, d) => assert.throws(() => verify(start, a, d), assert.AssertionError)
  reject(rows.slice(1), delta)
  reject(rows, delta.slice(0, -1))
  for (const name of ['candidate', 'group', 'child']) {
    reject(rows, delta.map((r, i) => i === 2 ? {...r, [name]: '0'.repeat(16)} : r))
  }
  for (const key of ['states_sha256','checks_sha256','registry_sha256','independent_ops','warnings']) {
    reject(rows.map(r => r.arm === 'GC' ? {...r, [key]: '0'} : r), delta)
  }
})
