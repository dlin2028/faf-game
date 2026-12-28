import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { controlFrames, checkFrames } from '../generators/model/frames.mjs'
import { checkMounts } from '../generators/model/mounts.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { controls, world } from '../spec/reference/fixtures/T82/frame.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { catalog } from '../spec/reproduction/desktop.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const mesh = id => '/units/'+id+'/'+id+'_lod0.scm'
const action = (id,name) => '/units/'+id+'/'+id+'_'+name+'.sca'
const prior = edition('sim-46')
const current = edition('sim-47')
const weapons = {
  ual0106:[2],
  uel0106:[17,18],
  url0106:[9],
  url0107:[12,13],
  xsl0101:[8],
  xsl0104:[14,13],
}
const walks = Object.keys(weapons).slice(0,5).map(id => action(id,id === 'url0107' ? 'a001' : 'awalk01'))
const folds = ['ual0106','uel0106','url0106','xsl0101'].map(id =>
  action(id,['ual0106','url0106'].includes(id) ? 'afold01' : 'afold'))
const models = Object.keys(weapons).map(mesh)
const all = [...models,...walks,...folds]
const selected = new Map(Array.from(designs(reference,'sim-47'))
  .filter(r => all.includes(r.path)).map(r => [r.path,r]))
const get = (rows,path) => JSON.parse(rows.split('\n').find(line => line.startsWith('{"path":"'+path+'"')))
const model = id => get(current.meshes,mesh(id))

test('the same installation inventory changes six models, five walks and four folds', () => {
  const before = new Map(catalog('sim-46').files.map(r => [r.path,r.sha256]))
  const changed = []
  for (const {path,sha256} of catalog('sim-47').files) {
    assert.ok(before.has(path))
    if (before.get(path) !== sha256) changed.push(path)
    before.delete(path)
  }
  assert.equal(before.size,0)
  assert.deepEqual(changed.sort(),all.map(p => 'content'+p).sort())
  assert.equal(selected.size,15)
  for (const [path,{design,count,lod,frames,duration,motion}] of selected) {
    if (motion) {
      const before = get(prior.clips,path)
      assert.equal(frames,before.frames)
      assert.equal(duration,before.duration)
      assert.deepEqual(writeSCA(frames,duration,motion),encodeClip(get(current.clips,path)),path)
    } else {
      assert.equal(lod,0)
      assert.deepEqual(writeSCM(design,surface(design,lod,count),count),encodeMesh(model(design.id)))
    }
  }
})

test('the moving guns keep their rest origins and independent transport points', () => {
  for (const [id,scale,slot,expected] of [

    ['ual0106',.08,2,[112.000664,16.2941837,74.0443954]],
    ['ual0106',.08,8,[112.000328,16.3926582,73.9922562]],
    ['uel0106',.0625,17,[112.14212,16.1377296,74.1539154]],
    ['uel0106',.0625,18,[111.874466,16.1362095,74.1443176]],
    ['uel0106',.0625,13,[112,16.4225655,74.0128403]],
    ['url0106',.015,9,[112,16.3539143,74.3686142]],
    ['url0107',.1475,12,[112.069656,16.356802,74.3575592]],
    ['url0107',.1475,13,[111.930229,16.356802,74.3575592]],
    ['xsl0101',.064,8,[111.878876,16.4335289,74.1940384]],
    ['xsl0101',.064,7,[111.998581,16.6381321,74.0040741]],
    ['xsl0104',.035,14,[112.091774,16.3380566,74.1161804]],
    ['xsl0104',.035,13,[111.908234,16.3380566,74.1161652]],
  ]) {
    const chain = controls(encodeMesh(model(id)),slot)
    const actual = world(chain,[112,16,74,1,0,0,0],scale).slice(0,3)
    assert.deepEqual(actual,expected.map(Math.fround),id+' slot '+slot)
  }
})

test('walking and folding use the same legs without occupying an arm or a turret', () => {
  const upper = { ual0106:[0], uel0106:[0,1,5,6], url0106:[0], url0107:[0,5], xsl0101:[1,4] }
  for (const path of walks) {
    const id = path.split('/')[2]
    const {motion} = selected.get(path)
    const {bones} = selected.get(mesh(id)).design
    const legs = motion.slice(0,-upper[id].length)
    const body = motion.slice(legs.length)
    const names = motion.map(t => t.name)
    assert.equal(new Set(names).size,motion.length)
    assert.deepEqual(body.map(t => t.name),upper[id].map(i => bones[i].name))
    for (const i of weapons[id]) assert.ok(!names.includes(bones[i].name))
    for (const track of body) assert.deepEqual(track.sample(0),track.sample(1))
    const lift = body[0]
    assert.notDeepEqual(lift.sample(0),lift.sample(.25))
    const fold = folds.find(p => p.split('/')[2] === id)
    if (fold) assert.deepEqual(selected.get(fold).motion.map(t => t.name),legs.map(t => t.name))
    const leg = id === 'url0106' ? 2 : 3
    for (let i=0; i<legs.length; ++i) {
      const joint = bones.find(b => b.name === legs[i].name)
      const parent = i % leg === 0 ? 0 : bones.findIndex(b => b.name === legs[i-1].name)
      assert.equal(joint.parent,parent,id+' '+joint.name)
    }
  }
})

test('the twin weapon keeps its root lean while the aiming controller masks both shoulders', () => {
  const {motion} = selected.get(action('uel0106','awalk01'))
  const root = motion.find(t => t.name === 'UEL0106')
  const [w,x] = root.sample(0).slice(3)
  assert.ok(Math.abs(Math.atan2(x,w)*360/Math.PI+2.61) < .001)
  for (const t of [.25,.5,.75]) assert.deepEqual(root.sample(t).slice(3),root.sample(0).slice(3))
  assert.ok(root.sample(.25)[0] > root.sample(.75)[0])
})

test('both writers reject a renamed or reparented weapon outlet', () => {
  for (const [id,slots] of Object.entries(weapons)) {
    const {design,count} = selected.get(mesh(id))
    const points = controlFrames(id,'sim-47')
    for (const i of slots) {
      const item = model(id)
      const wrong = design.bones[i].parent === 0 ? 1 : 0
      const bone = {...design.bones[i],parent:wrong}
      const broken = {...design,bones:design.bones.with(i,bone)}
      assert.throws(() => checkMounts(broken,points,true),/Invalid mount/)
      assert.throws(() => checkFrames(broken,count),/Invalid mount/)
      item.joints[i][1] = wrong
      assert.throws(() => encodeMesh(item),/Invalid linked parent/)
      item.joints[i][1] = bone.parent = design.bones[i].parent
      item.joints[i][0] = bone.name = 'Missing'
      assert.throws(() => checkFrames(broken,count),/Invalid mount/)
      assert.throws(() => encodeMesh(item),/Invalid linked selector/)
    }
  }
})
