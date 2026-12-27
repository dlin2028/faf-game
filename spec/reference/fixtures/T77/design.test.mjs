import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {encodeMesh} from '../../../forms/reproduction/reproduce.mjs'
import {read} from '../T33/revision.mjs'
import {proposals} from './proposals.mjs'

const designs=proposals()
const sha=b=>createHash('sha256').update(b).digest('hex')

test('T77 generates each measured launcher entirely from the independent sim-30 description',()=>{
  const pins=Object.fromEntries(read(import.meta.url,'launch-inputs').map(r=>[r.item,r.sha256]))
  for(const [name,mesh] of Object.entries(designs))
    assert.equal(sha(encodeMesh(mesh)),pins[name],name)
  assert.equal(new Set(Object.keys(designs).map(k=>pins[k])).size,5)
})

test('only unused supports and outlets may move, with no change to any weighted vertices',()=>{
  const base=designs.S30
  const original=encodeMesh(base),offset=original.readUInt32LE(16)
  const vertices=original.readUInt32LE(24)
  const owners=new Set(Array.from({length:vertices},(_,n)=>original[offset+68*n+64]))
  assert.deepEqual([...owners].sort((a,b)=>a-b),[0,1,5,18])
  const outlets=[25,26,27,28,29,30]
  for(const [key,slots] of [['P1',outlets],['P2',outlets],['P3',[2,3,...outlets]],['P4',[2,3,4,...outlets]]]){
    const mesh=designs[key],encoded=encodeMesh(mesh)
    assert.deepEqual(base.parts,mesh.parts)
    assert.equal(mesh.joints.length,base.joints.length)
    assert.equal(encoded.readUInt32LE(16),offset)
    assert.deepEqual(encoded.subarray(offset),original.subarray(offset))
    for(const [i,joint] of mesh.joints.entries()){
      const before=base.joints[i]
      if(!slots.includes(i)){
        assert.deepEqual(joint,before)
        continue
      }
      assert.ok(!owners.has(i))
      assert.equal(joint[0],before[0])
      assert.equal(joint[3],before[3])
      assert.deepEqual(joint[5],before[5])
      assert.notDeepEqual(joint[4],before[4])
      assert.deepEqual(joint[2],joint[4].map((v,k)=>v+mesh.joints[joint[1]][2][k]))
    }
  }
  assert.deepEqual(designs.P3.joints.slice(25).map(j=>j[1]),[0,2,0,2,0,3])
  assert.deepEqual(designs.P4.joints.slice(25).map(j=>j[1]),[4,2,4,2,4,3])
})
