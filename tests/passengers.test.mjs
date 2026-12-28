import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { checkFrames } from '../generators/model/frames.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { passengerFold } from '../generators/model/passenger-fold.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { compile, fromTables, readReference } from '../spec/inventory/catalog.mjs'
import passengers from '../spec/inventory/passengers.json' with { type:'json' }
import { between, decoded, playback, skinFloor } from './model-pose.mjs'

const source = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const files = new Map()
for (const entry of designs(source,'sim-55')) {
  const id = entry.path.split('/')[2]
  if (passengers[id] || id === 'url0106') files.set(entry.path,entry)
}

test('only eight newly observed folds enter the inventory', () => {
  const before = compile(source,'sim-54')
  const after = compile(source,'sim-55')
  const additions = after.files.filter(r => /^fixtures\/T16[78]\//.test(r.source))
  assert.equal(additions.length,8)
  assert.deepEqual(after.files.filter(r => !additions.includes(r)),before.files)
  assert.deepEqual(after.retained,before.retained)
  assert.equal(files.has('/units/xsl0104/xsl0104_awalk01.sca'),false)
  const read = readReference(source)
  for (const stage of ['T167','T168']) {
    for (const table of ['access','animation-timing']) {
      const target = 'fixtures/'+stage+'/'+table+'.tsv'
      const altered = name => name === target ? read(name).replace('afold01','afold02') : read(name)
      assert.throws(() => fromTables(altered,'sim-55'),new RegExp('unreviewed '+stage))
    }
  }
  for (const row of additions) {
    const id = row.vpath.split('/')[2]
    assert.equal(row.version,5)
    assert.deepEqual(row.loads,[(id === 'url0107' || id === 'xsl0202' ? 'T167' : 'T168')+'/ride'+id])
    assert.equal(row.role,'load')
    assert.equal(row.frame_count,passengers[id].frames)
    assert.equal(Number(row.duration_seconds),passengers[id].duration)
  }
})

test('the URL0106 Land fallback remains independent of folding', () => {
  const { design } = files.get('/units/url0106/url0106_lod0.scm')
  assert.equal(design.bones.findIndex(b => b.name === 'AttachPoint'),-1)
  const path = '/units/url0106/url0106_afold01.sca'
  const { frames,duration,motion } = files.get(path)
  assert.ok(!motion.some(t => t.name === 'AttachPoint'))
  assert.throws(() => passengerFold(design,path,frames,duration),/Invalid passenger/)
})

const legs = {
  ual0106:[[1,4,7],[3,5,9]],
  ual0303:[[2,4,7],[3,5,8]],
  uel0106:[[3,8,12],[2,7,11]],
  url0107:[[1,3,6],[2,4,7]],
  url0301:[[1,4,14],[2,5,15]],
  url0303:[[2,7,16],[3,8,17]],
  xal0305:[[3,4,8],[5,6,9]],
  xel0305:[[2,5,10],[3,6,11]],
  xsl0101:[[2,3,6],[5,9,10]],
  xsl0202:[[3,8,15],[4,9,16]],
}

test('the UEL0106 lift settles within its limits while both legs finish tucking', () => {
  const path = '/units/uel0106/uel0106_afold.sca'
  const { frames,duration,motion } = files.get(path)
  const { design } = files.get('/units/uel0106/uel0106_lod0.scm')
  const { bones } = design
  const { lift } = passengers[design.id]
  const { bounds:[low,high],range,mean } = lift
  assert.equal(high-low,2*range)
  const fold = edition => passengerFold({ ...design,edition },path,frames,duration)
  assert.ok(writeSCA(frames,duration,motion).equals(writeSCA(frames,duration,fold('sim-65'))))
  const next = fold('sim-66')
  assert.deepEqual(next.map(t => t.name),motion.map(t => t.name))
  const heights = []
  for (let n=0;n<frames;n++) {
    const t = n/(frames-1)
    for (const [k,track] of next.entries()) {
      const before = motion[k].sample(t)
      const now = track.sample(t)
      if (track.name === bones[0].name) {
        const y = Math.fround(now[1])
        assert.deepEqual(now.with(1,before[1]),before)
        assert.ok(y >= low && y <= high)
        if (n) assert.ok(t <= .4 ? y > heights.at(-1) : y === high)
        heights.push(y)
      } else {
        assert.deepEqual(now.slice(0,3),before.slice(0,3))
        if (!n) assert.notDeepEqual(now.slice(3),before.slice(3))
        assert.deepEqual(now,motion[k].sample((1+7*t)/8))
      }
    }
  }
  assert.equal(heights.length,frames)
  assert.equal(heights[0],low)
  assert.equal(heights[16],high)
  const average = heights.reduce((a,b) => a+b,0)/frames
  assert.ok(Math.abs(average-mean[1]) < .001)
  const variance = heights.reduce((s,v) => s+(v-average)**2,0)/frames
  assert.ok(Math.abs(Math.sqrt(variance)-.286661497086528) < .015)
})

for (const [id,spec] of Object.entries(passengers)) {
  const { attachment,point,scale,slots,controls,adjust,updates } = spec
  const prefix = '/units/'+id+'/'+id+'_'
  const { design,lod,count } = files.get(prefix+'lod0.scm')
  const { bones } = design
  const value = prefix+spec.action+'.sca'
  const { frames,duration,motion } = files.get(value)
  const samples = motion.map(({ name,sample }) => [name,
    Array.from({ length:frames },(_,i) => sample(i/(frames-1)))])
  const clip = { path:value,frames,duration,tracks:samples }
  const poses = decoded(clip)
  const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
  const parts = []
  const geometry = surface(design,lod,count,p => parts.push(p))
  const mesh = { path:design.path,scale:design.dims,detail:lod,joints,parts }
  const skin = Array.from({ length:count },() => [])
  const vertices = geometry.vertices.map(Math.fround)
  for (let j=0;j<vertices.length;j+=17)
    skin[vertices[j+16]].push(...vertices.slice(j,j+17))

  test(id+' uses the reviewed attachment and transport clock', () => {
    assert.equal(count,slots)
    assert.equal(bones.findIndex(b => b.name === 'AttachPoint'),attachment)
    assert.equal(skin[attachment].length,0)
    if (point) {
      const [i,parent,name,local,rotation] = point
      assert.equal(i,attachment)
      assert.equal(bones[i].name,name)
      assert.equal(bones[i].parent,parent)
      assert.deepEqual(bones[i].local,local.map(v => Math.fround(v/scale)))
      assert.deepEqual(bones[i].rotation,rotation.map(Math.fround))
    }
    assert.ok(encodeMesh(mesh).equals(writeSCM(design,geometry,count)))
    assert.ok(encodeClip(clip).equals(writeSCA(frames,duration,motion)))
    let time = 0
    for (let n=0;n<updates;n++) {
      assert.ok(time < duration)
      time = Math.fround(time+Math.fround(.1))
    }
    assert.ok(time >= duration)
    assert.throws(() => passengerFold(design,value,frames+1,duration),/Invalid passenger/)
    assert.throws(() => passengerFold(design,value,frames,duration+.01),/Invalid passenger/)
    assert.throws(() => passengerFold(design,prefix+'awalk.sca',frames,duration),/Invalid passenger/)
    const invalid = structuredClone(joints)
    invalid[attachment][0] = 'Attachpoint'
    assert.throws(() => encodeMesh({ ...mesh,joints:invalid }),/selector/)
    const changed = bones.with(attachment,{ ...bones[attachment],name:'Attachpoint' })
    assert.throws(() => checkFrames({ ...design,bones:changed },count),/mount|attachment/)
  })

  test(id+' takes over only the appropriate passenger controls', () => {
    const misses = [...poses.keys()].filter(n => !bones.some(b => b.name === n))
    assert.deepEqual(misses,id === 'xsl0101' ? ['torso'] : id === 'xsl0202' ? ['AttacPoint'] : [])
    const driven = []
    for (let i=attachment;i>=0;i=bones[i].parent) {
      const { name,local,rotation } = bones[i]
      if (!poses.has(name)) continue
      driven.unshift(i)
      if (spec.lean && i !== 0) continue
      const expected = [...local,...rotation].map((v,k) => {
        const delta = adjust?.[i][k]
        return delta ? Math.fround(v+delta) : v
      })
      for (const sample of poses.get(name)) {
        if (spec.lift) {
          const [x,,z] = spec.lift.mean
          assert.deepEqual(sample.slice(3),expected.slice(3))
          assert.deepEqual([sample[0],sample[2]],[x,z])
        } else assert.deepEqual(sample,expected)
      }
    }
    assert.deepEqual(driven,controls)
    const at = k => playback(joints,poses,attachment,scale,k)
    const first = at(0)
    if (spec.lean || spec.lift) {
      const rise = at(frames-1)[1]-first[1]
      assert.ok(rise > (spec.lift ? .05 : .2))
      if (spec.lift) assert.ok(Math.abs(rise-2*spec.lift.range*scale) < 1e-6)
    } else {
      for (let n=1;n<frames;n++) assert.deepEqual(at(n),first)
    }
  })

  test(id+' folds above level ground, including between keys', () => checkFloor(poses))

  if (spec.lift) test(id+' maintains clearance with the lower boarding height', () => {
    const motion = passengerFold({ ...design,edition:'sim-66' },value,frames,duration)
    const tracks = motion.map(({ name,sample }) => [name,
      Array.from({ length:frames },(_,i) => sample(i/(frames-1)))])
    checkFloor(decoded({ path:value,frames,duration,tracks }),4,.003)
  })

  function checkFloor(poses,parts=2,minimum=0) {
    const bind = joints.map((_,i) => playback(joints,new Map(),i,scale,0))
    const start = joints.map((_,i) => playback(joints,poses,i,scale,0))
    const guards = id === 'xsl0104'
    for (let step=0;step<=parts*(frames-1);step++) {
      const tracks = step%parts ? between(poses,step/parts) : poses
      const key = step%parts ? 0 : step/parts
      const current = joints.map((_,i) => playback(joints,tracks,i,scale,key))
      for (const [i,vertices] of skin.entries()) {
        if (vertices.length) assert.ok(skinFloor(vertices,i,bind[i],current[i],scale) > minimum,id+' skin '+i)
      }
      const finished = step === parts*(frames-1)
      if (guards) {
        for (const i of [3,4]) {
          assert.ok(skin[i].length > 0)
          if (finished) assert.ok(current[i][1] > start[i][1])
        }
        continue
      }
      for (const [hip,knee,foot] of legs[id]) {
        assert.ok(skin[foot].length > 0)
        for (const i of [knee,foot]) {
          const rise = current[i][1]-current[hip][1]-(start[i][1]-start[hip][1])
          assert.ok(rise > (finished ? .001 : -1e-5),id+' lift '+i+' step '+step+' '+rise)
        }
      }
    }
  }
}
