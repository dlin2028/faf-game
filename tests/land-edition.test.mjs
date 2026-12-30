import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { landActionInputs } from '../generators/model/consumer-controls.mjs'
import { model } from '../spec/v2/evaluate.mjs'
import { inventory, simulationFrames } from './helpers/attachment-frames.mjs'
import { checkActionChanges } from './helpers/signed-actions.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const before=simulationFrames('sim-102'),now=simulationFrames('sim-103')
const source=(name,root)=>root?table(name):inventory(name)
const plan=landActionInputs(source)

test('Sim-103 changes only the measured model and action paths in its change list',()=>{
  const changes=table('../../reproduction/sim-103-changes')
  const models=table('T473/verification')
  const paths=new Set([...models.map(r=>r.model),...plan.sources.keys()])
  assert.deepEqual([changes.length,models.length,paths.size],[151,137,151])
  const added=[]
  for(const r of changes){
    assert(r.path.startsWith('content/'))
    const path=r.path.slice('content'.length)
    assert(paths.delete(path),path)
    const current=now.bytes(path),old=before.bytes(path)
    assert.equal(current.length,+r.bytes)
    assert.equal(hash('sha256',current),r.sha256,path)
    if(old) assert(!current.equals(old),path)
    else added.push(path)
  }
  assert.equal(paths.size,0)
  assert.equal(added.length,4)
  assert.deepEqual(new Set(added.filter(p=>p.endsWith('.sca'))),plan.additions)
  for(const r of models){
    const data=now.bytes(r.model),rig=model(data)
    assert.equal(hash('sha256',data),r.generatedSHA256)
    assert.equal(rig.length,+r.slots,r.model)
    const point=rig[+r.slot]
    assert.equal(point.parent,+r.parent)
    assert.deepEqual(point.rest,decode(r.measuredXYZ_WXYZ),r.model)
    for(const reads of [r.positiveOrdinary,r.positiveProbe])
      assert(reads.split(',').every(n=>+n>0),r.model)
  }
})

test('The 53 land channels keep signed samples, action clocks and unaffected tracks',()=>{
  assert.equal(plan.sources.size,14)
  assert.equal(plan.bindings.length,53)
  assert.deepEqual([...plan.additions].map(path=>plan.sources.get(path)),['230','329'])
  checkActionChanges(before,now,plan,plan.actions,new Map([['375/XSB2108','xsb2108']]))
})

test('An opening track cannot use the wrong contributing parent',()=>{
  const moved=(name,root)=>source(name,root).map(r=>
    name==='T465/pair/all-inputs' && r.slot==='12'?{...r,parent:'0'}:r)
  assert.throws(()=>landActionInputs(moved),/Unexpected event attachment on xea0306 at 12/)
})
