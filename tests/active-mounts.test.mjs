import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { launcherAction } from '../generators/model/deployment.mjs'
import { attachments } from '../generators/model/frames.mjs'
import { writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { controls, world } from '../spec/reference/fixtures/T82/frame.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { compile, fromTables, readReference } from '../spec/inventory/catalog.mjs'
import { catalog } from '../spec/reproduction/desktop.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const mesh = id => '/units/'+id+'/'+id+'_lod0.scm'
const actions = ['aload','aopen'].map(kind => '/units/xel0306/xel0306_'+kind+'.sca')
const before = edition('sim-44')
const after = edition('sim-45')
const get = (rows,path) => JSON.parse(rows.split('\n').find(line => line.includes('"'+path+'"')))
const model = id => get(after.meshes,mesh(id))
const slots = {
  uab4302:1, uas0302:12, ueb1301:2, urb2104:6, urb4302:5,
  xas0306:7, xeb2306:4, xel0306:4, xsb4302:7, xsl0303:6,
}

test('T137 admits only the two launcher reads from the dart recording', () => {
  const current = compile(reference,'sim-45')
  const prior = compile(reference,'sim-44')
  for (const path of actions) {
    const row = current.files.find(r => r.vpath === path)
    assert.equal(row.source,'fixtures/T137/animation-timing.tsv')
    assert.equal(row.role,'load')
    assert.deepEqual(row.loads,['T137/dart'])
    assert.ok(!before.clips.includes(path))
  }
  assert.deepEqual(current.files.filter(r => !actions.includes(r.vpath)),prior.files)
  assert.deepEqual(current.retained,prior.retained)
  const read = readReference(reference)
  for (const [table,from,to] of [['access','\tyes\n','\tno\n'],['animation-timing','\t106\t','\t105\t']]) {
    const change = p => p === 'fixtures/T137/'+table+'.tsv' ? read(p).replaceAll('\r\n','\n').replace(from,to) : read(p)
    assert.throws(() => fromTables(change,'sim-45'),/unreviewed T137/)
  }
})

test('the installation changes ten models and adds two actions', () => {
  const old = new Map(catalog('sim-44').files.map(r => [r.path,r.sha256]))
  const changed = [], added = []
  for (const {path,sha256} of catalog('sim-45').files) {
    if (!old.has(path)) added.push(path)
    else if (old.get(path) !== sha256) changed.push(path)
    old.delete(path)
  }
  assert.equal(old.size,0)
  assert.deepEqual(added,actions.map(path => 'content'+path))
  assert.deepEqual(changed,Object.keys(slots).map(id => 'content'+mesh(id)))
  for (const id of Object.keys(slots)) {
    const original = get(before.meshes,mesh(id)).parts
    if (id === 'uab4302') {
      for (const index of [20,21]) {
        assert.equal(original[index][0],'round')
        assert.equal(original[index][5],1)
        original[index][5] = 2
      }
    }
    assert.deepEqual(model(id).parts,original,id)
  }
})

test('deployed interceptors use the two local steps on XSB4302 and retain the UAB4302 door', () => {
  for (const [id,slot,scale,expected] of [
    ['uab4302',1,.1,[112,17.0312729,64]],
    ['urb4302',5,.1,[112,16.5013351,64]],
    ['xsb4302',8,.05,[111.869835,17.0882835,64.1725082]],
  ]) {
    const data = encodeMesh(model(id))
    const point = world(controls(data,slot),[112,16,64,1,0,0,0],scale)
    assert.deepEqual(point.slice(0,3),expected.map(Math.fround),id)
  }
  assert.deepEqual(model('xsb4302').joints[8].slice(0,2),['Missile_Attachpoint',7])
  const door = model('uab4302').joints[2]
  const old = get(before.meshes,mesh('uab4302')).joints[1]
  assert.deepEqual(door.slice(0,3),old.slice(0,3))
  assert.deepEqual(door.slice(4),old.slice(4))
  const path = '/units/uab4302/uab4302_aopen.sca'
  assert.deepEqual(get(after.clips,path),get(before.clips,path))
  assert.equal(get(after.clips,path).tracks[0][0],door[0])
})

test('the cannon charge spins the aim point separately from exhaust and launch', () => {
  const chain = model('xeb2306').joints.slice(3).map(j => j.slice(0,2))
  assert.deepEqual(chain,[['Gun_Barrel',2],['Exhaust',2],['Gun_Muzzle',2],['Muzzle',3]])
  assert.deepEqual(model('xsl0303').joints.slice(13).map(j => j[1]),[4,6,7])
  assert.deepEqual(model('urb2104').joints.slice(5).map(j => j[1]),[4,4])
})

test('four separate generator targets retain their right, up and forward offsets', () => {
  const points = [
    [-1.1384236,2.2210884,.599381792],
    [-.594625704,1.83909624,-1.07684568],
    [1.2825372,1.83919384,.054249656],
    [.77336712,2.22038528,1.05350352],
  ]
  const target = model('ueb1301')
  const bytes = encodeMesh(target)
  assert.deepEqual(target.joints[0][4],[0,0,0])
  for (const [i,expected] of points.entries()) {
    assert.deepEqual(target.joints[i+1].slice(0,2),['Target0'+(i+1),0])
    const p = world(controls(bytes,i+1),[0,0,0,1,0,0,0],.08)
    for (const [axis,x] of expected.entries()) assert.ok(Math.abs(x-p[axis]) < 1e-6)
  }
})

test('the launcher opens at a fixed pivot and reload adds no second pitch', () => {
  const mount = model('xel0306').joints[4]
  const pivot = mount[4]
  const [reload,open] = actions.map(path => get(after.clips,path))
  assert.deepEqual(model('xel0306').joints.slice(11).map(j => j[1]),[4,4,4])
  for (const [clip,count,seconds] of [[reload,106,3.5],[open,46,1.5]]) {
    assert.equal(clip.duration,seconds)
    assert.equal(clip.frames,count)
    assert.equal(clip.tracks.length,1)
    const [[name,samples]] = clip.tracks
    assert.equal(name,'B05_Launcher')
    assert.equal(samples.length,count)
    for (const [i,row] of samples.entries()) {
      if (clip === reload && i > 0) {
        assert.equal(row,null)
        continue
      }
      const t = i/(count-1)
      const angle = clip === open ? -20 * (3*t*t - 2*t*t*t) * Math.PI/180 : 0
      const expected = [...pivot,Math.cos(angle),Math.sin(angle),0,0]
      assert.deepEqual(row.map(Math.fround),expected.map(Math.fround))
    }
  }
})

test('both model writers reject a changed control and keep each firing chain intact', () => {
  const remaining = new Set(Object.keys(slots))
  for (const {path,design,lod,count} of designs(reference,'sim-44')) {
    const id = design.id
    if (!remaining.has(id) || path !== mesh(id)) continue
    const item = model(id)
    const linked = attachments(design,'sim-45')
    const draw = surface(linked,lod,count)
    assert.deepEqual(writeSCM(linked,draw,count),encodeMesh(item))
    const i = slots[id]
    const old = design.bones[i]
    for (const patch of [{name:'Occupied'},{parent:i},{i:0}]) {
      const bones = design.bones.with(i,{...old,...patch})
      assert.throws(() => attachments({...design,bones},'sim-45'),/Invalid (defense|mount)/)
    }
    if (id === 'uab4302') {
      const bones = design.bones.with(2,{...design.bones[2],role:'socket'})
      assert.throws(() => attachments({...design,bones},'sim-45'),/Occupied defense door/)
    }
    if (id === 'xel0306') {
      assert.throws(() => launcherAction(linked,106,false),/Unexpected launcher/)
      assert.throws(() => launcherAction(linked,46,true),/Unexpected launcher/)
    }
    linked.bones[i].name = item.joints[i][0] = 'Missing'
    assert.throws(() => writeSCM(linked,draw,count),/Invalid (defense|mount)/)
    assert.throws(() => encodeMesh(item),/Invalid linked selector/)
    remaining.delete(id)
    if (!remaining.size) break
  }
  assert.equal(remaining.size,0)
})
