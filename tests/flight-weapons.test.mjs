import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { hash } from 'node:crypto'
import { designs, models } from '../generators/models.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { designGaps, unitLookup } from '../spec/inventory/unit.mjs'

const reference = fileURLToPath(new URL('../spec/reference/', import.meta.url))
const units = ['uaa0310','ues0203','ura0204','xsa0204','xaa0306']
function layouts(version) {
  const records = new Map()
  for (const {design,lod} of designs(reference,version)) {
    if (lod === 0 && units.includes(design.id)) records.set(design.id,design.bones)
  }
  return records
}
const prior = layouts('sim-40')
const current = layouts('sim-41')
const carrier = current.get('uaa0310')

test('the carrier can fire to either side without turning its beam or aircraft', () => {
  const old = prior.get('uaa0310')
  assert.equal(carrier[4].name,'Left_Turret01')
  assert.deepEqual(carrier[0].rotation,old[4].rotation)
  for (const i of [13,14,15]) {
    assert.equal(carrier[i].parent,0)
    assert.deepEqual(carrier[i].rotation,old[i].rotation)
    assert.deepEqual(carrier[i].local,old[i].local)
  }
  for (const [yaw,...tips] of [[4,29],[6,33],[1,24],[3,28],[5,30,31,32],[2,26,27,25]]) {
    assert.equal(carrier[yaw].parent,0)
    assert.equal(carrier[yaw+6].parent,yaw)
    for (const i of tips) assert.equal(carrier[i].parent,yaw+6)
  }
})

test('each tracking pair has two different neutral discharge points in rack order', () => {
  for (const [i,z] of [[31,-.2955873],[32,.3048227],[27,-.4577841],[25,.4214589]]) {
    assert.ok(Math.abs(carrier[i].rest[2]*.04-z) < 0.00001)
  }
  for (const [i,x] of [[16,-6.96242],[17,6.83246],[30,-13.453373],[26,13.42338]]) {
    assert.ok(Math.abs(carrier[i].rest[0]*.04-x) < 0.00001)
  }
})

test('torpedo aircraft resolve repeated and alternating release selectors', () => {
  for (const [id,names,slots] of [
    ['ura0204',['TorpedoL','TorpedoR'],[3,2,3,2,3]],
    ['xsa0204',['Torpedo'],[5,5]],
    ['xaa0306',['Torpedo_Muzzle'],[1,1,1,1,1,1]],
  ]) {
    const bones = current.get(id)
    for (const [i,slot] of slots.entries()) {
      assert.equal(bones[slot].name,names[i%names.length])
      assert.equal(bones[slot].parent,0)
    }
  }
  assert.ok(current.get('ura0204')[3].rest[0] < 0)
  assert.ok(current.get('ura0204')[2].rest[0] > 0)
  assert.ok(current.get('xsa0204')[0].local[2] < -.54)
  assert.equal(current.get('xaa0306')[4].name,'Exhaust')
})

test('submerged acquisition uses the target root and keeps both projectile paths intact', () => {
  const target = current.get('ues0203')
  assert.deepEqual(target[0].local,[-.000248184428,1.99100006,0].map(Math.fround))
  assert.deepEqual(target[0].rotation,carrier[0].rotation)
  for (const [i,b] of target.entries()) {
    if (!i) continue
    assert.equal(b.parent,prior.get('ues0203')[i].parent)
    assert.deepEqual(b.local,prior.get('ues0203')[i].local)
  }
})

test('every aircraft selector occupies its reference slot, including reversed rack order', () => {
  const previous = designGaps(unitLookup('sim-40'))
  const next = designGaps(unitLookup('sim-41'))
  const absent = list => list.filter(r => r.referenceSlot === null)
  assert.deepEqual([previous.length,next.length,absent(next).length],[128,107,20])
  assert.deepEqual(absent(next),absent(previous))
  const paths = new Map(units.map(id => ['/units/'+id+'/'+id+'_lod0.scm',current.get(id)]))
  const rows = readFileSync(new URL('../spec/inventory/attachment-reference.tsv',import.meta.url),'utf8')
  for (const row of rows.trimEnd().split(/\r?\n/).slice(1)) {
    const [path,name,,slot] = row.split('\t')
    if (paths.has(path))
      assert.equal(paths.get(path).findIndex(b => b.name === name),slot === '-' ? -1 : +slot,name)
  }
})

test('sim-41 changes only the five specified models and both writers agree', () => {
  const prior = models(reference,'sim-40')
  const paths = new Set(units.map(id => '/units/'+id+'/'+id+'_lod0.scm'))
  const records = edition('sim-41').meshes.trimEnd().split('\n').map(JSON.parse)
  const plan = new Map(records.filter(r => paths.has(r.path)).map(r => [r.path,r]))
  const rows = readFileSync(new URL('../spec/reproduction/sim-41-changes.tsv',import.meta.url),'utf8')
  const changes = new Map(rows.trimEnd().split(/\r?\n/).slice(1).map(row => {
    const [path,size,sha] = row.split('\t')
    return [path.slice(7),[+size,sha]]
  }))
  assert.deepEqual(new Set(changes.keys()),paths)
  let count = 0
  for (const [path,bytes] of models(reference,'sim-41')) {
    const [before,old] = prior.next().value
    assert.equal(before,path)
    count++
    if (bytes.equals(old)) continue
    assert.ok(paths.delete(path),path)
    assert.deepEqual([bytes.length,hash('sha256',bytes)],changes.get(path))
    assert.ok(bytes.equals(encodeMesh(plan.get(path))),path)
  }
  assert.ok(prior.next().done)
  assert.deepEqual([paths.size,count],[0,1702])
})
