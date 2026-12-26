import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const sha = text => createHash('sha256').update(text).digest('hex')
const names = ['inputs', 'pins', 'roles', 'receipts', 'actors', 'economy', 'events', 'samples', 'comparisons', 'changes', 'checks', 'parity', 'paired', 'operations']
const pinned = {
  "server": "d7ebf767c4ab903b487662f63e189365309813f57494b02aa9bf6df14c84396b",
  "reader": "4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284",
  "registry": "1694d4c3fe376491dd5f8bc987a49a1d554b75bcd42698cfca1fe34e37844da6",
  "settings": "38e8d506d40acb541c4d3f4c9836abb7e478ba03a26527ce54b17ad9af5e4034",
  "sim11": "4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7",
  "driver": "74352b46cd5cda1c49b228abc4b875649f432350f8b1274e8a5b8485da8e9138",
  "profile": "8910f990792cf406a4dee7cfa069d1406802cd8f70fa777e37331e2ae93965e7"
}
const published = {
  "inputs": "bd18a207f760abd69faed771762d24a222d77585b47bb52034fbcd387989de32",
  "roles": "5c502b1125d35e0cacbfa39ef306827d879bd01b64180f993eb8346f490c3b91",
  "receipts": "e5b669ee4d82f7441fef99642d956ccbe4e607fba97245ce4b0cc7c1bdd793b2",
  "actors": "a0c4a35cc60069c887ad26f4f17dcddcb80dde8fbc611553dc63bbd3475cd1fb",
  "economy": "d35db9c191a9816b98eda8dffe94500ac7592eca621cd5d508ae9381f8799e76",
  "events": "0077177a534faec6928ab236535058eed0f4f2cf8dc626b8b50c22f99c2c1de9",
  "samples": "a0cd2a50e902e04cdc06a7cb9b14af520f74be6c95002f39958cf5793b9cc70d",
  "comparisons": "8f006d11ca385f3fb40d9dd6a27cb2d393b35373c19c23ac55a4567f824783a7",
  "changes": "1223f0894e32bb1f507b6497a352ab0bb074ce3fd677290edfb735096b306cfe",
  "checks": "1cad0842ba96f54561ebb9b12a167e4dd39f3d688f13621ac0f2a9e07ac08e31",
  "parity": "fbbea9faac84e108e02654f41d239b4a81da52418adf7162a67d21f6ca7e7631",
  "paired": "bb1730be96229c421e55b8db83451fec4df3e92e3766fe36979cf4135f895e36",
  "operations": "8f340ce536669aa391a2073a1b994e9e5ccaa513eee54daf38557ef825ad0814"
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
    "sim11",
    "c3a6f71d7805ab99f02396b6a7f2d241fb468bdfaced4eab99c4861120000870",
    "-"
  ],
  [
    "walk",
    "-",
    "6b41bb68eb6acee7d045c8c5eb471d2ecb4138325593ee1e1e5e56dda08aae77"
  ],
  [
    "both",
    "c3a6f71d7805ab99f02396b6a7f2d241fb468bdfaced4eab99c4861120000870",
    "6b41bb68eb6acee7d045c8c5eb471d2ecb4138325593ee1e1e5e56dda08aae77"
  ],
  [
    "x1",
    "9ac485927dcca814292af0f9d7e4d052914866f52841a762e67defffa3d87d63",
    "-"
  ],
  [
    "x1walk",
    "9ac485927dcca814292af0f9d7e4d052914866f52841a762e67defffa3d87d63",
    "6b41bb68eb6acee7d045c8c5eb471d2ecb4138325593ee1e1e5e56dda08aae77"
  ]
]
const plan = {
  "front": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "rear": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "left": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "right": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "ne": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "sw": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "second": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "passive": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "travel": [
    "reference",
    "empty",
    "sim11",
    "walk",
    "both",
    "x1",
    "x1walk"
  ],
  "flankn": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "flankp": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "crossn": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "crossp": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "asternn": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "asternp": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "siden": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "sidep": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "north": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "oblique": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "slant": [
    "reference",
    "empty",
    "sim11",
    "x1"
  ],
  "stride": [
    "reference",
    "empty",
    "sim11",
    "walk",
    "both",
    "x1",
    "x1walk"
  ]
}
const inputRows = [["front","primary","128","16","120","0","xsb0101","128","128","110","issued","unread"],["rear","primary","128","16","120","180","xsb0101","128","128","120","issued","unread"],["left","primary","128","16","120","90","xsb0101","128","128","120","issued","unread"],["right","primary","128","16","120","-90","xsb0101","128","128","120","issued","unread"],["ne","primary","122","16","122","0","xsb0101","128","128","120","issued","unread"],["sw","primary","134","16","134","0","xsb0101","128","128","120","issued","unread"],["second","primary","128","16","120","0","xsb1101","128","128","110","issued","unread"],["passive","primary","128","16","120","0","-","128","128","110","idle","unread"],["travel","primary","128","16","106","0","xsb0101","128","128","260","issued","read"],["flankn","expanded","136","16","122","0","xsb0101","128","128","120","issued","unread"],["flankp","expanded","121","16","122","0","xsb0101","128","128","120","issued","unread"],["crossn","expanded","135","16","132","0","xsb0101","128","128","120","issued","unread"],["crossp","expanded","122","16","132","0","xsb0101","128","128","120","issued","unread"],["asternn","expanded","132","16","136","0","xsb0101","128","128","120","issued","unread"],["asternp","expanded","125","16","136","0","xsb0101","128","128","120","issued","unread"],["siden","expanded","138","16","128","0","xsb0101","128","128","120","issued","unread"],["sidep","expanded","119","16","128","0","xsb0101","128","128","120","issued","unread"],["north","held","146","16","151","-35","xsb0101","146","158","135","issued","unread"],["oblique","held","127","16","155","52","xsb0101","120","160","140","issued","unread"],["slant","held","156","16","126","-123","xsb1101","150","120","145","issued","unread"],["stride","held","163","16","126","90","xsb0101","142","132","270","issued","read"]]
const driver = read('../../T30/driver.lua').replaceAll('C30', 'T37')
function table(name) {
  const [header, ...lines] = read(name + '.tsv').trimEnd().split('\n')
  const fields = header.split('\t')
  assert.equal(fields.length, new Set(fields).size)
  return lines.map(line => {
    const tokens = line.split('\t')
    assert.equal(tokens.length, fields.length)
    assert(tokens.every(x => /^[a-zA-Z0-9_.+-]+$/.test(x) || (name === '../x1' && /^\/units\/xsl0001\/xsl0001_(lod0\.scm|awalk\.sca)$/.test(x))))
    return Object.fromEntries(fields.map((key, i) => [key, tokens[i]]))
  })
}

const extensions = names.filter(name => name !== 'pins')
const baseDigests = {
  "inputs": "6893358b8a6426a0cc5e63d3d8cf66f919ece9f74d48cf7de110f5084cf73552",
  "pins": "5ac9cc74edea0162d55552decc731de99c3b67eec20f7697dfbe90b6427864e6",
  "roles": "f90e7c7a0d2ac2aa2471c35bb627c4aa609c4f20ea08568ff58ff2d905306291",
  "receipts": "fc29d8f1ccc08da906cadc048d04693df6da62fa6b666d61e140cbe8b49f00e3",
  "actors": "bfcd596afd7832022c4f122d42c5de6614688abe29f8f5f16420c3b88345f494",
  "economy": "16048a03ada3fd1e971425d0b021f62bd0dac5fc3c6230e9c0e2346d74d914f8",
  "events": "e65b0790a6cf0b53b3264a49560a8c42b1884f0ee43e5505dd4a19fd5fe42361",
  "samples": "9f2973c1385a14eb59063d37b176b8b970fa0b75ceb1f8de9832732422c93da5",
  "comparisons": "608633868bb670322163a720396a5aeeae442de1671744c3918887557519cab9",
  "changes": "8c417c0cf42b50df416e4128c070207eaa4f26f8d65d87af9a45dd92fdccdf9b",
  "checks": "f001290d6fd8e8d84a6e2134f8743c18a639ff45e4a7f684681f7b983e4a39e2",
  "parity": "1fa5c00b8460ad6c2957370ffde6bf12ddb847ad5ded37d6d41b87dd44700d62",
  "paired": "4b222023f6dc75c7a02a58f3d3190cde1ea0a7f362d3dc48cfb1b4704a8d9e76",
  "operations": "1491a333b2005dd2c23050b428784701374baa6f836afe3cf139a575aff1c1e2",
  "x1": "5b9adc557182bf6254bb42bc72fd703e47aba2e7869bcf022a0f87897a6551e9"
}
const load = () => Object.fromEntries(names.map(name => {
  const original = table('../' + name)
  return [name, extensions.includes(name) ? [...original, ...table(name)] : original]
}))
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
  assert.equal(sha(driver), pinned.driver)
  assert.equal(sha(read('../../T02/registry.tsv')), pinned.registry)
  assert.equal(sha(read('../../T01/settings.json')), pinned.settings)
  assert.deepEqual(db.inputs.map(r => Object.values(r)), inputRows)
  assert.equal(db.receipts.length, db.inputs.length)
  for (const item of db.inputs) {
    const receipt = one(subset(db.receipts, item.case))
    assert(Object.values(receipt).slice(1).every(v => /^[a-f0-9]{64}$/.test(v) || v === '-'))
    const angle = Number(item.yaw) * Math.PI / 360
    const q = [0, Number(Math.sin(angle).toPrecision(10)), 0, Number(Math.cos(angle).toPrecision(10))]
    const values = { origin: [item.x, item.y, item.z].join(', '), orientation: q.join(', '),
      site: [item.tx, item.y, item.tz].join(', '), target: item.target, stop: item.stop }
    const expand = text => text.replace(/@([a-z]+)/g, (_, key) => values[key])
    const clean = expand(driver)
    assert.equal(receipt.clean, sha(clean))
    assert.equal(receipt.army, sha(clean.replace('observe = false', 'observe = true')))
    assert.equal(item.order, item.target === '-' ? 'idle' : 'issued')
    assert.equal(item.y, '16')
  }
  assert.equal(new Set(db.receipts.map(r => r.recording)).size, db.inputs.length)
}

function activity(db, s, arm) {
  const id = s.case, end = +s.stop
  const units = subset(db.actors, id, arm)
  const events = subset(db.events, id, arm)
  const economy = one(subset(db.economy, id, arm))
  const names = s.target === '-' ? ['xsl0001'] : ['xsl0001', s.target]
  assert.deepEqual(units.map(r => r.unit), names)
  const [cmd, target] = units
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
  assert.equal(target.hp_growth, target.first_progress)
  assert.equal(target.hp_first, '1')
  assert(+target.hp_on_progress > 1 && +target.fraction_on_progress > 0)
  assert(+target.last_seen - +target.first_progress >= 9)
  assert(+cmd.first_build <= +target.born)
  assert(+cmd.first_build > 30)
  assert.equal(cmd.first_move !== '-', s.walk === 'read')
}

function checkArm(db, s, row) {
  const [id, arm] = [s.case, row.arm]
  const reference = arm === 'reference'
  const end = +s.stop
  const actors = subset(db.actors, id, arm)
  const controls = subset(db.samples, id, 'reference')
  const samples = subset(db.samples, id, arm)
  const changes = subset(db.changes, id, arm)
  const birth = subset(db.events, id, arm)
  const schedule = subset(db.checks, id, 'reference')
  const diff = reference ? [] : subset(db.checks, id, arm)
  const models = one(db.roles.filter(x => x.arm === arm))
  const pair = subset(db.paired, id, arm)
  const record = one(subset(db.receipts, id)).recording
  const passes = ['clean', 'army']
  if (reference) passes.unshift('live')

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
      const match = row[{world:'sample_n', activity:'unit_n', economy:'economy_n'}[k]] === '0'
      assert.equal(p[k] === base[k], match)
    }
  }
  const walk = actors[0].first_move !== '-'
  assert.equal(row.read, (models.level_zero === '-' ? 'R' : 'G') + (walk ? (models.walk === '-' ? 'R' : 'G') : '-'))
  if (!walk) assert.equal(models.walk, '-')
  const operations = subset(db.operations, id, arm)
  assert.deepEqual(operations.map(r => r.pass), ['clean', 'army'])
  for (const r of operations) {
    assert.deepEqual([r.registry, r.warp, r.action, r.order], [row.registry, '15', '30', s.order])
    assert.deepEqual([r.terrain, r.save, r.script], ['open', 'map', 'map'])
    assert.equal(r.commander + r.walk, row.read)
    assert.equal(r.opponent, 'R')
    assert.equal(r.structure, s.target === '-' ? '-' : 'R')
  }
  assert.equal(+row.states, end + 1)
  assert.equal(row.states, row.views)
  assert.equal(+row.scheduled, Math.floor(end / 50) + 1)
  assert.equal(+row.registry, 5334)
  assert.equal(+row.observers, 1)
  assert.equal(+row.economies, end - 29)
  assert.equal(+row.units, total(actors, 'observations'))
  assert.equal(+row.events, birth.length)
  assert(+row.entries > +row.states)

  assert.equal(+row.samples, samples.length)
  assert.equal(samples.length, actors.length + (s.target === '-' ? 0 : 1))
  assert.equal(new Set(samples.map(r => r.id + r.event)).size, samples.length)
  const sampleMap = a => new Map(a.map(r => [r.tick + ' ' + r.event + ' ' + r.id, Object.values(r).slice(2).join(' ')]))
  const a = sampleMap(controls), b = sampleMap(samples)
  const different = [...new Set([...a.keys(), ...b.keys()])].filter(k => a.get(k) !== b.get(k)).map(k => ({tick:k.split(' ')[0]}))
  const spatial = ['x', 'y', 'z', 'qx', 'qy', 'qz', 'qw', 'heading']
  for (const sample of samples) {
    const u = one(actors.filter(x => x.id === sample.id))
    const control = one(controls.filter(x => x.id === sample.id && x.event === sample.event))
    assert.equal(sample.unit, u.unit)
    assert(['first', 'start'].includes(sample.event))
    if (sample.event === 'start') assert.equal(sample.id, '0')
    assert.equal(sample.tick, sample.event === 'start' ? actors[1].born : u.first_seen)
    assert(spatial.every(k => finite(sample[k])))
    if (id === 'stride' && sample.event === 'start' && sample.tick !== control.tick) {
      assert.notEqual(sample.x, control.x)
      assert.notEqual(sample.z, control.z)
      assert(spatial.filter(k => k !== 'x' && k !== 'z').every(k => sample[k] === control[k]))
    } else assert(spatial.every(k => sample[k] === control[k]))
    const length = Math.hypot(...['qx', 'qy', 'qz', 'qw'].map(k => +sample[k]))
    assert(Math.abs(length - 1) < 1e-5)
    if (sample.event === 'first' && sample.id === '0') {
      assert.deepEqual([sample.x, sample.y, sample.z], [s.x, s.y, s.z])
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
    assert(['c', 'u', 'e', 'n', 'd', 'x'].includes(c.lane))
    assert.match(c.id, /^[a-f0-9]{8}$/)
    assert(+c.first >= 0 && +c.last <= end && +c.count > 0 && +c.count <= +c.last - +c.first + 1)

  }
  const other = changes.filter(c => c.id[0] !== '5')
  for (const [key, rows] of [['entry', changes], ['non5', other]]) {
    assert.equal(+row[key + '_n'], total(rows, 'count'))
    assert.equal(row[key + '_first'], first(rows, 'first'))
  }
  for (const key of ['state', 'view', 'army', 'event', 'unit', 'economy']) {
    const n = +row[key + '_n'], onset = row[key + '_first']
    assert(Number.isInteger(n) && n >= 0)
    assert(n ? +onset >= 0 && +onset <= end : onset === '-')
    if (reference || arm === 'empty') assert.equal(n, 0)
  }
  if (reference || arm === 'empty') {
    assert.equal(changes.length + different.length + diff.length, 0)
  }
}

function validate(db) {
  const declarations = {
    primary: '5aeea02ca0d31dedaf815ee91594845c42136bb908e9fc82201f615c24f0172d',
    expanded: '80cffd8a094a96a6e555df267da39e25e7cacee6265d720bf5cee7fce1fcafba',
    held: '5d67ab3b4accd55ba312fa3db63d5a3ca5943e29800469734e3f1b7767a42b8c'
  }
  for (const [series, declared] of Object.entries(declarations)) {
    const input = db.inputs.filter(s => s.series === series)
    const rows = input.map(s => [s.case, s.x, s.z, s.yaw, s.tx, s.tz, s.target, s.stop].join('\t'))
    const text = ['id\tx\tz\tyaw\ttx\ttz\ttarget\tstop', ...rows].join('\n') + '\r\n'
    assert.equal(sha(text), declared)
  }
  receipts(db)
  for (const s of db.inputs) {
    const comparisons = subset(db.comparisons, s.case)
    const arms = ['reference', 'empty', 'sim11']
    if (s.walk === 'read') arms.push('walk', 'both')
    arms.push('x1')
    if (s.walk === 'read') arms.push('x1walk')
    assert.deepEqual(comparisons.map(r => r.arm), arms)
    for (const row of comparisons) {
      const arm = row.arm
      activity(db, s, arm)
      checkArm(db, s, row)
      const parity = subset(db.parity, s.case, arm)
      const priors = arm === 'x1' ? ['sim11'] : arm === 'x1walk' ? ['both'] : arm === 'both' ? ['sim11', 'walk'] : ['empty', 'reference'].includes(arm) ? [] : ['reference']
      assert.deepEqual(parity.map(r => [r.prior, r.family]), priors.flatMap(p => [[p, '5'], [p, 'other']]))
      for (const p of parity) {
        const before = one(comparisons.filter(r => r.arm === p.prior))
        const count = r => p.family === '5' ? +r.entry_n - +r.non5_n : +r.non5_n
        assert.equal(+p.prior_failed, count(before))
        assert.equal(+p.prior_failed, +p.fixed + +p.failed_both)
        assert.equal(count(row), +p.gained + +p.failed_both)
        assert(+p.different_failed <= +p.failed_both)
        assert(+p.entries >= +p.prior_failed + +p.gained)
        if (p.gained === '0') assert.equal(p.first_gained, '-')
        else assert.equal(p.first_gained, row.entry_first)
      }
      const target = (tag) => subset(db.actors, s.case, tag)[1]
      const start = target(arm)?.born, baseline = target('reference')?.born
      if (start === baseline) {
        assert.equal(row.state_n, '0')
        assert.equal(row.entry_n, '0')
        assert.equal(row.event_n, '0')
        assert.equal(row.army_n, '0')
        continue
      }
      const firstBirth = Math.min(+start, +baseline)
      assert.equal(Math.abs(+start - +baseline), 1)
      for (const lane of ['state','view','entry','unit','sample','event','non5']) assert.equal(+row[lane + '_first'], firstBirth)
      for (const lane of ['army', 'economy']) assert.equal(+row[lane + '_first'], firstBirth + 1)
      assert.equal(+row.check_first, 50 * Math.ceil(firstBirth / 50))
      assert.equal(+row.state_n, +s.stop - firstBirth + 1)
      assert.equal(row.event_n, '2')
      assert.equal(row.sample_n, '4')
      const changed = subset(db.changes, s.case, arm)
      assert.deepEqual(changed.map(c => c.lane + c.id).sort(), ['e00000001', 'n00000000', 'n00000001', 'u00000001'])
      const newUnit = one(changed.filter(c => c.lane === 'u'))
      assert.deepEqual([+newUnit.first, +newUnit.last, +newUnit.count], [firstBirth, firstBirth + 1, 2])
    }
  }
  const candidate = db.comparisons.filter(r => r.arm.startsWith('x1'))
  const calibration = db.inputs.filter(s => s.series !== 'held').map(s => s.case)
  assert.equal(calibration.length, 17)
  const recovered = db.parity.filter(r => r.arm === 'x1' && calibration.includes(r.case) && +r.fixed > 0)
  assert.equal(recovered.length, 6)
  assert.equal(total(recovered, 'fixed'), 790)
  assert.equal(total(db.parity.filter(r => r.arm.startsWith('x1')), 'gained'), 0)
  assert.equal(candidate.length, db.inputs.length + db.inputs.filter(s => s.walk === 'read').length)
  const movement = subset(db.comparisons, 'stride')
  const delayed = movement.filter(row => +row.state_n > 0).map(row => row.arm)
  assert.deepEqual(delayed, ['sim11', 'both', 'x1'])
  for (const row of movement) {
    const [cmd, target] = subset(db.actors, 'stride', row.arm)
    assert.deepEqual([cmd.first_move, cmd.last_move, cmd.first_build], ['53', '153', '154'])
    assert.equal(target.born, delayed.includes(row.arm) ? '156' : '155')
  }
  const transitions = arm => one(subset(db.parity, 'stride', arm).filter(r => r.family === 'other'))
  assert.equal(transitions('x1').failed_both, '235')
  assert.equal(transitions('x1').different_failed, '0')
  assert.equal(transitions('x1walk').fixed, '235')
  for (const row of candidate) {
    if (row.case === 'stride' && row.arm === 'x1') {
      const prior = one(subset(db.comparisons, row.case, 'sim11'))
      assert.deepEqual({...row, arm: 'sim11'}, prior)
      assert.deepEqual([row.state_n, row.check_n, row.view_n, row.entry_n], ['116', '2', '116', '235'])
      for (const name of ['paired', 'events', 'actors', 'economy', 'samples', 'changes', 'checks']) {
        const withoutArm = arm => subset(db[name], row.case, arm).map(({arm, ...values}) => values)
        assert.deepEqual(withoutArm('x1'), withoutArm('sim11'))
      }
      continue
    }
    for (const key of Object.keys(row).filter(k => k.endsWith('_n'))) assert.equal(row[key], '0')
    const ref = one(subset(db.comparisons, row.case, 'reference'))
    for (const k of ['entries', 'units', 'events', 'samples']) assert.equal(row[k], ref[k])
    for (const table of ['events', 'actors', 'economy', 'samples']) {
      const withoutArm = arm => subset(db[table], row.case, arm).map(({arm, ...values}) => values)
      assert.deepEqual(withoutArm(row.arm), withoutArm('reference'))
    }
  }
  const [model, walk] = table('../x1')
  assert.deepEqual([model.id, walk.id], ['X1', 'X1'])
  const roles = Object.fromEntries(db.roles.map(r => [r.arm, r]))
  assert.equal(roles.x1.level_zero, model.sha256)
  assert.equal(roles.x1walk.level_zero, model.sha256)
  assert.equal(roles.sim11.level_zero, model.baseline_sha256)
  assert.notEqual(model.sha256, model.baseline_sha256)
  assert.equal(roles.x1.walk, '-')
  assert.equal(roles.x1walk.walk, walk.sha256)
  assert.equal(roles.both.walk, walk.sha256)
  assert.equal(walk.sha256, walk.baseline_sha256)
  const birth = id => ['reference', 'sim11'].map(arm => subset(db.actors, id, arm)[1].born)
  assert.deepEqual(birth('front'), ['55', '55'])
  assert.deepEqual(birth('rear'), ['59', '59'])
  assert.deepEqual(birth('travel'), ['155', '155'])
  assert.deepEqual(birth('flankn'), ['56', '55'])
  assert.deepEqual(birth('flankp'), ['55', '56'])
}

test('T37 X1 input, read and observation controls and measured timing', () => validate(load()))
test('T37 X1 published tables retain their exact identities', () => {
  for (const name of extensions) assert.equal(sha(read(name + '.tsv')), published[name])
  for (const name of [...names, 'x1']) assert.equal(sha(read('../' + name + '.tsv')), baseDigests[name])
})

const mutations = {
  'hidden prior movement discrepancy': db => { one(subset(db.comparisons, 'stride', 'x1')).state_n = '0' },
  'incorrect X1 walk correction count': db => { one(subset(db.parity, 'stride', 'x1walk').filter(r => r.family === 'other')).fixed = '0' },
  'unreported change in failed key': db => { one(subset(db.parity, 'stride', 'x1').filter(r => r.family === 'other')).different_failed = '1' },
  'wrong held movement onset': db => { subset(db.actors, 'stride', 'walk')[0].first_move = '54' },
  'omitted held input': db => { db.inputs.pop() },
  'changed held heading': db => { db.inputs.at(-1).yaw = '0' },
  'omitted held reference': db => { db.paired = db.paired.filter(r => !(r.case === 'north' && r.pass === 'live')) },
  'lost held walk': db => { db.comparisons = db.comparisons.filter(r => !(r.case === 'stride' && r.arm === 'x1walk')) },
  'held X1 work drift': db => { subset(db.actors, 'oblique', 'x1')[1].hp_last = '123' },
  'missing X1 movement pair': db => { db.comparisons = db.comparisons.filter(r => !(r.case === 'travel' && r.arm === 'x1walk')) },
  'incorrect X1 digest': db => { one(db.roles.filter(r => r.arm === 'x1')).level_zero = '0'.repeat(64) },
  'false X1 recovery': db => { one(subset(db.parity, 'flankp', 'x1').filter(r => r.family === 'other')).fixed = '0' },
  'X1 observer drift': db => { one(subset(db.paired, 'front', 'x1').filter(r => r.pass === 'army')).views = '0'.repeat(64) },
  'unreported X1 movement change': db => { one(subset(db.comparisons, 'travel', 'x1walk')).army_n = '1' },
  'wrong X1 target health': db => { subset(db.actors, 'front', 'x1')[1].hp_last = '100' },
  'lost model operation': db => { db.operations[0].commander = '-' },
  'unverified script load': db => { db.operations[1].script = 'stat' },
  'missing scheduled check': db => db.checks.shift(),
  'omitted primary arm': db => db.comparisons.shift(),
  'incorrect generated model': db => { db.roles[2].level_zero = '0'.repeat(64) },
  'unverified recording': db => { db.receipts[0].recording = db.receipts[1].recording },
  'changed command input': db => { db.inputs[0].yaw = '1' },
  'ignored unit birth': db => db.events.splice(3, 1),
  'incorrect family': db => { db.changes[0].id = '50000000' },
  'incorrect first difference': db => { one(subset(db.comparisons, 'flankn', 'sim11')).state_first = '56' },
  'changed observation pass': db => { db.paired[3].entries = '0'.repeat(64) },
  'lost observer': db => { db.comparisons[0].observers = '0' },
  'incorrect registration': db => { db.comparisons[0].registry = '5333' },
  'unpaired focus': db => { db.actors[0].matching_work = '0' },
  'resource onset changed': db => { db.economy[0].usage_first = '55' },
  'bad regression count': db => { db.parity[0].gained = '1' },
  'wrong sample elevation': db => { db.samples[0].y = '0' },
  'unread walk credited': db => { one(subset(db.comparisons, 'front', 'sim11')).read = 'GG' },
  'missing walk read': db => { one(subset(db.comparisons, 'travel', 'both')).read = 'G-' },
  'mistimed positive health': db => { db.actors[1].hp_growth = '55' },
  'incorrect check count': db => { one(subset(db.comparisons, 'flankn', 'sim11')).mismatches = '0' }
}
for (const [name, mutate] of Object.entries(mutations)) {
  test('reject ' + name, () => {
    const data = load()
    mutate(data)
    assert.throws(() => validate(data), { name: 'AssertionError' })
  })
}
