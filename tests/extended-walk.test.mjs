import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { controlPoints } from '../generators/model/cybran-walk.mjs'
import { walkControls } from '../generators/model/walk-controls.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { assetText, clipRecord } from '../tools/forms.mjs'
import { encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { decoded, playback, skinFloor } from './model-pose.mjs'

const edition = 'sim-76'
const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const read = id => JSON.parse(readFileSync(new URL('../spec/v2/actions/'+id+'.json',import.meta.url)))
const routes = ['drl0204','ual0303','url0303','xal0305','xel0305','xrl0403','xsl0202',
  'xsl0401','xsl0304-awalk01','xsl0304-attack01'].map(read)
const targets = ['xrl0403','xsl0401']
const unequal = {
  ual0303:[0,6], xel0305:[4,7,13], xsl0202:[1,2,5,6,13,14],
  xsl0401:[1,5,6,12,17,26], xsl0304:[1,4,9,13],
}
const files = new Set(routes.flatMap(r => [r.model,r.clip]))
const entries = new Map()
for (const entry of designs(reference,edition))
  if (files.has(entry.path)) entries.set(entry.path,entry)

for (const action of routes) {
  const {unit,model,clip,scale} = action
  const input = targets.includes(unit) ? [action,read(unit+'-targets')] : [action]
  const controls = input.flatMap(r => r.controls)
  const shape = entries.get(model)
  const design = unit === 'xrl0403'
    ? {id:unit,path:model,edition,bones:controlPoints({path:model,bones:[]})} : shape.design
  const {bones} = design
  const {frames,duration,motion} = entries.get(clip)
  const text = assetText(clipRecord(clip,frames,duration,motion))
  const form = JSON.parse(text)
  const samples = decoded(form)

  test(clip+' preserves signed channels and both endpoints through both writers', () => {
    assert.ok(writeSCA(frames,duration,motion).equals(encodeClip(form)))
    assert.equal(samples.size,motion.length)
    for (const r of input) {
      assert.equal(r.unit,unit)
      assert.equal(r.clip,clip)
      assert.equal(r.frames,frames)
      assert.equal(r.duration,duration)
      assert.equal(r.scale,scale)
    }
    const changed = []
    const seen = new Set([-1])
    for (const {slot,name,parent,rest,channels} of controls) {
      assert.ok(seen.has(parent) && !seen.has(slot))
      seen.add(slot)
      const b = bones[slot]
      assert.equal(b.name,name)
      assert.equal(b.parent,parent)
      assert.deepEqual([...b.local,...b.rotation].map(Math.fround),rest.map(Math.fround))
      assert.equal(samples.has(name),channels !== null,name)
      if (!channels) continue
      const track = samples.get(name)
      for (let i=0;i<frames;i++) {
        const expected = channels.map(c => Math.fround(Array.isArray(c) ? c[i] : c))
        assert.deepEqual(track[i],expected,name+' '+i)
      }
      if (track[0].some((v,j) => !Object.is(v,track.at(-1)[j]))) changed.push(slot)
    }
    assert.deepEqual(changed.sort((a,b) => a-b),unequal[unit] ?? [])
    if (unit === 'xrl0403') {
      assert.equal(shape,undefined)
      for (const slot of [13,42]) assert.ok(!samples.has(bones[slot].name))
    }
  })

  test(clip+' rejects a changed rest pose, missing outlet or wrong clock', () => {
    const check = changed => walkControls({...design,bones:changed},clip,frames,duration,scale)
    const i = action.slot
    assert.throws(() => check(bones.with(i,{...bones[i],parent:-1})),/attachment/)
    const rotation = bones[0].rotation.slice()
    rotation[1] = rotation[1] === 0 ? -rotation[1] : rotation[1]+.1
    assert.throws(() => check(bones.with(0,{...bones[0],rotation})),/attachment/)
    assert.throws(() => walkControls(design,clip,frames+1,duration,scale),/parameters/)
    assert.throws(() => check(bones)(.12345),/integral writer phase/)
  })

  if (targets.includes(unit)) test(clip+' retains one contact per foot below the measured hips', () => {
    const large = unit === 'xsl0401'
    const joints = bones.map(b => [b.name,b.parent,null,null,b.local,b.rotation])
    const at = (slot,index) => playback(joints,samples,slot,scale,index)
    const feet = large ? [27,28] : [3,6,9,12]
    const heights = feet.map(slot => Array.from({length:frames},(_,i) => at(slot,i)[1]))
    for (const path of heights) {
      assert.equal(path.filter((y,i) => y < .1 && path[i-1] >= .1).length,1)
      assert.equal(path.filter((y,i) => y >= .1 && path[i-1] < .1).length,1)
    }
    if (!large) {
      for (let i=0;i<frames;i++) assert.ok(heights.filter(path => path[i] < .1).length >= 2)
      return
    }
    const {vertices} = surface(design,shape.lod,shape.count)
    for (const slot of [13,14,19,20,27,28]) {
      const rest = at(slot,-1)
      for (let i=0;i<frames;i++)
        assert.ok(skinFloor(vertices,slot,rest,at(slot,i),scale) > 0,slot+' '+i)
    }
  })
}
