import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const hash = value => createHash('sha256').update(value).digest('hex')
const rows = file => {
  const [header, ...lines] = read(file).trimEnd().split('\n').map(line => line.split('\t'))
  return lines.map(line => {
    assert.equal(line.length, header.length)
    return Object.fromEntries(header.map((key, i) => [key, line[i]]))
  })
}
const cases = rows('cases.tsv')
const effects = rows('effects.tsv')
const settings = JSON.parse(read('../T01/settings.json'))
const defaults = Object.fromEntries(settings.options.map(option => [option.key, option.default]))
const blocks = ['EE', 'DD', 'DE', 'ED']
const masks = Array.from({ length: 64 }, (_, i) => i)
const bits = [1, 2, 4, 8, 16, 32]
const held = [0, 63, ...bits, ...bits.map(bit => 63 - bit)]
const fields = { A25: 'ferryman_steps', A07: 'garnet_steps', A48: 'sea_of_reed' }
const choices = {
  E: ['rushcheat', 'easy', 'easy', 'easy', 'easy', 'easy'],
  D: ['random', 'adaptivecheat', 'rushcheat', 'turtlecheat', 'techcheat', 'randomcheat']
}
const label = (field, block, mask) => [field, block, String(mask).padStart(2, '0')].join('-')
const ordered = ['A25-EE-00', 'A25-DD-63']
for (const block of blocks) {
  for (const m of masks) {
    const id = label('A25', block, m)
    if (!ordered.includes(id)) ordered.push(id)
  }
}
for (const field of ['A07', 'A48']) ordered.push(...held.map(m => label(field, 'DD', m)))

function lua(value) {
  if (typeof value !== 'object') return JSON.stringify(value)
  return '{' + Object.entries(value).map(([key, item]) => {
    const index = Array.isArray(value) ? Number(key) + 1 : JSON.stringify(key)
    return '[' + index + ']=' + lua(item)
  }).join(',') + '}'
}

function match(row, options) {
  const [field, block, mask] = row.label.split('-')
  const map = fields[field]
  const game = { ...options, ScenarioFile: '/maps/' + map + '.v0001/' + map + '_scenario.lua' }
  assert.equal(row.request, bits.map(bit => mask & bit ? 'D' : 'E').join(''), 'seat bits')
  assert.equal(row.factions, block[0] === 'E' ? '132413' : '341234', 'factions')
  assert.equal(row.seed, block[1] === 'E' ? '4165' : '9821', 'seed')
  const players = bits.map((_, i) => ({
    PlayerName: 'Test' + (i + 1), Human: false, Civilian: false, AIPersonality: choices[row.request[i]][i],
    Faction: Number(row.factions[i]), Team: 2 + i % 2, StartSpot: i + 1, Ready: true,
    PlayerColor: i + 1, ArmyColor: i + 1, MEAN: 1500, DEV: 500, PL: 1000, NG: 100,
    DIV: '', Country: '', Clan: '', BadMap: false
  }))
  const config = { GameMods: {}, Observers: {}, GameOptions: game, PlayerOptions: players }
  return hash('MatchSeed=' + row.seed + '\nMatchConfig=' + lua(config) + '\n')
}

function verifyOrder(data, options = defaults) {
  assert.deepEqual(data.map(row => row.label), ordered, 'case order')
  const matches = data.map(row => [row.label, match(row, options)])
  assert.equal(hash(JSON.stringify(matches)), '77ce5095a9a8ff22156ae3da8fe84b0d3064f94b62bb410962e8ae057a559428', 'ordered matches')
  const recordings = data.map(row => [row.label, row.replay_sha256])
  assert.equal(hash(JSON.stringify(recordings)), 'cc85241bb3c6a9e985fefdd2e3a00a7eeb93ddd48a44c84da8bde36ff6793d34', 'ordered recordings')
  assert.equal(new Set(data.map(row => row.replay_sha256)).size, 284)
}

function observe(row) {
  const [field, block, mask] = row.label.split('-')
  const selected = row.archetypes.split(',')
  assert.equal(selected.length, 6, 'archetypes')
  for (const name of selected) assert.match(name, /^(NormalMain|RushMain(Air|Land|Balanced)|TurtleMain|Tech(SmallMap|Main))$/)
  assert.match(row.faults, /^[012]$/)
  assert.match(row.build, /^[0-4]$/)
  const faults = Number(row.faults)
  const build = Number(row.build)
  assert.equal(Number(row.warnings), 7 + faults + build, 'warning accounting')
  assert.match(row.prior, /^0(,[1-9]\d*){4}$/, 'five reports')
  const lags = row.prior.split(',').map((advance, i) => advance - 50 * i)
  assert(lags.every(lag => lag >= 0 && lag <= 127), 'report lag')
  assert.equal(Number(row.advances) + 3, 234 + Number(row.tail), 'reader suffix')
  assert(Number(row.advances) > Number(row.prior.split(',').at(-1)), 'final advance')
  assert.match(row.seed38, block[1] === 'E' ? /^(same|diff)$/ : /^-$/)
  return { ...row, field, block, mask: Number(mask), selected, faults, build, positive: faults > 0, lags }
}

const runs = cases.map(observe)
const index = new Map(runs.map(r => [r.label, r]))
const get = (block, mask, field = 'A25') => index.get(label(field, block, mask))
const sum = (list, value) => list.reduce((total, item) => total + Number(value(item)), 0)

test('The ordered matches use all 33 typed defaults and the two six-seat rosters', () => {
  assert.equal(settings.revision, 3840)
  assert.equal(Object.keys(defaults).length, 33)
  verifyOrder(cases)
  assert.deepEqual(runs.slice(0, 2).map(r => [r.faults, r.build]), [[0, 0], [2, 4]])
  assert.equal(runs[1].archetypes, 'RushMainLand,RushMainLand,RushMainLand,TurtleMain,TechSmallMap,RushMainBalanced')
})

test('Each case records five deliveries and its full reader suffix length', () => {
  const lags = runs.flatMap(row => row.lags)
  assert.deepEqual([lags.length, Math.min(...lags), Math.max(...lags)], [1420, 0, 14])
  assert.equal(sum(runs, r => r.lags.slice(1).filter(x => x === 0).length), 138)
  assert.equal(sum(runs, r => r.advances), 69326)
  assert.equal(sum(runs, r => r.tail), 3722)
  assert.equal(sum(runs, r => r.warnings), 2763)
})

function classify(positive) {
  const minimal = positive.filter(m => !positive.some(p => m !== p && (m & p) === p))
  const necessary = bits.filter(b => positive.length && positive.every(m => m & b))
  const sufficient = bits.filter(b => masks.every(m => !(m & b) || positive.includes(m)))
  return { minimal, necessary, sufficient }
}

test('Minimal masks, seat-6 errors and observed counts agree in each full block', () => {
  for (const block of blocks) {
    const group = masks.map(m => get(block, m))
    const positive = group.filter(r => r.positive).map(r => r.mask)
    assert.deepEqual(classify(positive), { minimal: [2, 16], necessary: [], sufficient: [2, 16] })
    assert.deepEqual([positive.length, sum(group, r => r.faults), sum(group, r => r.build)], [48, 64, 128])
    assert.equal(group.filter(r => (r.mask & 32) && !r.positive).length, 8)
    assert.equal(group.filter(r => !(r.mask & 32) && r.positive).length, 24)
    for (const r of group) {
      assert.equal(r.faults, Number(!!(r.mask & 2)) + Number(!!(r.mask & 16)))
      assert.equal(r.build, 2 * r.faults)
    }
  }
  assert.deepEqual(classify([0, 1, 2, 3]).minimal, [0])
  assert.deepEqual(classify([1, 7]).minimal, [1])
  assert.deepEqual(classify([]), { minimal: [], necessary: [], sufficient: [] })
})

test('Both held fields lost the nine positive DD cases', () => {
  for (const field of ['A07', 'A48']) {
    const group = held.map(m => get('DD', m, field))
    assert.equal(group.filter(r => r.positive).length, 0)
    assert.equal(group.filter(r => r.positive === !!(r.mask & 32)).length, 7)
    assert.equal(group.filter(r => r.positive === get('DD', r.mask).positive).length, 5)
    assert.equal(sum(group, r => r.build), field === 'A07' ? 0 : 7)
    for (const r of group) assert.equal(r.build, Number(field === 'A48' && !!(r.mask & 16)))
  }
})

function compare(type, context, seat, pairs) {
  const count = testPair => pairs.filter(([a, b]) => testPair(a, b)).length
  const gain = count((a, b) => !a.positive && b.positive)
  const loss = count((a, b) => a.positive && !b.positive)
  const bySeat = bits.map((_, i) => count((a, b) => a.selected[i] !== b.selected[i]))
  const first = type === 'seat' ? 1 : 0
  const same = type === 'seed' ? 30 * pairs.length + count(a => a.seed38 === 'same') : first * pairs.length
  return {
    type, context, seat, pairs: pairs.length, gain, loss, same: pairs.length - gain - loss,
    fault_changes: count((a, b) => a.faults !== b.faults),
    build_changes: count((a, b) => a.build !== b.build),
    ai_changes: count((a, b) => a.archetypes !== b.archetypes), ai_by_seat: bySeat.join(','),
    states: 234 * pairs.length - same, first_state: first, last_state: 233,
    checks: 4 * pairs.length, first_check: 50, last_check: 200
  }
}

test('Rebuild the 768 seat, 256 faction and seed, and 28 transfer comparisons', () => {
  const actual = []
  for (const block of blocks) {
    for (const [i, bit] of bits.entries()) {
      const edges = masks.filter(m => !(m & bit)).map(m => [get(block, m), get(block, m | bit)])
      actual.push(compare('seat', block, i + 1, edges))
    }
  }
  assert.equal(sum(actual, r => r.gain), 128)
  assert.equal(sum(actual, r => r.loss), 0)
  assert.equal(sum(actual, r => r.ai_changes), 756)
  assert.equal(sum(actual, r => sum(r.ai_by_seat.split(','), Number)), 1372)
  for (const [type, contexts] of [['faction', ['EE-DE', 'ED-DD']], ['seed', ['EE-ED', 'DE-DD']]]) {
    for (const context of contexts) {
      const [left, right] = context.split('-')
      const pairs = masks.map(m => [get(left, m), get(right, m)])
      actual.push(compare(type, context, '-', pairs))
    }
  }
  for (const field of ['A07', 'A48']) {
    actual.push(compare('transfer', field, '-', held.map(m => [get('DD', m), get('DD', m, field)])))
  }
  assert.equal(sum(actual, r => r.pairs), 1052)
  assert.deepEqual(effects, actual.map(row => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, String(v)]))))
})

test('Reject altered requests, crossed captures, missing masks and false diagnostics', () => {
  const [e, d, first] = cases
  const changed = (patch, error) => assert.throws(() => match({ ...first, ...patch }, defaults), error)
  changed({ request: 'EEEEED' }, /seat bits/)
  changed({ factions: '341234' }, /factions/)
  changed({ seed: '9821' }, /seed/)
  assert.throws(() => verifyOrder(cases, { ...defaults, AllowObservers: 'false' }), /ordered matches/)
  assert.throws(() => verifyOrder(cases.slice(1)), /case order/)
  assert.throws(() => verifyOrder([e, e, ...cases.slice(2)]), /case order/)
  const crossed = [{ ...e, replay_sha256: d.replay_sha256 }, { ...d, replay_sha256: e.replay_sha256 }]
  assert.throws(() => verifyOrder([...crossed, ...cases.slice(2)]), /ordered recordings/)
  assert.throws(() => observe({ ...d, faults: '1' }), /warning accounting/)
  assert.throws(() => observe({ ...cases[3], faults: cases[3].build }), /warning accounting/)
  for (const prior of ['0,64,100,150', '0,64,100,150,200,201', '0,64,100,150,']) {
    assert.throws(() => observe({ ...d, prior }), /five reports/)
  }
  assert.throws(() => observe({ ...d, prior: '0,49,100,150,200' }), /report lag/)
  assert.throws(() => observe({ ...d, tail: '11' }), /reader suffix/)
})

test('Screened tables match the closed review', () => {
  assert.equal(hash(read('cases.tsv')), 'f03dab7d74bf5da3534428972ac579d2305097e94a0b651acdd91167a8b36b7c')
  assert.equal(hash(read('effects.tsv')), 'ac3f3890b40a0fcdda502e996095c087b0246082635031326ec0e3244af6ce34')
})
