import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { models } from '../generators/models.mjs'
import { deployGunship, scoutDescent, surfaceGun } from '../generators/model/deployment.mjs'
import { landing } from '../generators/model/shuttle.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { designGaps, unitLookup } from '../spec/inventory/unit.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const rows = file => readFileSync(new URL('../spec/'+file,import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(row => row.split('\t'))
const changes = new Map(rows('reproduction/sim-40-changes.tsv')
  .map(([file,size,sha]) => [file.slice(7),[+size,sha]]))
const { meshes,clips } = edition('sim-40')
const plan = new Map()
for (const row of (meshes+clips).trimEnd().split('\n')) {
  const item = JSON.parse(row)
  if (changes.has(item.path) || /\/(ura0104|xea0306)_lod0\.scm$/.test(item.path)) plan.set(item.path,item)
}
const mesh = id => plan.get('/units/'+id+'/'+id+'_lod0.scm').joints
function tracks(id,key) {
  const clip = plan.get('/units/'+id+'/'+id+'_'+key+'.sca')
  return new Map(clip.tracks.map(([name,keys]) => {
    const poses = []
    for (const value of keys) poses.push(value ?? poses.at(-1))
    return [name,poses]
  }))
}
const parents = (id,slots) => slots.map(i => mesh(id)[i][1])

test('sim-40 replaces seven level-zero models and five clips with reproducible bytes', () => {
  const prior = models(reference,'sim-39')
  const remaining = new Map(changes)
  let count = 0, solids = 0, actions = 0
  for (const [path,data] of models(reference,'sim-40')) {
    count++
    const [old,bytes] = prior.next().value
    assert.equal(path,old)
    if (data.equals(bytes)) continue
    assert.deepEqual([data.length,hash('sha256',data)],remaining.get(path),path)
    const form = plan.get(path)
    if (form.joints) {
      assert.equal(form.detail,0)
      assert(data.equals(encodeMesh(form)),path)
      solids++
    } else {
      assert(data.equals(encodeClip(form)),path)
      actions++
    }
    remaining.delete(path)
  }
  assert(prior.next().done)
  assert.deepEqual([remaining.size,count,solids,actions],[0,1702,7,5])
})

test('the twenty restored selectors and all existing selectors keep their physical slots', () => {
  const previous = designGaps(unitLookup('sim-39')), next = designGaps(unitLookup('sim-40'))
  const name = item => item.model+' '+item.selector
  const former = new Set(previous.map(name))
  assert(next.every(item => former.has(name(item))))
  const absent = list => list.filter(r => r.referenceSlot === null)
  assert.deepEqual([previous.length,next.length,absent(next).length],[148,128,20])
  assert.deepEqual(absent(next),absent(previous))
  for (const [path,key,,referenceSlot] of rows('inventory/attachment-reference.tsv')) {
    if (!plan.has(path)) continue
    const joints = plan.get(path).joints
    assert.equal(joints.findIndex(([s]) => s === key),referenceSlot === '-' ? -1 : +referenceSlot,key)
  }
})

test('a surface gun can recoil without dragging fixed torpedoes, air launchers or cruise banks', () => {
  assert.deepEqual(parents('uas0201',[3,15,6,7,8,9]),[2,3,0,0,0,0])
  assert.deepEqual(parents('uas0202',[5,11,12,3,4,6,7,13,14,10]),[2,5,5,0,0,3,4,6,7,0])
  assert.deepEqual(parents('ues0202',[20,13,14,15,16,17,18,19]),Array(8).fill(0))
  assert.deepEqual(parents('ues0202',[26,25,24,27,11,28]),[5,5,5,5,8,9])
  assert.deepEqual(parents('xss0203',[5,6,7,8,9]),[0,0,0,2,2])
  assert.deepEqual(parents('uea0305',[3,4,9,10,21,22,19,20]),[0,0,3,4,9,10,8,8])
  const exhausts = mesh('uea0305').slice(11,19)
  assert.deepEqual(exhausts.map(j => j[1]),[1,1,1,1,5,5,5,5])
  assert.equal(new Set(exhausts.map(j => j[2].join(','))).size,8)
})

test('all ten battleship targets clear the water and each of the nine outlets recoils with its rack', () => {
  const points = mesh('ues0302')
  assert.deepEqual(parents('ues0302',[0,3,4,8,6,13,10,5,12,11]),[-1,1,1,2,1,2,2,1,2,2])
  for (const index of [0,3,4,8,6,13,10,5,12,11]) assert(points[index][2][1] > 0,index+' submerged')
  const tips = [29,30,31,32,33,34,35,36,37]
  const racks = parents('ues0302',tips)
  assert.deepEqual(racks,[14,15,16,17,18,19,22,23,24])
  assert.deepEqual(parents('ues0302',racks),[3,3,3,4,4,4,8,8,8])
  assert.deepEqual(parents('ues0302',[44,45,50,51,46,47,48,49,52,53]),[20,20,26,26,21,21,25,25,27,28])
  const wrong = structuredClone(plan.get('/units/ues0302/ues0302_lod0.scm'))
  wrong.joints[30][1] = 16
  assert.throws(() => encodeMesh(wrong),/parent/)
})

test('the opening can lift a surface gun without moving either torpedo rack', () => {
  const joints = mesh('xss0203'), open = tracks('xss0203','aopen')
  const get = i => open.get(joints[i][0])
  assert.deepEqual([...open.keys()],[0,1,2,3,4,5,6,8].map(i => joints[i][0]))
  assert(get(0).every(([x,y,z]) => !x && !y && !z))
  for (const slot of [5,6]) for (const row of get(slot))
    assert.deepEqual(row.slice(0,3).map(Math.fround),joints[slot][4].map(Math.fround))
  const height = get(1).map(row => Math.fround(row[1]))
  assert.equal(height.length,51)
  assert(height.every((y,i) => !i || y > height[i-1]))
  assert.equal(height.at(-1)-Math.fround(joints[1][4][1]),300072*2**-22)
  assert.throws(() => surfaceGun({id:'xss0203'},50),/action/)
})

test('shuttle capacity uses independent supports and nearby small sockets in each reservation', () => {
  const joints = mesh('uea0107'), open = tracks('uea0107','atakeoff01')
  const small = [19,20,21,22,26,27]
  const candidates = joints.filter(([key]) => key.includes('Attachpoint'))
  assert.equal(candidates.length,9)
  assert(!joints.some(([name]) => name.includes('_Clamp')))
  assert.deepEqual(parents('uea0107',[19,20,21,22,23,24,25,26,27]),[0,0,1,1,1,1,1,2,2])
  for (const [key,,,,xyz,q] of [...joints.slice(0,3),...candidates]) {
    const held = open.get(key)
    assert.equal(held.length,56)
    for (const row of held) assert.deepEqual(row.map(Math.fround),[...xyz,...q].map(Math.fround))
  }
  function reserved(index,count) {
    const distance = i => Math.hypot(...joints[i][2].map((v,j) => v-joints[index][2][j]))
    return small.toSorted((a,b) => distance(a)-distance(b)).slice(0,count).sort((a,b) => a-b)
  }
  assert.deepEqual(reserved(23,2),[19,22])
  assert.deepEqual(reserved(25,2),[20,21])
  assert.deepEqual(reserved(24,4),[19,20,21,22])
  assert.equal(joints[26][0],'Left_Attachpoint_sml_03')
  assert.throws(() => landing({id:'uea0107'},55),/landing/)
})

test('scout reaches the bottom clearance before the final animation signal', () => {
  const motion = tracks('ues0103','a001').get('UES0103')
  assert.equal(motion.length,1201)
  for (const [x,,z,...q] of motion) assert.deepEqual([x,z,...q],[0,0,0,1,0,0])
  const depth = motion.filter((_,i) => i%6 === 0).map(row => -.09*row[1])
  assert.equal(depth.length,201)
  assert.equal(depth.filter(d => d < 0).length,16)
  const crossing = n => depth.findIndex(d => d >= n)
  assert.deepEqual([2,4,6,8].map(n => crossing(n-.2)),[150,180,193,200])
  assert.deepEqual([2,4,6,8].map(crossing),[154,182,194,200])
  assert.throws(() => scoutDescent(1200),/descent/)
})

test('the moving air mount keeps its settled pose while projecting descendant heights', () => {
  const tracksByName = tracks('ura0104','aopen')
  const joints = mesh('ura0104')
  for (const i of [5,17,25,57]) {
    const [key,,,,xyz] = joints[i]
    const ys = tracksByName.get(key).map(row => Math.fround(row[1]))
    assert(new Set(ys.slice(0,30)).size > 1)
    assert(ys.slice(30).every(y => y === Math.fround(xyz[1])))
  }
})

test('each gunship deployment changes speed once and holds its deployed coordinate', () => {
  const motion = tracks('xea0306','aunfold')
  const joints = mesh('xea0306')
  for (const [slot,axis,change,stop] of [[4,0,19,40],[5,0,19,40],[6,2,19,34],[9,2,19,34],[8,2,10,31],[19,2,10,31]]) {
    const [key,,,,xyz] = joints[slot]
    const positions = motion.get(key).map(row => Math.fround(row[axis]))
    assert.equal(positions.length,41)
    const speed = (i,j) => (positions[j]-positions[i])/(j-i)
    assert(Math.abs(speed(0,change)-speed(change,stop)) > .1)
    for (const [a,b] of [[0,change],[change,stop]]) {
      for (let i=a; i<b; i++) assert(Math.abs(speed(a,b)-speed(i,i+1)) < .00001)
    }
    assert(positions.slice(stop).every(x => x === Math.fround(xyz[axis])))
  }
  assert.throws(() => deployGunship(42),/length/)
})
