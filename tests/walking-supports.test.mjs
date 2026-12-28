import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { controlFrames } from '../generators/model/frames.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { walkingSupports } from '../generators/model/stride.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { world } from '../spec/reference/fixtures/T82/frame.mjs'
import { clipRecord } from '../tools/forms.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const walks = [
  ['ual0401','awalk',.1,[0,2,5],5],
  ['uel0301','awalk01',.17,[0,3],19],
  ['url0001','awalk02',.16,[0,2,7],7],
  ['url0402','a001',.0725,[0,1],35],
].map(([id,action,scale,slots,point]) => ({
  id, scale, slots, point, path:'/units/'+id+'/'+id+'_'+action+'.sca',
}))

const paths = walks.map(w => w.path)
const selected = name => new Map(Array.from(designs(reference,name))
  .filter(r => paths.includes(r.path)).map(r => [r.path,r]))
const previous = selected('sim-45')
const current = selected('sim-46')

function position(joints,point,scale,motion,t) {
  const chain = []
  for (let i=point; i>=0;) {
    const joint = joints.get(i)
    const sample = motion.find(m => m.name === joint.name)?.sample(t)
    chain.unshift(sample ? { local:sample.slice(0,3), rotation:sample.slice(3) } : joint)
    i = joint.parent
  }
  return world(chain,[0,0,0,1,0,0,0],scale).slice(0,3)
}

test('only four walk clips change, keeping the clocks and every leg sample', () => {
  const before = edition('sim-45')
  const after = edition('sim-46')
  assert.equal(after.meshes,before.meshes)
  const clips = rows => new Map(rows.trimEnd().split('\n').map(line => {
    const clip = JSON.parse(line)
    return [clip.path,clip]
  }))
  const from = clips(before.clips)
  const to = clips(after.clips)
  assert.equal(to.size,269)
  assert.deepEqual([...to.keys()],[...from.keys()])
  for (const [path,record] of to) if (!paths.includes(path)) assert.deepEqual(record,from.get(path))
  for (const {id,path,slots} of walks) {
    const {frames,duration,motion} = current.get(path)
    const record = clipRecord(path,frames,duration,motion)
    const prior = from.get(path)
    assert.equal(record.frames,prior.frames)
    assert.equal(record.duration,prior.duration)
    assert.deepEqual(record,to.get(path))
    assert.deepEqual(writeSCA(frames,duration,motion),encodeClip(record))
    const legs = id === 'url0402' ? 18 : 6
    assert.deepEqual(record.tracks.slice(0,legs),prior.tracks.slice(0,legs))
    const joints = controlFrames(id,'sim-46')
    const upper = motion.slice(legs)
    assert.deepEqual(upper.map(t => t.name),slots.map(slot => joints.get(slot).name))
    for (const track of upper) assert.deepEqual(track.sample(0),track.sample(1))
  }
})

test('walking moves each gameplay point through its support chain', () => {
  const bounds = {
    ual0401:[[-.33,.27],[-.53,-.13],[.59,.68]],
    uel0301:[[.01,.08],[-.07,-.03],[.29,.44]],
    url0001:[[-.06,.06],[-.44,-.34],[.14,.15]],
    url0402:[[-.01,.05],[-.04,.02],[0,.10]],
  }
  for (const {id,path,scale,point} of walks) {
    const {frames,motion} = current.get(path)
    const joints = controlFrames(id,'sim-46')
    const rest = position(joints,point,scale,[],0)
    const samples = Array.from({length:frames},(_,i) =>
      position(joints,point,scale,motion,i/(frames-1)).map((v,k) => v-rest[k]))
    for (const [axis,[low,high]] of bounds[id].entries()) {
      const values = samples.map(s => s[axis])
      assert.ok(Math.abs(Math.min(...values)-low) < .01,id+' minimum '+axis)
      assert.ok(Math.abs(Math.max(...values)-high) < .01,id+' maximum '+axis)
    }
    const track = slot => motion.find(m => m.name === joints.get(slot).name)
    if (id === 'uel0301') {
      assert.equal(track(19),undefined)
      for (const t of [0,.25,.5,.75]) assert.deepEqual(track(0).sample(t).slice(3),joints.get(0).rotation)
    }
    if (id === 'url0001') {
      assert.equal(joints.get(7).parent,2)
      assert.deepEqual(track(7).sample(0),track(7).sample(.5))
      assert.deepEqual(track(7).sample(0).slice(3),joints.get(7).rotation)
    }
    if (id === 'url0402') assert.equal(track(35),undefined)
  }
})

test('walk replacement requires the declared timing, legs and unoccupied supports', () => {
  for (const {id,path} of walks) {
    const {frames,duration,motion} = previous.get(path)
    const replace = (f,d,tracks) => walkingSupports(path,f,d,tracks,'sim-46')
    assert.throws(() => replace(frames+1,duration,motion),/timing/)
    assert.throws(() => replace(frames,duration+.01,motion),/timing/)
    assert.throws(() => replace(frames,duration,motion.slice(1)),/leg tracks/)
    assert.throws(() => replace(frames,duration,[motion[1],...motion.slice(1)]),/leg tracks/)
    const root = controlFrames(id,'sim-46').get(0)
    assert.throws(() => replace(frames,duration,[root,...motion.slice(1)]),/joint/)
    assert.equal(walkingSupports(path+'.other',frames,duration,motion,'sim-46'),motion)
  }
})
