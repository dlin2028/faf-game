import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {encodeMesh} from '../../../forms/reproduction/reproduce.mjs'
import {read} from '../T33/revision.mjs'
import {proposals} from './proposals.mjs'

const sha = buf=>createHash('sha256').update(buf).digest('hex')

test('all independently encoded proposals keep the original artwork and reproduce trial identities',()=>{
  const trials=read(import.meta.url,'models')
  const designs=proposals()
  assert.deepEqual([...designs.keys()],['S30','C01','C02','C03','C06','C07','C08','C09','C12','C20','C32'])
  assert.deepEqual(trials.map(r=>r.proposal),[...designs.keys()])
  const ids=['uea0001','xsb2301']
  const reference=designs.get('S30')
  const pins=Object.fromEntries(read(import.meta.url,'../T74/inputs').map(r=>[r.item,r.sha256]))
  for(const trial of trials){
    const candidate=designs.get(trial.proposal)
    for(const id of ids){
      const base=reference[id], revised=candidate[id]
      const a=encodeMesh(base), b=encodeMesh(revised)
      assert.equal(sha(a),pins[id])
      assert.equal(sha(b),trial[id+'_sha256'],trial.proposal+' '+id)
      assert.deepEqual(base.parts,revised.parts)
      assert.deepEqual(base.joints.map(j=>j.slice(0,2)),revised.joints.map(j=>j.slice(0,2)))
      assert.equal(a.readUInt32LE(16),b.readUInt32LE(16))
      assert.deepEqual(a.subarray(a.readUInt32LE(16)),b.subarray(b.readUInt32LE(16)))
    }
  }
  assert.equal(new Set(trials.map(r=>r.uea0001_sha256)).size,4)
  assert.equal(new Set(trials.map(r=>r.xsb2301_sha256)).size,7)
  assert.deepEqual(designs.get('C20').uea0001,reference.uea0001)
  assert.deepEqual(designs.get('C32').xsb2301,designs.get('C20').xsb2301)
  assert.deepEqual(designs.get('C32').uea0001,designs.get('C02').uea0001)
})
