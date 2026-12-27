import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {encodeMesh} from '../../../forms/reproduction/reproduce.mjs'
import {read} from '../T33/revision.mjs'
import {proposals} from './proposals.mjs'

const sha=b=>createHash('sha256').update(b).digest('hex')
const pins=Object.fromEntries(read(import.meta.url,'stationary-inputs').map(r=>[r.item,r.sha256]))
const designs=proposals()

test('every trial is reproducible from sim-30, including the unsuccessful couplings',()=>{
  assert.equal(Object.keys(designs).length,12)
  for(const [label,m] of Object.entries(designs)){
    const base=designs[m.path.split('/')[2].toUpperCase()]
    const original=encodeMesh(base),bytes=encodeMesh(m)
    assert.equal(sha(bytes),pins[label],label)
    assert.deepEqual(m.parts,base.parts)
    assert.deepEqual(m.joints.map(j=>j.slice(0,2)),base.joints.map(j=>j.slice(0,2)))
    assert.equal(bytes.length,original.length)
    const offset=original.readUInt32LE(16)
    assert.equal(bytes.readUInt32LE(16),offset)
    assert.deepEqual(bytes.subarray(offset),original.subarray(offset))
  }
})

test('the new root frames leave direct child rest positions within one rounding step',()=>{
  for(const key of ['S01','S02','S05','S06','S07','S08']){
    const {joints}=designs[key]
    const old=designs[key<'S03'?'UEB0304':'XRB2308'].joints
    for(const [i,j] of joints.entries()){
      if(!i)continue
      if(j[1]!==0)assert.deepEqual(j,old[i])
      else {
        assert.equal(j[3],0)
        assert.deepEqual(j[5],[joints[0][5][0],-joints[0][5][1],0,0])
        for(const [k,value] of j[2].entries())
          assert.ok(Math.abs(value-old[i][2][k])<=2**-23*Math.max(1,Math.abs(old[i][2][k])))
      }
    }
  }
})
