import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { attachments } from '../generators/model/frames.mjs'
import { writeSCM } from '../generators/model/format.mjs'
import { attachmentMotion } from '../generators/model/openings.mjs'
import { surface } from '../generators/model/surface.mjs'
import { designs, models } from '../generators/models.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { compile } from '../spec/inventory/catalog.mjs'
import { checkSca, checkScm } from '../spec/inventory/generated-models.mjs'
import { designGaps, unitLookup } from '../spec/inventory/unit.mjs'
import { controls, world } from '../spec/reference/fixtures/T82/frame.mjs'
import { catalog } from '../spec/reproduction/desktop.mjs'

const reference = fileURLToPath(new URL('../spec/reference/', import.meta.url))
const table = file => readFileSync(new URL('../spec/'+file, import.meta.url), 'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(line => line.split('\t'))
const changes = table('reproduction/sim-38-changes.tsv')
const updated = new Map(changes.map(([path,n,sha256]) => [path.slice(7), { bytes: +n, sha256 }]))
const current = edition('sim-38')
const prior = edition('sim-37')
function selected(edition) {
  const files = new Map()
  for (const family of ['meshes','clips']) {
    for (const source of edition[family].trimEnd().split('\n')) {
      const row = JSON.parse(source)
      if (updated.has(row.path)) files.set(row.path, row)
    }
  }
  return files
}
const records = selected(current)
const pathOf = id => '/units/'+id+'/'+id+'_lod0.scm'
const mesh = id => records.get(pathOf(id))

test('the sixteen changes reproduce independently and retain the original drawings', () => {
  assert.equal(updated.size, 16)
  const old = selected(prior)
  const base = models(reference, 'sim-37')
  const inventory = new Map(compile(reference, 'sim-38').files.map(r => [r.vpath,r]))
  const changed = new Set()
  let count = 0
  for (const [path, bytes] of models(reference, 'sim-38')) {
    const [original, previous] = base.next().value
    assert.equal(path, original)
    count++
    if (previous.equals(bytes)) continue
    const form = records.get(path)
    assert(form, path)
    const expected = updated.get(path)
    assert.equal(bytes.length, expected.bytes)
    assert.equal(hash('sha256', bytes), expected.sha256)
    if (form.joints) {
      assert.deepEqual(form.parts, old.get(path).parts)
      assert.deepEqual(form.scale, old.get(path).scale)
      assert(bytes.equals(encodeMesh(form)), path)
      checkScm(inventory.get(path), bytes)
    } else {
      assert.equal(form.frames, old.get(path).frames)
      assert.equal(form.duration, old.get(path).duration)
      assert(bytes.equals(encodeClip(form)), path)
      checkSca(inventory.get(path), bytes)
    }
    changed.add(path)
  }
  assert.equal(count, 1702)
  assert(base.next().done)
  assert.deepEqual(changed, new Set(updated.keys()))
  const before = catalog('sim-37')
  const after = catalog('sim-38')
  assert.equal(after.files.length, 6486)
  for (const [i,row] of before.files.entries()) {
    const replacement = updated.get(row.path.slice(7))
    const revision = row.source === 'reproduction' ? after.revision : row.revision
    const delta = replacement ? { ...replacement, reference: 'spec/reproduction/sim-38-changes.tsv' } : {}
    assert.deepEqual(after.files[i], { ...row, revision, ...delta })
  }
})

test('weapon ports replace temporary supports without filling absent reference names', () => {
  const key = row => row.model + '#' + row.selector
  const before = designGaps(unitLookup('sim-37'))
  const after = designGaps(unitLookup('sim-38'))
  const gaps = new Set(after.map(key))
  assert.equal(before.length, 181)
  assert.equal(gaps.size, 176)
  assert.deepEqual(before.filter(row => row.referenceSlot === null), after.filter(row => row.referenceSlot === null))
  const placed = before.filter(row => !gaps.has(key(row)))
  assert.equal(placed.length, 5)
  for (const { model, selector, referenceSlot } of placed) {
    assert.equal(model, pathOf('xes0307'))
    assert.equal(records.get(model).joints[referenceSlot][0], selector)
  }
  const ship = mesh('xes0307').joints
  assert.deepEqual([10,8,9,7].map(i => ship[i][0]), ['Projectile01','Projectile04','Projectile02','Projectile03'])
  assert.deepEqual([14,15,16,17,18].map(i => ship[i][1]), [4,4,5,6,6])
  assert(!ship.some(([label]) => label === 'Front_Turret01_Barrel'))
  assert(!mesh('xea3204').joints.some(([label]) => label === 'AttachPoint'))
})

const f = Math.fround
function advance([a,b,c,d], [w,x,y,z]) {
  const mul = (s,t) => f(s*t)
  return [
    f(f(f(mul(a,w)-mul(b,x))-mul(c,y))-mul(d,z)),
    f(f(f(mul(a,x)+mul(b,w))+mul(c,z))-mul(d,y)),
    f(f(f(mul(a,y)+mul(c,w))+mul(d,x))-mul(b,z)),
    f(f(f(mul(a,z)+mul(d,w))+mul(b,y))-mul(c,x)),
  ]
}


test('all 48 ship placements match the T83 measurements in position and orientation', () => {
  const bytes = encodeMesh(mesh('xes0307'))
  const samples = table('reference/fixtures/T83/flight-observations.tsv')
  const pose = (place,tick,id,source='R') => samples.find(([p,m,t,e]) =>
    p === place && m === source && +t === tick && +e === id).slice(7).map(f)
  const aim = pose('fixed',8,1342177281,'S31').slice(3)
  for (const place of ['fixed','near','east','west']) for (const tick of [8,43,50]) {
    const hull = pose(place,tick,81)
    for (const [i,slot] of [14,15,17,18].entries()) {
      const chain = controls(bytes,slot)
      assert.equal(chain.length,4)
      chain[2].rotation = advance(chain[2].rotation,aim)
      assert.deepEqual(world(chain,hull,.085),pose(place,tick,1342177281+i))
    }
  }
})

test('a reviewed skin requires complete neutral frames in both encoders', () => {
  const path = pathOf('xes0307')
  const candidates = Array.from(designs(reference, 'sim-38'))
  const { design,count } = candidates.find(r => r.path === path)
  const drawing = surface(design,0,count)
  const change = (slot,edited) => ({ ...design, bones: design.bones.with(slot,{ ...design.bones[slot], ...edited }) })
  assert.throws(() => writeSCM(change(10,{ parent: 6 }),drawing,count), /Invalid attachment/)
  assert.throws(() => writeSCM(change(16,{ rest: [0,0,0] }),drawing,count), /Inconsistent bind/)
  assert.throws(() => writeSCM({ ...design, linked: false },drawing,count), /Weighted compound control/)
  const side = candidates.find(r => r.path === pathOf('url0402'))
  const rig = side.design
  const reparented = attachments({ ...rig, bones: rig.bones.with(2, { ...rig.bones[2], parent: 1 }) })
  assert.throws(() => writeSCM(reparented, surface(rig,0,side.count), side.count), /Invalid attachment/)
  const record = structuredClone(mesh('xes0307'))
  record.joints[16][1] = 6
  assert.throws(() => encodeMesh(record), /Invalid linked parent/)
  record.joints[16][1] = 5
  record.joints[16][2][0]++
  assert.throws(() => encodeMesh(record), /Inconsistent joint position/)
})

const action = (id, name) => records.get('/units/'+id+'/'+id+'_'+name+'.sca')
const held = clip => clip.tracks.filter(([,keys]) => keys.slice(1).every(v => v === null)).map(([name]) => name)

test('opening panels leave factory anchors and repair sockets under their own controllers', () => {
  const cover = action('uel0401','aactivate')
  assert.deepEqual(held(cover), ['UEL0401','Rear_Core','Bay_Lower','Ramp','Build_Attachpoint'])
  assert.equal(cover.tracks.at(-1)[0], 'Bay_Cover')
  assert.deepEqual(held(action('ues0401','aopen')), ['UES0401'])
  assert.deepEqual(held(action('ues0401','aopen02')), ['UES0401'])
  assert.deepEqual(held(action('xea0002','aopen01')),
    ['XEA0002','Turret_Pivot','Turret_Barrel01','Turret_Barrel02','Turret_Barrel_Muzzle'])
  for (const id of ['xeb0104','xeb0204']) {
    const doors = action(id,'aopen')
    assert.deepEqual(held(doors), [id.toUpperCase(),'B01','B04_Tower'])
    assert.deepEqual(doors.tracks.slice(3).map(([name]) => name), ['B03_Door','B02_Door'])
    assert.deepEqual(mesh(id).joints.slice(5).map(([name,parent]) => [name,parent]),
      [['AttachSpecial01',1],['AttachSpecial02',1]])
  }
  const arm = mesh('uel0301').joints
  assert.deepEqual(arm[18].slice(0,2), ['AttachPoint',0])
  assert.deepEqual(arm[19].slice(0,2), ['AttachSpecial01',3])
  const walk = action('uel0301','awalk01')
  const torso = walk.tracks.find(([name]) => name === 'Torso')[1]
  assert.deepEqual(torso[0].map(f), [...arm[3][4],...arm[3][5]])
  assert(torso.some(row => row && row[1] > torso[0][1]))
  assert(!walk.tracks.some(([name]) => name.startsWith('Attach')))
})

test('the silo lift samples a single binary32 interval before relative playback', () => {
  const lift = action('xeb2402','aopen01')
  assert.throws(() => attachmentMotion(lift.path,50), /Unexpected opening duration/)
  assert.deepEqual(held(lift), ['XEB2402','Attachpoint01'])
  const heights = lift.tracks[1][1].map(key => f(key[1]))
  const y0 = f(1.939052582), travel = f(30.96414185) - y0
  for (const [i,height] of heights.entries()) {
    const u = i * f(1/50)
    assert.equal(height, f(y0 + travel * (u*u*(3-2*u))))
    if (i) assert(height > heights[i-1])
  }
  for (const i of [12,24]) {
    const u = i/50
    assert.notEqual(heights[i], f(y0 + travel * (u*u*(3-2*u))))
  }
})
