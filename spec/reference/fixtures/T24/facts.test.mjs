import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

function rows(name) {
  const file = new URL(name + '.tsv', import.meta.url)
  const [line, ...body] = readFileSync(file, 'utf8').trimEnd().split(/\r?\n/)
  const fields = line.split('\t')
  assert.equal(new Set(fields).size, fields.length, name)
  assert(body.length > 0, name)
  return body.map(raw => {
    const values = raw.split('\t')
    assert.equal(fields.length, values.length, name)
    assert(values.every(x => /^[A-Za-z0-9_.+-]+$/.test(x)), name)
    return Object.fromEntries(fields.map((field, i) => [field, values[i]]))
  })
}

const single = '4f4108b3498b43d29e8219c4fd2c2389cd798670102c656e0249d64bf61c58aa'
const frozen = 'd60f5ce0dea7d5c4da2ba8deb0879acd28f44f5b44d37abba97fe95efd602b76'
const revised = '9a22e1e9733ee37f5c165c9724a39594fb6a6937027524424b6058bc498f9ec0'
const batches = {
  '': ['empty', 'plain', 'turn', 'settle'],
  'late-': ['settleturn'],
  'hold-': ['shift', 'slant'],
  'small-': ['low', 'east', 'back'],
  'reserve-': ['smallshift', 'smallslant'],
}
const all = name => Object.keys(batches).flatMap(prefix => rows(prefix + name))
const scenes = all('scenes')
const units = all('units')
const baseline = all('comparisons')
const byTrial = (data, trial) => data.filter(r => r.trial === trial)
const position = r => [r.x, r.y, r.z]
const orientation = r => [r.qw, r.qx, r.qy, r.qz]
const unitIds = ['00000001', '00000002', '00000003']
const key = r => [r.trial, r.tick, r.id_hex].join('.')
const unit = (trial, tick, id, provider = 'reference') =>
  units.find(r => r.trial === trial && +r.tick === tick && r.id_hex === id && r.provider === provider)
const firstSeven = scenes.slice(0, 7).map(s => s.trial)

test('Each trial preserves the scene, recording and two clean and observed readers', () => {
  assert.deepEqual(scenes.map(s => s.trial), Object.values(batches).flat())
  assert.equal(new Set(scenes.map(s => s.replay_sha256)).size, scenes.length)
  assert.deepEqual(baseline.map(s => s.trial), scenes.map(s => s.trial))
  const readers = all('readers')
  for (const scene of scenes) {
    const { trial, stop } = scene
    for (const [k, v] of Object.entries(scene)) if (k.endsWith('_sha256')) assert.match(v, /^[a-f0-9]{64}$/)
    assert.notEqual(scene.clean_sha256, scene.observed_sha256)
    const [summary] = byTrial(baseline, trial)
    const count = trial === 'empty' ? 0 : +stop - 4
    assert.equal(+summary.live_states, +stop + 1)
    assert.equal(+summary.checks, 1 + Math.floor(stop / 50))
    assert.equal(+summary.different_entries, count * 4)
    assert.equal(+summary.different_views, count)
    assert.equal(+summary.different_states, count)
    assert.equal(+summary.different_checks, count ? +summary.checks - 1 : 0)
    assert.deepEqual([summary.first_state, summary.first_view, summary.first_entry, summary.first_check],
      count ? ['5', '5', '5', '50'] : ['-', '-', '-', '-'])
    const set = byTrial(readers, trial)
    assert.deepEqual(set.map(r => r.reader), ['ref', 'sim', 'refobs', 'simobs'])
    for (const r of set) {
      const sim = r.reader.startsWith('sim')
      assert.equal(r.single_model_sha256, sim ? single : '-')
      assert.equal(r.live_entries, summary.entries)
      assert.equal(+r.carrier_data_ops, count ? 1 : 0)
      assert.equal(+r.mismatches, sim ? +summary.different_checks : 0)
      assert.equal(+r.exit, +r.mismatches ? 1 : 0)
      assert(+r.extra_states >= 0 && +r.extra_views >= 0)
    }
  }
})

test('Scheduled checks, first updates and extended repeats refer to the same reference beats', () => {
  const samples = all('samples')
  for (const {trial, stop} of scenes) {
    const list = byTrial(samples, trial)
    const ticks = Array.from({ length: +stop + 1 }, (_, i) => i)
    assert.deepEqual(list.map(s => +s.beat), ticks.filter(t => t <= 10 || t % 50 === 0 || t === 60 || t === +stop))
    for (const row of list) {
      assert.match(row.state, /^[a-f0-9]{16}$/)
      assert.match(row.check, row.beat % 50 === 0 ? /^[a-f0-9]{32}$/ : /^-$/)
      for (const id of ['00000002','00000003','50000000','50000002']) {
        assert.match(row['update_' + id], trial !== 'empty' && +row.beat >= 5 ? /^[a-f0-9]{16}$/ : /^-$/)
      }
    }
  }
  for (const [a,b] of [['plain','settle'],['turn','settleturn']]) {
    const common = name => byTrial(samples, name).filter(s => +s.beat <= 60).map(({trial,...s}) => s)
    assert.deepEqual(common(a), common(b))
  }
})

test('Public unit samples preserve identity, attachment status, bounds and settled state', () => {
  const parents = rows('identity')
  assert.deepEqual(parents.map(r => r.trial + '.' + r.reader), ['settle.refid','settle.simid','settleturn.refid','settleturn.simid'])
  for (const r of parents) {
    assert.equal(r.parent_decimal,'1342177282')
    assert.equal(BigInt(r.parent_decimal).toString(16), r.parent_hex)
    assert.equal(r.parent_hex,'50000002')
    assert.equal(+r.samples,27)
  }
  for (const provider of ['reference','sim-7']) {
    const current = units.filter(r => r.provider === provider)
    assert.equal(new Set(current.map(key)).size, current.length)
    for (const scene of scenes) {
      const {trial} = scene
      const extended = +scene.stop === 260
      const ticks = trial === 'empty' ? [] : [5,6,7,8,9,10,14,26,40,56,80,100,150,200,230,240,250,256]
        .filter(t => t <= +scene.stop && (trial !== 'settle' || t <= 7 || t >= 80))
      assert.deepEqual(byTrial(current, trial).map(key), ticks.flatMap(t => unitIds.map(id => [trial,t,id].join('.'))))
      for (const tick of ticks) {
        const group = unitIds.map(id => unit(trial,tick,id,provider))
        assert.deepEqual(group.map(r => r.unit), ['uaa0310','zxa0003','uaa0310ef'])
        assert.deepEqual(group.map(r => r.parent), extended ? ['self','50000002','00000002'] : ['self','other','other'])
        assert.deepEqual(group.map(r => r.hp), ['40000','30','100000'])
        assert.deepEqual(position(group[1]), position(group[2]))
        for (const r of group) {
          assert.equal(r.attached, 'false')
          assert.equal(r.fraction, '1')
          assert([...position(r),...orientation(r)].every(n => Number.isFinite(+n)))
          if (tick === 6 && r.id_hex !== '00000001') assert.deepEqual(position(r), ['0','0','0'])
          else assert(+r.x > 0 && +r.x < 256 && +r.z > 0 && +r.z < 256)
          if (tick >= 200) {
            const stable = unit(trial,200,r.id_hex,provider)
            assert.deepEqual(position(r), position(stable))
            assert.deepEqual(orientation(r), orientation(stable))
          }
        }
        if (tick === 5) assert.deepEqual(position(group[0]), position(scene))
        const carrier = unit(trial,tick,'00000001')
        assert.deepEqual(position(group[0]), position(carrier))
        assert.deepEqual(orientation(group[0]), orientation(carrier))
      }
    }
  }
  assert.deepEqual(position(unit('low',5,'00000002')), ['12','16','21.228096'])
  assert.deepEqual(position(unit('east',5,'00000002')), ['21.2280922','16','12.0000019'])
  assert.deepEqual(position(unit('east',7,'00000002')), ['21.2280941','16.4052124','12.000001'])
  assert.deepEqual(position(unit('back',5,'00000002')), ['12','16','2.77190685'])
})

test('The revised model agrees on every public unit sample and retains one entry difference', () => {
  const counts = rows('revised-units-check')
  const receipts = rows('revised-readers')
  const summary = rows('revised-comparisons')
  const first = rows('revised-deltas')
  assert.deepEqual(counts.map(r => r.trial), scenes.map(r => r.trial))
  assert.deepEqual(summary.map(r => r.trial), scenes.map(r => r.trial))
  assert.equal(counts.reduce((n,r) => n + Number(r.observed_unit_rows),0),675)
  for (const c of summary) {
    const {trial} = c
    const [u] = byTrial(counts,trial)
    const [base] = byTrial(baseline,trial)
    assert.equal(+c.different_unit_samples,0)
    assert.equal(+u.observed_unit_rows,trial === 'empty' ? 0 : +base.live_states === 261 ? 81 : 57)
    assert.equal(u.different_50000000,base.different_states)
    assert.equal(c.different_entries,base.different_states)
    for (const [key,value] of Object.entries(u)) {
      if (key.startsWith('different_') && key !== 'different_50000000') assert.equal(+value,0)
    }
    for (const field of ['first_state','first_view','first_entry','first_check','different_checks','different_states','different_views']) {
      assert.equal(c[field],base[field])
    }
    const entries = byTrial(first,trial).filter(r => r.lane === 'entries')
    assert.deepEqual(entries.map(r => [r.beat,r.field,r.id_hex]), trial === 'empty' ? [] : [['5','e','50000000']])
    const pair = byTrial(receipts,trial)
    assert.deepEqual(pair.map(r => r.reader),['cand3','cand3obs'])
    for (const r of pair) {
      assert.equal(r.single_model_sha256,revised)
      assert.equal(r.mismatches,c.different_checks)
      assert.equal(r.live_entries,c.entries)
    }
  }
  for (const n of [3,4]) {
    const probe = rows('probe'+n+'-comparisons')
    assert.deepEqual(probe.map(r => r.trial),n === 3 ? ['plain','turn','low','east','back'] : ['plain','turn'])
    for (const r of probe) {
      assert.equal(+r.different_unit_samples,0)
      assert.equal(+r.e_50000000,56)
      assert.equal(+r.different_entries,56)
    }
    for (const r of rows('probe'+n+'-units')) {
      const ref = unit(r.trial,+r.tick,r.id_hex)
      assert.deepEqual(position(r),position(ref))
      assert.deepEqual(orientation(r),orientation(ref))
    }
  }
})

test('Calibration distinguishes matched positions from matched orientations and updates', () => {
  for (const n of [1,2]) {
    const compare = rows('probe'+n+'-comparisons')
    assert.deepEqual(compare.map(r => r.trial), ['plain','turn'])
    for (const r of compare) {
      assert.equal(+r.different_positions, 0)
      assert.equal(+r.different_unit_samples, n === 1 ? 34 : 0)
      assert.equal(+r.different_entries, n === 1 ? 222 : 56)
      if (n === 2) assert.equal(r.model_sha256, frozen)
    }
    const samples = rows('probe'+n+'-units')
    assert.equal(samples.length,32)
    for (const r of samples) {
      const ref = unit(r.trial,+r.tick,r.id_hex)
      assert.deepEqual(position(r), position(ref))
      if (n === 2 || +r.tick < 7) assert.deepEqual(orientation(r), orientation(ref))
      else assert.notDeepEqual(orientation(r), orientation(ref))
    }
  }
})

test('Frozen proposal retains the non-unit mismatch and one-step held-out position failure', () => {
  const comparisons = rows('candidate-comparisons')
  const deltas = rows('candidate-deltas')
  const readers = rows('candidate-readers')
  const counts = rows('candidate-units-check')
  assert.deepEqual(comparisons.map(r => r.trial), firstSeven)
  assert.deepEqual(counts.map(r => r.trial), firstSeven)
  for (const c of comparisons) {
    const { trial } = c
    const [base] = byTrial(baseline,trial)
    const [u] = byTrial(counts,trial)
    const diff = byTrial(deltas,trial)
    for (const field of ['live_states','entries','checks','different_states','different_checks','different_views','first_state','first_check','first_view','first_entry']) {
      assert.equal(c[field],base[field],trial)
    }
    const expected = trial === 'empty' ? [] : trial === 'slant'
      ? ['00000002','00000003','50000000','50000002'] : ['50000000']
    const changed = diff.filter(r => r.lane === 'entries')
    assert.deepEqual(changed.map(r => r.id_hex),expected)
    assert(changed.every(r => r.field === 'e' && r.beat === '5'))
    assert.equal(+c.different_entries, +base.different_states * expected.length)
    assert.equal(+c.different_unit_samples, trial === 'slant' ? 36 : 0)
    assert.equal(u.different_positions,c.different_unit_samples)
    assert.equal(+u.different_orientations,0)
    for (const id of [...unitIds,'50000000','50000002']) {
      assert.equal(+u['different_'+id],expected.includes(id) ? +base.different_states : 0)
    }
    assert.equal(+u.different_other_entries,0)
    for (const r of diff) {
      assert.notEqual(r.reference, r.candidate)
      if (r.lane === 'views') continue
      const ref = all('samples').find(s => s.trial === trial && s.beat === r.beat)
      const field = r.lane === 'entries' ? 'update_'+r.id_hex : r.lane === 'checks' ? 'check' : 'state'
      assert.equal(ref[field],r.reference)
    }
    const pair = byTrial(readers,trial)
    assert.deepEqual(pair.map(r => r.reader),['cand','candobs'])
    for (const r of pair) {
      assert.equal(r.single_model_sha256,frozen)
      assert.equal(r.mismatches,c.different_checks)
      assert.equal(r.live_entries,c.entries)
      assert.equal(+r.exit,expected.length ? 1 : 0)
    }
  }
  const bits = n => new Uint32Array(new Float32Array([Number(n)]).buffer)[0]
  const failed = rows('candidate-units')
  assert.deepEqual(failed.map(key),['slant.5.00000002','slant.5.00000003'])
  for (const r of failed) {
    const ref = unit('slant',5,r.id_hex)
    assert.deepEqual(orientation(r),orientation(ref))
    assert.deepEqual([r.x,r.y],[ref.x,ref.y])
    assert.equal(bits(ref.z)-bits(r.z),1)
  }
})
