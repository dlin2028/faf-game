import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { checkFrames } from '../generators/model/frames.mjs'
import { lineAction } from '../generators/model/line-walk.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { between, decoded, playback, skinFloor } from './model-pose.mjs'

const ref = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const prefix = '/units/ual0303/ual0303_'
const scale = .7
const paths = [[2,7,11],[3,8,12],[4,9,13],[5,10,14]]
const collect = name => new Map(Array.from(designs(ref,name))
  .filter(f => f.path.startsWith(prefix)).map(f => [f.path.slice(prefix.length),f]))

function clip({ motion,frames,duration }) {
  const tracks = motion.map(t => [t.name,Array.from({ length:frames },(_,i) => t.sample(i/(frames-1)))])
  return { frames,duration,tracks }
}

const before = collect('sim-61')
const after = collect('sim-62')
const { design,lod,count } = after.get('lod0.scm')
const joints = design.bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
const parts = []
const geometry = surface(design,lod,count,p => parts.push(p))
const mesh = { path:design.path,scale:design.dims,detail:lod,joints,parts }
const bind = joints.map((_,i) => playback(joints,new Map(),i,scale,0))
const walk = decoded(clip(after.get('awalk.sca')))
const point = (slot,i) => playback(joints,walk,slot,scale,i)

test('the two axles carry four complete chains with the same gun and transport socket', () => {
  assert.equal(count,18)
  assert.ok(writeSCM(design,geometry,count).equals(encodeMesh(mesh)))
  for (const [a,b,c] of paths)
    assert.deepEqual([joints[a][1],joints[b][1],joints[c][1]],[0,a,b])
  for (const i of [0,1,6,15,16,17]) {
    const b = before.get('lod0.scm').design.bones[i]
    assert.deepEqual(joints[i],[b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
  }
  for (const suffix of ['adeath01.sca','adeath02.sca'])
    assert.deepEqual(clip(after.get(suffix)),clip(before.get(suffix)))
})

test('a mix of two-leg and four-leg links is rejected by both encoders', () => {
  for (const [slot,parent] of [[4,2],[8,5],[14,9]]) {
    const shifted = { ...design,bones:structuredClone(design.bones) }
    const record = structuredClone(mesh)
    shifted.bones[slot].parent = record.joints[slot][1] = parent
    assert.throws(() => checkFrames(shifted,count),/mount|attachment/)
    const error = slot === 4 ? /Inconsistent joint position/ : /Invalid linked parent/
    assert.throws(() => encodeMesh(record),error)
  }
  assert.throws(() => lineAction(design,120,4,false),/action/)
  assert.throws(() => lineAction(design,121,3.9,false),/action/)
})

test('the front suspension loads on recovery and the barrel counteracts the pitch', () => {
  assert.equal(walk.size,14)
  for (const track of walk.values()) assert.deepEqual(track[0],track.at(-1))
  const cycle = Array.from({ length:120 },(_,i) => i)
  const crests = xs => xs.filter((x,i) => x>xs.at(i-1) && x>=xs[(i+1)%xs.length]).length
  const extent = xs => Math.max(...xs)-Math.min(...xs)
  const pitch = p => 360*Math.atan2(p[4],p[3])/Math.PI
  const lean = cycle.map(i => pitch(point(0,i)))
  const muzzle = cycle.map(i => point(17,i))
  assert.equal(crests(lean),2)
  assert.equal(crests(muzzle.map(pitch)),2)
  assert.equal(crests(muzzle.map(p => p[1])),4)
  assert.ok(lean[15] > 2.3 && lean[45] < -1)
  assert.ok(pitch(walk.get('Turret_Barrel')[15]) < 0)
  assert.ok(pitch(walk.get('Turret_Barrel')[45]) > 1.2)
  assert.ok(extent(muzzle.map(pitch)) > 1.95 && extent(muzzle.map(pitch)) < 2.1)
  for (const axis of [1,2]) assert.ok(extent(muzzle.map(p => p[axis])) < .016)
})

test('four lifts alternate between axles while the feet oppose travel during stance', () => {
  for (const [j,[,,foot]] of paths.entries()) {
    const center = [0,90,60,30][j]
    for (let i=0;i<120;i++) {
      const t = (center+i)%120
      const p = point(foot,t)
      const height = .095+.115*Math.max(0,Math.cos(i*Math.PI/60))**2
      assert.ok(Math.abs(p[1]-height) < .000001)
      if (i>=30 && i<90)
        assert.ok(Math.abs(p[2]-point(foot,t+1)[2]-1.18/120) < .000001)
    }
  }
})

test('the folded supports preserve the docked parent for every sample', () => {
  const old = decoded(clip(before.get('afold01.sca')))
  const next = decoded(clip(after.get('afold01.sca')))
  assert.equal(next.size,13)
  assert.deepEqual(next.get('UAL0303'),old.get('UAL0303'))
  for (let t=0;t<76;t++)
    assert.deepEqual(playback(joints,next,16,scale,t),playback(joints,old,16,scale,t))
})

const skin = new Map()
for (let i=0;i<geometry.vertices.length;i+=17) {
  const vertex = geometry.vertices.slice(i,i+17).map(Math.fround)
  const index = vertex[16]
  if (!skin.has(index)) skin.set(index,[])
  skin.get(index).push(...vertex)
}

for (const name of ['awalk.sca','afold01.sca']) {
  test(name+' clears level ground at keys and quarter frames', () => {
    const file = after.get(name)
    assert.ok(writeSCA(file.frames,file.duration,file.motion).equals(encodeClip(clip(file))))
    const poses = decoded(clip(file))
    for (let k=0;k<=4*(file.frames-1);k++) {
      const tracks = k%4 ? between(poses,k/4) : poses
      const at = slot => playback(joints,tracks,slot,scale,k%4 ? 0 : k/4)
      for (const [slot,vertices] of skin)
        assert.ok(skinFloor(vertices,slot,bind[slot],at(slot),scale) > 0)
      if (name === 'awalk.sca') assert.ok(paths.filter(([,,foot]) => at(foot)[1] < .1).length >= 2)
    }
  })
}
