import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const sha = text => createHash('sha256').update(text).digest('hex')
const names = ['inputs', 'pins', 'roles', 'receipts', 'actors', 'economy', 'events', 'samples', 'comparisons', 'changes', 'checks', 'parity', 'paired']
const pinned = {
  "server": "d7ebf767c4ab903b487662f63e189365309813f57494b02aa9bf6df14c84396b",
  "reader": "4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284",
  "registry": "1694d4c3fe376491dd5f8bc987a49a1d554b75bcd42698cfca1fe34e37844da6",
  "driver.lua": "d661c01aa890fe86067bc73428352fd45954e7de22f009f89fea898d4c34f960",
  "unit-observer.lua": "542642c2ed64ea5f65a805b0566fd52a94b2e090c8972a232651f9254d871c3f"
}
const published = {
  "inputs": "9574aa8048543746545156b2e68a8ef0298dad27811f82477583104aa2a4d425",
  "pins": "90e48faf646570f9d12f51cf877c1a15c326676987185f2da42347437a73cb9a",
  "roles": "4c49160b6359df83ee321c7149b927c2eb3578f3b8e945f3ec4352eb0710b349",
  "receipts": "ab7f9d73eebaecfbb4f744a15e5dfdce3e0027455a4a5a1bf2b3125f89148372",
  "actors": "ec004eddc3f872ef65a531690d16000de1eb9742c6e5886086c069a039d713b6",
  "economy": "ccefcc3f62b909dca2c628049aa77d20a59481f0a2a38176ccdc8057180d0557",
  "events": "2a90d82adb5d597913c63b0d9f70a326f61549ec6192c1d6ac2965ef0461d765",
  "samples": "4ab204f53d662f4dfab32f0ae22094c4a6db7fc59f23cf54b36cf26652cc8eff",
  "comparisons": "6220e3118b32002eea2623575428760d9ac45def5bcccc32cf16f2eb0317b165",
  "changes": "a578ab56b64dbc9ffcb3cf75956507e90bde14811ae97a842d09cf257a2ee21e",
  "checks": "4dfe0823213a0d3faf8ef373eec44b6bde0fa32b8d9bf391fff84201034d8283",
  "parity": "7683b99703dfd3ae221872cfea59942d6791f9631b35e6c0d41fb9d2502d1459",
  "paired": "c70df978d5fce9bf00f972639f0e10e2b1f2779a5cd25925c4f894058e568d20"
}
const sides = [
  [
    "reference",
    "-",
    "-"
  ],
  [
    "empty",
    "-",
    "-"
  ],
  [
    "sim8",
    "0e58f9873f25133c6b30304cf3267cc59fe475d5e8c9c79bdab91ac622d5d720",
    "-"
  ],
  [
    "forward",
    "1da8784c454a8cc0083d39e2000b2b9007bfe609d9788222b534bf807d375d70",
    "-"
  ],
  [
    "f3",
    "feef08336519ea7972d63eba1d04b1c0f35b1e228322e47a9254c4d9bf1b9cef",
    "-"
  ],
  [
    "pilot",
    "ad14f87182a8fd1e3f4b79ebca3e4cd5a095512c28a54d623b7b7f77ea22317a",
    "-"
  ],
  [
    "rebased",
    "46caf728969a8297be4b75ed4fe5cbb81f305874487e6f5b3e479d8947892cae",
    "-"
  ],
  [
    "response",
    "660e7514721a33c96e9521edcfdf668e40c0d68f84775d15bdf6b8cc7e22d8f2",
    "-"
  ],
  [
    "walk",
    "-",
    "4c6522cdab07e77e8b25003bd0b62035e2763e8def0cdba502dc53aab439e5f7"
  ],
  [
    "sim8walk",
    "0e58f9873f25133c6b30304cf3267cc59fe475d5e8c9c79bdab91ac622d5d720",
    "4c6522cdab07e77e8b25003bd0b62035e2763e8def0cdba502dc53aab439e5f7"
  ],
  [
    "forwardwalk",
    "1da8784c454a8cc0083d39e2000b2b9007bfe609d9788222b534bf807d375d70",
    "4c6522cdab07e77e8b25003bd0b62035e2763e8def0cdba502dc53aab439e5f7"
  ],
  [
    "f3walk",
    "feef08336519ea7972d63eba1d04b1c0f35b1e228322e47a9254c4d9bf1b9cef",
    "4c6522cdab07e77e8b25003bd0b62035e2763e8def0cdba502dc53aab439e5f7"
  ],
  [
    "responsewalk",
    "660e7514721a33c96e9521edcfdf668e40c0d68f84775d15bdf6b8cc7e22d8f2",
    "90338130fa5ea567d72fcceeddfd670579f4f1deeb3504a3f66ce5c30997e2a1"
  ]
]
const plan = {
  "front": [
    "reference",
    "empty",
    "sim8",
    "forward",
    "f3",
    "pilot",
    "rebased",
    "response"
  ],
  "idle": [
    "reference",
    "empty",
    "sim8",
    "forward",
    "f3",
    "response"
  ],
  "turnplus": [
    "reference",
    "empty",
    "sim8",
    "forward",
    "f3",
    "response"
  ],
  "turnminus": [
    "reference",
    "empty",
    "sim8",
    "forward",
    "f3",
    "response"
  ],
  "reverse": [
    "reference",
    "empty",
    "sim8",
    "forward",
    "f3",
    "response"
  ],
  "power": [
    "reference",
    "empty",
    "sim8",
    "forward",
    "f3",
    "response"
  ],
  "shift": [
    "reference",
    "empty",
    "sim8",
    "forward",
    "f3",
    "response"
  ],
  "oblique": [
    "reference",
    "empty",
    "sim8",
    "forward",
    "f3",
    "response"
  ],
  "travel": [
    "reference",
    "empty",
    "sim8",
    "forward",
    "f3",
    "walk",
    "sim8walk",
    "forwardwalk",
    "f3walk",
    "responsewalk"
  ],
  "low": [
    "reference",
    "empty",
    "f3",
    "rebased",
    "response"
  ],
  "auditone": [
    "reference",
    "empty",
    "sim8",
    "f3",
    "response"
  ],
  "audittwo": [
    "reference",
    "empty",
    "sim8",
    "f3",
    "response"
  ],
  "auditthree": [
    "reference",
    "empty",
    "sim8",
    "f3",
    "response"
  ],
  "auditfour": [
    "reference",
    "empty",
    "sim8",
    "f3",
    "response",
    "sim8walk",
    "f3walk",
    "responsewalk"
  ]
}
function table(name) {
  const [header, ...lines] = read(name + '.tsv').trimEnd().split('\n')
  const fields = header.split('\t')
  assert.equal(fields.length, new Set(fields).size)
  return lines.map(line => {
    const tokens = line.split('\t')
    assert.equal(tokens.length, fields.length)
    assert(tokens.every(x => /^[a-zA-Z0-9_.+-]+$/.test(x)))
    return Object.fromEntries(fields.map((key, i) => [key, tokens[i]]))
  })
}

const load = () => Object.fromEntries(names.map(name => [name, table(name)]))
const one = rows => { assert.equal(rows.length, 1); return rows[0] }
const subset = (rows, id, arm) => rows.filter(row => row.case === id && (!arm || row.arm === arm))
const total = (rows, key) => rows.reduce((sum, row) => sum + Number(row[key]), 0)
const first = (rows, key) => rows.length ? String(Math.min(...rows.map(row => +row[key]))) : '-'
const finite = x => x !== '' && Number.isFinite(Number(x))

function receipts(db) {
  assert.deepEqual(Object.fromEntries(db.pins.map(r => [r.name, r.sha256])), pinned)
  assert.equal(db.pins.length, Object.keys(pinned).length)
  assert.deepEqual(db.roles.map(r => [r.arm, r.level_zero, r.walk]), sides)
  assert.deepEqual(db.inputs.map(r => r.case), Object.keys(plan))
  for (const name of names.filter(name => !['pins', 'roles'].includes(name))) {
    for (const row of db[name]) {
      assert(Object.hasOwn(plan, row.case))
      if (row.arm) assert(plan[row.case].includes(row.arm))
    }
  }
  for (const name of ['driver.lua', 'unit-observer.lua']) assert.equal(sha(read(name)), pinned[name])
  for (const item of db.inputs) {
    const receipt = one(subset(db.receipts, item.case))
    assert(Object.values(receipt).slice(1).every(v => /^[a-f0-9]{64}$/.test(v) || v === '-'))
    const angle = Number(item.yaw) * Math.PI / 360
    const q = [0, Number(Math.sin(angle).toPrecision(10)), 0, Number(Math.cos(angle).toPrecision(10))]
    const values = { origin: [item.x, item.y, item.z].join(', '), orientation: q.join(', '),
      site: [item.tx, item.y, item.tz].join(', '), target: item.target, stop: item.stop }
    const expand = name => read(name).replace(/@([a-z]+)/g, (_, key) => values[key])
    const clean = expand('driver.lua')
    assert.equal(receipt.clean, sha(clean))
    assert.equal(receipt.army, sha(clean.replace('observe = false', 'observe = true')))
    assert.equal(receipt.units, item.target === '-' ? '-' : sha(expand('unit-observer.lua')))
    assert.equal(item.order, item.target === '-' ? 'idle' : 'issued')
    assert.equal(item.y, item.case === 'low' ? '0' : '16')
  }
  assert.equal(new Set(db.receipts.map(r => r.recording)).size, db.inputs.length)
}

function activity(db, s) {
  const id = s.case, end = +s.stop
  const units = subset(db.actors, id)
  const events = subset(db.events, id)
  const economy = one(subset(db.economy, id))
  const names = s.target === '-' ? ['url0001'] : ['url0001', s.target, 'ura0001o', 'ura0002o']
  assert.deepEqual(units.map(r => r.unit), names)
  const [cmd, target, ...partners] = units
  assert.deepEqual(events.filter(r => r.lane === 'c').map(r => r.beat + ' ' + r.id), ['31 10000000', '31 10100000'])
  assert.equal(events.filter(r => r.lane === 'u').length, units.length)
  for (const r of events) {
    assert.match(r.digest, /^[a-f0-9]{16}$/)
    assert.match(r.id, /^[01][0-9a-f]{7}$/)
    assert(+r.beat >= 0 && +r.beat <= end)
    assert(['c', 'u', 'd', 'x'].includes(r.lane))
  }
  for (const [i, u] of units.entries()) {
    assert.equal(+u.id, i)
    const changes = events.filter(r => r.id === u.id.padStart(8, '0'))
    assert.equal(one(changes.filter(r => r.lane === 'u')).beat, u.born)
    const removals = changes.filter(r => r.lane === 'd' || r.lane === 'x')
    assert.equal(u.removed, removals.length ? one(removals).beat : '-')
    assert.equal(u.last_seen, u.removed === '-' ? s.stop : u.removed)
    assert.equal(+u.observations, +u.last_seen - +u.first_seen + 1)
    assert.equal(u.attached, '-')
    assert.equal(u.different_parent, '-')
    assert.equal(u.focus_1, u.matching_work)
    if (u.first_focus_1 !== '-') assert.equal(+u.focus_1, +u.last_focus_1 - +u.first_focus_1 + 1)
  }
  assert.equal(+economy.observations, end - 29)
  assert.equal(cmd.first_seen, '30')
  assert.equal(cmd.hp_first, cmd.hp_last)
  if (!target) {
    assert.equal(cmd.first_build, '-')
    assert.equal(economy.usage_ticks, '0')
    return
  }
  assert.equal(cmd.first_focus_1, target.born)
  assert.equal(target.first_seen, target.born)
  assert.equal(target.first_under, target.born)
  assert.equal(cmd.first_work, target.first_progress)
  assert.equal(+target.first_progress, +target.born + 2)
  assert.equal(+economy.usage_first, +target.born + 1)
  assert.equal(+economy.usage_ticks, +economy.usage_last - +economy.usage_first + 1)
  assert.equal(economy.usage_last, target.full === '-' ? s.stop : target.full)
  assert.equal(target.fraction_first, '0')
  assert.equal(target.fraction_last === '1', target.full !== '-')
  assert(+target.hp_last > +target.hp_first)
  for (const u of partners) {
    assert.equal(u.born, target.born)
    assert.equal(+u.first_seen, +u.born + 1)
    assert.equal(u.hp_first, '30')
    assert.equal(u.hp_last, '30')
    assert.equal(u.first_build, '-')
    assert(+u.first_focus_1 > +target.first_progress)
    assert.equal(u.first_focus_1, u.first_work)
    assert.equal(u.last_focus_1, u.last_work)
    assert.equal(u.last_focus_1, cmd.last_focus_1)
    if (u.removed !== '-') assert(+u.first_move > +target.full && +u.first_move <= +u.removed)
  }
}

function checkArm(db, s, row) {
  const [id, arm] = [s.case, row.arm]
  const reference = arm === 'reference'
  const end = +s.stop
  const actors = subset(db.actors, id)
  const controls = subset(db.samples, id, 'reference')
  const samples = subset(db.samples, id, arm)
  const changes = subset(db.changes, id, arm)
  const birth = subset(db.events, id)
  const schedule = subset(db.checks, id, 'reference')
  const diff = reference ? [] : subset(db.checks, id, arm)
  const models = one(db.roles.filter(x => x.arm === arm))
  const pair = subset(db.paired, id, arm)
  const record = one(subset(db.receipts, id)).recording
  const passes = ['clean', 'army']
  if (reference) passes.unshift('live')
  if (s.target !== '-') passes.push('units')
  assert.deepEqual(pair.map(r => r.pass), passes)
  const clean = one(pair.filter(r => r.pass === 'clean'))
  const control = one(subset(db.paired, id, 'reference').filter(r => r.pass === 'clean'))
  const native = ['state', 'checks', 'views', 'entries']
  for (const p of pair) {
    assert.equal(p.recording, record)
    for (const k of native) {
      if (p.pass === 'live' && !['state', 'checks'].includes(k)) {
        assert.equal(p[k], '-')
        continue
      }
      assert.match(p[k], /^[a-f0-9]{64}$/)
      assert.equal(p[k], clean[k])
      const field = {state:'state_n', checks:'check_n', views:'view_n', entries:'entry_n'}[k]
      assert.equal(p[k] === control[k], row[field] === '0')
    }
    for (const k of ['economy', 'activity', 'world']) {
      if (['clean', 'live'].includes(p.pass)) {
        assert.equal(p[k], '-')
        continue
      }
      assert.match(p[k], /^[a-f0-9]{64}$/)
      const base = one(subset(db.paired, id, 'reference').filter(r => r.pass === p.pass))
      const match = k !== 'world' || p.pass === 'army' || row.sample_n === '0'
      assert.equal(p[k] === base[k], match)
    }
  }
  const walk = actors[0].first_move !== '-'
  assert.equal(row.read, (models.level_zero === '-' ? 'R' : 'G') + (walk ? (models.walk === '-' ? 'R' : 'G') : '-'))
  if (!walk) assert.equal(models.walk, '-')
  assert.equal(+row.states, end + 1)
  assert.equal(row.states, row.views)
  assert.equal(+row.scheduled, Math.floor(end / 50) + 1)
  assert.equal(+row.registry, 5334)
  assert.equal(+row.observers, s.target === '-' ? 1 : 2)
  assert.equal(+row.economies, end - 29)
  assert.equal(+row.units, total(actors, 'observations'))
  assert.equal(+row.events, birth.length)
  assert(+row.entries > +row.states)
  assert.equal(row.entries, one(subset(db.comparisons, id, 'reference')).entries)
  assert.equal(+row.samples, samples.length)
  assert.equal(samples.length, actors.length + (s.target === '-' ? 0 : 1))
  assert.equal(new Set(samples.map(r => r.id + r.event)).size, samples.length)
  const different = []
  const spatial = ['x', 'y', 'z', 'qx', 'qy', 'qz', 'qw', 'heading']
  for (const sample of samples) {
    const u = one(actors.filter(x => x.id === sample.id))
    const control = one(controls.filter(x => x.id === sample.id && x.event === sample.event))
    assert.equal(sample.unit, u.unit)
    assert(['first', 'start'].includes(sample.event))
    if (sample.event === 'start') assert.equal(sample.id, '0')
    assert.equal(sample.tick, sample.event === 'start' ? actors[1].born : u.first_seen)
    assert(spatial.every(k => finite(sample[k])))
    const length = Math.hypot(...['qx', 'qy', 'qz', 'qw'].map(k => +sample[k]))
    assert(Math.abs(length - 1) < 1e-5)
    if (sample.event === 'first' && sample.id === '0') {
      assert.deepEqual([sample.x, sample.y, sample.z], [s.x, s.y, s.z])
    }
    if (spatial.some(k => sample[k] !== control[k])) {
      assert(['2', '3'].includes(sample.id))
      different.push(sample)
    }
  }
  assert.equal(+row.sample_n, different.length)
  assert.equal(row.sample_first, first(different, 'tick'))
  assert.equal(schedule.length, +row.scheduled)
  for (const [index, check] of schedule.entries()) {
    assert.equal(+check.beat, index * 50)
    assert.match(check.check, /^[0-9a-f]{32}$/)
  }
  assert.equal(new Set(diff.map(x => x.beat)).size, diff.length)
  for (const check of diff) {
    assert.match(check.check, /^[0-9a-f]{32}$/)
    assert.notEqual(check.check, one(schedule.filter(x => x.beat === check.beat)).check)
  }
  assert.equal(+row.check_n, diff.length)
  assert.equal(row.check_first, first(diff, 'beat'))
  assert.equal(row.check_n, row.mismatches)
  assert.equal(new Set(changes.map(r => r.lane + r.id)).size, changes.length)
  for (const c of changes) {
    assert.equal(c.lane, 'e')
    assert(['00000002', '00000003', '50000000'].includes(c.id))
    assert(+c.first >= 0 && +c.last <= end && +c.count > 0 && +c.count <= +c.last - +c.first + 1)
    if (c.id[0] === '0') {
      const u = actors[+c.id]
      assert(+c.first >= +u.born)
      if (u.removed !== '-') assert(+c.last < +u.removed)
    }
  }
  const other = changes.filter(c => c.id[0] !== '5')
  for (const [key, rows] of [['entry', changes], ['nonbeam', other]]) {
    assert.equal(+row[key + '_n'], total(rows, 'count'))
    assert.equal(row[key + '_first'], first(rows, 'first'))
  }
  assert.equal(row.state_first, row.entry_first)
  assert.equal(row.view_first, row.entry_first)
  assert.equal(row.view_n, row.state_n)
  assert(+row.state_n <= +row.states && +row.state_n <= +row.entry_n)
  for (const key of ['army', 'event', 'unit', 'economy']) {
    assert.equal(row[key + '_n'], '0')
    assert.equal(row[key + '_first'], '-')
  }
  if (reference || arm === 'empty') {
    assert.equal(changes.length + different.length + diff.length, 0)
  }
}

function validate(db) {
  receipts(db)
  for (const s of db.inputs) {
    activity(db, s)
    const comparisons = subset(db.comparisons, s.case)
    assert.deepEqual(comparisons.map(r => r.arm), plan[s.case])
    for (const row of comparisons) {
      checkArm(db, s, row)
      const parity = subset(db.parity, s.case, row.arm)
      if (!['response', 'responsewalk'].includes(row.arm)) {
        assert.equal(parity.length, 0)
        continue
      }
      assert.deepEqual(parity.map(r => r.family), ['beam', 'other'])
      assert.equal(total(parity, 'entries'), +row.entries)
      const old = one(comparisons.filter(r => r.arm === (row.arm === 'response' ? 'f3' : 'f3walk')))
      for (const p of parity) {
        assert.equal(p.prior, old.arm)
        const count = r => p.family === 'beam' ? +r.entry_n - +r.nonbeam_n : +r.nonbeam_n
        assert.equal(+p.prior_failed, count(old))
        assert.equal(+p.prior_failed, +p.fixed + +p.failed_both)
        assert.equal(count(row), +p.gained + +p.failed_both)
        assert(+p.different_failed <= +p.failed_both)
        if (p.gained === '0') assert.equal(p.first_gained, '-')
        if (s.series !== 'hold') assert.equal(p.gained, '0')
      }
      if (s.series !== 'hold' && s.series !== 'movement') {
        assert.equal(row.nonbeam_n, '0')
        assert.equal(row.sample_n, '0')
      }
    }
  }
  const pick = arm => one(subset(db.comparisons, 'front', arm))
  assert.equal(pick('f3').nonbeam_first, '55')
  assert.equal(pick('pilot').sample_n, '2')
  assert.equal(pick('rebased').sample_n, '2')
  assert.equal(pick('response').state_n, '0')
  assert.equal(one(subset(db.comparisons, 'low', 'response')).state_n, '0')
  assert.equal(one(subset(db.comparisons, 'travel', 'f3')).nonbeam_n, '0')
  assert.equal(one(subset(db.comparisons, 'travel', 'f3walk')).nonbeam_first, '177')
}

test('T30 inputs, scripts, model identities and paired measurements', () => validate(load()))
test('T30 published datasets retain their exact identities', () => {
  for (const name of names) assert.equal(sha(read(name + '.tsv')), published[name])
})

const mutations = {
  'missing scheduled check': db => db.checks.shift(),
  'omitted primary arm': db => db.comparisons.shift(),
  'incorrect model': db => { db.roles[2].level_zero = '0'.repeat(64) },
  'unverified recording': db => { db.receipts[0].recording = db.receipts[1].recording },
  'changed accepted input': db => { db.inputs[0].yaw = '1' },
  'ignored unit birth': db => db.events.splice(4, 1),
  'beam masks unit difference': db => { db.changes[0].id = '50000000' },
  'incorrect onset': db => { one(subset(db.comparisons, 'front', 'f3')).state_first = '56' },
  'changed observation pass': db => { db.paired[3].entries = '0'.repeat(64) },
  'lost observer': db => { db.comparisons[0].observers = '1' },
  'incorrect registration': db => { db.comparisons[0].registry = '5333' },
  'unpaired focus': db => { db.actors[2].matching_work = '0' },
  'unobserved attachment': db => { db.actors[2].attached = '55' },
  'resource onset changed': db => { db.economy[0].usage_first = '55' },
  'bad regression count': db => { db.parity[0].gained = '1' },
  'wrong sample elevation': db => { one(subset(db.samples, 'front', 'response').filter(r => r.id === '2')).y = '0' }
}
for (const [name, mutate] of Object.entries(mutations)) {
  test('reject ' + name, () => {
    const data = load()
    mutate(data)
    assert.throws(() => validate(data), { name: 'AssertionError' })
  })
}
