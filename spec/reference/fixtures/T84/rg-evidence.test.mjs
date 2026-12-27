import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const digest = s => createHash('sha256').update(s).digest('hex')
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const legacy = JSON.parse(read('../T39/pins.json'))
const pins = {
  trials: '9f37948d6f36cca21d12f8d249d2a12ab3144a4724f67ff09de378a077dd5611',
  passes: '6eab57995679054cf060a170c0e1589c0ed2aefcca2c25272a31bfbac18f613c',
  orders: '826c27d84c8d6404849d02ddabb56b09a596be1671bd30050be9cd2bf489d2fc',
  groups: 'e218724577c1cb8e4ca86f8da01c0d5bab9e3bf60ab53f62ae74f01831158cdf',
}
function table(name, old = false) {
  const file = old ? '../T39/' + name + '.tsv' : 'rg-' + name + '.tsv'
  const value = read(file)
  assert.equal(digest(value), old ? legacy[name + '.tsv'] : pins[name], file)
  const [header, ...body] = value.trimEnd().split('\n')
  const keys = header.split('\t')
  return body.map(line => {
    const cells = line.split('\t')
    assert.equal(cells.length, keys.length)
    return Object.fromEntries(keys.map((k, i) => [k, cells[i]]))
  })
}
const items = ['short', 'long']
const streams = ['state', 'checks', 'views', 'entries']
const match = (rows, where) => rows.filter(r => Object.entries(where).every(([k, v]) => r[k] === v))
function one(rows, where) {
  const hits = match(rows, where)
  assert.equal(hits.length, 1, JSON.stringify(where))
  return hits[0]
}
const passes = table('passes'), orders = table('orders'), trials = table('trials'), groups = table('groups')
const old = Object.fromEntries(['sources','inputs','passes','orders','checks','entries','deltas','warnings'].map(k => [k, table(k, true)]))
const cases = (rows, id) => match(rows, { case: id })
const stamp = p => digest(streams.map(k => p[k] + '\n').join(''))
const count = rows => rows.reduce((total, r) => total + Number(r.rows), 0)
const extent = (rows, field) => rows.length ? String(Math.min(...rows.map(r => +r[field]))) : '-'
const pairs = [['control','model',0,1], ['control','G0',0,2], ['model','G0',1,2]]
const changes = (rows, left, right) => rows.filter(r => r.match[left] !== r.match[right])

test('RG retains the T39 reader, generated walk and both independent recordings', () => {
  assert.equal(one(old.sources, { name: 'reader' }).sha256, '4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284')
  assert.equal(one(old.sources, { name: 'G0' }).sha256, '90338130fa5ea567d72fcceeddfd670579f4f1deeb3504a3f66ce5c30997e2a1')
  assert.equal(trials.length, 7)
  assert.equal(passes.length, 2)
  assert.equal(orders.length, 2)
  assert.equal(passes[0].prefix, passes[1].prefix)
  assert.notEqual(passes[0].recording, passes[1].recording)
  for (const id of items) {
    const input = one(old.inputs, { case: id })
    const p = one(passes, { case: id, arm: 'RG' })
    const oldPass = arm => one(old.passes, { case: id, arm })
    assert.deepEqual([p.read, p.recording, p.registry, p.check_fail], ['RG', input.recording, '5334', id === 'short' ? '8' : '2'])
    assert.deepEqual([p.clean, p.army, p.ids], Array(3).fill(stamp(p)))
    assert.equal(oldPass('control').clean, oldPass('empty').clean)
    for (const [arm, code] of Object.entries({ control: 'RR', empty: 'RR', model: 'GR', G0: 'GG' })) {
      const r = oldPass(arm)
      assert.deepEqual([r.read, r.recording, r.registry, r.events, r.activity], [code, input.recording, p.registry, p.events, p.activity])
      assert.deepEqual([r.clean, r.army, r.ids], Array(3).fill(stamp(r)))
      assert.notEqual(p.prefix, r.prefix)
      for (const key of streams) assert.notEqual(p[key], r[key])
    }
    for (const [pass, script, firsts] of [['clean','clean',0], ['army','army',2], ['ids','units',4]]) {
      const t = one(trials, { case: id, pass, full: '1' })
      assert.equal(+t.attempt, id === 'short' && pass === 'ids' ? 2 : 1)
      const w = one(old.warnings, { case: id, arm: 'control', pass })
      assert.deepEqual([t.recording, t.script, t.registry, t.check_fail], [input.recording, input[script], p.registry, p.check_fail])
      assert.deepEqual([+t.model_ops,+t.walk_ops,+t.warnings,+t.status,+t.crash,+t.ended,+t.firsts], [1,1,+w.current + +t.check_fail,1,0,0,firsts])
      for (const k of streams) {
        assert.match(t[k], /^[a-f0-9]{64}$/)
        assert.match(t[k + '_tail'], /^\d+$/)
      }
    }
  }
})

test('Four-way counts reproduce T39 direct differences and scheduled checks', () => {
  for (const id of items) {
    const g = cases(groups, id)
    const part = stream => match(g, { stream })
    for (const r of g) {
      assert.match(r.match, /^A[AB][ABC][ABCD]$/)
      assert.equal([...new Set(r.match)].join(''), 'ABCD'.slice(0, new Set(r.match).size))
      assert(+r.rows >= 1 && +r.first >= 0 && +r.last >= +r.first && +r.last <= 620)
      assert.equal(one(g, { stream: r.stream, match: r.match }), r)
    }
    for (const [baseline, arm, a, b] of pairs) {
      const filter = { baseline, arm, case: id }
      const deltas = match(old.deltas, filter)
      assert.equal(deltas.length, 9)
      for (const d of deltas) {
        const set = part(d.stream)
        const diff = changes(set, a, b)
        assert.equal(count(set), +d.rows)
        assert.equal(count(diff), +d.direct)
        assert.equal(count(set) - count(diff), +d.exact)
        assert.equal(extent(changes(set, 0, a), 'first'), d.first_prior)
        assert.equal(extent(changes(set, 0, b), 'first'), d.first_next)
        assert.equal(+d.missing + +d.extra, 0)
      }
      const updates = match(old.entries, filter)
      for (const r of updates) {
        const diff = changes(part(r.lane + '_' + r.entity), a, b)
        assert.equal(count(diff), +r.count)
        assert.equal(extent(diff, 'first'), r.first)
        assert.equal(Math.max(...diff.map(v => +v.last)), +r.last)
      }
      assert.equal(updates.reduce((n, r) => n + +r.count, 0), count(changes(part('beam').concat(part('other')), a, b)))
      const check = match(old.checks, filter)
      assert.equal(check.length, 13)
      const beats = changes(part('checks'), a, b).flatMap(r => {
        assert.equal(+r.last - +r.first, (+r.rows - 1) * 50)
        return Array.from({ length: +r.rows }, (_, i) => +r.first + i * 50)
      })
      assert.deepEqual(beats.sort((x,y) => x-y), check.filter(r => +r.direct).map(r => +r.beat))
    }
  }
})

test('G0 alone reproduces GG helper values under both delays', () => {
  for (const id of items) {
    const short = id === 'short'
    const part = stream => match(groups, { case: id, stream })
    const times = stream => part(stream).map(r => [r.match, +r.rows, +r.first, +r.last])
    const input = one(old.inputs, { case: id })
    const r = one(orders, { case: id })
    const gg = one(old.orders, { case: id, arm: 'G0' })
    assert.deepEqual({ ...r, arm: 'G0' }, gg)
    assert.deepEqual([r.order, r.first_move, r.last_move], [input.build, input.first_move, input.last_move])
    assert.equal(+r.first_build, +r.order + 2)
    assert.equal(+r.first_seen, +r.order + 4)
    assert.equal(+r.helper_rows, count(part('e_00000002')) + count(part('e_00000003')))
    assert.deepEqual(times('e_00000002'), [short ? ['AABB',316,170,485] : ['AAAA',314,199,512]])
    assert.deepEqual(times('e_00000003'), [short ? ['AABB',314,170,483] : ['AAAA',328,199,526]])
    assert.deepEqual(times('samples'), short ? [['AAAA',2,30,170],['AABB',2,171,171]] : [['AAAA',4,30,200]])
    assert.equal(count(changes(part('samples'),0,3)), +r.first_fail)
    assert.equal(count(changes(part('other'),0,3)), +r.helper_fail)
    assert.equal(count(changes(part('other'),2,3)), 0)
    for (const key of ['economy','activity','events']) assert.deepEqual(part(key).map(v => v.match), ['AAAA'])
    assert.deepEqual(times('states'), times('views'))
    assert.deepEqual(times('states').slice(1), short ? [['ABCD',117,55,171],['AABB',314,172,485]] : [['ABCD',117,55,171]])
    assert.deepEqual(times('checks').slice(1), short ? [['ABCD',2,100,150],['AABB',6,200,450]] : [['ABCD',2,100,150]])
    assert.equal(count(changes(part('checks'),0,3)), +one(passes,{ case:id }).check_fail)
    const beam = short ? [['ABCD',117,55,171],['AABB',1,172,172]] : [['ABCD',117,55,171]]
    assert.deepEqual(times('beam').slice(1), beam)
    assert.deepEqual(times('e_50000000').slice(1), beam)
  }
})

test('Full files and post-stop counts stay separate from live stamps', () => {
  for (const t of trials) {
    const clean = one(trials, { case: t.case, pass: 'clean' })
    const extended = t.case === 'short' && t.pass === 'ids' && t.attempt === '1'
    assert.equal(t.order_file, 'bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0')
    assert.equal(+t.full, +!extended)
    assert.equal(t.live, one(passes, { case: t.case })[t.pass])
    if (extended) {
      const repeat = one(trials, { case: t.case, pass: t.pass, attempt: '2' })
      for (const key of ['script','recording','registry','model_ops','walk_ops','warnings','check_fail','status','crash','ended','firsts','live']) {
        assert.equal(t[key], repeat[key])
      }
    }
    assert.deepEqual(streams.map(k => +t[k + '_tail']), extended ? [12,0,16,75] : [12,0,14,67])
    assert.deepEqual(streams.filter(k => t[k] !== clean[k]), extended ? ['views','entries'] : [])
  }
})
