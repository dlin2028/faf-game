import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { surface } from '../generators/model/surface.mjs'
import { walkControls } from '../generators/model/walk-controls.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { clipRecord } from '../tools/forms.mjs'
import { between, decoded, playback, skinFloor } from './model-pose.mjs'
import movement from '../spec/inventory/commander-movement.json' with { type:'json' }
import uef from '../spec/v2/actions/uel0001-targets.json' with { type:'json' }
import cybran from '../spec/v2/actions/url0001-targets.json' with { type:'json' }

const source = fileURLToPath(new URL('../spec/reference/',import.meta.url))
function collect(edition) {
  const items = new Map()
  for (const row of designs(source,edition))
    if (/^\/units\/(uel|url)0001\//.test(row.path)) items.set(row.path,row)
  return items
}
const prior = collect('sim-74')
const current = collect('sim-75')
const model = ({design,lod,count}) => writeSCM(design,surface(design,lod,count),count)

for (const point of [uef,cybran]) {
  const {unit,clip,frames,controls} = point
  const scale = Math.fround(point.scale)
  const path = '/units/'+unit+'/'+unit+'_lod0.scm'
  const {design,lod,count} = current.get(path)
  const {bones} = design
  const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
  const {duration,motion} = current.get(clip)
  const record = clipRecord(clip,frames,duration,motion)
  const tracks = decoded(record)
  const earlier = decoded(clipRecord(clip,frames,duration,prior.get(clip).motion))

  test(unit+' preserves all attachment frames and the two independent sole changes', () => {
    const before = prior.get(path)
    assert.deepEqual(joints,before.design.bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation]))
    assert.ok(!model(current.get(path)).equals(model(before)))
    for (const [file,row] of current)
      if (file !== path && file.includes('/'+unit+'/') && file.endsWith('.scm'))
        assert.ok(model(row).equals(model(prior.get(file))))
  })

  test(unit+' keeps target order, the final phase and pre-existing firing controls', () => {
    assert.deepEqual(point.slot,unit === 'uel0001' ? [4,6,5,1,3,2] : [5,2,10,6,9,13,16])
    assert.ok(writeSCA(frames,duration,motion).equals(encodeClip(record)))
    assert.deepEqual([...tracks.keys()],[...earlier.keys()])
    for (const {slot,name,parent,channels} of controls) {
      assert.equal(bones[slot].name,name)
      assert.equal(bones[slot].parent,parent)
      if (!channels) {
        assert.ok(!tracks.has(name))
        continue
      }
      const keys = tracks.get(name)
      for (let i=0; i<frames; i++) {
        const values = channels.map(c => Math.fround(Array.isArray(c) ? c[i] : c))
        assert.deepEqual(keys[i],values,name+' '+i)
      }
    }
    const preserved = unit === 'uel0001' ? [0,1,6,11,16,26] : [0,2,7,10,15,22]
    for (const i of preserved) assert.deepEqual(tracks.get(bones[i].name),earlier.get(bones[i].name))
    if (unit === 'url0001') assert.notDeepEqual(tracks.get('Head')[0],tracks.get('Head').at(-1))
    const changed = bones.with(point.slot[0],{...bones[point.slot[0]],parent:-1})
    assert.throws(() => walkControls({...design,bones:changed},clip,frames,duration,scale),/attachment/)
    const wrong = point.slot.slice().reverse()
    const saved = point.slot
    try {
      point.slot = wrong
      assert.throws(() => walkControls(design,clip,frames,duration,scale),/parameters/)
    } finally {
      point.slot = saved
    }
  })

  test(unit+' clears the support surface and has one landing per foot', () => {
    const {vertices} = surface(design,lod,count)
    const feet = movement[unit].legs.map(path => {
      const ankle = path.at(-2), marker = path.at(-1)
      const bind = playback(joints,new Map(),ankle,scale,0)
      return {ankle,marker,bind,lowest:Infinity,landings:0}
    })
    for (let k=0; k<=32*(frames-1); k++) {
      const phase = k/32
      const live = k%32 ? between(tracks,phase) : tracks
      const index = k%32 ? 0 : phase
      for (const foot of feet) {
        const pose = playback(joints,live,foot.ankle,scale,index)
        const low = skinFloor(vertices,foot.ankle,foot.bind,pose,scale)
        foot.lowest = Math.min(foot.lowest,low)
        const y = playback(joints,live,foot.marker,scale,index)[1]
        if (foot.last > .1 && y <= .1) foot.landings++
        foot.last = y
      }
    }
    for (const foot of feet) {
      assert.ok(foot.lowest >= 0 && foot.lowest < .01,String(foot.lowest))
      assert.equal(foot.landings,1)
    }
  })
}
