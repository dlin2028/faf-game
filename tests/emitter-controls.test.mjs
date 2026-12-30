import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { chargeInputs, structureModel } from '../generators/model/consumer-controls.mjs'
import { compose, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { inventory, scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { checkActionChanges } from './helpers/signed-actions.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const before=simulationFrames('sim-100'),now=simulationFrames('sim-101')
const source=(name,root)=>root?table(name):inventory(name)

test('Emitter edition reproduces the six independent experiments and keeps the non-owner clear',()=>{
  const actions=new Map(inventory('actions').map(r=>[r.group,r]))
  checkActionChanges(before,now,chargeInputs(source),actions)
  for(const id of [454,457]){
    for(const r of table('T'+id+'/intervention')){
      assert.equal(now.bytes(r.path).length,+r.bytes)
      assert.equal(hash('sha256',now.bytes(r.path)),r.sha256)
      assert(!now.bytes(r.path).equals(before.bytes(r.path)))
    }
  }
  const c=now.action('uab2204','aactivate')
  assert.equal(c.tracks.length,11)
  assert.equal(now.rig('uaa0310').filter(p=>c.tracks.includes(p.name)).length,0)
})

test('The corrected charge path composes fractional opening, aim, terminal hold and parent transforms',()=>{
  const id='uab2204',c=now.action(id,'aactivate')
  const stages=table('T454/control/stages')
  assert.equal(stages.length,60)
  for(const [tick,rows] of Map.groupBy(stages,r=>r.tick)){
    const frames=new Map()
    for(const r of rows){
      const slot=+r.slot,{name,parent,rest}=now.rig(id)[slot],label=tick+'/'+slot
      assert.equal(parent,+r.parent)
      const start=scaled(id,rest)
      assert.deepEqual(start,decode(r.restScaledXYZ_WXYZ),label)
      let local=start
      if(r.sampleXYZ_WXYZ!=='-'){
        const sample=interpolate(c,c.tracks.indexOf(name),decode(r.phase)[0])
        assert.deepEqual(sample,decode(r.sampleXYZ_WXYZ),label)
        const delta=scaled(id,join(sample,inv(rest)))
        assert.deepEqual(delta,decode(r.deltaScaledXYZ_WXYZ),label)
        local=join(delta,start)
      }
      assert.deepEqual(local,decode(r.preAimScaledXYZ_WXYZ),label)
      if(r.aimWXYZ!=='-')local=[...local.slice(0,3),...compose(decode(r.aimWXYZ),local.slice(3))]
      assert.deepEqual(local,decode(r.postAimScaledXYZ_WXYZ),label)
      const origin=parent===-1?decode(r.parentWorldXYZ_WXYZ):frames.get(parent)
      assert.deepEqual(origin,decode(r.parentWorldXYZ_WXYZ),label)
      const world=join(local,origin)
      frames.set(slot,world)
      assert.deepEqual(world,decode(r.worldXYZ_WXYZ),label)
      assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(r.forwardXYZ),label)
    }
  }
})

test('The five primary models supply all 520 sampled static transforms and preserve earlier targets',()=>{
  const stages=table('T457/pair/stages')
  let count=0,changed=0
  for(const r of stages){
    const slot=+r.slot,body=decode(r.bodyXYZ_WXYZ)
    const nowPose=now.evaluate(r.id,slot,body),prior=before.evaluate(r.id,slot,body)
    assert.deepEqual(nowPose.world,decode(r.observedXYZ+' '+r.composedWXYZ))
    assert.deepEqual(nowPose.observed,decode(r.observedXYZ+' '+r.observedForward))
    assert.deepEqual(prior.world,decode(r.projectedSim100XYZ+' '+r.projectedSim100WXYZ))
    count+=Number(r.samples)
    if(nowPose.observed.some((n,i)=>!Object.is(n,prior.observed[i])))changed+=Number(r.samples)
  }
  assert.deepEqual([count,changed],[520,471])
  for(const slot of [0,1,37,38,39,40])assert.deepEqual(now.rig('urb1301')[slot],before.rig('urb1301')[slot])
})

test('An unrelated placement, swapped parent and changed scale cannot acquire a corrected path',()=>{
  const id='uac1101',path='/units/'+id+'/'+id+'_lod0.scm'
  const bones=before.rig(id).map(({name,parent},i)=>({name,parent,i}))
  const record={path,lod:0,design:{path,id,bones}}
  assert.equal(structureModel({...record,lod:1},source).design,record.design)
  const adjusted=structureModel(record,source)
  assert.equal(adjusted.design.artwork,record.design)
  assert.throws(()=>structureModel(adjusted,source),/structure model/)
  for(const change of [{parent:1},{name:'energy_beam_03'}]){
    const r=structuredClone(record)
    Object.assign(r.design.bones[3],change)
    assert.throws(()=>structureModel(r,source),/structure control/)
  }
  const bad=key=>inventory(key).map(r=>r.id===id?{...r,scaleBits:'3d4ccccd'}:r)
  assert.throws(()=>structureModel(record,bad),/structure model/)
})
