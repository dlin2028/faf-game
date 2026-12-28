import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { takeoff } from '../generators/model/transport-bay.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { clipRecord } from '../tools/forms.mjs'
import { join, compose, rotate } from '../spec/v2/evaluate.mjs'
import cargo from '../spec/inventory/uea0104-transport.json' with { type:'json' }
import supplement from '../spec/v2/actions/uea0104.json' with { type:'json' }
import tank from '../spec/inventory/riotgun.json' with { type:'json' }
import { decoded } from './model-pose.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const f = Math.fround

function select(edition) {
  const result = new Map()
  for (const entry of designs(reference,edition)) {
    const { path,design,lod,count,frames,duration,motion } = entry
    if (path === supplement.clip) {
      const clip = clipRecord(path,frames,duration,motion)
      const bytes = writeSCA(frames,duration,motion)
      assert.ok(encodeClip(clip).equals(bytes))
      result.set('takeoff',{...entry,tracks:decoded(clip)})
    }
    if (!design || !['uea0104','uel0203'].includes(design.id)) continue
    const parts = []
    const geometry = surface(design,lod,count,p => parts.push(p))
    const bytes = writeSCM(design,geometry,count)
    const joints = design.bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
    const mesh = {path,scale:design.dims,detail:lod,parts,joints}
    result.set(design.id+'-'+lod,{...entry,mesh,bytes,geometry})
  }
  return result
}
const old = select('sim-75')
const current = select('sim-76')
const take = current.get('takeoff')
const carrier = current.get('uea0104-0')
const { bones } = carrier.design
const pose = slot => [...bones[slot].local,...bones[slot].rotation]

for (const [key,entry] of current) {
  if (key === 'takeoff') continue
  const { design,mesh,bytes,geometry,lod,count } = entry
  test(key+' keeps all unaffected detail levels and verifies the detailed joints', () => {
    if (lod) return assert.ok(bytes.equals(old.get(key).bytes))
    assert.ok(!bytes.equals(old.get(key).bytes))
    assert.ok(encodeMesh(mesh).equals(bytes))
    const controls = design.id === 'uea0104' ? supplement.controls :
      tank.uel0203.map(([slot,parent,name,p,q]) => ({slot,parent,name,rest:[...p,...q]}))
    for (const {slot,parent,name,rest} of controls) {
      const b = design.bones[slot]
      assert.equal(b.name,name)
      assert.equal(b.parent,parent)
      const start = bytes.readUInt32LE(8)+108*slot+64
      assert.deepEqual(Array.from({length:7},(_,i)=>bytes.readFloatLE(start+i*4)),rest)
      const broken = design.bones.with(slot,{...b,name:'Wrong'+slot})
      assert.throws(() => writeSCM({...design,bones:broken},geometry,count))
      const joints = mesh.joints.with(slot,mesh.joints[slot].with(0,'Wrong'+slot))
      assert.throws(() => encodeMesh({...mesh,joints}))
    }
  })
}

test('the four upper and two lower tubes terminate at their own outlets', () => {
  const { mesh,geometry } = carrier
  const weights = new Set(geometry.vertices.filter((_,i) => i%17 === 16))
  for (const slot of [66,67,70,71,72,75]) {
    const {parent,rest} = bones[slot]
    const end = rest.map((v,i) => v/mesh.scale[i])
    assert.ok(weights.has(parent) && !weights.has(slot))
    assert.ok(mesh.parts.some(p => p[0] === 'round' && p[5] === parent && p[2].every((v,i) => v === end[i])))
  }
  assert.equal(bones[10].rotation[2],-1)
  const gun = current.get('uel0203-0')
  assert.deepEqual(new Set(gun.geometry.vertices.filter((_,i)=>i%17 === 16)),new Set([0,1,2]))
})

test('the carrier adds 22 active controls and leaves the lower guns passive', () => {
  assert.equal(take.frames,37)
  assert.equal(take.duration,supplement.duration)
  assert.equal(take.tracks.size,cargo.frames.length+22)
  assert.equal(take.tracks.get(bones[0].name)[0][1],10.030536651611328)
  for (const [slot,,name] of cargo.frames) {
    assert.deepEqual(carrier.mesh.joints[slot],old.get('uea0104-0').mesh.joints[slot])
    assert.deepEqual(take.tracks.get(name),old.get('takeoff').tracks.get(name))
  }
  for (const {slot,name,rest,channels} of supplement.controls) {
    assert.deepEqual(pose(slot),rest)
    if (channels === null) assert.ok(!take.tracks.has(name))
    else for (const key of take.tracks.get(name)) assert.deepEqual(key,channels)
  }
  const broken = bones.with(35,{...bones[35],parent:8})
  assert.throws(() => takeoff({...carrier.design,bones:broken},37,take.duration),/binding/)
})

const decode = words => words.split(' ').map(s => Buffer.from(s,'hex').readFloatBE())
const samples = readFileSync(new URL('../spec/v2/data/mobile-launches.tsv',import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/).slice(1)

function localPose(bone,tracks,scale) {
  const scaled = a => a.map((v,i) => i<3 ? f(v*scale) : v)
  const rest = [...bone.local,...bone.rotation]
  const sample = tracks?.get(bone.name)?.[0]
  if (!sample) return scaled(rest)
  const [x,y,z,w,a,b,c] = rest
  const q = [w,-a,-b,-c]
  const inverse = [...rotate([-x,-y,-z],q),...q]
  return join(scaled(join(sample,inverse)),scaled(rest))
}

function positions(id,body,angles,slide) {
  const flying = id === 'uea0104'
  const pivots = flying ? [[30,42],[10,36],[27,39],[5,31]] : [[1,2]]
  const scale = f(flying ? .059 : .09)
  const result = []
  for (const bone of current.get(id+'-0').design.bones) {
    let value = localPose(bone,flying ? take.tracks : null,scale)
    for (const [j,[yaw,pitch]] of pivots.entries()) {
      if (bone.i !== yaw && bone.i !== pitch) continue
      const h = f((bone.i === yaw ? angles[2*j] : -angles[2*j+1])/2)
      const s = f(Math.sin(h)), c = f(Math.cos(h))
      const delta = bone.i === yaw ? [c,0,s,0] : [c,s,0,0]
      value = [...value.slice(0,3),...compose(delta,value.slice(3))]
      if (slide && bone.i === pitch) value = join([0,0,f(slide),1,0,0,0],value)
    }
    result.push(join(value,result[bone.parent] ?? body))
  }
  return result
}

test('all 173 sampled positions and signed directions agree through both firing windows', () => {
  const shots = []
  let points = 0
  for (const line of samples) {
    const [id,tick,body,angles,slide,indices,values,launches] = line.split('\t')
    const world = positions(id,decode(body),decode(angles),+slide)
    const expected = decode(values)
    for (const [i,slot] of indices.split(' ').map(Number).entries()) {
      const pose = world[slot]
      const observed = [...pose.slice(0,3),...rotate([0,0,1],pose.slice(3))]
      assert.deepEqual(observed,expected.slice(6*i,6*i+6),id+' at '+tick+' slot '+slot)
      points++
    }
    if (launches === '-') continue
    const words = launches.split(' ')
    for (let i=0; i<words.length; i+=7) {
      const slot = +words[i]
      const initial = decode(words.slice(i+1,i+7).join(' '))
      const origin = initial.slice(0,3).map((v,j) => f(v-initial[j+3]))
      assert.deepEqual(origin,world[slot].slice(0,3))
      shots.push([+tick,slot])
    }
  }
  assert.equal(points,173)
  const pairs = [7702,7705,7708,7711,7714,7717].flatMap(tick => [[tick,8],[tick,9]])
  assert.deepEqual(shots,[...pairs,[8362,75]])
})
