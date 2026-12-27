import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {build} from './stage.mjs'

const arms = 'D DW P L0 S0 L E S H J RD RW'.split(' ')
const lanes = [...'cuendx']
const layers = ['Air', 'Amphibious', 'Hover', 'Land', 'Water']
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const lines = file => readFileSync(new URL(file, import.meta.url), 'utf8').trimEnd().split(/\r?\n/)

function rows(name, prefix = '') {
  const [header, ...data] = lines(prefix + 'results-' + name + '.tsv')
  const fields = header.split('\t')
  assert.equal(fields.length, new Set(fields).size)
  return data.map(line => {
    const values = line.split('\t')
    assert.equal(values.length, fields.length)
    return Object.fromEntries(fields.map((f, i) => [f, values[i]]))
  })
}

function byArm(name) {
  const data = rows(name)
  assert.deepEqual(data.map(r => r.key), arms)
  return Object.fromEntries(data.map(r => [r.key, r]))
}

const inputs = byArm('inputs'), geometry = byArm('geometry'), runs = byArm('runs')
const coverage = byArm('coverage'), nav = byArm('navigation')
const tuple = n => layers.flatMap(layer => n[layer].split('/'))
const hash = /^[0-9a-f]{64}$/

test('T94 reconstructs each five-file input and receipt, including translated pads', () => {
  const specs = lines('README.md').filter(x => /^\| [A-Z]+0? \| [AR] \|/.test(x))
    .map(x => x.split('|').slice(1, -1).map(v => v.trim()))
  assert.deepEqual(specs.map(x => x[0]), arms)
  for (const [key, site, ...counts] of specs) {
    const files = [...build(key)].map(([file, data]) => ({file, size: data.length, sha256: sha(data)}))
    const receipt = {protocol: 'T94', arm: key, scenario: '/maps/t92_probe.v0001/t92_probe_scenario.lua', files}
    const [match, terrain, save, scenario, script] = files.map(f => f.sha256)
    const manifest = sha(JSON.stringify(receipt, null, 2) + '\n')
    assert.deepEqual(inputs[key], {key, arm: key, manifest, match, terrain, save, scenario, script})
    const [cx, cz, blocks] = site === 'A' ? ['128', '32', '4'] : ['136', '40', '1']
    const [enabled, q, depth, wet, level, full, any] = counts
    assert.deepEqual(geometry[key], {key, cx, cz, changedVertices: '169', blocks, enabled, q, depth, wet, level, full, any})
  }
})

test('T94 anchors retain both T92 live streams, checks, navigation and files', () => {
  for (const [name, data, fields] of [
    ['inputs', inputs, ['match', 'terrain', 'save', 'scenario', 'script']],
    ['runs', runs, ['state0', 'state75', 'check0', 'check50']],
    ['coverage', coverage, ['statesSHA256', 'viewsSHA256', 'entriesSHA256']],
    ['navigation', nav, layers],
  ]) {
    const prior = rows(name, '../T92/')
    for (const key of ['D', 'DW']) {
      const control = prior.find(r => r.key === key)
      for (const field of fields) assert.equal(data[key][field], control[field], key + ' ' + field)
    }
  }
})

test('T94 separates native report placement and reader shutdown from live coverage', () => {
  const tail = rows('tail')
  assert.deepEqual(tail.map(row => row.key), arms.flatMap(k => k === 'J' ? [k, k, k, k] : [k]))
  for (const k of arms) {
    const r = runs[k], v = coverage[k]
    assert.match(r.recording, hash)
    assert.deepEqual([r.source, r.prior0, r.offset0], ['0', '0', '1935'])
    assert.equal(+r.bytes, 1935 + 46 + 7 * r.advances)
    assert.equal(+r.offset50, 1935 + 23 + 7 * r.prior50)
    assert.equal(+r.lag50, r.prior50 - 50)
    assert(+r.lag50 >= 10 && +r.lag50 <= 14 && +r.prior50 < +r.advances)
    assert(+r.advances >= 76 && +r.advances <= 96)
    assert.deepEqual([r.warningsServer, r.warningsReader], ['7', '7'])
    assert.equal(+r.operations, +r.stats + 20 + 4786 + +r.positive)
    assert.deepEqual([+r.uniqueOperations, +r.positive, +r.positiveFiles],
      k === 'J' ? [19082, 9615, 5023] : [19007, 9577, 4985])
    assert.deepEqual([+v.states, +v.packets, +v.checks, +v.entries], [76, 76, 2, 287])
    assert.deepEqual(lanes.map(l => +v[l]), [17, 1, 193, 76, 0, 0])
    assert.equal(+v.tailStates, +r.advances + 3 - 76)
    const ranges = tail.filter(row => row.key === k)
    const widths = ranges.map(row => [+row.first, +row.last, ...lanes.map(l => +row[l])])
    const expected = [[76, k === 'J' ? 95 : 75 + +v.tailPackets, 0, 0, 4, 1, 0, 0]]
    if (k === 'J') expected.push([96, 96, 1, 1, 6, 2, 0, 0], [97, 97, 3, 0, 9, 2, 0, 0], [98, 98, 0, 0, 9, 2, 0, 0])
    assert.deepEqual(widths, expected)
    assert.equal(+ranges.at(-1).last, 75 + +v.tailPackets)
    for (const lane of lanes) {
      const count = ranges.reduce((n, t) => n + (t.last - t.first + 1) * t[lane], 0)
      assert.equal(+v['tail_' + lane], count)
    }
    assert.equal(+v.tailEntries, lanes.reduce((n, l) => n + +v['tail_' + l], 0))
    for (const f of ['statesSHA256', 'viewsSHA256', 'entriesSHA256']) assert.match(v[f], hash)
  }
  const total = f => arms.reduce((n, k) => n + +coverage[k][f], 0)
  assert.deepEqual(['states', 'packets', 'checks', 'entries', 'tailStates', 'tailPackets', 'tailEntries'].map(total),
    [912, 912, 24, 3444, 115, 139, 715])
  assert.equal(new Set(arms.map(k => runs[k].recording)).size, 9)
  for (const [a, b] of [['E', 'S'], ['L', 'H'], ['P', 'L0']]) {
    assert.equal(runs[a].recording, runs[b].recording)
    assert.notEqual(runs[a].state0, runs[b].state0)
  }
})

test('T94 tests both onset predictions and rejects exact state transfer to RW', () => {
  const classes = ['D L0 S0 L E RD', 'DW P J', 'S H', 'RW']
  const land = ['1/1860/256/0/0', '1/2816/336/40/40', '1/2064/276/8/4', '1/2740/327/37/40']
  const partition = field => Object.values(Object.groupBy(arms, field)).map(group => group.join(' ')).sort()
  for (const f of [k => runs[k].state0, k => tuple(nav[k]).join('/'), k => coverage[k].statesSHA256]) {
    assert.deepEqual(partition(f), classes.toSorted())
    assert.equal(['E', 'S', 'H', 'J', 'DW'].map(k => Number(f(k) !== f('D'))).join(''), '01111')
  }
  for (const key of arms) {
    const group = classes.findIndex(c => c.split(' ').includes(key))
    const active = group === 0 ? '0/0/0/0/0' : land[0]
    assert.deepEqual(nav[key], {key, Air: land[0], Amphibious: active, Hover: active, Land: land[group], Water: '0/960/0/0/256'})
    for (const f of ['state75', 'check0', 'check50']) assert.equal(runs[key][f], runs.D[f])
    for (const f of ['viewsSHA256', 'entriesSHA256']) assert.equal(coverage[key][f], coverage.D[f])
  }
  assert.notEqual(runs.RW.state0, runs.DW.state0)
  assert.notDeepEqual(tuple(nav.RW), tuple(nav.DW))
})

test('T94 accounts for all 66 pairs and both prior anchors with both values at each difference', () => {
  const expected = [['T92D', 'D'], ['T92DW', 'DW'], ...arms.flatMap((a, i) => arms.slice(i + 1).map(b => [a, b]))]
  const pairs = rows('pairs'), first = []
  assert.deepEqual(pairs.map(p => [p.left, p.right]), expected)
  for (const {left, right, states, navFields, ...other} of pairs) {
    const a = left.replace(/^T92/, '')
    const before = runs[a].state0, after = runs[right].state0
    const same = before === after
    assert.equal(+states, Number(!same))
    const n = tuple(nav[right])
    assert.equal(+navFields, tuple(nav[a]).filter((v, i) => v !== n[i]).length)
    assert.equal(+navFields === 0, same)
    const fields = ['checks', 'packets', 'army', 'widths', 'missing', 'extra', 'changed',
      ...lanes.flatMap(l => ['packets_' + l, 'entries_' + l])]
    assert.deepEqual(other, Object.fromEntries(fields.map(f => [f, '0'])))
    if (!same) first.push({left, right, stream: 'state', key: '-', first: '0', last: '0', count: '1', before, after})
  }
  assert.equal(first.length, 47)
  assert.deepEqual(rows('first'), first)
})
