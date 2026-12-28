import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { alignFall } from '../generators/model/motion.mjs'
import { attachments, checkFrames, product } from '../generators/model/frames.mjs'
import { lineAction } from '../generators/model/line-walk.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { catalog } from '../spec/reproduction/desktop.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { fromTables, readReference } from '../spec/inventory/catalog.mjs'
import rigs from '../spec/inventory/line-mounts.json' with { type: 'json' }
import { decoded, playback, skinFloor } from './model-pose.mjs'

const source = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const mesh = id => '/units/'+id+'/'+id+'_lod0.scm'
const walk = id => '/units/'+id+'/'+id+(id === 'xsl0304' ? '_awalk01.sca' : '_awalk.sca')
const attack = '/units/xsl0304/xsl0304_attack01.sca'
const ids = ['ual0303','uel0303','url0303','xal0305','xel0305','xsl0202','xsl0304']
const actions = ids.filter(id => id !== 'uel0303').map(walk).concat(attack)
const falls = edition('sim-49').clips.trimEnd().split('\n').map(r => JSON.parse(r).path)
  .filter(p => ids.includes(p.split('/')[2]) && /_adeath(0[123])?\.sca$/.test(p))
const paths = ids.map(mesh).concat(actions,falls)
const selected = name => new Map(Array.from(designs(source,name))
  .filter(row => paths.includes(row.path)).map(row => [row.path,row]))
const before = selected('sim-49'), current = selected('sim-50')
const { meshes, clips } = edition('sim-50')
const forms = new Map((meshes+clips).trimEnd().split('\n').filter(line => paths.some(path =>
  line.startsWith('{"path":"'+path+'"'))).map(text => {
    const row = JSON.parse(text)
    return [row.path,row]
  }))

test('seven mounts, six walks and their falls change, artillery deployment is the only new file', () => {
  const previous = new Map(catalog('sim-49').files.map(r => [r.path,r.sha256]))
  const changed = [], added = []
  for (const {path,sha256} of catalog('sim-50').files) {
    if (previous.get(path) !== sha256) changed.push(path)
    if (!previous.delete(path)) added.push(path)
  }
  assert.equal(previous.size,0)
  assert.deepEqual(added,['content'+attack])
  assert.deepEqual(changed.sort(),paths.map(p => 'content'+p).sort())
  assert.equal(current.size,32)
  assert.equal(before.size,31)
  assert.equal(clips.includes('/units/uel0303/uel0303_awalk'),false)
  for (const id of ids) {
    const path = mesh(id)
    const { design,lod,count } = current.get(path)
    assert.equal(count,before.get(path).count)
    assert.deepEqual(writeSCM(design,surface(design,lod,count),count),encodeMesh(forms.get(path)))
  }
  for (const path of [...actions,...falls]) {
    const {frames,duration,motion} = current.get(path)
    assert.deepEqual(writeSCA(frames,duration,motion),encodeClip(forms.get(path)))
  }
})

test('all rest controls keep their exact parents, signed offsets and rotations', () => {
  let controls = 0
  for (const id of ids) {
    const { joints } = forms.get(mesh(id))
    const { frames,slots,scale } = rigs[id]
    assert.equal(joints.length,slots)
    for (const [i,p,name,offset,q] of frames) {
      const [label,parent,,,local,rotation] = joints[i]
      assert.deepEqual([label,parent],[name,p])
      assert.deepEqual(local,offset.map(v => Math.fround(v/scale)))
      assert.deepEqual(rotation,q.map(Math.fround))
      controls++
    }
  }
  assert.equal(controls,96)
  assert(Object.is(forms.get(mesh('xel0305')).joints[1][5][2],-0))
  assert.equal(forms.get(mesh('xsl0202')).joints[9][0],'Left_Leg_B04')
  const paired = forms.get(mesh('uel0303')).joints
  assert.equal(paired.slice(0,22).filter(r => r[0].startsWith('Lug')).length,0)
  assert.deepEqual([25,26].map(i => [paired[i][1],paired[paired[i][1]][1]]),[[20,18],[21,19]])
})

function points(id,slot,path = walk(id)) {
  const { joints } = forms.get(mesh(id))
  const clip = forms.get(path), tracks = decoded(clip)
  return Array.from({length:clip.frames},(_,t) => playback(joints,tracks,slot,rigs[id].scale,t))
}

test('independent walks close exactly with moving markers and level supporting shoes', () => {
  for (const path of actions) {
    if (path === attack) continue
    for (const rows of decoded(forms.get(path)).values()) assert.deepEqual(rows[0],rows.at(-1))
  }
  for (const [id,left,right,low,high] of [
    ['ual0303',7,8,.096,.209], ['url0303',16,17,.092,.375], ['xal0305',8,9,.096,.209],
    ['xel0305',10,11,.207,.468], ['xsl0202',15,16,.033,.233],
  ]) {
    const feet = [left,right].map(i => points(id,i))
    for (const path of feet) {
      assert.ok(Math.min(...path.map(p => p[1])) < low && Math.max(...path.map(p => p[1])) > high)
      for (const p of path) {
        for (let j=3;j<7;++j) assert.ok(Math.abs(p[j]-path[0][j]) < 1e-5)
      }
      if (id === 'xsl0202')
        assert.equal(path.slice(1).filter((p,i) => p[1] < .1 && path[i][1] >= .1).length,1)
    }
    assert.ok(feet[0].some((p,i) => p[1]-feet[1][i][1] > .1))
    assert.ok(feet[1].some((p,i) => p[1]-feet[0][i][1] > .1))
  }
})

test('turrets counter body movement while the unopposed barrel still nods', () => {
  const extent = v => Math.max(...v)-Math.min(...v)
  const crests = v => v.filter((h,i) => h > v.at(i-1) && h >= v[(i+1)%v.length]).length
  const muzzle = points('ual0303',17).slice(0,-1)
  const pitch = muzzle.map(p => 360*Math.atan2(p[4],p[3])/Math.PI)
  assert.equal(crests(pitch),2)
  assert.equal(crests(muzzle.map(p => p[1])),4)
  assert.ok(extent(pitch) > 1.95 && extent(pitch) < 2.1)
  for (const k of [1,2]) assert.ok(extent(muzzle.map(p => p[k])) < .016)
  const heavy = points('xel0305',13).slice(0,-1)
  assert.ok(extent(heavy.map(p => p[0])) < .01)
  assert.ok(Math.abs(heavy.reduce((s,p) => s+p[1],0)/heavy.length-1.213) < .004)
  for (const side of [1,-1])
    assert.ok(points('xsl0202',side > 0 ? 13 : 14).every(p => side*p[0] > .31))
})

test('deployment has its own clock, lowers the chassis and keeps the weapon on its branch', () => {
  const { frames,duration,motion } = current.get(attack)
  assert.deepEqual([frames,duration],[31,1])
  const {joints} = forms.get(mesh('xsl0304'))
  assert.deepEqual([13,9,4,1].map(i => joints[i][1]),[9,4,1,0])
  const torso = points('xsl0304',1,attack)
  assert.ok(torso[0][1]-torso.at(-1)[1] > .15)
  assert.ok(torso.every((p,i) => i === 0 || p[1] < torso[i-1][1]))
  assert.deepEqual(motion.map(m => m.name),[1,2,3,4,5,6,7,8,10,11].map(i => joints[i][0]))
  const read = readReference(source)
  for (const field of ['access','animation-timing']) {
    const key = 'fixtures/T162/'+field+'.tsv'
    const altered = name => name === key ? read(name).replace('attack01','attack02') : read(name)
    assert.throws(() => fromTables(altered,'sim-50'),/unreviewed T162/)
  }
})

test('solids stay above the floor through independent playback', () => {
  for (const id of ids) {
    const { design,lod,count } = current.get(mesh(id))
    const { vertices } = surface(design,lod,count)
    const { joints } = forms.get(mesh(id))
    const { scale } = rigs[id]
    const used = new Set()
    for (let i=16;i<vertices.length;i+=17) used.add(vertices[i])
    const phases = actions.filter(p => p.includes('/'+id+'/')).map(p => decoded(forms.get(p)))
    for (const slot of used) {
      const bind = playback(joints,new Map(),slot,scale,0)
      let floor = skinFloor(vertices,slot,bind,bind,scale)
      for (const tracks of phases) {
        const n = tracks.values().next().value.length
        for (let t=0;t<n;++t) {
          const pose = playback(joints,tracks,slot,scale,t)
          floor = Math.min(floor,skinFloor(vertices,slot,bind,pose,scale))
        }
      }
      assert.ok(Number.isFinite(floor) && floor > .005,id+' '+slot+' '+floor)
    }
  }
})

test('refuse reserved slots, mismatched clocks and broken launch chains', () => {
  for (const [id,slot,tip] of [
    ['ual0303',15,17],['uel0303',9,26],['url0303',11,19],['xal0305',1,17],
    ['xel0305',10,13],['xsl0202',9,14],['xsl0304',2,13],
  ]) {
    const old = before.get(mesh(id)).design
    const conflict = old.bones.with(slot,{ ...old.bones[slot], name:'Occupied' })
    assert.throws(() => attachments({ ...old,bones:conflict },'sim-50'),/Invalid mount/)
    const {design,count} = current.get(mesh(id))
    const broken = design.bones.with(tip,{ ...design.bones[tip],parent:0 })
    assert.throws(() => checkFrames({ ...design,bones:broken },count),/Invalid mount/)
    const model = structuredClone(forms.get(mesh(id)))
    model.joints[tip][0] += '_bad'
    assert.throws(() => encodeMesh(model),/Invalid linked selector/)
  }
  const {design} = current.get(mesh('xsl0304'))
  assert.throws(() => lineAction(design,61,2,true),/Invalid platform/)
  assert.throws(() => lineAction(design,31,1,false),/Invalid platform/)
  assert.throws(() => lineAction(current.get(mesh('uel0303')).design,61,2,false),/Invalid platform/)
})

test('falls preserve the authored world motion starting at each revised root', () => {
  assert.equal(falls.length,18)
  for (const path of falls) {
    const {joints} = forms.get(mesh(path.split('/')[2]))
    const [name,,,,origin,rotation] = joints[0]
    const { motion,frames,duration } = before.get(path)
    assert.deepEqual([frames,duration],[current.get(path).frames,current.get(path).duration])
    const tracks = decoded(forms.get(path))
    assert.deepEqual([...tracks.keys()],[name])
    const rows = tracks.get(name)
    assert.deepEqual(rows[0],[...origin,...rotation])
    for (const [i,row] of rows.entries()) {
      const sample = motion[0].sample(i/(frames-1))
      const absolute = origin.map((p,k) => p+sample[k]).concat(product(sample.slice(3),rotation))
      assert.deepEqual(row,absolute.map(Math.fround))
    }
    const moved = [{ name,sample:() => [0,1,0,1,0,0,0] }]
    assert.throws(() => alignFall(path,frames,duration,moved,'sim-50'),/Unexpected fall/)
    assert.throws(() => alignFall(path,frames+1,duration,motion,'sim-50'),/Unexpected fall/)
    assert.equal(alignFall(path,frames,duration,motion,'sim-49'),motion)
  }
})
