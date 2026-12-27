import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'

const text = name => readFileSync(new URL(name + '.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const sha = s => createHash('sha256').update(s).digest('hex')
const hash = rows => sha(rows.join('\n') + '\n')
function table(name) {
  const [header, ...rows] = text(name).trimEnd().split('\n').map(line => line.split('\t'))
  assert.equal(new Set(header).size, header.length)
  return rows.map(row => {
    assert.equal(row.length, header.length)
    return Object.fromEntries(header.map((col, i) => [col, row[i]]))
  })
}
const names = ['empty','plain','turn','settle','settleturn','shift','slant','low','east','back','smallshift','smallslant']
const groups = ['', 'late-', 'hold-', 'small-', 'reserve-']
const series = name => groups.flatMap(prefix => table('../T24/' + prefix + name))
const keel = name => table('../T24/keel/keel-' + name)
const inputs = Object.fromEntries(table('start-inputs').map(r => [r.item, r.sha256]))
const providers = ['reference', 'control4', 'K04']
const arms = ['ref', 'cand4', 'K04']
const parts = ['state_sha256', 'checks_sha256', 'views_sha256', 'entries_sha256']
const scenes = series('scenes')
const streams = table('start-streams')
const checks = table('start-checks')
const comparisons = table('start-comparisons')
const readings = table('start-readers')
const parents = table('start-identity')
const ranges = table('start-ranges')
const trialRows = (list, trial) => list.filter(row => row.trial === trial)
const sum = (list, col) => list.reduce((n, r) => n + Number(r[col]), 0)
const extended = name => ['settle', 'settleturn'].includes(name)
const residual = name => ['turn', 'settleturn', 'slant', 'east', 'smallslant'].includes(name)

test('K04 startup evidence uses the twelve recorded T24 scenes, original reader and T02 order', () => {
  const tables = ['checks', 'comparisons', 'identity', 'inputs', 'ranges', 'readers', 'streams']
  assert.equal(sha(tables.map(n => text('start-' + n)).join('')),
    'b897fab852f179fbca728474110c3b256a373b1934d678f2568caef6357dff2d')
  assert.equal(sha(groups.map(g => text('../T24/' + g + 'scenes')).join('')),
    '8ed0a98b836c8517143aa5148e415d754968ee3237ef16e52fa62f24137799fd')
  const old = Object.fromEntries(table('../T11/pins').map(r => [r.file, r.sha256]))
  assert.equal(inputs.reader, old['headless_x64.exe'])
  assert.equal(inputs.field, old['relay_station_hold.scmap'])
  assert.equal(inputs.save, old['relay_station_hold_save.lua'])
  const registry = table('../T02/registry')
  assert.equal(registry.length, 5334)
  assert.equal(inputs.order, sha(registry.map(r => r.ordinal + ' ' + r.identifier + '\r\n').join('')))
  const models = Object.fromEntries(table('models').map(r => [r.label, r.sha256]))
  assert.equal(inputs.control4, models.S31)
  assert.equal(inputs.K04, models.K04)
  assert.equal(inputs.K04, 'fc373750098e0939b894463be36bc8af3057dff9572516521d175f60f63b03bb')
  assert.equal(new Set(scenes.map(s => s.replay_sha256)).size, 12)
})

test('675 whole-unit samples agree and the identity readers preserve both parent identifiers', () => {
  const before = keel('streams')
  assert.deepEqual(scenes.map(s => s.trial), names)
  assert.deepEqual(streams.map(r => [r.trial, r.provider]), names.flatMap(t => providers.map(p => [t,p])))
  for (const [i, scene] of scenes.entries()) {
    const old = before[i]
    const [ref, control, current] = trialRows(streams, scene.trial)
    assert.equal(old.trial, scene.trial)
    assert.equal(old.replay_sha256, scene.replay_sha256)
    assert.equal(old.ref_public_sha256, old.keel_public_sha256)
    for (const row of [ref, control, current]) {
      assert.equal(row.replay_sha256, scene.replay_sha256)
      assert.equal(row.public_sha256, old.ref_public_sha256)
      assert.equal(row.public_rows, old.public_rows)
      assert.equal(+row.public_rows, scene.trial === 'empty' ? 0 : extended(scene.trial) ? 81 : 57)
      assert.equal(row.model_sha256, inputs[row.provider] ?? '-')
    }
    assert.equal(ref.e_50000000_sha256, old.ref_entry_sha256)
    assert.equal(control.e_50000000_sha256, old.keel_entry_sha256)
    assert.equal(current.e_50000000_sha256 === ref.e_50000000_sha256, !residual(scene.trial))
    assert.equal(current.e_50000000_sha256 === control.e_50000000_sha256, scene.trial === 'empty')
  }
  assert.equal(sum(streams.filter(r => r.provider === 'K04'), 'public_rows'), 675)
  const ids = [...table('../T24/identity'), ...keel('identity')]
  assert.deepEqual(parents.map(r => [r.trial,r.provider]), names.filter(extended).flatMap(t => providers.map(p => [t,p])))
  for (const r of parents) {
    const history = trialRows(ids, r.trial).filter(a => ['refid','cand4id'].includes(a.reader))
    assert.equal(history.length, 2)
    for (const old of history) {
      assert.equal(r.script_sha256, old.script_sha256)
      assert.equal(r.child1_decimal, old.parent_decimal)
      assert.equal(r.child1_hex, old.parent_hex)
      assert.equal(r.samples_each, old.samples)
    }
    assert.deepEqual([r.child1_decimal, r.child2_decimal, r.samples_each], ['1342177282','2','27'])
    for (const name of ['child1','child2']) {
      assert.equal(BigInt(r[name+'_decimal']).toString(16).padStart(8, '0'), r[name+'_hex'])
    }
    assert.equal(r.corrected_sha256, trialRows(parents,r.trial)[0].corrected_sha256)
  }
  assert.equal(sum(parents.filter(r => r.provider === 'K04'), 'samples_each') * 2, 108)
})

test('ordered live differences are confined to the previous e 50000000 intervals', () => {
  assert.deepEqual(comparisons.map(r => r.trial), names)
  assert.deepEqual(ranges.map(r => r.trial), names.slice(1))
  const old = keel('comparisons')
  const first = keel('deltas').filter(r => r.lane === 'entries')
  for (const [i, r] of comparisons.entries()) {
    const trial = r.trial
    const stop = +scenes[i].stop
    const previously = +old[i].different_entries
    const remaining = residual(trial) ? previously : 0
    assert.equal(old[i].trial, trial)
    assert.equal(+r.stop, stop)
    assert.equal(+r.live_states, stop + 1)
    assert.equal(r.live_entries, old[i].entries)
    assert.equal(r.checks, old[i].checks)
    assert.equal(previously, trial === 'empty' ? 0 : stop - 4)
    assert.equal(+r.unchanged, +r.live_entries - previously)
    assert.equal(+r.restored, previously - remaining)
    assert.equal(+r.newly_different, 0)
    assert.equal(+r.other_entries, 0)
    assert.equal(r.first_state, remaining ? '5' : '-')
    assert.equal(r.first_check, remaining ? '50' : '-')
    for (const col of ['still_different','third_values','different_states','different_views','different_entries']) {
      assert.equal(+r[col], remaining)
    }
    for (const col of ['control4_states','control4_views','control4_entries']) assert.equal(+r[col], previously)
    assert.equal(+r.different_checks, remaining ? +r.checks - 1 : 0)
    assert.equal(+r.control4_checks, previously ? +r.checks - 1 : 0)
    const [ref, control, current] = trialRows(streams, trial)
    for (const key of parts) {
      assert.equal(current[key] === ref[key], remaining === 0)
      assert.equal(current[key] === control[key], previously === 0)
    }
    if (trial === 'empty') continue
    const [range] = trialRows(ranges, trial)
    const [initial] = trialRows(first, trial)
    assert.deepEqual([range.lane, range.id_hex, +range.first, +range.last, +range.rows], ['e', '50000000', 5, stop, previously])
    assert.equal(range.match, remaining ? 'third' : 'restored')
    assert.equal(range.first_ref, initial.reference)
    assert.equal(range.first_control4, initial.candidate)
    for (const edge of ['first','last']) {
      assert.notEqual(range[edge+'_control4'], range[edge+'_K04'])
      assert.equal(range[edge+'_ref'] === range[edge+'_K04'], !remaining)
    }
  }
  const fields = ['live_states','checks','live_entries','unchanged','restored','newly_different','still_different','third_values','different_checks','control4_checks']
  assert.deepEqual(fields.map(f => sum(comparisons, f)), [1132,32,14386,13370,536,0,480,480,9,19])
})

test('all scheduled checks reconstruct the three live streams', () => {
  const old = series('samples')
  assert.equal(checks.length, 32)
  for (const trial of names) {
    const rows = trialRows(checks, trial)
    assert.deepEqual(rows.map(r => +r.beat), extended(trial) ? [0,50,100,150,200,250] : [0,50])
    for (const r of rows) {
      assert.equal(r.reference, old.find(x => x.trial === trial && x.beat === r.beat).check)
      assert.equal(r.reference !== r.K04, residual(trial) && r.beat !== '0')
      assert.equal(r.control4 !== r.K04, trial !== 'empty' && r.beat !== '0')
    }
    for (const r of trialRows(streams,trial)) {
      assert.equal(hash(rows.map(s => s.beat + ' ' + s[r.provider])), r.checks_sha256)
    }
  }
})

test('all 78 receipts separate the live prefix from extra state, view and entry rows', () => {
  const previous = [...series('readers'), ...keel('readers'), ...table('../T24/identity'), ...keel('identity')]
  assert.equal(readings.length, 78)
  let fullPairs = 0
  let completeMatches = 0
  for (const trial of names) {
    const passes = trialRows(readings, trial)
    const suffixes = extended(trial) ? ['', 'obs', 'id'] : ['', 'obs']
    assert.deepEqual(passes.map(r => r.reader), arms.flatMap(a => suffixes.map(s => a + s)))
    const [summary] = trialRows(comparisons, trial)
    for (const [i, arm] of arms.entries()) {
      const stream = trialRows(streams,trial)[i]
      const live = hash(parts.map(s => stream[s]))
      const plain = passes.find(r => r.reader === arm)
      const fails = i === 1 ? trial !== 'empty' : i === 2 && residual(trial)
      for (const suffix of suffixes) {
        const r = passes.find(x => x.reader === arm + suffix)
        const ref = passes.find(x => x.reader === 'ref' + suffix)
        assert.equal(r.live_sha256, live)
        assert.equal(+r.carrier_reads, trial === 'empty' ? 0 : 1)
        assert.equal(+r.samples, suffix ? +stream.public_rows : 0)
        assert.equal(r.other_warnings, '7')
        assert.equal(+r.exit, Number(fails))
        assert.equal(+r.mismatches, fails ? +summary.checks - 1 : 0)
        assert.equal(r.extra_states, ref.extra_states)
        assert.equal(r.extra_checks, '0')
        const changes = fails ? +r.extra_states - 1 : 0
        assert.equal(+r.shared_tail_changes, changes)
        assert.equal(r.first_tail_change, changes ? String(+summary.stop + 1) : '-')
        assert.equal(r.last_tail_change, changes ? String(+summary.stop + changes) : '-')
        const sameLength = other => r.extra_views === other.extra_views && r.extra_entries === other.extra_entries
        assert.equal(r.files_sha256 === ref.files_sha256, !fails && sameLength(ref))
        assert.equal(r.files_sha256 === plain.files_sha256, sameLength(plain))
        if (i === 2) {
          if (r.files_sha256 === ref.files_sha256) completeMatches++
          if (suffix === 'obs' && r.files_sha256 === plain.files_sha256) fullPairs++
        } else {
          const prior = previous.find(o => o.reader === r.reader && o.trial === trial)
          for (const key of ['mismatches','extra_states','extra_views']) assert.equal(r[key], prior[key])
        }
      }
    }
  }
  const ordinary = readings.filter(r => r.reader === 'K04')
  assert.equal(sum(ordinary,'shared_tail_changes'), 58)
  assert.equal(sum(readings.filter(r => r.reader.startsWith('K04')), 'exit'), 11)
  assert.deepEqual([fullPairs,completeMatches], [5,10])
})
