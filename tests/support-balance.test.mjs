import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { surface } from '../generators/model/surface.mjs'
import { between, decoded, playback, skinFloor } from './model-pose.mjs'

const source = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const prefix = '/units/uel0301/uel0301_'
function files(edition) {
  const result = new Map()
  for (const entry of designs(source,edition)) {
    if (entry.path.startsWith(prefix)) result.set(entry.path.slice(prefix.length),entry)
  }
  return result
}


const earlier = files('sim-59'), revised = files('sim-60')
const { design,lod,count } = revised.get('lod0.scm')
const { bones,legs } = design
const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
const { frames,duration,motion } = revised.get('awalk01.sca')
function record({ path,frames,duration,motion }) {
  const tracks = motion.map(({ name,sample }) => [name,
    Array.from({ length:frames },(_,i) => sample(i/(frames-1)))])
  return { path,frames,duration,tracks }
}
const clip = record(revised.get('awalk01.sca'))
const current = decoded(clip)
const previous = decoded(record(earlier.get('awalk01.sca')))
const pose = (tracks,slot,i=0) => playback(joints,tracks,slot,.17,i)
const distance = (a,b) => Math.hypot(...a.slice(0,3).map((x,i) => x-b[i]))

test('the walk keeps the dock axes, original leg timing and passive sockets', () => {
  assert.deepEqual([frames,duration,current.size],[31,3,16])
  assert.deepEqual(writeSCA(frames,duration,motion),encodeClip(clip))
  assert.deepEqual([...current.keys()],[...previous.keys()])
  for (const i of [18,19]) assert.ok(!current.has(bones[i].name))
  const body = [0,3,6,7,9]
  const legSlots = legs.flatMap(({ hip,knee,shoe }) => [hip,knee,shoe])
  const changes = new Set([...body,...legSlots].map(i => bones[i].name))
  for (const [name,keys] of current) {
    if (changes.has(name)) assert.notDeepEqual(keys,previous.get(name))
    else assert.deepEqual(keys,previous.get(name))
    assert.deepEqual(keys[0],keys.at(-1))
  }
  for (let i=0;i<frames;i++) {
    for (const slot of [0,3,18,19])
      assert.deepEqual(pose(current,slot,i).slice(3),pose(previous,slot,i).slice(3))
  }
})

test('both legs reach their earlier contacts and clear the floor between steps', () => {
  const { vertices } = surface(design,lod,count)
  for (const { hip,knee,shoe,contact } of legs) {
    for (let k=0;k<frames;k++) {
      assert.ok(distance(pose(current,contact,k),pose(previous,contact,k)) < 1e-6)
    }
    for (let t=0;t<=frames-1;t+=.5) {
      const half = !Number.isInteger(t)
      const live = half ? between(current,t) : current
      const frame = half ? 0 : t
      for (const slot of [hip,knee,shoe]) {
        const rest = pose(new Map(),slot)
        const floor = skinFloor(vertices,slot,rest,pose(live,slot,frame),.17)
        assert.ok(Number.isFinite(floor) && floor > (half ? 0 : .003))
      }
    }
  }
})

test('the head and shoulders turn around the dock without pulling away from it', () => {
  for (const i of [6,7,9]) {
    const span = distance(bones[19].local,bones[i].local)*.17
    for (let t=0;t<=frames-1;t+=.5) {
      const half = !Number.isInteger(t)
      const live = half ? between(current,t) : current
      const frame = half ? 0 : t
      const actual = distance(pose(live,19,frame),pose(live,i,frame))
      assert.ok(Math.abs(actual-span) < (half ? .0001 : .000001))
    }
  }
})

function stats(tracks,slot) {
  const points = Array.from({ length:frames-1 },(_,i) => pose(tracks,slot,i))
  const axes = [0,1,2].map(k => points.map(p => p[k]))
  const mean = axes.map(a => a.reduce((x,y) => x+y,0)/a.length)
  const extent = axes.map(a => (Math.max(...a)-Math.min(...a))/2)
  return [mean,extent]
}

for (const [slot,mean,extent] of [
  [19,[.30948,1.58992,.09181],[.03703,.02508,.05536]],
  [23,[.36859,1.10193,.68047],[.07008,.04848,.05236]],
  [24,[-.45328,1.11677,.89265],[.08675,.06063,.05679]],
]) {
  test(bones[slot].name+' stays within its cycle mean and travel tolerances', () => {
    const [center,travel] = stats(current,slot)
    const [oldCenter,oldTravel] = stats(previous,slot)
    assert.ok(distance(center,mean) < .0005)
    assert.ok(distance(travel,extent) < .005)
    assert.ok(distance(center,mean) < distance(oldCenter,mean))
    assert.ok(distance(travel,extent) < distance(oldTravel,extent))
  })
}
