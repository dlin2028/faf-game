import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { attachments, checkFrames } from '../generators/model/frames.mjs'
import { striderWalk } from '../generators/model/strider.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { catalog } from '../spec/reproduction/desktop.mjs'
import { controls, world } from '../spec/reference/fixtures/T82/frame.mjs'
import { decoded, playback, skinFloor } from './model-pose.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const mesh = id => '/units/'+id+'/'+id+'_lod0.scm'
const walk = '/units/xsl0401/xsl0401_awalk.sca'
const ids = ['xrl0305','xsl0401']
const paths = [...ids.map(mesh),walk]
const selected = name => new Map(Array.from(designs(reference,name))
  .filter(r => paths.includes(r.path)).map(r => [r.path,r]))
const previous = selected('sim-48')
const current = selected('sim-49')
const {meshes,clips} = edition('sim-49')
const record = path => JSON.parse((meshes+clips).split('\n').find(s => s.startsWith('{"path":"'+path+'"')))
const clip = record(walk)
const curves = decoded(clip)
const strider = record(mesh('xsl0401'))
const pose = (i,t) => playback(strider.joints,curves,i,.042,t)

test('only two models and one walk change and both encoders agree on all three', () => {
  const old = new Map(catalog('sim-48').files.map(({path,sha256}) => [path,sha256]))
  const changed = []
  for (const {path,sha256} of catalog('sim-49').files) {
    if (old.get(path) !== sha256) changed.push(path)
    assert.ok(old.delete(path))
  }
  assert.equal(old.size,0)
  assert.deepEqual(changed.sort(),paths.map(p => 'content'+p).sort())
  assert.equal(current.size,3)
  for (const id of ids) {
    const path = mesh(id)
    const {design,count,lod} = current.get(path)
    assert.equal(count,previous.get(path).count)
    assert.deepEqual(writeSCM(design,surface(design,lod,count),count),encodeMesh(record(path)))
  }
  const {frames,duration,motion} = current.get(walk)
  assert.equal(frames,121)
  assert.equal(duration,4)
  assert.deepEqual(writeSCA(frames,duration,motion),encodeClip(clip))
})

test('all twenty firing and target selectors bind to the screened slots', () => {
  const path = new URL('../spec/inventory/attachment-reference.tsv',import.meta.url)
  const rows = readFileSync(path,'utf8').trimEnd().split(/\r?\n/).slice(1)
  let seen = 0,restored = 0
  for (const row of rows) {
    const [model,name,,index] = row.split('\t')
    if (!current.has(model)) continue
    ++seen
    const {bones} = current.get(model).design
    assert.equal(bones.findIndex(b => b.name === name),+index)
    if (!previous.get(model).design.bones.some(b => b.name === name)) ++restored
  }
  assert.equal(seen,20)
  assert.equal(restored,3)
  const {joints} = record(mesh('xrl0305'))
  for (const [end,side,n] of [[14,'Left','01'],[13,'Left','02'],[12,'Right','01'],[11,'Right','02']]) {
    const hip = end-8, knee = end-4
    const label = side+'_Leg'+n+'_B0'
    assert.deepEqual([hip,knee,end].map(i => joints[i].slice(0,2)),
      [[label+'1',1],[label+'2',hip],[label+'3',knee]])
  }
})

test('encoded mounts retain their rest positions and barrel caps follow the correct link', () => {
  for (const [id,scale,slot,bone,expected] of [
    ['xrl0305',.055,17,2,[.3587,1.6254,-.107]],
    ['xrl0305',.055,18,18,[.0039,1.5015,.4022]],
    ['xsl0401',.042,8,8,[.0373,6.7589,.8723]],
    ['xsl0401',.042,25,15,[1.7242,3.6314,2.7735]],
    ['xsl0401',.042,26,17,[-1.5516,3.6428,3.066]],
    ['xsl0401',.042,29,21,[2.1639,6.4022,.1757]],
    ['xsl0401',.042,30,24,[-2.1857,6.3821,.2062]],
  ]) {
    const model = record(mesh(id))
    const chain = controls(encodeMesh(model),slot)
    const rest = world(chain,[0,0,0,1,0,0,0],scale)
    assert.ok(expected.every((v,i) => Math.abs(v-rest[i]) < .00006),id+' '+slot)
    const tip = model.joints[slot][2]
    const matches = point => point.every((x,i) => Math.abs(x*model.scale[i]-tip[i]) < 1e-6)
    assert.ok(model.parts.some(([kind,,to,,,link]) => kind === 'round' && bone === link && matches(to)))
  }
  assert.deepEqual([22,23,26].map(i => strider.joints[i][1]),[17,17,17])
})

function verifyMotion(label,clip,curves,pose) {
  test(label+' closes without stretching a link or directly driving any muzzle or marker', () => {
    const slots = [1,3,4,9,10,11,12,13,14,15,16,17,18,19,20]
    assert.deepEqual([...curves.keys()],slots.map(i => strider.joints[i][0]))
    assert.equal(curves.size,clip.tracks.length)
    for (const slot of slots) {
      const [name,,,,local] = strider.joints[slot]
      const keys = curves.get(name)
      assert.deepEqual(keys[0],keys.at(-1))
      for (let i=0;i<keys.length;++i) {
        const key = keys[i]
        assert.ok(key.every(Number.isFinite))
        assert.ok(Math.abs(Math.hypot(...key.slice(3))-1) < 1e-6)
        if (slot !== 1) assert.deepEqual(key.slice(0,3),local.map(Math.fround))
        if (i) assert.ok(key.slice(3).reduce((sum,x,j) => sum+x*keys[i-1][j+3],0) > .995)
      }
    }
    for (const [slot,center] of [[25,[1.724,4.37,3.233]],[26,[-1.551,4.435,3.566]]]) {
      const samples = Array.from({length:120},(_,i) => pose(slot,i))
      for (const [i,v] of center.entries()) {
        const axis = samples.map(p => p[i])
        assert.ok(Math.abs(axis.reduce((a,b) => a+b,0)/120-v) < 1e-5)
        const half = (Math.max(...axis)-Math.min(...axis))/2
        assert.ok(Math.abs(half-[0,.249,.263][i]) < 1e-5)
      }
    }
  })

  test(label+' both markers cross the contact threshold once with level shoes and clear lower legs', () => {
    const {design,count,lod} = current.get(mesh('xsl0401'))
    const {vertices} = surface(design,lod,count)
    for (const [foot,low,high] of [[27,-.0558862,1.16848],[28,-.0146085,1.07441]]) {
      const keys = Array.from({length:121},(_,i) => pose(foot,i))
      const ys = keys.map(p => p[1])
      assert.ok(Math.abs(Math.min(...ys)-low) < 1e-5)
      assert.ok(Math.abs(Math.max(...ys)-high) < 1e-5)
      assert.equal(ys.filter((y,i) => y < .1 && ys[i-1] >= .1).length,1)
      assert.equal(ys.filter((y,i) => y >= .1 && ys[i-1] < .1).length,1)
      const rest = pose(foot,-1)
      for (const p of keys) assert.ok(p.slice(3).every((v,i) => Math.abs(v-rest[i+3]) < 1e-6))
      for (const slot of [foot,foot-8,foot-14]) {
        const bind = pose(slot,-1)
        for (let t=-1;t<clip.frames;++t) {
          const floor = skinFloor(vertices,slot,bind,pose(slot,t),.042)
          assert.ok(Number.isFinite(floor) && floor > 0,'joint '+slot+' key '+t)
        }
      }
    }
  })
}

verifyMotion('sim-49 gait',clip,curves,pose)
const balanced = JSON.parse(edition('sim-65').clips.split('\n').find(s => s.startsWith('{"path":"'+walk+'"')))
const swing = decoded(balanced)
const movingPose = (i,t) => playback(strider.joints,swing,i,.042,t)
verifyMotion('sim-65 gait',balanced,swing,movingPose)

test('balancing the arms preserves the earlier walk, rest frames and clock', () => {
  const earlier = selected('sim-64').get(walk)
  assert.deepEqual(writeSCA(earlier.frames,earlier.duration,earlier.motion),encodeClip(clip))
  const {frames,duration,motion} = selected('sim-65').get(walk)
  assert.deepEqual([frames,duration],[121,4])
  assert.deepEqual(writeSCA(frames,duration,motion),encodeClip(balanced))
  const prior = new Map(catalog('sim-64').files.map(r => [r.path,r.sha256]))
  const changed = []
  for (const {path,sha256} of catalog('sim-65').files) {
    if (prior.get(path) !== sha256) changed.push(path)
    assert.ok(prior.delete(path))
  }
  assert.equal(prior.size,0)
  assert.deepEqual(changed,['content'+walk])
})

test('both arms rise opposite the higher foot and keep each elbow close to its shoulder', () => {
  const frames = Array.from({length:120},(_,t) => t)
  const elevation = i => frames.map(t => movingPose(i,t)[1])
  const [right,left] = [27,28].map(elevation)
  const highest = right.map((y,i) => Math.max(y,left[i]))
  const mean = a => a.reduce((s,y) => s+y,0)/a.length
  const centered = a => a.map(y => y-mean(a))
  for (const slot of [25,26]) {
    const hand = centered(elevation(slot)), shoe = centered(highest)
    const cross = hand.reduce((s,y,i) => s+y*shoe[i],0)
    assert.ok(cross < -.8*Math.hypot(...hand)*Math.hypot(...shoe))
  }
  for (const [index,x,reach] of [[15,1.4573,.09437],[17,-1.4732,.076801]]) {
    const axis = frames.map(t => movingPose(index,t)[0])
    assert.ok(Math.abs(mean(axis)-x) < .002)
    assert.ok(Math.abs((Math.max(...axis)-Math.min(...axis))/2-reach) < .005)
  }
})

test('reject stale clocks, occupied slots and disconnected firing branches', () => {
  const {design} = current.get(mesh('xsl0401'))
  assert.throws(() => striderWalk(design,120,4),/Unexpected strider/)
  assert.throws(() => striderWalk(design,121,4.1),/Unexpected strider/)
  for (const [id,index] of [['xrl0305',1],['xrl0305',17],['xsl0401',21],['xsl0401',24]]) {
    const raw = previous.get(mesh(id)).design
    const conflict = raw.bones.with(index,{...raw.bones[index],name:'Occupied'})
    assert.throws(() => attachments({...raw,bones:conflict},'sim-49'),/Invalid mount/)
    const {design:linked,count} = current.get(mesh(id))
    const bones = linked.bones.with(index,{...linked.bones[index],parent:-1})
    assert.throws(() => checkFrames({...linked,bones},count),/Invalid mount/)
    const data = record(mesh(id))
    data.joints[index][1] = -1
    assert.throws(() => encodeMesh(data),/Invalid linked parent/)
    data.joints[index][0] = 'Occupied'
    assert.throws(() => encodeMesh(data),/Invalid linked selector/)
  }
})
