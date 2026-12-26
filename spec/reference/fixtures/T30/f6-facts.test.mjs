import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const tables = {
  "arms": "5dfea2840f8f8f6570d3ee7c322f5c9e2edf38994ef763048c3ff274290f8a46",
  "scenes": "60a499c13bb56627eff0d4a512ce39c98c9b466bc109df67c0bb2fcc09472463",
  "passes": "62db43ce98d425b7727ee44724d3ced8564ab672c479c676abbebf09cdcc7f18",
  "deltas": "479201460a65e472a2ed2d5084a6a5aa1ec16637c985eb6862fca1e098de978c"
}
const scenes = {
  "front": [
    "primary",
    420,
    "e21b4a2a6f73b51f8fce4a9117037a6cd3ee4804cb428e6eacecde0ddbd32124"
  ],
  "idle": [
    "primary",
    140,
    "6c3a432f7573761246e372e8b5341929ea35367b10f5e5f1973c2788c58b267d"
  ],
  "turnplus": [
    "primary",
    140,
    "ece0491c45efdc4a7fc989ad84e90035adfee91c7df1c046d3fa28f12be2cd03"
  ],
  "turnminus": [
    "primary",
    140,
    "329a04e399d26ce24ce5749ce140032a0cc7839abfd367be0f2e70da4e04d951"
  ],
  "reverse": [
    "primary",
    420,
    "54f6258545766f7a4e4c5003504801280d563f9588846e128709be21357bf7c8"
  ],
  "power": [
    "alternate",
    240,
    "bca5340c5835a756c8f05731aa1e65ae3a4141e9d1c0cb0519a62f37a1202916"
  ],
  "shift": [
    "primary",
    140,
    "ddc6d128b7ad1d8216cd56efb85a109d5aa86bba107a3ce56449e53986505e61"
  ],
  "oblique": [
    "primary",
    140,
    "64e9da0447eea28ed272c0ba0878f9b34dd44d3f2701eff1c9e95a441422386a"
  ],
  "travel": [
    "movement",
    560,
    "cc179bb17eaf698fd9bbf1cd2cd03399440ec1517c05955472565ac68a9025e8"
  ],
  "low": [
    "level",
    140,
    "d4e1ffdc50e95f9548e7c4ef885098626e6cc6e330f4b7e3e2fcda485908e6eb"
  ],
  "auditone": [
    "hold",
    140,
    "f203e6dce990dd033134d708712c4f8961846d4c2805bfe35211873e5c7ff7b8"
  ],
  "audittwo": [
    "hold",
    140,
    "75526a3c90a3d330506b1092b55aad2fa5c8f0218f3fb062a4ff8187aa743351"
  ],
  "auditthree": [
    "hold",
    260,
    "dbdc4e29a61b851913d4529a20c2dfb34156340a53ab7f05469ff7aa5b34ae9a"
  ],
  "auditfour": [
    "hold",
    560,
    "0a9d6bfb89d286b20d92f1108bfd77db990db534b91d0c13e4558abdfab134e5"
  ]
}
const identity = {
  "reference": [
    "-",
    "-"
  ],
  "empty": [
    "-",
    "-"
  ],
  "f5": [
    "660e7514721a33c96e9521edcfdf668e40c0d68f84775d15bdf6b8cc7e22d8f2",
    "-"
  ],
  "f5walk": [
    "660e7514721a33c96e9521edcfdf668e40c0d68f84775d15bdf6b8cc7e22d8f2",
    "90338130fa5ea567d72fcceeddfd670579f4f1deeb3504a3f66ce5c30997e2a1"
  ],
  "f6": [
    "8751372f3028cf9ad714c85abf37fdf7a9422fde7d4e48c6d3d2a9c4d04dd615",
    "-"
  ],
  "f6walk": [
    "8751372f3028cf9ad714c85abf37fdf7a9422fde7d4e48c6d3d2a9c4d04dd615",
    "90338130fa5ea567d72fcceeddfd670579f4f1deeb3504a3f66ce5c30997e2a1"
  ]
}
const text = name => readFileSync(new URL('f6-' + name + '.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const sha = source => createHash('sha256').update(source).digest('hex')
const digest = values => sha(values.join('\n') + '\n')
const single = rows => { assert.equal(rows.length, 1); return rows[0] }
const count = v => { assert.match(v, /^(0|[1-9]\d*)$/); return Number(v) }

function load() {
  return Object.fromEntries(Object.keys(tables).map(name => {
    const [head, ...rows] = text(name).trimEnd().split('\n')
    const keys = head.split('\t')
    assert.equal(new Set(keys).size, keys.length)
    return [name, rows.map(line => {
      const parts = line.split('\t')
      assert.equal(parts.length, keys.length)
      assert(parts.every(p => /^[a-z0-9_R-]+$/i.test(p)))
      return Object.fromEntries(keys.map((key, i) => [key, parts[i]]))
    })]
  }))
}

function checkDeltas(rows, item, control, current) {
  const fields = ['states', 'checks', 'views', 'beam', 'other', 'events', 'activity', 'economy', 'samples']
  assert.deepEqual(rows.map(row => row.stream), fields)
  const byName = Object.fromEntries(rows.map(row => [row.stream, row]))
  const n = (stream, key) => count(byName[stream][key])
  assert.equal(n('beam', 'rows') + n('other', 'rows'), count(item.entries))
  for (const row of rows) {
    const total = count(row.rows)
    const prior = count(row.prior_count), next = count(row.next_count)
    const fixed = count(row.fixed), gained = count(row.gained)
    const both = count(row.both), changed = count(row.changed)
    assert.equal(gained, 0)
    assert.equal(prior, fixed + both)
    assert.equal(next, gained + both)
    assert(fixed + gained + both <= total)
    assert(changed <= both)
    for (const [number, first] of [[prior, row.prior_first], [next, row.next_first],
      [fixed, row.first_fixed], [gained, row.first_gained], [changed, row.first_changed]]) {
      if (number === 0) assert.equal(first, '-')
      else {
        assert(count(first) <= count(item.stop))
        if (row.stream === 'checks') assert.equal(+first % 50, 0)
      }
    }
    if (['states', 'checks', 'views'].includes(row.stream)) {
      assert.equal(row.rows, item[row.stream])
      const key = row.stream === 'states' ? 'state' : row.stream
      assert.equal(current[key] === control[key], fixed + gained + changed === 0)
    }
    if (['events', 'activity', 'economy'].includes(row.stream)) {
      assert.equal(prior + next, 0)
    }
    if (row.stream !== 'beam' && !['states', 'checks', 'views'].includes(row.stream)) {
      assert.equal(fixed + gained + changed, 0)
    }
  }
  assert.equal(n('checks', 'prior_count'), count(control.check_fail))
  assert.equal(n('checks', 'next_count'), count(current.check_fail))
  assert.equal(current.entries === control.entries,
    n('beam', 'fixed') + n('beam', 'gained') + n('beam', 'changed') === 0)
  for (const side of ['prior', 'next']) {
    const first = ['beam', 'other'].map(stream => byName[stream][side + '_first']).filter(x => x !== '-')
    assert.equal(byName.states[side + '_first'], first.length ? String(Math.min(...first.map(Number))) : '-')
    assert.equal(byName.states[side + '_first'], byName.views[side + '_first'])
    assert.equal(byName.states[side + '_count'], byName.views[side + '_count'])
    if (current.arm === 'f6') {
      assert.equal(n('other', side + '_count'), 0)
      assert.equal(n('samples', side + '_count'), 0)
    } else {
      assert.equal(n('other', side + '_count'), 626)
      assert.equal(n('samples', side + '_count'), 2)
    }
  }
}

function validate(data) {
  assert.deepEqual(data.arms.map(r => r.arm), Object.keys(identity))
  for (const role of data.arms) assert.deepEqual([role.model, role.walk], identity[role.arm])
  assert.deepEqual(data.scenes.map(r => r.case), Object.keys(scenes))
  for (const row of [...data.deltas, ...data.passes]) assert(Object.hasOwn(scenes, row.case))
  for (const item of data.scenes) {
    const id = item.case
    assert.deepEqual([item.series, count(item.stop), item.recording], scenes[id])
    const moving = ['travel', 'auditfour'].includes(id)
    const idle = id === 'idle'
    assert.equal(item.reads, moving ? 'model_walk' : 'model')
    assert.equal(count(item.states), count(item.stop) + 1)
    assert.equal(count(item.checks), Math.floor(count(item.stop) / 50) + 1)
    assert.equal(item.states, item.views)
    assert(count(item.entries) > count(item.states))
    const expected = ['reference', 'empty', 'f5', 'f6', ...(moving ? ['f5walk', 'f6walk'] : [])]
    const passes = data.passes.filter(row => row.case === id)
    assert.deepEqual(passes.map(row => row.arm), expected)
    const [ref, empty] = passes
    assert.equal(ref.clean, empty.clean)
    assert.equal(ref.check_fail, '0')
    assert.equal(empty.check_fail, '0')
    for (const p of passes) {
      const kind = identity[p.arm]
      const resolution = (kind[0] === '-' ? 'R' : 'G') + (moving ? (kind[1] === '-' ? 'R' : 'G') : '-')
      assert.equal(p.read, resolution)
      assert.equal(p.origin, p.arm.startsWith('f6') || (id === 'travel' && p.arm === 'f5') ? 'new' : 't30')
      assert.equal(count(p.registry), 5334)
      assert.equal(count(p.observers), idle ? 1 : 2)
      for (const key of ['state', 'checks', 'views', 'entries', 'events', 'activity', 'sample']) {
        assert.match(p[key], /^[0-9a-f]{64}$/)
      }
      assert.equal(p.clean, digest([p.state, p.checks, p.views, p.entries]))
      assert.equal(p.clean, p.army)
      assert.equal(p.ids, idle ? '-' : p.clean)
      assert.equal(p.events, ref.events)
      assert.equal(p.activity, ref.activity)
      assert.equal(p.sample === ref.sample, !p.arm.endsWith('walk'))
    }
    const differences = data.deltas.filter(row => row.case === id)
    assert.equal(differences.length, moving ? 18 : 9)
    for (const arm of moving ? ['f6', 'f6walk'] : ['f6']) {
      const control = single(passes.filter(p => p.arm === arm.replace('f6', 'f5')))
      const current = single(passes.filter(p => p.arm === arm))
      const diff = differences.filter(r => r.arm === arm)
      checkDeltas(diff, item, control, current)
      for (const [p, side] of [[control, 'prior_count'], [current, 'next_count']]) {
        for (const [key,stream] of [['state','states'], ['checks','checks'], ['views','views'], ['sample','samples']]) {
          assert.equal(p[key] === ref[key], single(diff.filter(r => r.stream === stream))[side] === '0')
        }
      }
    }
  }
}

test('F6 controls, observer coverage, comparison counts and public activity', () => validate(load()))
test('F6 retained measurements and total improvements', () => {
  const d = load()
  const rowsByStream = key => d.deltas.filter(r => r.stream === key)
  const sum = (list, k) => list.reduce((n, r) => n + count(r[k]), 0)
  for (const [stream, fixed, changed] of [['states', 331, 1075], ['checks', 9, 18], ['beam', 353, 1053]]) {
    const list = rowsByStream(stream)
    assert.equal(list.length, 16)
    assert.equal(sum(list, 'fixed'), fixed)
    assert.equal(sum(list, 'changed'), changed)
  }
  const current = d.passes.filter(r => r.origin === 'new')
  assert.equal(current.length, 17)
  assert.equal(sum(current, 'observers') + current.length, 50)
  const still = rowsByStream('states').filter(r => !['travel', 'auditfour'].includes(r.case))
  assert.deepEqual(still.filter(r => r.fixed !== '0').map(r => [r.case, r.prior_first, r.next_first, r.fixed]), [['shift', '15', '54', '39']])
})

test('F6 portable table identities', () => {
  for (const [name, expected] of Object.entries(tables)) assert.equal(sha(text(name)), expected)
})
const bad = {
  'changed candidate': d => { d.arms.find(r => r.arm === 'f6').model = '0'.repeat(64) },
  'wrong walking provider': d => { d.arms.find(r => r.arm === 'f6walk').walk = '-' },
  'missing held-out case': d => d.scenes.pop(),
  'mismatched recording': d => { d.scenes[0].recording = d.scenes[1].recording },
  'altered registry': d => { d.passes[1].registry = '5333' },
  'inactive model': d => { d.passes[3].read = 'R-' },
  'lost original pass': d => d.passes.shift(),
  'observer mismatch': d => { d.passes[3].ids = '0'.repeat(64) },
  'lost check': d => { d.scenes[0].checks = '1' },
  'hidden activity difference': d => { d.passes.at(-1).activity = '0'.repeat(64) },
  'wrong count of previously incorrect entries': d => { d.deltas[0].both = '1' },
  'untracked change of non-beam entries': d => { d.deltas.find(r => r.stream === 'other').first_gained = '30' },
  'missing walking comparison': d => { d.deltas.splice(d.deltas.findIndex(r => r.arm === 'f6walk'), 1) }
}
for (const [name, mutate] of Object.entries(bad)) {
  test('reject ' + name, () => {
    const d = load()
    mutate(d)
    assert.throws(() => validate(d), { name: 'AssertionError' })
  })
}
