import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { lightBay, prepareBay } from '../generators/model/transport-bay.mjs'
import { checkFrames } from '../generators/model/frames.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { decoded } from './model-pose.mjs'
import bays from '../spec/inventory/transport-bays.json' with { type:'json' }

const source = fileURLToPath(new URL('../spec/reference/',import.meta.url))
function aircraft(edition) {
  const result = new Map()
  for (const entry of designs(source,edition)) {
    const [, ,id,file] = entry.path.split('/')
    if (Object.hasOwn(bays,id)) result.set(file,entry)
  }
  return result
}

const previous = aircraft('sim-57'), current = aircraft('sim-58')
for (const [id,slots,small,medium,large] of [
  ['uaa0107',11,6,3,1],['xsa0107',16,8,4,1],['xsa0104',42,16,8,4],
]) {
  const { design,lod,count } = current.get(id+'_lod0.scm')
  const { bones } = design
  const { frames,scale } = bays[id]
  test(id+' offers exactly the named hooks in model order', () => {
    assert.equal(count,slots)
    assert.equal(frames.length,1+small+medium+large)
    const names = bones.map(b => b.name)
    assert.equal(new Set(names).size,count)
    assert.equal(names.filter(s => s.includes('Attachpoint')).length,small+medium+large)
    assert.equal(names.filter(s => s.includes('Attachpoint_Med')).length,medium)
    assert.equal(names.filter(s => s.includes('Attachpoint_Lrg')).length,large)
    for (const [i,parent,name,point,rotation] of frames) {
      const b = bones[i]
      assert.equal(parent,i ? 0 : -1)
      assert.deepEqual([b.parent,b.name],[parent,name])
      assert.deepEqual(b.local,point.map(x => Math.fround(x/scale)))
      assert.deepEqual(b.rotation,rotation.map(Math.fround))
    }
    if (id === 'uaa0107') {
      for (const i of [1,2,3]) assert.equal(bones[i].rotation[3],-0)
    } else assert.ok(names.includes('Exhaust'))
    if (id === 'xsa0104') {
      assert.equal(names[30],'Right_Attachpoint06')
      assert.deepEqual(bones.slice(37,41).map(b => b.parent),[5,5,6,6])
    }
    checkFrames(design,count)
  })
  test(id+' survives both mesh encoders and rejects displaced selectors', () => {
    const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
    const parts = []
    const geometry = surface(design,lod,count,p => parts.push(p))
    const mesh = { path:design.path,scale:design.dims,detail:lod,joints,parts }
    assert.ok(encodeMesh(mesh).equals(writeSCM(design,geometry,count)))
    const [slot,,name] = frames.at(-1)
    assert.throws(() => prepareBay(bones.slice(0,-1)),/size/)
    assert.throws(() => prepareBay(bones.with(slot,{ ...bones[slot],name:'Exhaust' })),/Occupied/)
    joints[slot][0] = name.toLowerCase()
    assert.throws(() => encodeMesh(mesh),/selector/)
    joints[slot][0] = name
    joints[slot][1] = 1
    assert.throws(() => encodeMesh(mesh),/parent/)
  })
}

test('the low detail hulls and the FAF carrier model stay outside this replacement', () => {
  assert.ok(!current.has('ura0107_lod0.scm'))
  const encode = ({ design,lod,count }) => writeSCM(design,surface(design,lod,count),count)
  for (const id of Object.keys(bays)) {
    const path = id+'_lod1.scm'
    assert.deepEqual(encode(current.get(path)),encode(previous.get(path)))
  }
})

for (const [action,steps] of [['aland',146],['atakeoff',141]]) {
  test('URA0107 '+action+' holds both ancestors and preserves the original design of the landing gear', () => {
    const file = 'ura0107_'+action+'.sca'
    const { path,frames,duration,motion } = current.get(file)
    const { scale,frames:controls,corrections } = bays.ura0107
    assert.equal(frames,steps)
    assert.equal(duration,Math.fround((steps-1)/30))
    assert.throws(() => lightBay(action,frames+1,duration),/action/)
    assert.throws(() => lightBay(action,frames,duration+.1),/action/)
    const tracks = motion.map(({ name,sample }) => [name,
      Array.from({ length:frames },(_,i) => sample(i/(frames-1)))])
    const clip = { path,frames,duration,tracks }
    assert.ok(encodeClip(clip).equals(writeSCA(frames,duration,motion)))
    const live = decoded(clip)
    assert.deepEqual([...live.keys()],['Front_Right_Leg03_B02','URA0107','Char01'])
    let changed = 0
    for (const [i,,name,point,rotation] of controls) {
      const rest = [...point.map(x => x/scale),...rotation].map(Math.fround)
      const active = rest.map((x,k) => Math.fround(x+corrections[i][k]))
      changed += active.filter((x,k) => x !== rest[k]).length
      for (const pose of live.get(name)) assert.deepEqual(pose,active)
    }
    assert.equal(changed,4)
    const [leg] = previous.get(file).motion
    for (const [i,pose] of live.get(leg.name).entries())
      assert.deepEqual(pose,leg.sample(i/(steps-1)).map(Math.fround))
  })
}
