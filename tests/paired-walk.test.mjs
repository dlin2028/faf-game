import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { checkFrames } from '../generators/model/frames.mjs'
import { add, inverse, rotate, sub } from '../generators/model/joints.mjs'
import { lightAction } from '../generators/model/light-walk.mjs'
import { surface } from '../generators/model/surface.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { between, decoded, playback, skinFloor } from './model-pose.mjs'

const source = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const prefix = '/units/url0107/url0107_'
const scale = .1475

function files(edition) {
  const result = new Map()
  for (const item of designs(source,edition))
    if (item.path.startsWith(prefix)) result.set(item.path.slice(prefix.length),item)
  return result
}

function action({ frames,duration,motion }) {
  const times = Array.from({ length:frames },(_,i) => i/(frames-1))
  return { frames,duration,tracks:motion.map(t => [t.name,times.map(u => t.sample(u))]) }
}

const old = files('sim-60'), current = files('sim-61')
const { design,lod,count } = current.get('lod0.scm')
const { bones } = design
const parts = []
const geometry = surface(design,lod,count,p => parts.push(p))
const vertices = geometry.vertices.map(Math.fround)
const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
const mesh = { path:design.path,scale:design.dims,detail:lod,joints,parts }
const bind = joints.map((_,i) => playback(joints,new Map(),i,scale,0))
const walk = decoded(action(current.get('a001.sca')))

test('the four supports share the root while the outlets, clamp and two falls stay fixed', () => {
  assert.equal(count,14)
  assert.deepEqual(bones.map(b => b.parent),[-1,0,0,0,0,0,1,2,3,4,5,0,10,10])
  for (const i of [0,5,10,11,12,13]) {
    const previous = old.get('lod0.scm').design.bones[i]
    for (const key of ['name','local','rotation','parent','rest','restRotation'])
      assert.deepEqual(bones[i][key],previous[key])
  }
  assert.ok(writeSCM(design,geometry,count).equals(encodeMesh(mesh)))
  for (const name of ['adeath01.sca','adeath02.sca'])
    assert.deepEqual(action(current.get(name)),action(old.get(name)))
  const encode = ({ design,lod,count }) => writeSCM(design,surface(design,lod,count),count)
  assert.ok(encode(current.get('lod1.scm')).equals(encode(old.get('lod1.scm'))))
})

test('both writers reject a rear support attached to a front leg', () => {
  const bad = { ...design,bones:structuredClone(bones) }
  const record = structuredClone(mesh)
  bad.bones[3].parent = record.joints[3][1] = 1
  assert.throws(() => checkFrames(bad,count),/attachment|mount/)
  assert.throws(() => encodeMesh(record),/linked parent/)
  const wrong = structuredClone(mesh)
  wrong.scale[2] *= 2
  assert.throws(() => encodeMesh(wrong),/walker scale/)
})

test('the diagonal drive turns away from the supporting rear leg and crosses center once', () => {
  const {path,frames,duration} = current.get('a001.sca')
  assert.deepEqual([frames,duration],[21,2])
  assert.throws(() => lightAction(design,path,20,2),/action/)
  assert.throws(() => lightAction(design,path,21,2.1),/action/)
  assert.deepEqual([...walk.keys()],[...bones.slice(0,10)].map(b => b.name))
  for (const keys of walk.values()) assert.deepEqual(keys[0],keys.at(-1))
  const upward = values => {
    const average = values.reduce((sum,v) => sum+v,0)/values.length
    return values.filter((n,i) => n > average && values.at(i-1) <= average).length
  }
  const yaw = walk.get('Torso').slice(0,-1).map(row => {
    const [x,,z] = rotate(row.slice(3),[0,0,1])
    return Math.atan2(x,z)*180/Math.PI
  })
  assert.equal(upward(yaw),1)
  assert.ok(yaw[0] < -5 && yaw[10] > 5)
  assert.equal(upward(walk.get('URL0107').slice(0,-1).map(row => row[1])),2)
  for (const name of ['URL0107','Torso'])
    assert.equal(upward(walk.get(name).slice(0,-1).map(row => rotate(row.slice(3),[0,0,1])[1])),1)
})

test('the 51-frame fold keeps the exact carrier transform and drives all eight leg joints', () => {
  const name = 'afold01.sca'
  const clip = action(current.get(name))
  const before = decoded(action(old.get(name)))
  const after = decoded(clip)
  assert.equal(clip.frames,51)
  assert.equal(after.size,9)
  assert.deepEqual(after.get('URL0107'),before.get('URL0107'))
  for (let i=0;i<clip.frames;i++)
    assert.deepEqual(playback(joints,after,11,scale,i),playback(joints,before,11,scale,i))
  for (const i of [1,2,3,4,6,7,8,9]) {
    const track = after.get('Lug'+i)
    assert.notDeepEqual(track[0],track.at(-1))
  }
})

for (const name of ['a001.sca','afold01.sca']) {
  test(name+' keeps the four independent legs clear of the floor between samples', () => {
    const item = current.get(name)
    const clip = action(item)
    assert.ok(writeSCA(item.frames,item.duration,item.motion).equals(encodeClip(clip)))
    const poses = decoded(clip)
    for (let n=0;n<=4*(clip.frames-1);n++) {
      const t = n/4
      const tracks = n%4 ? between(poses,t) : poses
      const at = i => playback(joints,tracks,i,scale,n%4 ? 0 : t)
      for (let i=0;i<count;i++) assert.ok(skinFloor(vertices,i,bind[i],at(i),scale) > 0)
      if (name !== 'a001.sca') continue
      let planted = 0
      for (const hip of [1,2,3,4]) {
        const k = hip+5, knee = at(k)
        const rest = [hip%2 ? .35 : -.35,.014,hip <= 2 ? .236 : -.236]
        const local = rotate(inverse(bind[k].slice(3)),sub(rest,bind[k].slice(0,3)))
        const foot = add(knee.slice(0,3),rotate(knee.slice(3),local))
        if (foot[1]<.021) planted++
        if (n%4 === 0) {
          const diagonal = hip === 1 || hip === 4 ? 1 : -1
          const lift = .09*Math.max(0,diagonal*Math.cos(t*Math.PI/10))**2
          assert.ok(Math.abs(foot[1]-.014-lift) < .000001)
        }
      }
      assert.ok(planted >= 2)
    }
  })
}
