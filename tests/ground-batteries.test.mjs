import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { attachmentMotion } from '../generators/model/openings.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import guns from '../spec/inventory/ground-batteries.json' with { type:'json' }
import { unitLookup, designGaps } from '../spec/inventory/unit.mjs'
import { decoded, playback, between, skinFloor } from './model-pose.mjs'

const edition = 'sim-70'
const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const lookup = unitLookup(edition)
const rigs = new Map()
const drawings = new Map()
const torpedo = '/projectiles/cankriltorpedo01/cankriltorpedo01_lod0.scm'
let projectile
for (const entry of designs(reference,edition)) {
  if (entry.path === torpedo) projectile = entry
  const id = entry.path.split('/')[2]
  if (Object.hasOwn(guns,id) && entry.path === '/units/'+id+'/'+id+'_aopen.sca') drawings.set(id,entry)
  if (entry.lod === 0 && Object.hasOwn(guns,entry.design.id)) rigs.set(entry.design.id,entry)
}

function authored({ design, lod, count }) {
  const parts = []
  const geometry = surface(design,lod,count,part => parts.push(part))
  const joints = design.bones.map(b => [b.name,b.parent,b.rest,b.restRotation??b.pitch??0,b.local,b.rotation])
  const mesh = { path:design.path, scale:design.dims, detail:lod, joints, parts }
  return { mesh, geometry }
}

test('nine battery models fill exactly 14 reviewed rack or muzzle gaps and preserve every absence', () => {
  const before = Array.from(designGaps(unitLookup('sim-69')))
  const after = Array.from(designGaps(lookup))
  const models = new Map([...rigs.values()].map(r => [r.path,r.design.bones]))
  const filled = before.filter(g => models.has(g.model) && Number.isInteger(g.referenceSlot))
  assert.equal(filled.length,14)
  for (const {model,selector,referenceSlot} of filled)
    assert.equal(models.get(model)[referenceSlot].name,selector)
  assert.deepEqual(after,before.filter(g => !filled.includes(g)))
  assert.equal(after.filter(g => g.referenceSlot === null).length,20)
  assert.equal(after.filter(g => Number.isInteger(g.referenceSlot)).length,15)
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

  test(id+' keeps exits, targets and vents unweighted in both writers', () => {
    const part = mesh.parts.find(p => p[0] === 'round')
    const assigned = new Set(geometry.vertices.filter((_,i) => i%17 === 16))
    const reserved = bones.filter(b => /Muzzle|^Target|^Exhaust/.test(b.name))
    assert.ok(reserved.length >= weapon.racks[0][1].length)
    for (const {i} of reserved) {
      assert.ok(!assigned.has(i))
      const vertices = geometry.vertices.with(16,i)
      const skin = Math.max(geometry.skin,i+1)
      assert.throws(() => writeSCM(design,{ ...geometry,vertices,skin },count),/Weighted gun selector/)
      const parts = [...mesh.parts,part.with(5,i)]
      assert.throws(() => encodeMesh({ ...mesh,parts }),/Weighted gun selector/)
    }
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

function action(id,count) {
  const { path, frames, duration, motion } = drawings.get(id)
  const tracks = motion.map(({name,sample}) =>
    [name,Array.from({length:frames},(_,i) => sample(i/(frames-1)))])
  assert.equal(frames,count)
  assert.equal(duration,Math.fround((count-1)/30))
  assert.ok(writeSCA(frames,duration,motion).equals(encodeClip({frames,duration,tracks})))
  assert.equal(attachmentMotion(path,frames,'sim-69',duration),undefined)
  assert.throws(() => attachmentMotion(path,frames-1,edition,duration),/duration/)
  assert.throws(() => attachmentMotion(path,frames,edition,duration-1),/duration/)
  return decoded({frames,duration,tracks})
}

for (const [id,frames,travel] of [
  ['uab2301',51,[
    [3,.137754,1.129778,0],
    [7,0,0,-120],
    [9,0,0,115],
    [12,0,.735296,0],
  ]],
  ['uab2303',71,[
    [4,.2,1.5,10],
    [5,0,0,-130],
    [6,-.013397,-.223205,110],
    [7,0,.6557,0],
  ]],
]) {
  test(id+' retains the local hinge travel and whole-action statistics', () => {
    const samples = action(id,frames)
    const { mesh:{joints} } = authored(rigs.get(id))
    assert.deepEqual([...samples.keys()],guns[id].frames.map(row => row[2]))
    for (const [slot] of guns[id].frames) {
      const [name,,,,local,q] = joints[slot]
      const points = samples.get(name)
      const [,rise,reach,angle] = travel.find(row => row[0] === slot) ?? [slot,0,0,0]
      const bias = slot === 0 && id === 'uab2303' ? -.1 : 0
      const stats = id === 'uab2303' ? [.430,.369] : slot === 12 ? [.206,.336] : [.402,.374]
      for (const [values,span] of [
        [points.map(p => p[1]-local[1]),rise],
        [points.map(p => p[2]-local[2]-bias),reach],
        [points.map(p => (Math.atan2(p[4],p[3])-Math.atan2(q[1],q[0]))*360/Math.PI),angle],
      ]) {
        if (span) checkRange(values.map(v => v/span),[0,1,...stats],.002)
        else for (const value of values) assert.ok(Math.abs(value)<1e-6)
      }
      for (const point of points) {
        assert.equal(point[0],local[0])
        assert.deepEqual(point.slice(5),q.slice(2))
      }
    }
  })
}

test('both crown sleeves extend, stay engaged and keep the exit on the inner section', () => {
  const poses = action('ueb2401',111)
  const { mesh:{joints,parts,scale} } = authored(rigs.get('ueb2401'))
  assert.deepEqual([...poses.keys()],[0,1,2,4,5,10].map(s => joints[s][0]))
  assert.equal(joints[5][1],4)
  assert.equal(joints[10][1],5)
  for (const [slot,stats,level] of [
    [4,[.0000458,54.0739594,36.78005,19.974733],-.0000219],
    [5,[-.0000162,44.4457073,12.21255,16.011293],.000002],
    [10,[-.0000687,-.000061,-.0000628,.0000022],-.0000144],
  ]) {
    const [name,,,,local,q] = joints[slot]
    const points = poses.get(name)
    const z = points.map(p => p[2]-local[2])
    checkRange(z,stats,slot === 10 ? 1e-5 : .15)
    for (const point of points) {
      assert.ok(Math.abs(point[1]-local[1]-level)<1e-6)
      assert.deepEqual(point.slice(3),q)
    }
    if (slot === 10) continue
    assert.deepEqual(z,z.toSorted((a,b) => a-b))
    const parent = slot === 4 ? 'beam' : 'round'
    const body = parts.find(p => p[0] === 'round' && p[5] === slot)
    const guide = parts.find(p => p[0] === parent &&
      p[parent === 'beam' ? 6 : 5] === joints[slot][1] && p[2][2]>p[1][2])
    const overlap = (guide[2][2]-body[1][2])*scale[2]
    assert.ok(overlap>z.at(-1))
  }
})

test('the casings clear the ground throughout opening, including interpolated steps', () => {
  assert.deepEqual([...drawings.keys()].sort(),['uab2301','uab2303','ueb2401'])
  for (const [id,rig] of rigs) {
    const {geometry, mesh:{joints}} = authored(rig)
    const frames = drawings.get(id)?.frames ?? 1
    const poses = frames === 1 ? new Map() : action(id,frames)
    const vertices = geometry.vertices.map(Math.fround)
    const slots = new Set(vertices.filter((_,i) => i%17 === 16))
    const {scale} = guns[id]
    const bind = new Map([...slots].map(i => [i,playback(joints,new Map(),i,scale,0)]))
    for (let k=0; k<=2*(frames-1); k++) {
      const set = k%2 ? between(poses,k/2) : poses
      for (const [slot,rest] of bind) {
        const pose = playback(joints,set,slot,scale,k%2 ? 0 : k/2)
        const floor = skinFloor(vertices,slot,rest,pose,scale)
        assert.ok(Number.isFinite(floor) && floor>0,id+' slot '+slot+' at '+k/2)
      }
    }
  }
})

test('the torpedo carries one unshifted root and the independent surface', () => {
  const { design, count } = projectile
  const { geometry, mesh } = authored(projectile)
  assert.equal(count,1)
  const [root] = design.bones
  const h = Math.fround(Math.SQRT1_2)
  assert.equal(root.name,'CANKrilTorpedo01')
  assert.equal(root.parent,-1)
  assert.deepEqual(root.local,[0,0,0])
  assert.deepEqual(root.rotation,[h,-h,0,0])
  assert.ok(writeSCM(design,geometry,count).equals(encodeMesh(mesh)))
})

test('UAB2303 retains overlap under recoil and URB2302 vents stay with the fixed branch', () => {
  const {mesh:{parts,scale}} = authored(rigs.get('uab2303'))
  const guard = parts.find(p => p[0] === 'beam' && p[6] === 6 && p[1][2] > p[2][2])
  const slide = parts.find(p => p[0] === 'beam' && p[6] === 7)
  const {weapon} = guns.uab2303
  const motion = action('uab2303',71).get('Turret_Recoil')
  const reach = motion.at(-1)[2]-motion[0][2]
  for (const displacement of [0,reach,reach+weapon.recoil]) {
    assert.ok(slide[1][2]*scale[2]+displacement > guard[2][2]*scale[2])
    assert.ok(slide[2][2]*scale[2]+displacement < guard[1][2]*scale[2])
  }
  const {mesh:gun} = authored(rigs.get('urb2302'))
  for (const slot of [5,6]) {
    const pos = gun.joints[slot][2].map((v,k) => v/gun.scale[k])
    const port = gun.parts.find(p => p[0] === 'round' && p[2].every((v,k) => v===pos[k]))
    assert.equal(port[5],2)
    assert.equal(gun.joints[gun.joints[slot][1]][1],2)
  }
})
