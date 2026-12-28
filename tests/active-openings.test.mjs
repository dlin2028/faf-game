import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { walkControls } from '../generators/model/walk-controls.mjs'
import { assetText, clipRecord } from '../tools/forms.mjs'
import { encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { between, decoded, playback, skinFloor } from './model-pose.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const read = id => JSON.parse(readFileSync(new URL('../spec/v2/actions/'+id+'.json',import.meta.url)))
const actions = ['url0402-a001','url0402-a005','uab2301','uab2303','uab2304'].map(read)
const [walk,fall] = actions
const files = new Set(actions.flatMap(a => [a.model,a.clip]))
const selected = edition => new Map(Array.from(designs(reference,edition))
  .filter(e => files.has(e.path)).map(e => [e.path,e]))
const before = selected('sim-75')
const after = selected('sim-76')
const mesh = ({design,lod,count}) => writeSCM(design,surface(design,lod,count),count)
const form = ({path,frames,duration,motion}) => JSON.parse(assetText(clipRecord(path,frames,duration,motion)))

for (const action of actions) {
  const {model,clip,scale} = action
  const shape = after.get(model)
  const {design} = shape
  const {bones} = design
  const entry = after.get(clip)
  const {motion,frames,duration} = entry
  const record = form(entry)
  const samples = decoded(record)
  const earlier = decoded(form(before.get(clip)))

  test(clip+' preserves the model, active bindings and all signed samples in both writers', () => {
    assert.ok(mesh(shape).equals(mesh(before.get(model))))
    assert.ok(writeSCA(frames,duration,motion).equals(encodeClip(record)))
    assert.equal(frames,action.frames)
    assert.equal(duration,action.duration)
    assert.deepEqual([...samples.keys()],[...earlier.keys()])
    const controls = action === walk ? [...read('url0402').controls,...action.controls] : action.controls
    for (const {slot,parent,name,rest,channels} of controls) {
      const b = bones[slot]
      assert.equal(b.name,name)
      assert.equal(b.parent,parent)
      assert.deepEqual([...b.local,...b.rotation].map(Math.fround),rest.map(Math.fround))
      assert.equal(samples.has(name),channels !== null,name)
      if (channels === null) continue
      for (let i=0;i<frames;i++) {
        const expected = channels.map(c => Math.fround(Array.isArray(c) ? c[i] : c))
        assert.deepEqual(samples.get(name)[i],expected,name+' '+i)
      }
    }
    const changed = action === walk ? [2,3,11,12,36,37]
      : action === fall ? [0,...Array.from({length:6},(_,i) => [4+i,13+i,20+i]).flat()]
        : action.controls.map(c => c.slot)
    for (const [i,bone] of bones.entries())
      if (!changed.includes(i)) assert.deepEqual(samples.get(bone.name),earlier.get(bone.name))
  })

  test(clip+' rejects the wrong clock and a moved sibling or exit', () => {
    const slot = (action.independentAnchors?.length ? action.independentAnchors : action.outlets).at(-1)
    const edited = bones.with(slot,{...bones[slot],parent:-1})
    assert.throws(() => walkControls({...design,bones:edited},clip,frames,duration,scale),/attachment/)
    assert.throws(() => walkControls(design,clip,frames,duration+.01,scale),/parameters/)
  })

  if (action !== walk && action !== fall) continue
  test(clip+' keeps the lower supports clear without binding contact markers', () => {
    const joints = bones.map(b => [b.name,b.parent,null,null,b.local,b.rotation])
    const {vertices} = surface(design,shape.lod,shape.count)
    const lower = new Map()
    for (let i=0;i<vertices.length;i+=17) {
      const slot = vertices[i+16]
      if (slot < 13 || slot > 25 || slot === 19) continue
      if (!lower.has(slot)) lower.set(slot,[])
      lower.get(slot).push(...vertices.slice(i,i+17))
    }
    assert.equal(lower.size,12)
    const markers = [38,39,40,41,42,43]
    const counts = markers.map(() => 0)
    let prior = []
    for (let i=0;i<=(frames-1)*4;i++) {
      const data = i%4 ? between(samples,i/4) : samples
      const pose = slot => playback(joints,data,slot,scale,i%4 ? 0 : i/4)
      const heights = markers.map(slot => pose(slot)[1])
      for (const [j,h] of heights.entries()) if (h < .1 && prior[j] >= .1) counts[j]++
      assert.ok(heights.filter(y => y < .1).length >= (action === walk ? 3 : 6))
      for (const [slot,points] of lower) {
        const bind = playback(joints,samples,slot,scale,-1)
        assert.ok(skinFloor(points,slot,bind,pose(slot),scale) > 0,slot+' '+i)
      }
      prior = heights
    }
    for (const slot of markers) assert.ok(!samples.has(bones[slot].name))
    assert.ok(counts.every(n => n === (action === walk ? 1 : 0)))
  })
}
