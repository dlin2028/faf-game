import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'

const fixture = name => new URL('../spec/reference/fixtures/' + name, import.meta.url)
const rows = name => table(fixture('T778/' + name + '.tsv'))
const packed = name => {
  const [header, ...lines] = gunzipSync(readFileSync(fixture('T778/' + name + '.tsv.gz')))
    .toString('utf8').trimEnd().split('\n')
  const keys = header.split('\t')
  return lines.map(line => {
    const values = line.split('\t')
    assert.equal(values.length, keys.length)
    return Object.fromEntries(keys.map((k, i) => [k, values[i]]))
  })
}

test('T778 matches both pod recordings through the cap with neutral observations', () => {
  const jobs = familyCases('pods778').map(t => generate(t).job)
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
      [job.cap + 1, 721, 78226, 15, 15, 15179])
    assert.deepEqual([r.live, r.native, r.strict, r.unequal, arm.missing, arm.results],
      ['true', '0', 'false', '0', '-', '-,-'])
    assert.deepEqual([+r.events, +r.unitPoints, +r.draws, +r.effects],
      job.probe ? [63279, 31104, 124, 57] : [15179, 0, 0, 0])
    const loads = rows('loads').filter(t => t.id === job.id)
    assert.equal(loads.length, +r.paths)
    assert.equal(loads.length, 4)
    for (const t of loads) {
      assert.equal(t.provider, 'content')
      assert(arm.actions.split(',').includes(t.path.split('/').at(-1) + '#' + t.reads))
    }
  }
})

test('T778 separates the reclaiming owner, its actual child and the captured replacement', () => {
  const work = packed('services')
  const links = packed('links')
  const sites = packed('health')
  const orders = rows('orders')
  const lanes = rows('lanes').filter(r => r.confirmed === '1')
  assert.deepEqual(lanes.map(r => [r.pod, r.subject, r.serial, r.transfer, r.returned]), [
    ['uea0003', '5', '7', '258', '293'], ['uea0001', '2', '10', '686', '713'],
  ])
  assert.equal(orders.length, 4)
  for (const l of lanes) {
    const child = r => r.e === l.subject && r.serial === l.serial
    const pod = work.filter(child)
    const [reclaim, capture] = orders.filter(r => r.lane === l.lane)
    assert.deepEqual([reclaim.subject, reclaim.action, reclaim.target, reclaim.t],
      [l.owner, 'Reclaim', l.friendly, l.reclaim])
    assert.deepEqual([capture.subject, capture.serial, capture.action, capture.target, capture.attached],
      [l.subject, l.serial, 'Capture', l.enemy, l.attachedAtIssue])
    assert.deepEqual([capture.status, capture.eligible, capture.queue], ['issue', 'true', '29'])
    const shared = pod.filter(r => r.reclaim === 'true' && r.target === l.friendly)
    assert.deepEqual([shared[0].t, shared.at(-1).t, shared.length], [l.childStart, l.childLast, +l.reclaimSamples])
    assert(shared.every(r => r.focus === l.friendly && r.progress === '0'))
    const friendly = sites.filter(r => r.lane === l.lane && r.role === 'friendly')
    const before = friendly.find(r => +r.t === +l.firstDecrease - 1)
    assert(+friendly.find(r => r.t === l.firstDecrease).hp < +before.hp)
    assert.equal(l.reclaimed, l.removed)
    assert(!friendly.some(r => +r.t >= +l.removed))
    assert.notEqual(l.otherTarget, l.friendly)
    const action = pod.filter(r => r.capture === 'true')
    assert.deepEqual([action[0].t, action.at(-1).t, action.length], [l.firstCapturing, l.lastCapturing, +l.captureTicks])
    assert.equal(action[0].t, l.callback)
    assert.equal(action.find(r => +r.progress > 0).t, l.progress)
    for (const [i, r] of action.entries()) {
      assert.equal(r.focus, l.enemy)
      assert(r.commands.split(',').includes('21'))
      assert.equal(+r.t, +l.capture + 1 + i)
      if (i) assert(+r.progress > +action[i - 1].progress)
    }
    const site = sites.filter(r => r.lane === l.lane && r.role === 'hostile')
    const old = site.find(r => +r.t === +l.transfer - 1)
    const current = site.find(r => r.t === l.transfer)
    assert.deepEqual([old.army, old.e, old.captured], ['2', l.enemy, 'true'])
    assert.deepEqual([current.army, current.e, current.serial, current.hp], ['1', l.finalEntity, l.finalSerial, '600'])
    assert.deepEqual([old.x, old.z, l.captured], [current.x, current.z, l.transfer])
    const returned = links.find(r => child(r) && r.t === l.returned)
    assert.deepEqual([returned.creator, returned.parent, returned.attached], [l.owner, l.owner, 'true'])
  }
  const marked = rows('service')
  const old = table(fixture('T706/operations.tsv'))
  const previous = table(fixture('T771/service.tsv'))
  assert.equal(marked.length, 4)
  assert.equal(marked.filter(r => r.prior === 'untested').length, 3)
  for (const r of marked) {
    assert.equal(r.state, 'matched')
    assert(old.find(o => o.id === r.id).untested.split(',').includes(r.mechanic))
    assert.equal(r.prior === 'T771', previous.some(s => s.id === r.id && s.mechanic === r.mechanic && s.state === 'matched'))
  }
})

test('T778 keeps modeled spawn residuals and unobserved slots out of the provider comparison', () => {
  const points = packed('points')
  const effects = rows('effects')
  const bodies = packed('bodies')
  const clocks = packed('clocks')
  assert.equal(points.length, 31104)
  assert.equal(bodies.length, 5586)
  assert.equal(clocks.length, bodies.length)
  const key = r => [r.t, r.e, r.serial, r.unit].join('/')
  const keys = new Set(bodies.map(key))
  assert.equal(keys.size, bodies.length)
  assert.deepEqual(clocks.map(key), bodies.map(key))
  const vector = (s, n) => assert.match(s, new RegExp('^[a-f0-9]{8}( [a-f0-9]{8}){' + (n - 1) + '}$'))
  for (const r of points) {
    assert(keys.has(key(r)))
    vector(r.observed, 6)
    vector(r.modeledLocal, 7)
    vector(r.modeledWorld, 7)
    const xyz = r.observed.split(' ').slice(0, 3)
    const world = r.modeledWorld.split(' ')
    const diff = xyz.map((v, i) => v === world[i] ? '' : 'xyz'[i]).join('')
    assert.equal(diff || '-', r.unequal)
  }
  const misses = points.filter(r => r.unequal !== '-')
  assert.equal(misses.length, 16)
  assert(misses.every(r => r.unequal === 'y' && r.t === '5' && r.unit === 'ueb1101' && ['4', '1048578'].includes(r.e)))
  assert.equal(effects.length, 57)
  const unobserved = effects.filter(r => r.same !== 'equal')
  assert.deepEqual(unobserved.map(r => [r.unit, r.tick, r.path, r.same]), [['uel0001', '16', '0/1/6/21', 'unobserved']])
  for (const r of effects) {
    vector(r.xyz, 3)
    if (r.same === 'equal') assert.equal(r.xyz, r.poll)
  }
})
