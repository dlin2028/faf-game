import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { edition } from '../spec/forms/editions.mjs'
import { chain, compose, join, rotate } from '../spec/v2/evaluate.mjs'
import { scale, scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const data = name => table('T544/' + name)
const before = simulationFrames('sim-113')
const after = simulationFrames('sim-114')
const plans = data('plan')
const sha = bytes => hash('sha256',bytes)
const unit = row => row.id.split('-')[2]

test('T545 restores twelve leaves on six models and keeps both scales of the shared model', () => {
  const old = edition('sim-113'), current = edition('sim-114')
  assert(old.clips === current.clips)
  const files = data('files').filter(r => r.layer === 'full')
  assert.equal(files.length, 6)
  assert.deepEqual(table('../../reproduction/sim-114-changes'),
    files.map(({path,bytes,sha256}) => ({ path:'content'+path,bytes,sha256 })))
  const deltas = new Set(files.map(r => r.path))
  const prior = old.meshes.trimEnd().split('\n')
  const updated = current.meshes.trimEnd().split('\n')
  assert.equal(prior.length, updated.length)
  let changes = 0
  for (const [i,line] of prior.entries()) {
    if (line === updated[i]) continue
    const a = JSON.parse(line), b = JSON.parse(updated[i])
    assert(deltas.delete(a.path))
    const plan = plans.find(r => r.model === a.path)
    assert.equal(sha(before.bytes(a.path)), plan.sim113ModelSHA256)
    assert.equal(sha(after.bytes(a.path)), files.find(r => r.path === a.path).sha256)
    for (const slot of plan.differentSlots.split(',').map(Number)) {
      assert.notDeepEqual(a.joints[slot], b.joints[slot])
      assert(!after.rig(plan.id).some(point => point.parent === slot))
      a.joints[slot] = b.joints[slot]
      changes++
    }
    assert.deepEqual(a,b)
  }
  assert.equal(deltas.size, 0)
  assert.equal(changes, 12)
  assert.notEqual(scale('uec0001'),scale('ope6003'))
  const rows = data('rest')
  assert.equal(rows.length,29)
  for (const r of rows) {
    const id = r.id, old = before.rig(id)[+r.slot], current = after.rig(id)[+r.slot]
    assert.equal(scale(id), decode(r.scaleBits)[0])
    assert.equal(old.name,r.sim113Selector)
    assert.equal(current.name,old.name)
    assert.equal(old.parent,+r.sim113Parent)
    assert.equal(current.parent,+r.refParent)
    assert.deepEqual(current.rest,decode(r.localXYZ_WXYZ))
    assert.deepEqual(scaled(id,current.rest),decode(r.scaledXYZ_WXYZ))
    assert.deepEqual(scaled(id,old.rest),decode(r.sim113ScaledXYZ_WXYZ))
    assert.equal(chain(after.rig(id),+r.slot).join('/'),r.refPath)
    assert.equal(chain(before.rig(id),+r.slot).join('/'),r.sim113Path)
  }
})

function checkPoint(row, local, parent) {
  const world = join(local,parent)
  assert.deepEqual(world,decode(row.calculatedWorldXYZ_WXYZ))
  assert.deepEqual(world.slice(0,3),decode(row.measuredXYZ))
  assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(row.measuredForward))
  return world
}

test('T545 reproduces the original and faulty timer paths including pitch before the parent', () => {
  const points = data('actual-direct')
  assert.equal(points.length,306)
  const timers = new Map(data('actual-timers').map(r => [[r.id,r.provider,r.serial].join('/'),r]))
  assert.equal(timers.size,120)
  let worlds, pitched = 0, detached = 0, boundary = 0
  for (const r of points) {
    const id = unit(r), rig = (r.provider === 'reference' ? after : before).rig(id)
    const slot = +r.slot, point = rig[slot]
    if (slot === 0) worlds = new Map([[-1,decode(r.bodyXYZ_WXYZ)]])
    const parent = worlds.get(point.parent)
    assert.deepEqual(parent,decode(r.inputParentWorld))
    assert.equal(point.parent,+r.parent)
    const path = chain(rig,+r.selectedSlot)
    assert.equal(path.includes(slot), r.contributes === '1')
    if (!path.includes(slot)) detached++
    let local = scaled(id,point.rest)
    assert.deepEqual(local,decode(r.scaledRest))
    if (r.pitchDelta !== '-') {
      local = [...local.slice(0,3),...compose(decode(r.pitchDelta),local.slice(3))]
      pitched++
    }
    assert.deepEqual(local,decode(r.afterPitch))
    const world = checkPoint(r,local,parent)
    worlds.set(slot,world)
    if (r.role !== 'timer' || slot !== +r.selectedSlot) continue
    const key = [r.id,r.provider,r.serial].join('/')
    const t = timers.get(key)
    assert.equal(t.tick,r.tick)
    assert.equal(t.chain,path.join('/'))
    assert.deepEqual(decode(t.measuredXYZ),world.slice(0,3))
    assert.deepEqual(decode(t.calculatedXYZ_WXYZ),world)
    if (world[1] === 12) boundary++
    assert.equal(t.side,world[1] <= 12 ? 'submerged' : 'above')
    assert.equal(t.helper,world[1] <= 12 ? 'GetRandomInt' : 'GetRandomFloat')
    assert(timers.delete(key))
  }
  assert.deepEqual([timers.size,pitched,detached,boundary],[0,24,2,6])
})

function normalizedRotation(q) {
  const f = Math.fround
  const squared = q.reduce((n,x) => f(n+f(x*x)),0)
  const inverse = f(1/f(Math.sqrt(squared)))
  return q.map(x => f(x*inverse))
}

test('T545 distinguishes predicted hoist transforms from the 17 fitted translations', () => {
  const points = Map.groupBy(data('hoist-world'),r => r.id+'/'+r.tick)
  const counts = { current:0, priorNormalized:0, inferred:0 }
  assert.equal(points.size,176)
  for (const r of data('hoist')) {
    const id = unit(r), key = r.id+'/'+r.tick, rows = points.get(key)
    const rig = after.rig(id)
    assert.equal(rows.length, +r.total)
    const lag = +r.tick >= 33 && +r.tick <= 40
    const pose = decode(lag ? r.previousBodyXYZ_WXYZ : r.bodyXYZ_WXYZ)
    const rotation = lag ? normalizedRotation(pose.slice(3)) : pose.slice(3)
    let xyz = pose.slice(0,3)
    const conditional = (id === 'ual0111' && +r.tick === 32) ||
      (['ope6003','uec0001','urc0001'].includes(id) && +r.tick >= 32 && +r.tick <= 35)
    if (conditional) {
      assert.equal(rows[0].slot,'0')
      const offset = rotate(scaled(id,rig[0].rest).slice(0,3),rotation)
      xyz = decode(rows[0].measuredXYZ).map((x,i) => Math.fround(x-offset[i]))
    }
    assert.equal(r.predictedFrom, conditional ? 'inferred' : lag ? 'priorNormalized' : 'current')
    const origin = [...xyz,...rotation]
    assert.deepEqual(origin,decode(r.fittedInputXYZ_WXYZ))
    const worlds = new Map([[-1,origin]])
    for (const row of rows) {
      const point = rig[+row.slot]
      assert.equal(+row.parent,point.parent)
      assert.equal(row.predictedFrom,r.predictedFrom)
      assert.equal(row.fittedInputXYZ_WXYZ,r.fittedInputXYZ_WXYZ)
      const world = checkPoint(row,scaled(id,point.rest),worlds.get(point.parent))
      worlds.set(+row.slot,world)
    }
    counts[r.predictedFrom] += rows.length
    assert(points.delete(key))
  }
  assert.equal(points.size,0)
  assert.deepEqual(counts,{current:160,priorNormalized:489,inferred:77})
})
