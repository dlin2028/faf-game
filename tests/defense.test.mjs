import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { attachments } from '../generators/model/frames.mjs'
import { writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { controls, world } from '../spec/reference/fixtures/T82/frame.mjs'
import { catalog } from '../spec/reproduction/desktop.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const prior = edition('sim-43')
const current = edition('sim-44')
const mesh = id => '/units/'+id+'/'+id+'_lod0.scm'
const ids = ['ueb4302','xas0204','xes0102','xrs0204']
const record = (forms,id) => JSON.parse(forms.meshes.split('\n').find(l => l.includes('"'+mesh(id)+'"')))

test('four level-zero defenses change without replacing the visible parts or actions', () => {
  assert.equal(current.clips,prior.clips)
  const old = new Map(catalog('sim-43').files.map(r => [r.path,r.sha256]))
  const changed = []
  for (const {path,sha256} of catalog('sim-44').files) {
    assert.ok(old.has(path))
    if (old.get(path) !== sha256) changed.push(path)
    old.delete(path)
  }
  assert.equal(old.size,0)
  assert.deepEqual(changed,ids.map(id => 'content'+mesh(id)))
  for (const id of ids) {
    const model = record(current,id)
    assert.deepEqual(model.parts,record(prior,id).parts)
    assert.ok(model.joints.every((j,i) => j[1] === (i ? 0 : -1)))
  }
})

function ports(id,scale,height,points,z = 172) {
  const model = record(current,id)
  const bytes = encodeMesh(model)
  for (const [slot,name,...expected] of points) {
    assert.equal(model.joints[slot][0],name)
    const p = world(controls(bytes,slot),[112,height,z,1,0,0,0],scale)
    assert.deepEqual(p.slice(0,3),expected.map(Math.fround),name)
  }
}

test('the deployed strategic outlet clears the independent door', () => {
  ports('ueb4302',1.4,16,[[4,'Turret_Muzzle01',112,16.176302,64]],64)
  const {joints} = record(current,'ueb4302')
  assert.deepEqual(joints.map(j => j[0]),['UEB4302','Lug1','Lug2','Floatation','Turret_Muzzle01'])
})

test('each torpedo and interceptor leaves the correct side at the measured depth', () => {
  ports('xes0102',.07,12,[
    [2,'Projectile01',111.998062,11.9211864,173.039185],
    [1,'Anti_Torpedo_Right',111.835617,12.0562792,172.002258],
    [5,'Anti_Torpedo_Left',112.16449,12.0562935,172.002243],
  ])
  ports('xas0204',.055,8,[
    [2,'Projectile_Front_Right',112.196693,7.99343204,173.285324],
    [3,'Projectile_Front_Left',111.797867,7.99343204,173.285324],
    [5,'Projectile_Right_Center01',112.266479,8.00236988,172.203934],
    [6,'Projectile_Left_Center01',111.733032,8.00236988,172.203934],
  ])
  ports('xrs0204',.04,8,[
    [6,'Torpedo_Muzzle01',112,7.9742012,172.985062],
    [7,'Torpedo_Muzzle02',112.176361,7.89348745,172.985062],
    [1,'Torpedo_Muzzle03',111.823639,7.89348745,172.985062],
    [2,'Flare_Muzzle01',112,8.08199978,172.007996],
    [3,'Flare_Muzzle02',112,8.08199978,171.912003],
  ])
  const {joints} = record(current,'xrs0204')
  assert.deepEqual(joints[3][5],[.50000006,-.5,-.49999994,.5].map(Math.fround))
})

test('both encoders protect defensive ports and the wake and exhaust selectors', () => {
  const slots = new Map([['ueb4302',4],['xas0204',7],['xes0102',5],['xrs0204',5]])
  for (const {path,design,lod,count} of designs(reference,'sim-43')) {
    const id = design.id
    if (!slots.has(id) || path !== mesh(id)) continue
    const i = slots.get(id)
    const model = record(current,id)
    const linked = attachments(design,'sim-44')
    const draw = surface(linked,lod,count)
    assert.deepEqual(writeSCM(linked,draw,count),encodeMesh(model))
    const old = design.bones[i]
    for (const patch of [{name:'Occupied'},{parent:1},{i:0}]) {
      const bones = design.bones.with(i,{...old,...patch})
      assert.throws(() => attachments({...design,bones},'sim-44'),/Invalid defense/)
    }
    assert.throws(() => attachments({...design,bones:design.bones.slice(0,-1)},'sim-44'),/slot count/)
    linked.bones[i].name = model.joints[i][0] = 'Missing'
    assert.throws(() => writeSCM(linked,draw,count),/Invalid defense/)
    assert.throws(() => encodeMesh(model),/Invalid linked selector/)
    slots.delete(id)
    if (!slots.size) break
  }
  assert.equal(slots.size,0)
})
