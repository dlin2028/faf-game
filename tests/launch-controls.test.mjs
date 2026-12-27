import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {edition,changesBetween} from '../spec/forms/editions.mjs'
import {encodeMesh} from '../spec/forms/reproduction/reproduce.mjs'
import {proposals as pair} from '../spec/reference/fixtures/T75/proposals.mjs'
import {proposals as launcher} from '../spec/reference/fixtures/T77/proposals.mjs'
import {proposals as stationary} from '../spec/reference/fixtures/T78/proposals.mjs'
import {recordsOfArt} from '../tools/forms.mjs'

const sha=buf=>createHash('sha256').update(buf).digest('hex')

test('only the six selected attachment designs change from sim-30',()=>{
  const previous=edition('sim-30')
  const current=recordsOfArt()
  assert.equal(sha(current.clips),sha(previous.clips))
  const models=stationary()
  const selected=[...Object.values(pair().get('C32')),launcher().P4,models.S02,models.S06,models.S09]
  const changes=changesBetween(previous,current).trimEnd().split('\n').filter(Boolean).map(s=>JSON.parse(s))
  assert.deepEqual(changes.map(m=>m.path).sort(),selected.map(m=>m.path).sort())
  const originals=new Map(previous.meshes.trimEnd().split('\n').map(s=>{
    const m=JSON.parse(s)
    return [m.path,m]
  }))
  for(const design of selected){
    const mesh=changes.find(c=>c.path===design.path),base=originals.get(design.path)
    const data=encodeMesh(mesh),before=encodeMesh(base)
    assert.equal(sha(data),sha(encodeMesh(design)),design.path)
    assert.equal(data.length,before.length)
    assert.equal(data.readUInt32LE(16),before.readUInt32LE(16))
    assert.deepEqual(data.subarray(data.readUInt32LE(16)),before.subarray(before.readUInt32LE(16)))
    assert.deepEqual(mesh.parts,base.parts)
    assert.deepEqual(mesh.joints.map(j=>j[0]),base.joints.map(j=>j[0]))
    const moved=mesh.joints.flatMap((j,i)=>j[1]===base.joints[i][1]?[]:[i])
    assert.deepEqual(moved,design.path.includes('/urb0304/')?[25,26,27,28,29,30]:[])
  }
})
