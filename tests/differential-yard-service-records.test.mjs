import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'

const fixture = name => new URL('../spec/reference/fixtures/' + name, import.meta.url)
const rows = name => table(fixture('T763/' + name + '.tsv'))
const packed = name => {
  const [header, ...lines] = gunzipSync(readFileSync(fixture('T763/' + name + '.tsv.gz')))
    .toString('utf8').trimEnd().split('\n')
  const keys = header.split('\t')
  return lines.map(line => {
    const values = line.split('\t')
    assert.equal(values.length, keys.length)
    return Object.fromEntries(keys.map((k, i) => [k, values[i]]))
  })
}

test('T763 crosses all five previously untested land orders and preserves the partial attempt', () => {
  const old = table(fixture('T706/operations.tsv'))
  const service = rows('service'), lanes = rows('lanes')
  assert.deepEqual(service.map(t => t.tick), ['139', '138', '274', '28', '30', '30', '16'])
  assert.equal(service.filter(t => t.T706 === 'untested').length, 5)
  assert.equal(lanes.length, 28)
  for (const s of service) {
    assert.equal(s.completion, 'matched')
    const unit = old.find(r => r.id === s.id)
    assert(unit[s.T706].split(',').includes(s.mechanic))
    const cases = lanes.filter(l => l.lane === s.lane)
    assert.equal(cases.length, 4)
    for (const work of cases) {
      const partial = s.id === 'url0107' && !work.id.includes('complete')
      assert.equal(work.actor, s.id)
      assert.equal(work.operation.toLowerCase(), s.mechanic)
      assert.equal(work.done, partial ? '-' : s.tick)
      assert.equal(work.finished, partial ? '0' : '1')
      if (partial) assert.equal(work.finalHealth, '583.19781494140625')
    }
  }
})

test('T763 binds the generated arms to full live coverage with post-cutoff differences separate', () => {
  const jobs = ['service763Pilot', 'service763'].flatMap(k => familyCases(k).map(t => generate(t).job))
  const readers = rows('readers'), arms = rows('arms')
  assert.equal(arms.length, 4)
  assert.deepEqual(readers.map(t => t.id), jobs.map(t => t.id))
  for (const job of jobs) {
    const arm = arms.find(t => t.id === job.id)
    const r = readers.find(t => t.id === job.id)
    assert.equal(arm.script, job.digest)
    assert.equal(r.pin, 'ea3f45076a09f772b5335263b6bf126d3f652f417e29a736cc63603fe392ef14')
    for (const key of ['views', 'states', 'computed', 'stored', 'events', 'entries']) assert.equal(r[key], arm[key])
    assert.equal(+r.states, job.cap + 1)
    assert.equal(+r.stored, 1 + Math.floor(job.cap / 50))
    assert.deepEqual([r.live, r.native, r.strict], ['true', '0', 'false'])
    assert.equal(+r.unequal, job.probe ? 61 : 0)
    assert.equal(r.rockPoints, r.unequal)
    const tails = rows('shutdown').filter(t => t.id === r.id && +t.different)
    assert.deepEqual(tails.map(t => t.stream), ['views', 'entries'])
    assert(tails.every(t => t.field === 'presence' && +t.first > job.cap))
    const paths = rows('loads').filter(t => t.id === r.id)
    assert.equal(paths.length, 9)
    assert.deepEqual(paths.filter(t => t.provider === 'units.nx2').map(t => t.path).sort(),
      ['/units/ura0001o/ura0001o_lod0.scm', '/units/xrl0404/xrl0404_lod0.scm'])
  }
})

test('T763 keeps exact positions and directions separate from inferred rotations and unseen negative selectors', () => {
  const points = packed('points')
  const key = (t, e, slot) => [t, e, slot].join('/')
  const index = new Map(points.filter(t => t.cap === '320').map(t => [key(t.t, t.e, t.slot), t]))
  assert.equal(points.length, 14550)
  assert.equal(index.size, 9291)
  const effects = rows('effects').filter(t => t.cap === '320')
  assert.equal(effects.length, 41)
  assert.equal(effects.filter(t => t.selector === '-1').length, 3)
  for (const e of effects) {
    if (e.selector === '-1') {
      assert.deepEqual([e.slot, e.source, e.poll, e.matched], ['-1', '-', '-', 'unseen'])
    } else {
      const watch = index.get(key(e.tick, e.entity, e.slot))
      assert.equal(e.source, watch.observed.split(' ').slice(0, 3).join(' '))
      assert.equal(e.source, e.poll)
      assert.equal(e.matched, 'yes')
    }
  }
  const turn = packed('turn')
  assert.equal(turn.length, 1570)
  for (const [i, p] of turn.entries()) {
    assert.equal(+p.tick, Math.floor(i / 5) + 5)
    assert.equal(+p.slot, [0, 5, 10, 12, 13][i % 5])
    assert.equal(p.phase, +p.tick >= 14 && +p.tick <= 22 ? String(2 * (+p.tick - 14)) : '-')
    assert.equal(p.observed, index.get(key(p.tick, '5', p.slot)).observed)
  }
})
