import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { attachmentMotion } from '../generators/model/openings.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import guns from '../spec/inventory/air-defense.json' with { type:'json' }
import { unitLookup, designGaps } from '../spec/inventory/unit.mjs'
import { decoded, playback, between, skinFloor } from './model-pose.mjs'

const edition = 'sim-69'
const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const lookup = unitLookup(edition)
const rigs = new Map()
const opening = '/units/uab2304/uab2304_aopen.sca'
let action
for (const entry of designs(reference,edition)) {
  if (entry.path === opening) action = entry
  if (entry.lod === 0 && Object.hasOwn(guns,entry.design.id)) rigs.set(entry.design.id,entry)
}

function authored({ design, lod, count }) {
  const parts = []
  const geometry = surface(design,lod,count,part => parts.push(part))
  const joints = design.bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
  const mesh = { path:design.path, scale:design.dims, detail:lod, joints, parts }
  return { mesh, geometry }
}

test('ground weapons fill exactly 19 reviewed rack or muzzle gaps and preserve every absence', () => {
  const before = Array.from(designGaps(unitLookup('sim-68')))
  const after = Array.from(designGaps(lookup))
  const models = new Map([...rigs.values()].map(r => [r.path,r.design.bones]))
  const filled = before.filter(g => models.has(g.model) && Number.isInteger(g.referenceSlot))
  assert.equal(filled.length,19)
  for (const {model,selector,referenceSlot} of filled)
    assert.equal(models.get(model)[referenceSlot].name,selector)
  assert.deepEqual(after,before.filter(g => !filled.includes(g)))
  assert.equal(after.filter(g => g.referenceSlot === null).length,20)
  assert.equal(after.filter(g => Number.isInteger(g.referenceSlot)).length,29)
})

for (const [id,{frames,slots,weapon}] of Object.entries(guns)) {
  const { design, count } = rigs.get(id)
  const { bones } = design
  const { geometry, mesh } = authored(rigs.get(id))
  const name = slot => bones[slot].name

  test(id+' retains each local transform and follows the declared rack order', () => {
    const { requirements, observedMisses, authoredJoints } = lookup(id,true)
    const shot = requirements.weapons[weapon.index-1]
    assert.equal(shot.Label,weapon.label)
    assert.deepEqual(weapon.aim.map(name),[shot.TurretBoneYaw,shot.TurretBonePitch,shot.TurretBoneMuzzle])
    assert.deepEqual(weapon.racks.map(([rack,exits]) =>
      ({ RackBone:name(rack), MuzzleBones:exits.map(name) })),shot.RackBones)
    assert.equal(count,slots)
    assert.equal(bones.length,slots)
    assert.equal(new Set(bones.map(b => b.name)).size,slots)
    for (const miss of observedMisses) assert.ok(!bones.some(b => b.name === miss))
    for (const [slot,parent,label,local,rotation] of frames) {
      const joint = bones[slot]
      assert.equal(joint.name,label)
      assert.equal(joint.parent,parent)
      assert.deepEqual(joint.local,local.map(Math.fround))
      assert.deepEqual(joint.rotation,rotation.map(Math.fround))
      assert.deepEqual(authoredJoints[slot],mesh.joints[slot])
    }
    assert.ok(writeSCM(design,geometry,count).equals(encodeMesh(mesh)))
    const weighted = new Set(geometry.vertices.filter((_,i) => i%17 === 16))
    for (const slot of [0,...weapon.aim.slice(0,2)]) assert.ok(weighted.has(slot))
    for (const [,exits] of weapon.racks)
      for (const slot of exits) assert.ok(!weighted.has(slot))
  })

  test(id+' rejects a changed exit and a severed barrel link in both writers', () => {
    const slot = weapon.racks.at(-1)[1].at(-1)
    for (const change of [{ name:'Spare' },{ parent:0 }]) {
      const edits = bones.with(slot,{...bones[slot],...change})
      const joints = structuredClone(mesh.joints)
      joints[slot][0] = edits[slot].name
      joints[slot][1] = edits[slot].parent
      assert.throws(() => writeSCM({...design,bones:edits},geometry,count),/attachment/)
      assert.throws(() => encodeMesh({...mesh,joints}),/linked (selector|parent)/)
    }
  })
}

function checkRange(samples,limits,epsilon) {
  const mean = samples.reduce((a,b) => a+b,0)/samples.length
  const deviation = Math.sqrt(samples.reduce((a,x) => a+(x-mean)**2,0)/samples.length)
  const actual = [Math.min(...samples), Math.max(...samples), mean, deviation]
  for (const [index,value] of actual.entries())
    assert.ok(Math.abs(value-limits[index]) < epsilon,value+' at '+index+' differs from '+limits[index])
}

test('the Aeon cradle opens on opposing hinges with stationary local exits', () => {
  const { frames, duration, motion } = action
  const { geometry, mesh:{ joints } } = authored(rigs.get('uab2304'))
  const tracks = motion.map(({name,sample}) =>
    [name,Array.from({length:frames},(_,i) => sample(i/(frames-1)))])
  const clip = { frames,duration,tracks }
  assert.equal(frames,81)
  assert.equal(duration,Math.fround(80/30))
  assert.ok(writeSCA(frames,duration,motion).equals(encodeClip(clip)))
  assert.equal(attachmentMotion(opening,frames,'sim-68',duration),undefined)
  assert.throws(() => attachmentMotion(opening,frames-1,edition,duration),/duration/)
  assert.throws(() => attachmentMotion(opening,frames,edition,3),/duration/)
  const samples = decoded(clip)
  assert.deepEqual([...samples.keys()],[0,1,8,9,13,14].map(i => joints[i][0]))
  for (const slot of [0,1,13,14]) {
    const [name,,,,local,q] = joints[slot]
    for (const pose of samples.get(name)) assert.deepEqual(pose,[...local,...q])
  }

  for (const [slot,y,z,angle] of [
    [8,[0,.554711,.208873,.207198],[-.554691,0,-.208865,.207191],[0,35,13.179,13.0733]],
    [9,[0,.36588,.18294,.143936],[-.398286,0,-.199143,.156685],[-35,0,-17.5,13.7689]],
  ]) {
    const [name,,,,local,q] = joints[slot]
    const points = samples.get(name)
    checkRange(points.map(p => p[1]-local[1]),y,.001)
    checkRange(points.map(p => p[2]-local[2]),z,.001)
    checkRange(points.map(p => (Math.atan2(p[4],p[3])-Math.atan2(q[1],q[0]))*360/Math.PI),angle,.01)
    for (const point of points) {
      assert.equal(point[0],local[0])
      assert.deepEqual(point.slice(5),[0,0])
    }
  }

  const vertices = geometry.vertices.map(Math.fround)
  const {scale} = guns.uab2304
  for (const slot of [8,9]) {
    const bind = playback(joints,new Map(),slot,scale,0)
    for (let k=0; k<=2*(frames-1); k++) {
      const set = k%2 ? between(samples,k/2) : samples
      const pose = playback(joints,set,slot,scale,k%2 ? 0 : k/2)
      const floor = skinFloor(vertices,slot,bind,pose,scale)
      assert.ok(Number.isFinite(floor) && floor>0,'support '+slot+' at '+k/2)
    }
  }
})

test('the Aeon cradle pins stay on their parent guides throughout opening', () => {
  const { mesh:{ joints, parts, scale } } = authored(rigs.get('uab2304'))
  const { motion, frames, duration } = action
  const tracks = motion.map(({name,sample}) =>
    [name,Array.from({length:frames},(_,i) => sample(i/(frames-1)))])
  const poses = decoded({ frames, duration, tracks })
  const model = p => p.map((x,k) => x*scale[k])
  for (const slot of [8,9]) {
    const [name,parent] = joints[slot]
    const bearings = parts.filter(p => p[0] === 'round' && p[5] === slot && p[3] === .017)
    assert.equal(bearings.length,2)
    for (const [,left,right] of bearings) {
      const pin = model(left.map((x,k) => (x+right[k])/2))
      const channel = parts.find(p => p[0] === 'beam' && p[6] === parent &&
        model(p[1]).every((v,i) => Math.abs(v-pin[i]) < 1e-6))
      assert.ok(channel)
      const stop = model(channel[2])
      const axis = stop.map((v,i) => v-pin[i])
      const length = Math.hypot(...axis)
      assert.ok(length > .5)
      const motion = new Map([[name,poses.get(name)]])
      for (let i=0; i<=2*(frames-1); i++) {
        const set = i%2 ? between(motion,i/2) : motion
        const point = playback(joints,set,slot,1,i%2 ? 0 : i/2)
        const delta = [0,point[1]-pin[1],point[2]-pin[2]]
        const u = Math.min(1,Math.max(0,delta.reduce((sum,v,k) => sum+axis[k]*v,0)/length**2))
        const error = Math.hypot(...delta.map((v,k) => v-u*axis[k]))
        assert.ok(error < 1e-5,'guide '+slot+' at '+i/2)
      }
    }
  }
})
