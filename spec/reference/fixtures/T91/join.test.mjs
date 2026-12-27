import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { history, read } from '../T70/history.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const table = name => read(root, name)
const byMap = name => new Map(table(name).map(r => [r.scenario, r]))

test('The earlier prop lane predicts the onset in the isolated tree comparison', () => {
  const { opening } = history(root)
  assert.deepEqual([opening.changed, opening.differences, opening.bothMatch], [35, 486, 5])
  const views = [byMap('T20/view0'), byMap('T20/view1')]
  const isolated = byMap('T22/stock/reach-isolated')
  const full = byMap('T22/stock/reach-full')
  const starts = v => table('T25/sim-' + v).filter(r => r.fixture === 'T02')
  const nine = starts(9)
  for (const v of [10, 11, 13, 14, 28]) assert.deepEqual(starts(v), nine)
  for (const r of table('T29/only')) {
    const id = r.scenario
    for (const view of views) assert.equal(view.get(id).prop_update, r.first_state, id)
    const a = isolated.get(id), b = full.get(id)
    for (const row of [a, b]) {
      assert.equal(row.replay_sha256, r.replay_sha256, id)
      assert.equal(row.timing_equal, 'yes', id)
    }
    assert.deepEqual([a.different_states, a.different_entries, a.first_check], ['0', '0', '-'], id)
    assert.equal(b.different_entries, r.changed_entries, id)
    if (r.first_state !== '-') {
      if (id === 'SCMP_007') assert.equal(a.first_reference_unit, '-')
      else assert.ok(+r.first_state < +a.first_reference_unit, id)
    }
    if (id === 'SCMP_001') {
      assert.deepEqual([r.parents, r.children, b.first_state, b.different_states, b.different_views,
        b.different_entries, a.first_reference_unit, a.first_reference_projectile],
      ['9', '11', '55', '9', '9', '1725', '66', '67'])
    }
  }
})

test('Equal selected paths can have unequal first beats', () => {
  const access = table('T02/access'), slots = table('T08/children')
  const only = byMap('T29/only')
  function selection(id) {
    const used = new Set(access.filter(r => r.data_on === '*' || r.data_on.split(',').includes(id)).map(r => r.vpath))
    const inputs = slots.filter(r => used.has(r.model))
    const parents = new Set([...used].filter(path => inputs.some(r => r.model === path)))
    const children = new Set(inputs.map(r => r.spawned_blueprint.replace(/_prop\.bp$/, '_lod0.scm')).filter(p => used.has(p)))
    assert.deepEqual([parents.size, children.size], [2, 3])
    return { parents, children }
  }
  for (const [ids, beats] of [
    [['SCMP_023', 'SCMP_040', 'X1MP_004'], ['-', '31', '55']],
    [['SCMP_030', 'SCMP_033'], ['57', '55']],
  ]) {
    for (const id of ids.slice(1)) assert.deepEqual(selection(id), selection(ids[0]))
    assert.deepEqual(ids.map(id => only.get(id).first_state), beats)
  }
  const groupB = [...selection('SCMP_033').parents][1]
  assert.ok(groupB.endsWith('/tund_pine01_group2_lod0.scm'))
  const members = slots.filter(r => r.model === groupB).map(r => r.spawned_blueprint)
  assert.deepEqual([...new Set(members)].map(k => members.filter(m => m === k).length), [4, 4, 6])
})

function removals(samples, size) {
  const count = r => +r.child1 + +r.child2 + +r.child3
  const drops = [], mass = [], energy = []
  for (let i = 1; i < samples.length; ++i) {
    const a = samples[i - 1], b = samples[i]
    assert.ok(+b.tick > +a.tick)
    if (+b.tick < 120) continue
    if (count(a) !== count(b)) {
      assert.equal(count(a) - count(b), 1)
      drops.push(+b.tick)
    }
    if (+b.reclaimed_mass > +a.reclaimed_mass) mass.push(+b.tick)
    if (+b.reclaimed_energy > +a.reclaimed_energy) energy.push(+b.tick)
  }
  assert.equal(drops.length, size)
  assert.deepEqual(mass, drops.map(k => k + 1))
  assert.deepEqual(energy, mass)
  return drops
}

test('T28 split queues separate the first prop update, erasure and credit', () => {
  const events = table('T28/events'), samples = table('T28/observations')
  const entries = table('T28/entries'), deltas = table('T28/comparison')
  const activity = table('T28/activity')
  let total = 0, changed = 0
  for (const t of table('T28/trials').filter(r => r.stage !== 'early' && r.action === 'split')) {
    for (const arm of ['reference', 'empty', 'group', 'child', 'both']) {
      const match = r => r.id === t.id && r.provider === arm
      const work = activity.find(match), delta = deltas.find(match)
      const first = lane => entries.find(r => match(r) && r.type === lane)?.first
      const drops = removals(samples.filter(match), t.family === 'd' ? 5 : 8)
      const erased = events.filter(r => match(r) && +r.erases)
      assert.ok(erased.every(r => r.erases === '1'))
      assert.deepEqual(erased.map(r => +r.beat), drops)
      total += drops.length
      if (arm === 'reference' || arm === 'empty') continue
      assert.deepEqual([first('e2'), delta.first_entry, delta.first_state], ['100', '100', '100'])
      if (arm === 'child') {
        assert.deepEqual(entries.filter(match).map(r => r.type), ['e2'])
        assert.equal(delta.same_play, 'true')
        continue
      }
      assert.equal(first('e5'), work.first_reclaim)
      if (delta.same_play === 'true') continue
      changed++
      const k = delta.first_inventory
      assert.deepEqual([first('x2'), first('n0'), delta.first_offer], [k, k, k])
      assert.equal(+delta.first_credit, +k + 1)
    }
  }
  assert.deepEqual([total, changed], [195, 10])
  const original = id => activity.find(r => r.id === id && r.provider === 'reference')
  assert.deepEqual([original('droot').first_credit, original('droot').first_empty], ['126', '130'])
  assert.deepEqual([original('earlydquiet').first_credit, original('earlydquiet').first_empty], ['-', '53'])
  const held = table('T72/comparison').find(r => r.id === 'ohold')
  assert.deepEqual([held.first_action, held.first_inventory, held.first_credit], ['227', '229', '230'])
})

test('T70 split payments follow individual removals on both generated designs', () => {
  const samples = table('T70/samples')
  const queues = table('T70/activity').filter(r => +r.requests > 1)
  assert.equal(queues.length, 12)
  let total = 0
  for (const q of queues) {
    const rows = samples.filter(r => r.case === q.case && r.provider === q.provider)
    total += removals(rows, +q.requests).length
  }
  assert.equal(total, 78)
})
