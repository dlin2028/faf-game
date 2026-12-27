import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {read} from '../T33/revision.mjs'
import {diagnostic} from './diagnostic.mjs'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')

test('the isolated D, E, F diagnostics start with the measured sim-32 clips and preserve their bindings and clocks',()=>{
  const source=read(import.meta.url,'../T76/interventions-files').filter(r=>r.test==='final1')
  const pins=read(import.meta.url,'clips')
  const clips=diagnostic()
  assert.deepEqual(Object.keys(clips),['D','E','F'])
  assert.deepEqual(pins.map(r=>r.label),Object.keys(clips))
  for(const {label,sim32_sha256,diagnostic_sha256} of pins){
    const {path,previous,variant}=clips[label]
    const before=source.filter(r=>r.label===label)
    assert.equal(before.length,1)
    const {file,sha256,model_source}=before[0]
    assert.equal(model_source,'faf')
    assert.equal(path,'/units/'+file.slice(0,7)+'/'+file)
    assert.equal(sim32_sha256,sha256)
    assert.equal(sha(previous),sha256)
    assert.equal(sha(variant),diagnostic_sha256)
    assert.notEqual(diagnostic_sha256,sha256)
    const offset=variant.readUInt32LE(28)+28
    const frames=variant.readUInt32LE(8)
    assert.equal(variant.readUInt32LE(16),1)
    assert.equal(variant.length,offset+36*frames)
    assert.deepEqual(variant.subarray(0,offset),previous.subarray(0,offset))
    for(let frame=0;frame<frames;frame++){
      const at=offset+36*frame
      assert.deepEqual(variant.subarray(at,at+8),previous.subarray(at,at+8))
      assert.deepEqual(Array.from({length:7},(_,k)=>variant.readFloatLE(at+8+4*k)),[0,0,0,1,0,0,0])
    }
  }
})
