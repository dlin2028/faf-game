import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import waterline from '../spec/inventory/amphibious.json' with { type:'json' }
import { decoded, playback, between, skinFloor } from './model-pose.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const path = '/units/urs0201/urs0201_'
function ship(edition) {
  const selected = new Map()
  for (const entry of designs(reference,edition))
    if (entry.path.startsWith(path)) selected.set(entry.path.slice(path.length),entry)
  return selected
}

const previous = ship('sim-70')
const current = ship('sim-71')
const { design, lod, count } = current.get('lod0.scm')
const parts = []
const geometry = surface(design,lod,count,part => parts.push(part))
const joints = design.bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
const mesh = { path:design.path, scale:design.dims, detail:lod, joints, parts }
const rest = new Map()
const water = slot => Math.fround(12+playback(joints,rest,slot,.485,0)[1])
const hinges = [2,3,4,6,8,10]
const knees = [14,15,16,18,20,21]
const feet = [33,34,35,40,41,42]

test('the six knees begin above water and all six upper supports below', () => {
  assert.equal(count,45)
  assert.equal(waterline.length,21)
  assert.equal(new Set(waterline.map(row => row[0])).size,21)
  const prior = previous.get('lod0.scm').design.bones
  assert.ok(prior[18].rest[1]<0)
  for (const [i,parent,name,xyz,wxyz] of waterline) {
    assert.deepEqual(joints[i].slice(0,2),[name,parent])
    assert.deepEqual(joints[i].slice(4),[xyz.map(Math.fround),wxyz.map(Math.fround)])
  }
  for (const [index,bone] of design.bones.entries()) {
    if (waterline.some(([i]) => i === index)) continue
    assert.deepEqual(bone,prior[index])
  }
  for (const slot of hinges) assert.ok(Math.abs(water(slot)-12+.114237)<1e-6)
  for (const slot of knees) assert.ok(Math.abs(water(slot)-12-.121477)<1e-6)
  for (const slot of [0,26,27,28]) assert.equal(water(slot),12)
  assert.equal(joints.filter((_,i) => water(i)>12).length,21)
  assert.equal(joints.filter((_,i) => water(i)<12).length,20)
  assert.ok(writeSCM(design,geometry,count).equals(encodeMesh(mesh)))
  const altered = {...design.bones[18], local:prior[18].local}
  const bones = design.bones.with(18,altered)
  assert.throws(() => writeSCM({...design,bones},geometry,count),/attachment/)
})

test('the new gear does not change the sinking controller', () => {
  const encode = set => {
    const {frames,duration,motion} = set.get('asink02.sca')
    assert.equal(frames,1303)
    return writeSCA(frames,duration,motion)
  }
  assert.ok(encode(previous).equals(encode(current)))
})

test('the amphibious transition preserves link lengths and lands each skid flat', () => {
  const { frames, duration, motion } = current.get('atransform02.sca')
  assert.equal(frames,71)
  assert.equal(duration,7)
  const tracks = motion.map(({name,sample}) =>
    [name,Array.from({length:frames},(_,i) => sample(i/(frames-1)))])
  const clip = { frames,duration,tracks }
  assert.ok(writeSCA(frames,duration,motion).equals(encodeClip(clip)))
  const poses = decoded(clip)
  assert.equal(poses.size,19)
  const slots = [0,...hinges,...knees,...feet]
  const bind = slot => playback(joints,rest,slot,1,0)
  const vertices = geometry.vertices.map(Math.fround)
  for (let step=0; step<=2*(frames-1); step++) {
    const set = step%2 ? between(poses,step/2) : poses
    const pose = slot => playback(joints,set,slot,1,step%2 ? 0 : step/2)
    for (const i of slots) {
      const [name,parent,,,xyz] = joints[i]
      assert.ok(poses.has(name),name)
      const actual = pose(i)
      if (step === 0)
        assert.ok(actual.every((v,k) => Math.abs(v-bind(i)[k])<1e-5),name)
      if (i === 0) continue
      const anchor = pose(parent)
      const link = actual.slice(0,3).map((v,k) => v-anchor[k])
      assert.ok(Math.abs(Math.hypot(...link)-Math.hypot(...xyz))<1e-5,name)
      if (step !== 2*(frames-1)) continue
      const floor = skinFloor(vertices,i,bind(i),actual,1)
      assert.ok(Number.isFinite(floor) && floor>=-1e-5,name)
      if (!feet.includes(i)) continue
      assert.ok(Math.abs(floor)<1e-5 && Math.abs(actual[1])<1e-5,name)
      assert.ok(actual.slice(3).every((v,k) => Math.abs(v-bind(i)[k+3])<1e-5),name)
      assert.ok(Math.abs(actual[0])>1.5,name)
    }
  }
})
