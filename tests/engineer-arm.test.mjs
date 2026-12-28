import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { engineerAction } from '../generators/model/engineer-arm.mjs'
import { checkFrames } from '../generators/model/frames.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { between, decoded, playback } from './model-pose.mjs'
import engineer from '../spec/inventory/uel0208-engineer.json' with { type:'json' }

const source = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const prefix = '/units/uel0208/uel0208_'
function files(edition) {
  const result = new Map()
  for (const entry of designs(source,edition)) {
    if (entry.path.startsWith(prefix)) result.set(entry.path.slice(prefix.length),entry)
  }
  return result
}

const previous = files('sim-58'), current = files('sim-59')
const { design,count,lod } = current.get('lod0.scm')
const { bones } = design
const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
const { scale } = engineer
const distance = (a,b) => Math.hypot(...a.slice(0,3).map((x,k) => x-b[k]))
const pose = (tracks,i,frame=0) => playback(joints,tracks,i,scale,frame)
function action(name) {
  const path = name+'.sca'
  const entry = current.get(path)
  const { frames,duration,motion } = entry
  const covers = previous.get(path).motion
  const tracks = motion.map(({ name,sample }) => [name,
    Array.from({ length:frames },(_,i) => sample(i/(frames-1)))])
  const clip = { path:entry.path,frames,duration,tracks }
  return { ...entry,covers,clip,live:decoded(clip) }
}
const build = action('aopen'), water = action('awheels')

test('the engineer socket follows the root and the beam outlets follow both pivots', () => {
  assert.equal(count,15)
  assert.equal(count,engineer.slots)
  for (const [i,parent,name,point,rotation] of engineer.frames) {
    const b = bones[i]
    assert.deepEqual([b.parent,b.name],[parent,name])
    assert.deepEqual(b.local,point.map(x => Math.fround(x/.08)))
    assert.deepEqual(b.rotation,rotation.map(Math.fround))
  }
  assert.equal(bones[13].rotation[2],Math.fround(-2.26e-41))
  assert.ok(bones[13].rotation[2] < 0)
  assert.equal(bones[9].parent,0)
  for (const outlet of [13,14])
    assert.deepEqual([outlet,6,5,4,2,0].map(i => bones[i].parent),[6,5,4,2,0,-1])
  checkFrames(design,count)
  const parts = []
  const geometry = surface(design,lod,count,p => parts.push(p))
  const mesh = { path:design.path,scale:design.dims,detail:lod,joints,parts }
  assert.deepEqual(encodeMesh(mesh),writeSCM(design,geometry,count))
  const bad = structuredClone(joints)
  bad[9][0] = 'Attachpoint'
  assert.throws(() => encodeMesh({ ...mesh,joints:bad }),/selector/)
  bad[9] = joints[9]
  bad[13][1] = 5
  assert.throws(() => encodeMesh({ ...mesh,joints:bad }),/parent/)
})

test('the water and build actions preserve the independent covers and lower detail hull', () => {
  const encode = ({ design,lod,count }) => writeSCM(design,surface(design,lod,count),count)
  assert.deepEqual(encode(current.get('lod1.scm')),encode(previous.get('lod1.scm')))
  for (const [a,n] of [[build,61],[water,51]]) {
    const { frames,duration,path,covers,motion,clip,live } = a
    assert.equal(frames,n)
    assert.equal(duration,Math.fround((n-1)/30))
    assert.deepEqual(encodeClip(clip),writeSCA(frames,duration,motion))
    assert.deepEqual([...live.keys()],['UEL0208','Lug1','Lug3','Turret','Pivot','Turret_Barrel','Muzzle_Pivot'])
    for (const b of covers) {
      for (const [i,row] of live.get(b.name).entries()) assert.deepEqual(row,b.sample(i/(n-1)).map(Math.fround))
    }
    assert.throws(() => engineerAction(design,path,n-1,duration,covers),/action/)
    assert.throws(() => engineerAction(design,path,n,duration+.01,covers),/action/)
    assert.throws(() => engineerAction(design,path,n,duration,covers.toReversed()),/covers/)
  }
})

test('the build arm opens without displacing a passenger', () => {
  const { live,frames } = build
  const raised = pose(live,9)
  const rest = pose(new Map(),9)
  assert.ok(Math.abs(raised[1]-rest[1]-.0025961593) < 1e-7)
  for (let i=frames-1;i>=0;i--) {
    assert.equal(live.get('UEL0208')[i][1],0)
    assert.deepEqual(pose(live,9,i),raised)
  }
  for (const [slot,target] of [[4,.286788],[5,.321394],[6,.396677]]) {
    const keys = live.get(bones[slot].name)
    const x = keys.map(s => s[4])
    assert.ok(Math.abs((Math.max(...x)-Math.min(...x))/2-target) < 1e-6)
    assert.deepEqual(keys.at(-1).slice(3),bones[slot].rotation)
  }
  for (const i of [13,14]) {
    const start = pose(live,i), end = pose(live,i,frames-1)
    assert.ok(end[1]-start[1] > .42)
    assert.ok(end[2]-start[2] > .45)
  }
})

test('the water action moves the socket and both beam outlets together', () => {
  const { live,frames } = water
  const root = live.get('UEL0208').map(row => row[1])
  assert.equal(root[0],0)
  assert.equal(root.at(-1),-1.5)
  for (const i of [9,13,14]) {
    let y = Infinity
    const start = pose(live,i)
    for (let k=0;k<frames;k++) {
      const p = pose(live,i,k)
      assert.ok(p[1] < y)
      assert.ok(Math.abs(p[1]-start[1]-scale*root[k]) < 2e-7)
      y = p[1]
    }
  }
  const pivotZ = bones[4].local[2]
  assert.equal(live.get('Pivot')[0][2],Math.fround(pivotZ+.00000035762786865234375))
  assert.equal(build.live.get('Pivot')[0][2],Math.fround(pivotZ+.00017571449279785156))
})

test('both beam outlets maintain their spacing through key and interpolated poses', () => {
  const span = distance(bones[13].local,bones[14].local)*scale
  for (const { live,frames } of [build,water]) {
    for (let t=0;t<=frames-1;t+=.5) {
      const map = Number.isInteger(t) ? live : between(live,t)
      const frame = map === live ? t : 0
      const left = pose(map,13,frame), right = pose(map,14,frame)
      assert.ok(left[0] < 0 && right[0] > 0)
      assert.ok(Math.abs(distance(left,right)-span) < 2e-7)
    }
  }
})
