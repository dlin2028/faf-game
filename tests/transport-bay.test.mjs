import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { takeoff, prepareBay } from '../generators/model/transport-bay.mjs'
import { checkFrames } from '../generators/model/frames.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { decoded, playback } from './model-pose.mjs'
import bay from '../spec/inventory/uea0104-transport.json' with { type:'json' }

const source = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const prefix = '/units/uea0104/uea0104_'
function files(edition) {
  const result = new Map()
  for (const entry of designs(source,edition)) {
    if (entry.path.startsWith(prefix)) result.set(entry.path.slice(prefix.length),entry)
  }
  return result
}

const old = files('sim-56'), current = files('sim-57')
const { design,count,lod } = current.get('lod0.scm')
const { bones } = design
const { frames,duration,motion,path } = current.get('atakeoff01.sca')
const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
const parts = []
const geometry = surface(design,lod,count,p => parts.push(p))
const mesh = { path:design.path,scale:design.dims,detail:lod,joints,parts }
const tracks = motion.map(({ name,sample }) => [name,
  Array.from({ length:frames },(_,i) => sample(i/(frames-1)))])
const clip = { path,frames,duration,tracks }
const live = decoded(clip)

test('the transport bay exposes three large, six medium and fourteen small hooks', () => {
  assert.equal(count,76)
  assert.equal(bay.frames.length,40)
  const names = bones.map(b => b.name)
  assert.equal(new Set(names).size,count)
  assert.deepEqual(bones.filter(b => /Attachpoint/.test(b.name)).map(b => b.i),
    Array.from({ length:23 },(_,i) => 43+i))
  assert.equal(names.filter(n => n.startsWith('Attachpoint_Lrg_')).length,3)
  assert.equal(names.filter(n => n.startsWith('Attachpoint_Med_')).length,6)
  assert.equal(names.filter(n => /^(Left|Right)_Attachpoint/.test(n)).length,14)
  assert.equal(names[44],'Attachpoint_Med_03')
  assert.equal(names[52],'Left_Attachpoint07')
  assert.deepEqual([52,11,2,0].map(i => bones[i].parent),[11,2,0,-1])
  assert.ok(encodeMesh(mesh).equals(writeSCM(design,geometry,count)))
  checkFrames(design,count)
})

test('the model stores the unlifted bay, with no takeoff offset baked in', () => {
  assert.equal(bones[0].local[1],0)
  for (const [i,parent,name,point,rotation] of bay.frames) {
    const b = bones[i]
    assert.deepEqual([b.parent,b.name],[parent,name])
    assert.deepEqual(b.local,point.map(x => Math.fround(x/.059)))
    assert.deepEqual(b.rotation,rotation.map(Math.fround))
  }
  const bad = structuredClone(joints)
  bad[52][0] = 'Left_AttachPoint07'
  assert.throws(() => encodeMesh({ ...mesh,joints:bad }),/selector/)
  bad[52][0] = 'Left_Attachpoint07'
  bad[52][1] = 0
  assert.throws(() => encodeMesh({ ...mesh,joints:bad }),/parent/)
  const taken = bones.with(52,{ ...bones[52],name:'Occupied' })
  assert.throws(() => prepareBay(taken),/Occupied/)
})

test('all hook paths hold their active offsets in either direction', () => {
  assert.equal(frames,37)
  assert.equal(duration,Math.fround(3.6))
  assert.ok(encodeClip(clip).equals(writeSCA(frames,duration,motion)))
  assert.throws(() => takeoff(design,frames-1,duration),/takeoff/)
  assert.throws(() => takeoff(design,frames,duration+.01),/takeoff/)
  let changed = 0
  for (const [i,,name] of bay.frames) {
    const samples = live.get(name)
    const { local,rotation } = bones[i]
    const expected = local.map((x,k) => Math.fround(x+(bay.takeoff.corrections[i]?.[k] ?? 0)))
    changed += expected.filter((x,k) => x !== local[k]).length
    for (const pose of samples) assert.deepEqual(pose,[...expected,...rotation])
    if (i < 43) continue
    const active = playback(joints,live,i,bay.scale,0)
    const resting = playback(joints,new Map(),i,bay.scale,0)
    assert.ok(Math.abs(active[1]-resting[1]-.591802) < .00001)
    for (let n=frames-1;n>0;n--) assert.deepEqual(playback(joints,live,i,bay.scale,n),active)
  }
  assert.equal(changed,33)
})

test('engine tilts and the lower-detail hull stay independent of hook placement', () => {
  const previous = old.get('atakeoff01.sca')
  assert.equal(previous.motion.length,4)
  assert.equal(live.size,44)
  for (const { name,sample } of previous.motion) {
    const poses = live.get(name)
    for (let i=0;i<frames;i++) assert.deepEqual(poses[i],sample(i/(frames-1)).map(Math.fround))
  }
  const encode = ({ design,lod,count }) => writeSCM(design,surface(design,lod,count),count)
  assert.deepEqual(encode(current.get('lod1.scm')),encode(old.get('lod1.scm')))
})
