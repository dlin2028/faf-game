import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { hash } from 'node:crypto'
import { designs, models } from '../generators/models.mjs'
import { attachments, checkFrames } from '../generators/model/frames.mjs'
import { writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { controls, world } from '../spec/reference/fixtures/T82/frame.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const scale = { ual0001:.018, uel0001:.105, url0001:.16, xsl0001:.05 }
const path = id => '/units/'+id+'/'+id+'_lod0.scm'
const plan = edition('sim-42')
const catalog = new Map((plan.meshes+plan.clips).trimEnd().split('\n').map(line => {
  const row = JSON.parse(line)
  return [row.path,row]
}))
const mount = id => catalog.get(path(id))
const project = (id,index,carrier) => world(controls(encodeMesh(mount(id)),index),
  [...carrier,1,0,0,0],scale[id])

test('counted missiles leave the correct parent and point up on the flat field', () => {
  for (const [id,slot,name,parent,position] of [
    ['uel0001',22,'Back_Upgrade_Muzzle',7,[64.001236,17.7138062,79.6894608]],
    ['xsl0001',19,'Back_Missle',3,[63.9845467,18.0009403,79.7214508]],
  ]) {
    assert.deepEqual(mount(id).joints[slot].slice(0,2),[name,parent])
    const p = project(id,slot,[64,16,80])
    assert.deepEqual(p.slice(0,3),position.map(Math.fround))
    const [w,x,y,z] = p.slice(3)
    assert.ok(2*(y*z-w*x) > .99999)
  }
})

test('the normal guns use separate shoulder, pitch and discharge frames', () => {
  for (const [id,slots] of [
    ['ual0001',[0,1,6,11,15,17,23]],
    ['uel0001',[0,1,6,11,16,26]],
    ['url0001',[0,2,10,15,22]],
    ['xsl0001',[0,1,3,8,12,21]],
  ]) {
    const {joints} = mount(id)
    assert.deepEqual(slots.map(i => joints[i][1]),[-1,...slots.slice(0,-1)])
    assert.ok(project(id,slots.at(-1),[0,0,0])[0] < 0)
  }
  for (const [id,slot,position] of [
    ['ual0001',23,[127.607994,17.2911396,120.791992]],
    ['url0001',22,[127.482109,17.5393162,120.91111]],
  ]) assert.deepEqual(project(id,slot,[128,16,120]).slice(0,3),position.map(Math.fround))
})

test('a walking commander keeps both feet and starts the torso at its new seat', () => {
  const rigs = new Map(), clips = new Set()
  for (const {path,design,lod,motion} of designs(reference,'sim-42')) {
    const id = path.split('/')[2]
    if (!Object.hasOwn(scale,id)) continue
    if (lod === 0) rigs.set(id,design)
    if (!motion) continue
    const rig = rigs.get(id)
    const track = slot => motion.find(t => t.name === rig.bones[slot].name)
    const torso = track(rig.torso)
    const b = rig.bones[rig.torso]
    assert.deepEqual(torso.sample(0),[...b.local,...b.rotation])
    assert.ok(torso.sample(.25)[1] > b.local[1])
    for (const {hip,shoe} of rig.legs) {
      assert.deepEqual(track(hip).sample(.25).slice(0,3),rig.bones[hip].local)
      assert.notDeepEqual(track(shoe).sample(0),track(shoe).sample(.25))
    }
    clips.add(id)
  }
  assert.deepEqual(clips,new Set(Object.keys(scale)))
})

test('invalid attachment slots, bind positions and weighted sockets fail before emission', () => {
  const model = version => designs(reference,version).find(r => r.path === path('xsl0001')).design
  const old = model('sim-41')
  assert.throws(() => attachments({...old,bones:old.bones.slice(0,-1)},'sim-42'),/slot count/)
  const occupied = old.bones.map(b => b.i === 24 ? {...b,parent:19} : b)
  assert.throws(() => attachments({...old,bones:occupied},'sim-42'),/Occupied/)
  const current = model('sim-42')
  const invalid = current.bones.map(b => b.i === 19 ? {...b,rest:[0,0,0]} : b)
  assert.throws(() => checkFrames({...current,bones:invalid},25),/Inconsistent bind/)
  const parts = surface(current,0,25)
  parts.vertices[16] = 19
  assert.throws(() => writeSCM(current,parts,25),/Weighted missile/)
  const copy = structuredClone(mount('xsl0001'))
  copy.parts.find(row => row[0] === 'beam')[6] = 19
  assert.throws(() => encodeMesh(copy),/Weighted missile/)
})

test('a named or parented replacement socket cannot be silently reused', () => {
  const model = id => designs(reference,'sim-41').find(r => r.path === path(id)).design
  for (const [id,i] of [['uel0001',22],['xsl0001',1],['xsl0001',19]]) {
    const old = model(id)
    const occupied = { ...old.bones[i], name: mount(id).joints[i][0], parent: 0 }
    for (const bone of [occupied, {...occupied,parent:8}, {...old.bones[i],parent:8}]) {
      const bones = old.bones.with(i,bone)
      assert.throws(() => attachments({...old,bones},'sim-42'),/Occupied/)
    }
  }
})

test('independent forms require the declared control names and casing', () => {
  for (const [id,slot,wrong] of [
    ['xsl0001',19,'Back_Missile'], ['xsl0001',1,'Occupied'], ['uel0001',22,'Lug22'],
    ['ual0001',11,'right_arm_b02'], ['url0001',7,'Head_Muzzle'], ['urb0304',25,'Gate01_Right_Fx'],
  ]) {
    const copy = structuredClone(mount(id))
    copy.joints[slot][0] = wrong
    assert.throws(() => encodeMesh(copy),/Invalid linked selector/)
  }
})

test('the two writers match on all nine changed files and preserve the other 1,693', () => {
  const expected = new Set([...Object.keys(scale).map(path),path('urb0304'),
    '/units/uel0001/uel0001_a001.sca', '/units/ual0001/ual0001_awalk.sca',
    '/units/url0001/url0001_awalk02.sca', '/units/xsl0001/xsl0001_awalk.sca'])
  const ledger = readFileSync(new URL('../spec/reproduction/sim-42-changes.tsv',import.meta.url),'utf8')
  const changes = new Map(ledger.trimEnd().split(/\r?\n/).slice(1).map(line => {
    const [file,size,sha] = line.split('\t')
    return [file.slice(7),[+size,sha]]
  }))
  assert.deepEqual(new Set(changes.keys()),expected)
  const prior = models(reference,'sim-41')
  let count = 0
  for (const [file,bytes] of models(reference,'sim-42')) {
    const [previous,old] = prior.next().value
    assert.equal(file,previous)
    count++
    if (bytes.equals(old)) continue
    assert.ok(expected.delete(file),file)
    assert.deepEqual([bytes.length,hash('sha256',bytes)],changes.get(file))
    const encode = file.endsWith('.scm') ? encodeMesh : encodeClip
    assert.ok(bytes.equals(encode(catalog.get(file))),file)
  }
  assert.ok(prior.next().done)
  assert.deepEqual([count,expected.size],[1702,0])
})
