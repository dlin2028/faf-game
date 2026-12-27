import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const sha = text => createHash('sha256').update(text).digest('hex')
const hashRows = (rows, end = '\n') => sha(rows.map(row => row.join(' ')).join(end) + end)
function table(path) {
  const [header, ...body] = read(path + '.tsv').trimEnd().split('\n')
  const names = header.split('\t')
  assert.equal(new Set(names).size, names.length)
  return body.map(line => {
    const fields = line.split('\t')
    assert.equal(fields.length, names.length)
    return Object.fromEntries(names.map((name, i) => [name, fields[i]]))
  })
}
const original = name => table('../T24/attack/' + name)
const cases = ['clear', 'center', 'ahead', 'west', 'centerorder', 'aheadorder', 'westorder']
const streams = ['state', 'checks', 'views', 'entries']
const modes = ['K04', 'K04obs']
const controls = ['ref', 'refobs', 'cand4', 'cand4obs']
const readers = table('attack-readers')
const outcomes = table('attack-outcomes')
const differences = table('attack-differences')
const files = table('attack-files')
const changed = table('attack-checks')
const spans = table('attack-spans')
const prior = original('readers')
const historicChecks = original('checks')
const triple = (rows, trial, reader) => rows.find(r => r.trial === trial && r.reader === reader)
const history = (rows, trial, provider) => rows.filter(r => r.trial === trial && r.provider === provider)
const scheduled = (trial, provider) => history(historicChecks, trial, provider).map(r => [r.beat, r.check])
const model = Object.fromEntries(table('models').map(r => [r.label, r.sha256]))

test('K04 and all fourteen pass receipts use the frozen scenes, models and registration order', () => {
  const groups = ['checks', 'differences', 'files', 'outcomes', 'readers', 'spans']
  assert.equal(sha(groups.map(name => read('attack-' + name + '.tsv')).join('')),
    '32703a0e2aab11e13d468f52b3c2fcc1d5c1dfc18e4ec73af65346e890a2c228')
  assert.equal(sha(read('../T24/attack/scenes.tsv')),
    '216816ed542c72203641d20642f552a02b7a8ae85db2a7eb56b24b1517a86364')
  assert.equal(model.K04, 'fc373750098e0939b894463be36bc8af3057dff9572516521d175f60f63b03bb')
  const registry = table('../T02/registry')
  assert.equal(registry.length, 5334)
  const order = hashRows(registry.map(r => [r.ordinal, r.identifier]), '\r\n')
  const scenes = original('scenes')
  assert.deepEqual(scenes.map(r => r.trial), cases)
  assert.deepEqual(readers.map(r => [r.trial, r.reader]), cases.flatMap(t => modes.map(m => [t, m])))
  for (const r of readers) {
    const observed = r.reader === 'K04obs'
    const suffix = observed ? 'obs' : ''
    const reference = triple(prior, r.trial, 'ref' + suffix)
    const control = triple(prior, r.trial, 'cand4' + suffix)
    const plain = triple(readers, r.trial, 'K04')
    const fails = r.trial === 'westorder'
    assert.equal(r.replay_sha256, scenes.find(s => s.trial === r.trial).replay_sha256)
    assert.equal(r.model_sha256, model.K04)
    assert.equal(control.model_sha256, model.S31)
    assert.equal(r.registry_sha256, order)
    assert.equal(r.stop_tick, '360')
    assert.equal(r.carrier_reads, '1')
    assert.equal(r.other_warnings, '7')
    assert.equal(+r.unit_samples, observed ? (r.trial === 'clear' ? 148 : 289) : 0)
    assert.equal(r.live_entries, reference.live_entries)
    assert.equal(r.live_entries, control.live_entries)
    assert.deepEqual([+r.exit, +r.mismatches], fails ? [1, 2] : [0, 0])
    assert.deepEqual([reference.exit, reference.mismatches, control.exit, control.mismatches], ['0', '0', '1', '7'])
    for (const stream of streams) {
      const key = stream + '_sha256'
      assert.match(r[key], /^[a-f0-9]{64}$/)
      assert.equal(r[key], plain[key])
      assert.equal(r[key] === reference[key], !fails)
      assert.notEqual(r[key], control[key])
    }
  }
  assert.equal(readers.filter(r => r.reader === 'K04').reduce((n,r) => n + Number(r.live_entries), 0), 40609)
})

test('every unit sample, health transition and projectile group agrees with both T24 controls', () => {
  assert.deepEqual(outcomes.map(r => r.trial), cases)
  const old = original('outcomes')
  const health = original('health')
  const projectiles = original('projectiles')
  for (const r of outcomes) {
    assert.equal(r.unit_samples, triple(readers, r.trial, 'K04obs').unit_samples)
    assert.equal(r.ordered, r.trial === 'westorder' ? '280' : '-')
    for (const provider of ['reference', 'control4']) {
      const [match] = history(old, r.trial, provider)
      for (const [field, value] of Object.entries(match)) {
        if (field !== 'provider') assert.equal(r[field], value)
      }
      const events = history(health, r.trial, provider).map(x => [x.tick, x.target_hp])
      assert.equal(+r.health_rows, events.length)
      assert.equal(r.health_sha256, events.length ? hashRows(events) : '-')
      if (events.length) {
        assert.deepEqual(events[0], ['220', '16000'])
        assert.equal(events[1][0], r.first_hp_loss)
        assert.deepEqual(events.at(-2), [r.zero_hp, '0'])
        assert.deepEqual(events.at(-1), [r.first_removed, '-'])
      }
      const shots = history(projectiles, r.trial, provider).map(x => [x.beat, x.created, x.entries_sha256])
      assert.equal(+r.projectile_groups, shots.length)
      assert.equal(r.groups_sha256, hashRows(shots))
      assert.equal(+r.projectiles_since_220, shots.reduce((n, [b, count]) => n + (+b >= 220 ? +count : 0), 0))
    }
  }
  const sum = field => outcomes.reduce((n, r) => n + Number(r[field]), 0)
  assert.deepEqual([sum('unit_samples'), sum('health_rows'), sum('projectile_groups')], [1882, 298, 13])
})

test('the affected entry agrees again at 302 and recurs before the second failed check', () => {
  assert.deepEqual(spans.map(s => [+s.first, +s.last, +s.differs_from_ref]), [
    [280, 281, 0], [282, 301, 1], [302, 302, 0], [303, 360, 1], [361, 371, 1]
  ])
  for (const r of spans) {
    assert.deepEqual([r.trial, r.lane, r.id_hex], ['westorder', 'e', '50000000'])
    assert.equal(r.interval, +r.first > 360 ? 'tail' : 'live')
    assert.equal(+r.rows, +r.last - +r.first + 1)
    const edges = ['first', 'last'].map(e => [r[e], r[e+'_ref'], r[e+'_control4'], r[e+'_K04']])
    for (const [, ref, c4, k] of edges) {
      assert.equal(+(ref !== k), +r.differs_from_ref)
      assert.notEqual(k, c4)
      assert.notEqual(ref, c4)
    }
    if (+r.rows <= 2) assert.equal(hashRows(edges.slice(0, +r.rows)), r.span_sha256)
  }
  const beats = spans.filter(r => r.interval === 'live' && +r.differs_from_ref)
    .flatMap(r => Array.from({length: +r.rows}, (_, i) => +r.first + i))
  assert.equal(beats.length, 78)
  assert.deepEqual(changed.map(r => +r.beat), beats.filter(b => b % 50 === 0))
  for (const row of changed) {
    assert.equal(row.trial, 'westorder')
    for (const p of ['reference', 'control4']) {
      assert.equal(row[p], scheduled(row.trial, p).find(([beat]) => beat === row.beat)[1])
      assert.notEqual(row.K04, row[p])
    }
  }
  const old = original('deltas').filter(r => r.before === 'reference' && r.after === 'control4')
  assert.deepEqual(differences.map(r => [r.trial, r.baseline]),
    cases.flatMap(t => ['reference', 'control4'].map(b => [t, b])))
  for (const r of differences) {
    assert.equal(r.public_rows, '0')
    assert.equal(r.entries, r.e_50000000)
    if (r.baseline === 'control4') {
      const match = old.find(x => x.trial === r.trial)
      for (const field of Object.keys(r).slice(2)) assert.equal(r[field], match[field])
    } else {
      const n = r.trial === 'westorder' ? beats.length : 0
      for (const [first, count] of [['first_state','states'], ['first_view','views'], ['first_entry','entries']]) {
        assert.equal(+r[count], n)
        assert.equal(r[first], n ? String(beats[0]) : '-')
      }
      assert.equal(+r.checks, n ? 2 : 0)
      assert.equal(r.first_check, n ? '300' : '-')
    }
  }
})

test('live check hashes reconstruct from the two substitutions and shutdown files remain separate', () => {
  assert.deepEqual(files.map(r => [r.trial, r.reader]),
    cases.flatMap(t => [...controls, ...modes].map(m => [t, m])))
  for (const r of files) {
    const observed = r.reader.endsWith('obs')
    const fresh = modes.includes(r.reader)
    const control = r.reader.startsWith('cand4')
    const live = triple(fresh ? readers : prior, r.trial, r.reader)
    const ref = triple(files, r.trial, observed ? 'refobs' : 'ref')
    const checks = scheduled(r.trial, control ? 'control4' : 'reference')
    if (fresh) {
      for (const row of checks) {
        const delta = changed.find(x => x.trial === r.trial && x.beat === row[0])
        if (delta) row[1] = delta.K04
      }
    } else {
      assert.equal(r.extra_states, live.extra_states)
      assert.equal(r.extra_views, live.extra_views)
    }
    assert.deepEqual(checks.map(row => +row[0]), [0, 50, 100, 150, 200, 250, 300, 350])
    assert.equal(hashRows(checks), live.checks_sha256)
    assert.equal(hashRows(checks, '\r\n'), r.checks_file_sha256)
    assert.equal(r.extra_states, ref.extra_states)
    const n = control || (fresh && r.trial === 'westorder') ? +r.extra_states - 1 : 0
    assert.equal(+r.shared_changes, n)
    assert.equal(r.first_shared_change, n ? '361' : '-')
    assert.equal(r.last_shared_change, n ? String(360 + n) : '-')
    for (const s of streams) {
      const key = s + '_file_sha256'
      assert.match(r[key], /^[a-f0-9]{64}$/)
      const sameLength = (s !== 'views' && s !== 'entries') || r['extra_' + s] === ref['extra_' + s]
      assert.equal(r[key] === ref[key], !n && sameLength)
      if (fresh && observed) {
        const plain = triple(files, r.trial, 'K04')
        const aligned = (s !== 'views' && s !== 'entries') || r['extra_' + s] === plain['extra_' + s]
        assert.equal(r[key] === plain[key], aligned)
      }
    }
  }
})
