import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'

const fixture = name => new URL('../spec/reference/fixtures/' + name, import.meta.url)
const rows = name => table(fixture('T771/' + name + '.tsv'))
const packed = name => {
  const [header, ...lines] = gunzipSync(readFileSync(fixture('T771/' + name + '.tsv.gz')))
    .toString('utf8').trimEnd().split('\n')
  const keys = header.split('\t')
  return lines.map(line => {
    const values = line.split('\t')
    assert.equal(values.length, keys.length)
    return Object.fromEntries(keys.map((k, i) => [k, values[i]]))
  })
}

test('T771 matches both helper recordings through the cap and preserves the failed report attempt', () => {
  const jobs = familyCases('helpers771').map(t => generate(t).job)
  const arms = rows('arms'), readers = rows('readers')
  assert.equal(jobs.length, 2)
  for (const list of [arms, readers]) assert.deepEqual(list.map(r => r.id), jobs.map(j => j.id))
  for (const job of jobs) {
    const arm = arms.find(r => r.id === job.id)
    const r = readers.find(r => r.id === job.id)
    assert.equal(arm.script, job.digest)
    assert.equal(r.pin, 'ea3f45076a09f772b5335263b6bf126d3f652f417e29a736cc63603fe392ef14')
    for (const k of ['states', 'views', 'entries', 'computed', 'stored', 'events']) assert.equal(r[k], arm[k])
    assert.deepEqual([+r.states, +r.views, +r.entries, +r.computed, +r.stored, +arm.common],
      [job.cap + 1, 241, 13393, 5, 5, 3528])
    assert.deepEqual([r.live, r.native, r.strict, r.unequal, arm.missing, arm.results],
      ['true', '0', 'false', '0', '-', '-,-'])
    assert.deepEqual([+r.events, +r.unitPoints, +r.draws, +r.effects],
      job.probe ? [14977, 5720, 141, 33] : [3528, 0, 0, 0])
    const loads = rows('loads').filter(t => t.id === job.id)
    assert.equal(loads.length, +r.paths)
    assert.equal(loads.filter(t => t.provider === 'units.nx2').length, 3)
    for (const t of loads) assert(arm.actions.split(',').includes(t.path.split('/').at(-1) + '#' + t.reads))
    const late = rows('shutdown').filter(t => t.id === job.id && t.different !== '0')
    const repeat = rows('repeat').filter(t => t.id === job.id)
    assert.deepEqual(late.map(t => [t.stream, +t.first]), ['views', 'entries'].map(k => [k, job.probe ? 261 : 257]))
    assert.deepEqual(repeat.map(t => [t.file, +t.first]).sort(), ['entries.txt', 'views.txt'].map(k => [k, job.probe ? 261 : 263]))
    for (const t of repeat) {
      assert.equal(+t.equalRows, Math.min(+t.earlier, +t.later))
      assert.notEqual(t.earlierHash, t.laterHash)
    }
  }
})

test('T771 distinguishes focused work from a guard, a stop and an unrelated reclaim', () => {
  const work = packed('services'), health = rows('health'), lanes = rows('lanes')
  const hp = (entity, tick) => health.find(t => t.e === entity && +t.tick === tick).hp
  assert.equal(lanes.length, 8)
  for (const lane of lanes) {
    const live = work.filter(t => t.e === lane.entity && t.serial === lane.serial)
    const at = tick => live.find(t => t.t === tick)
    const target = lane.owner === '1' ? '2' : '4'
    for (const tick of [lane.productive, lane.resume]) {
      const r = at(tick)
      assert.deepEqual([r.focus, r.repairing], [target, 'true'])
      assert(+hp(target, +tick) > +hp(target, +tick - 1))
    }
    assert.equal(at(lane.stop).repairing, 'false')
    assert(+lane.productive < +lane.stop && +lane.stop < +lane.resume)
    assert.equal(hp(target, +lane.complete), '2500')
  }
  const pod = work.filter(t => t.e === '6' && t.reclaim === '5')
  assert.equal(pod.length, 8)
  for (const [i, t] of pod.entries()) {
    assert.deepEqual([+t.t, t.reclaiming, t.focus, t.progress], [183 + i, 'true', '5', '0'])
    assert(+hp('5', +t.t) < +hp('5', +t.t - 1))
  }
  const owner = work.filter(t => t.e === '1' && t.reclaim === '5')
  assert.equal(owner.length, 10)
  assert(owner.every(t => t.progress === '0'))
  const call = rows('callbacks').filter(t => t.method === 'OnReclaimed')
  assert.deepEqual(call.map(t => [t.tick, t.entity, t.other]), [['191', '5', '1']])
  assert.equal(hp('5', 191), '-')
  assert.equal(work.find(t => t.e === '6' && t.t === '194').reclaim, '804257974')
  const covered = rows('service')
  const old = table(fixture('T706/operations.tsv'))
  assert.equal(covered.length, 9)
  assert.equal(covered.filter(t => t.T706 === 'untested').length, 7)
  for (const t of covered) {
    assert.equal(t.state, 'matched')
    assert(old.find(u => u.id === t.id)[t.T706].split(',').includes(t.mechanic))
    const lane = lanes.find(l => l.id.endsWith('-p') && l.entity === t.helper && l.unit === t.id)
    const key = { repair: 'complete', interruption: 'resume', reclaim: 'removed' }[t.mechanic]
    assert.equal(t.tick, lane[key])
  }
})

test('T771 retains the first five prediction differences separately from measured parity', () => {
  const points = packed('points')
  const effects = rows('effects')
  assert.equal(points.length, 5720)
  assert.deepEqual(points.filter(r => r.unequal !== '-').map(r => [r.t, r.e, r.slot, r.unequal]), [
    ['5', '2', '0', 'yjk'], ['5', '4', '0', 'ijk'],
    ...['0', '1', '7'].map(k => ['5', '5', k, 'xyij']),
  ])
  for (const p of points) assert.match(p.observed, /^[0-9a-f]{8}( [0-9a-f]{8}){5}$/)
  const bots = rows('botFits')
  assert.equal(bots.length, 245)
  assert(bots.every(b => +b.solutions > 0))
  assert.equal(effects.length, 33)
  assert.equal(effects.filter(t => t.same === 'equal' && t.xyz === t.poll).length, 28)
  const missing = effects.filter(t => t.same === 'unobserved')
  assert.equal(missing.length, 5)
  assert(missing.every(t => t.e === '5' && ['3', '6'].includes(t.slot)))
})
