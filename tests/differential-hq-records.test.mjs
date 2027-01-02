import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'

const fixture = name => new URL('../spec/reference/fixtures/' + name, import.meta.url)
const rows = name => table(fixture('T785/' + name + '.tsv'))
const packed = name => {
  const [header, ...lines] = gunzipSync(readFileSync(fixture('T785/' + name + '.tsv.gz')))
    .toString('utf8').trimEnd().split('\n')
  const keys = header.split('\t')
  return lines.map(line => {
    const values = line.split('\t')
    assert.equal(values.length, keys.length)
    return Object.fromEntries(keys.map((k, i) => [k, values[i]]))
  })
}

test('T785 retains each producer and child across the entire pause', () => {
  const jobs = familyCases('hq785').map(t => generate(t).job)
  assert.deepEqual(jobs.map(r => r.id), ['industry-hq-785-a','industry-hq-785-p'])
  const readers = rows('readers')
  for (const job of jobs) {
    const t = readers.find(r => r.id === job.id)
    const arm = rows('arms').find(r => r.id === job.id)
    assert.equal(t.pin, 'ea3f45076a09f772b5335263b6bf126d3f652f417e29a736cc63603fe392ef14')
    assert.equal(t.script, job.digest)
    for (const k of ['id', 'manifest', 'script', 'replay', 'states', 'entries', 'stored', 'events']) assert.equal(t[k], arm[k])
    assert.deepEqual([+t.live,+t.native,+t.strict,+t.ordered,+t.checks,+t.stored,+t.entries], [1,0,0,1,4,4,11989])
    assert.deepEqual([+t.events,+t.points,+arm.common], job.probe ? [41219,31496,2413] : [2413,0,2413])
    const read = rows('installed').filter(r => r.id === job.id && r.path.includes('/urb0301/') && r.path.endsWith('.sca'))
    assert.equal(read.length, 1)
    assert.equal(read[0].reads, '1')
    const after = rows('shutdown').filter(r => r.id === job.id)
    assert.deepEqual(after.map(t => t.first), job.probe ? ['-','-','163','163'] : ['-','-','164','164'])
  }
  const b = packed('bodies')
  const links = rows('links')
  assert.equal(links.length, 137)
  const operations = rows('production')
  assert.deepEqual(operations.map(r => r.source), ['uab0301','urb0301','ueb0301','xsb0301'])
  const cells = rows('lanes').filter(l => l.id === jobs[1].id)
  assert.equal(cells.length, 4)
  for (const l of cells) {
    const p = operations.find(o => o.source === l.source)
    assert.deepEqual([p.target,p.child,p.serial,+p.held,+p.regrowth,p.complete,p.free,p.state],
      [l.target,l.product,l.serial,15,36,l.done,l.free,'matched'])
    const child = b.filter(r => r.e === l.product && r.serial === l.serial)
    const at = tick => child.find(r => +r.t === tick)
    const hold = child.filter(r => +r.t >= 21 && +r.t <= 35)
    assert.equal(hold.length, 15)
    const value = hex => Buffer.from(hex, 'hex').readFloatBE()
    for (const r of hold) {
      assert.equal(r.parent,l.owner)
      assert.equal(value(r.fraction),+l.fraction)
      const owner = b.find(o => o.e === l.owner && o.t === r.t)
      assert.deepEqual([owner.paused, owner.focus], ['true',l.product])
    }
    assert(value(at(36).fraction) > value(at(35).fraction))
    assert.equal(at(+l.done).fraction,'3f800000')
    assert.notEqual(at(+l.free).parent,l.owner)
    const attached = links.filter(r => r.product === l.product)
    assert.equal(attached.length,+l.done - 13)
    for (const r of attached) {
      assert.equal(r.factory,l.owner)
      assert.equal(r.slot,l.socket)
      assert.equal(r.predicted,r.body)
      assert.equal(r.body,at(+r.t).body)
      assert.equal(r.named,r.observed.split(' ').slice(0,3).join(' '))
    }
  }
})

test('T785 separates held animation, continuing slider travel and the unobserved beam route', () => {
  const bodies = packed('bodies')
  const controls = packed('controls').filter(r => r.stage === '218')
  assert.equal(controls.length, 3432)
  const sample = (e, tick) => bodies.find(r => +r.t === tick && +r.e === e)
  for (let tick = 21; tick <= 35; tick++) {
    const t = sample(2, tick)
    assert.equal(t.timeDurationFractionRate, '3f333334 3fc00000 3eeeeef0 00000000')
    assert.equal(t.phase, '423aaaab')
    const channels = controls.filter(r => +r.t === tick)
    assert.equal(channels.length, 24)
    assert(channels.every(r => r.input === t.phase && r.e === '2'))
  }
  assert.equal(sample(2, 36).timeDurationFractionRate, '3f4cccce 3fc00000 3f088889 3f800000')
  assert.deepEqual([sample(8, 21).lift, sample(8, 35).lift], ['3eff6bef','3efc47eb'])
  const effects = rows('effects')
  const emitters = effects.filter(e => e.op === 'emitter')
  assert.equal(emitters.length, 47)
  const special = emitters.filter(r => r.poll !== 'equal')
  assert.equal(special.length, 4)
  assert(special.every(r => r.unit === 'xsl0104' && r.selector === '-1'))
  assert(!effects.some(e => e.op === 'beam'))
  const points = ['one','two','three','four'].flatMap(name => packed('points-' + name))
  assert.equal(points.length,31496)
  const done = new Map(rows('production').map(r => [r.child,+r.complete]))
  const owners = points.filter(r => !done.has(r.e))
  const building = points.filter(r => +r.t <= done.get(r.e))
  const after = points.filter(r => +r.t > done.get(r.e))
  assert.deepEqual([owners.length,building.length,after.length],[23472,2102,5922])
  for (const r of owners.concat(building)) {
    assert.equal(r.unequal,'-')
    assert.equal(r.observed.slice(0,26), r.modeledWorld.slice(0,26))
  }
  assert.equal(after.filter(r => r.unequal !== '-').length,5781)
})
