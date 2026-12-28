import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { submarineCannon } from '../generators/model/deployment.mjs'
import { attachments } from '../generators/model/frames.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { controls, world } from '../spec/reference/fixtures/T82/frame.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { compile, fromTables, readReference } from '../spec/inventory/catalog.mjs'
import { catalog } from '../spec/reproduction/desktop.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const clip = '/units/xss0304/xss0304_aopen.sca'
const mesh = id => '/units/'+id+'/'+id+'_lod0.scm'
const before = edition('sim-42')
const after = edition('sim-43')
const get = (rows,path) => JSON.parse(rows.split('\n').find(line => line.includes('"'+path+'"')))
const sub = get(after.meshes,mesh('xss0304'))
const motion = get(after.clips,clip)
const carrier = get(after.meshes,mesh('uaa0310'))
const f = Math.fround

test('T136 promotes one new read only for the two Water controls', () => {
  const inventory = compile(reference,'sim-43')
  const prior = compile(reference,'sim-42')
  const row = inventory.files.find(r => r.vpath === clip)
  assert.equal(row.source,'fixtures/T136/animation-timing.tsv')
  assert.equal(row.role,'load')
  assert.deepEqual(row.loads,['T136/flak','T136/surge'])
  assert.deepEqual(inventory.files.filter(r => r !== row),prior.files)
  assert.deepEqual(inventory.retained,prior.retained)
  assert.ok(!before.clips.includes(clip))
  const read = readReference(reference)
  for (const [suffix,original,replacement] of [
    ['access','\tno\n','\tyes\n'],['animation-timing','\t16\t','\t15\t'],
  ]) {
    const change = p => p === 'fixtures/T136/'+suffix+'.tsv' ? read(p).replaceAll('\r\n','\n').replace(original,replacement) : read(p)
    assert.throws(() => fromTables(change,'sim-43'),/unreviewed T136/)
  }
})

test('independent packaging adds one deployment and changes exactly three level-zero models', () => {
  const prior = new Map(catalog('sim-42').files.map(r => [r.path,r.sha256]))
  const changed = [], added = []
  for (const r of catalog('sim-43').files) {
    if (!prior.has(r.path)) added.push(r.path)
    else if (prior.get(r.path) !== r.sha256) changed.push(r.path)
    prior.delete(r.path)
  }
  assert.equal(prior.size,0)
  assert.deepEqual(added,['content'+clip])
  assert.deepEqual(changed,['uaa0310','urs0304','xss0304'].map(id => 'content'+mesh(id)))
})

test('XSS0304 has three fixed torpedo ports and the genuine rack absence', () => {
  const bytes = encodeMesh(sub)
  assert.equal(sub.joints.length,15)
  assert.ok(!sub.joints.some(([name]) => name === 'Torpedo02'))
  assert.deepEqual(sub.parts,get(before.meshes,sub.path).parts)
  assert.deepEqual(sub.joints.map(j => j[1]),[-1,0,0,0,3,0,0,0,0,0,0,1,2,4,4])
  for (const [i,expected] of [
    [111.883598,7.88741732,172.984329],
    [111.708801,8.01367378,172.97522],
    [112.035538,8.01367378,172.976898],
  ].entries()) {
    assert.equal(sub.joints[6+i][0],'Projectile0'+(i+1))
    const port = world(controls(bytes,6+i),[112,8,172,1,0,0,0],.04)
    assert.deepEqual(port.slice(0,3),expected.map(f))
  }
})

test('the independent half-second deployment raises the yaw and slides the barrel', () => {
  const action = designs(reference,'sim-43').find(r => r.path === clip)
  assert.equal(action.frames,16)
  assert.equal(action.duration,.5)
  assert.deepEqual(writeSCA(action.frames,action.duration,action.motion),encodeClip(motion))
  const slots = action.motion.map(t => sub.joints.findIndex(j => j[0] === t.name))
  assert.deepEqual(slots,[0,1,2,3,4,6,7,8,11,12,13,14])
  for (const [index,track] of action.motion.entries()) {
    const slot = slots[index]
    const rest = sub.joints[slot][4].concat(sub.joints[slot][5])
    assert.deepEqual(track.sample(0),rest)
    const end = rest.slice()
    if (slot === 3) end[1] = f(.049475937/.04)
    if (slot === 4) end[0] = f(.09492434/.04)
    assert.deepEqual(track.sample(1),end)
    assert.deepEqual(track.sample(.5),rest.map((v,k) => (v+end[k])/2))
    if (slot !== 3 && slot !== 4)
      for (let i=0; i<16; ++i) assert.deepEqual(track.sample(i/15),rest)
  }
  assert.throws(() => submarineCannon({id:'xss0304'},15),/deployment/)
})

test('the carrier keeps both original berths and projects six outer targets from the hull', () => {
  const prior = get(before.meshes,carrier.path)
  assert.deepEqual(carrier.parts,prior.parts)
  const bytes = encodeMesh(carrier)
  for (const [i,joint] of carrier.joints.entries()) {
    if (i < 18 || i > 23) {
      assert.deepEqual(joint,prior.joints[i])
      continue
    }
    assert.deepEqual(joint.slice(0,2),['Attachpoint0'+(i-15),0])
    const [x,y,z] = world(controls(bytes,i),[0,0,0,1,0,0,0],.04)
    assert.ok(Math.abs(Math.hypot(x,z)-9.228087)<.00002)
    assert.ok(Math.abs(y-.205215)<.00001)
  }
  assert.ok(carrier.joints[21][5][0] < .47)
})

test('both model writers reject displaced selectors and occupied submarine mounts', () => {
  const active = new Set([sub.path,carrier.path])
  for (const {path,design} of designs(reference,'sim-42')) {
    if (!active.delete(path)) continue
    const item = path === sub.path ? sub : carrier
    const index = item === sub ? 14 : 21
    const bones = design.bones
    const replace = fields => ({...design,bones:bones.with(index,{...bones[index],...fields})})
    assert.throws(() => attachments(replace({name:'Lug99'}),'sim-43'),/Invalid/)
    assert.throws(() => attachments(replace({parent:1}),'sim-43'),/Invalid/)
    const wrong = structuredClone(item)
    wrong.joints[index][0] = wrong.joints[index][0].toLowerCase()
    assert.throws(() => encodeMesh(wrong),/Invalid linked selector/)
    if (!active.size) break
  }
  assert.equal(active.size,0)
})

test('writers preserve the two berths, genuine absence and exhaust order', () => {
  const targets = new Map([
    [carrier.path,[14,15]],
    [sub.path,[5,'Torpedo02']],
    [mesh('urs0304'),[6,7]],
  ])
  for (const {path,design,count,lod} of designs(reference,'sim-43')) {
    if (!targets.has(path)) continue
    const [i,other] = targets.get(path)
    const record = get(after.meshes,path)
    const parts = surface(design,lod,count)
    if (typeof other === 'number') {
      const old = design.bones[i].name
      design.bones[i].name = record.joints[i][0] = design.bones[other].name
      design.bones[other].name = record.joints[other][0] = old
    } else {
      design.bones[i].name = record.joints[i][0] = other
    }
    assert.throws(() => writeSCM(design,parts,count),/Invalid/)
    assert.throws(() => encodeMesh(record),/Invalid linked selector/)
    targets.delete(path)
    if (!targets.size) break
  }
  assert.equal(targets.size,0)
})
