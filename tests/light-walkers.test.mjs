import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { checkFrames } from '../generators/model/frames.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { lightAction } from '../generators/model/light-walk.mjs'
import { add, inverse, rotate, sub } from '../generators/model/joints.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { compile, fromTables, readReference } from '../spec/inventory/catalog.mjs'
import rigs from '../spec/inventory/light-walkers.json' with { type:'json' }
import { between, decoded, playback, skinFloor } from './model-pose.mjs'

const source = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const files = new Map()
for (const entry of designs(source,'sim-54'))
  if (rigs[entry.path.split('/')[2]]) files.set(entry.path,entry)

const fold = '/units/xrl0302/xrl0302_afold01.sca'

test('the pickup adds only the observed fold to the model and action inventory', () => {
  const before = compile(source,'sim-53')
  const after = compile(source,'sim-54')
  assert.deepEqual(after.files.filter(r => r.vpath !== fold),before.files)
  assert.deepEqual(after.retained,before.retained)
  const row = after.files.find(r => r.vpath === fold)
  assert.equal(row.version,5)
  assert.deepEqual(row.loads,['T166/foldride'])
  assert.equal(row.frame_count,61)
  assert.equal(Number(row.duration_seconds),2)
  const read = readReference(source)
  for (const table of ['access','animation-timing']) {
    const target = 'fixtures/T166/'+table+'.tsv'
    const altered = name => name === target ? read(name).replace('afold01','afold02') : read(name)
    assert.throws(() => fromTables(altered,'sim-54'),/unreviewed T166/)
  }
})

for (const [id,rig] of Object.entries(rigs)) {
  const scout = id === 'url0101'
  const prefix = '/units/'+id+'/'+id+'_'
  const {scale,slots,legs,feet} = rig
  const {design,lod,count} = files.get(prefix+'lod0.scm')
  const {bones} = design
  const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
  const parts = []
  const geometry = surface(design,lod,count,p => parts.push(p))
  const mesh = { path:design.path, scale:design.dims, detail:lod, joints, parts }
  const vertices = geometry.vertices.map(Math.fround)
  const skin = new Map()
  for (let i=0;i<vertices.length;i+=17) {
    const slot = vertices[i+16]
    if (!skin.has(slot)) skin.set(slot,[])
    skin.get(slot).push(...vertices.slice(i,i+17))
  }
  const bind = joints.map((_,i) => playback(joints,new Map(),i,scale,0))

  test(id+' keeps the reviewed controls while driving each of its own leg pairs', () => {
    assert.equal(slots,scout ? 16 : 11)
    assert.equal(count,slots)
    assert.equal(legs.length,scout ? 6 : 4)
    assert.deepEqual(design.dims,Array(3).fill(1/scale))
    assert.ok(encodeMesh(mesh).equals(writeSCM(design,geometry,count)))
    for (const [slot,parent,name,p,q] of rig.frames) {
      const bone = bones[slot]
      assert.deepEqual([bone.name,bone.parent],[name,parent])
      assert.deepEqual(bone.local,p.map(x => Math.fround(x/scale)))
      assert.deepEqual(bone.rotation,q.map(Math.fround))
    }
    for (const [hip,knee] of legs) {
      assert.equal(bones[hip].parent,scout ? 0 : 1)
      assert.equal(bones[knee].parent,hip)
      assert.ok(skin.has(hip) && skin.has(knee))
    }
    if (scout) {
      assert.ok(!bones.some(b => b.name === 'AttachPoint'))
      assert.deepEqual([bones[15].name,bones[15].parent,bones[7].parent],['Spinner',7,0])
      assert.ok(skin.has(15))
    } else {
      assert.deepEqual([bones[10].name,bones[10].parent],['AttachPoint',0])
      assert.ok(!bones.some(b => b.name === 'Attachpoint'))
      assert.ok(!skin.has(10))
    }
  })

  test(id+' rejects a broken control path in either writer', () => {
    const k = scout ? 15 : 10
    const copy = { ...design, bones:structuredClone(bones) }
    const form = structuredClone(mesh)
    copy.bones[k].parent = form.joints[k][1] = scout ? 0 : 1
    assert.throws(() => checkFrames(copy,slots),/attachment/)
    assert.throws(() => encodeMesh(form),/linked parent/)
    const renamed = structuredClone(mesh)
    renamed.joints[k][0] = scout ? 'spinner' : 'Attachpoint'
    assert.throws(() => encodeMesh(renamed),/selector/)
    const bad = { ...design, bones:structuredClone(bones) }
    bad.bones[k].name = renamed.joints[k][0]
    assert.throws(() => writeSCM(bad,geometry,count),/attachment|selector/)
  })

  if (!scout) test('the passenger socket cannot receive vertices through numeric truncation', () => {
    for (const [index,err] of [[10,/passenger socket/],[10.5,/palette/],[-1,/palette/],[11,/palette/]]) {
      const vertices = geometry.vertices.slice()
      vertices[16] = index
      assert.throws(() => writeSCM(design,{ ...geometry,vertices,skin:11 },count),err)
    }
    assert.throws(() => writeSCM(design,{ ...geometry,skin:10.5 },count),/mesh/)
  })

  for (const suffix of ['awalk',scout ? 'adeath' : 'afold01']) {
    const loop = suffix === 'awalk'
    const intervals = loop ? (scout ? 60 : 110) : (scout ? 15 : 60)
    const path = prefix+suffix+'.sca'
    const { frames,duration,motion } = files.get(path)
    const tracks = motion.map(({name,sample}) =>
      [name,Array.from({length:frames},(_,i) => sample(i/intervals))])
    const clip = { frames,duration,tracks }
    const poses = decoded(clip)

    test(id+' '+suffix+' preserves the binding order, clock and inactive controls', () => {
      assert.equal(frames,intervals+1)
      assert.equal(duration,Math.fround(intervals/30))
      assert.throws(() => lightAction(design,path,frames-1,duration),/action/)
      assert.throws(() => lightAction(design,path,frames,duration+.01),/action/)
      assert.throws(() => lightAction(design,path.replace(suffix,'other'),frames,duration),/action/)
      assert.ok(encodeClip(clip).equals(writeSCA(frames,duration,motion)))
      const bound = !scout && loop ? 10 : slots
      assert.deepEqual([...poses.keys()],bones.slice(0,bound).map(b => b.name))
      const fixed = scout ? [7,15] : loop ? [0] : [0,1,10]
      for (const i of fixed) {
        const {name,local,rotation} = bones[i]
        for (const sample of poses.get(name)) assert.deepEqual(sample,[...local,...rotation])
      }
      for (const [name,values] of poses) {
        if (loop) assert.deepEqual(values[0],values.at(-1))
        const bone = bones.find(b => b.name === name)
        if (bone.i !== rig.torso) {
          for (const sample of values) assert.deepEqual(sample.slice(0,3),bone.local)
        }
      }
      if (!scout) {
        for (let i=0;i<frames;i++)
          assert.deepEqual(playback(joints,poses,10,scale,i),bind[10])
      }
      if (!loop && scout) assert.ok(playback(joints,poses,0,scale,intervals)[1] < bind[0][1]-.05)
      if (loop) {
        const heights = poses.get(bones[rig.torso].name).slice(0,-1).map(v => v[1])
        const middle = (Math.min(...heights)+Math.max(...heights))/2
        assert.equal(heights.filter((y,i) => y > middle && heights.at(i-1) <= middle).length,2)
      }
    })

    test(id+' '+suffix+' keeps pads and skin clear of level ground between keys', () => {
      const support = legs.map(() => [])
      for (let frame=0;frame<=2*intervals;frame++) {
        const map = frame%2 ? between(poses,frame/2) : poses
        const at = slot => playback(joints,map,slot,scale,frame%2 ? 0 : frame/2)
        for (const [slot,points] of skin) {
          assert.ok(skinFloor(points,slot,bind[slot],at(slot),scale) > 0,'ground '+slot+' at '+frame/2)
        }
        let down = 0
        for (const [i,[,knee]] of legs.entries()) {
          const pose = at(knee)
          const arm = rotate(inverse(bind[knee].slice(3)),sub(feet[i],bind[knee].slice(0,3)))
          const pad = add(pose.slice(0,3),rotate(pose.slice(3),arm))
          support[i].push(pad)
          if (pad[1]<.014) down++
        }
        if (loop) assert.ok(down>=legs.length/2)
      }
      for (const points of support) {
        const samples = points.map(p => p[1])
        if (loop) {
          assert.equal(samples.filter((y,i) => i && y>=.014 && samples[i-1]<.014).length,2)
          const distance = (scout ? 4.8/10 : 3.8/20)/30
          let planted = 0
          for (let i=2;i<points.length;i+=2) {
            const a = points[i-2], b = points[i]
            if (Math.max(a[1],b[1]) > .012001) continue
            assert.ok(Math.abs(b[0]-a[0]) < .00001)
            assert.ok(Math.abs(b[2]-a[2]+distance) < .00001)
            planted++
          }
          assert.ok(planted >= 2*(Math.floor(intervals/4)-1))
        } else if (!scout) assert.ok(samples.at(-1) > samples[0]+.06)
      }
    })
  }
}
