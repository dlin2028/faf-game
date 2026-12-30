import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { isDeepStrictEqual } from 'node:util'
import { yardInputs } from '../generators/model/consumer-controls.mjs'
import { inventory, simulationFrames } from './helpers/attachment-frames.mjs'
import { checkActionChanges } from './helpers/signed-actions.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const before=simulationFrames('sim-103'),now=simulationFrames('sim-104')
const source=(name,root)=>root?table(name):inventory(name)
const stages=table('T479/reference/products/stages').filter(r=>r.arm==='reference')
const ticks=table('T479/reference/products/ticks')

test('The installed shipyard actions reproduce the isolated six-channel correction',()=>{
  const plan=yardInputs(source)
  assert.equal(plan.bindings.length,6)
  assert.deepEqual([...plan.sources.values()],['91','169'])
  checkActionChanges(before,now,plan,plan.actions)
  const changes=table('../../reproduction/sim-104-changes')
  assert.equal(changes.length,2)
  for(const {path,bytes,sha256} of table('T481/intervention')){
    const data=now.bytes(path)
    assert.equal(data.length,+bytes)
    assert.equal(hash('sha256',data),sha256)
    assert.deepEqual(changes.find(r=>r.path==='content'+path),{path:'content'+path,bytes,sha256})
  }
  const held='/units/uel0309/uel0309_aopen.sca'
  assert(now.bytes(held).equals(before.bytes(held)))
})

test('Missing slots, a swapped channel or a different contributing parent invalidate the inputs',()=>{
  const alter=fn=>yardInputs((name,root)=>{
    const rows=source(name,root)
    return name==='T479/reference/products/minimal-inputs'?fn(rows):rows
  })
  assert.throws(()=>alter(rows=>rows.slice(0,-1)),/Incomplete event controls/)
  assert.throws(()=>alter(rows=>[...rows.slice(3),...rows.slice(0,3)]),/event channel order/)
  assert.throws(()=>alter(rows=>rows.map((r,i)=>i===4?{...r,parent:'3'}:r)),/attachment on uel0309 at 5/)
})

function pose(frames,tick) {
  const {id,fittedWaterPhase:water,fittedOpenPhase:open}=tick
  const body=decode(tick.bodyXYZ_WXYZ),layers=[]
  if(water!=='-')layers.push([frames.action(id,'awheels'),+water])
  if(open!=='-')layers.push([frames.action(id,'aopen'),+open])
  return (slot,reverse=false)=>frames.evaluate(id,slot,body,reverse?layers.toReversed():layers)
}

test('Product locals and world poses agree before, during and after release',()=>{
  assert.equal(stages.length,89)
  for(const r of stages){
    const tick=ticks.find(t=>t.id===r.id && t.tick===r.tick)
    const point=pose(now,tick)(+r.slot)
    const label=r.id+' tick '+r.tick+' slot '+r.slot
    assert.deepEqual(point.local,decode(r.local2==='-'?r.local1:r.local2),label)
    assert.deepEqual(point.world,decode(r.worldXYZ_WXYZ),label)
    assert.deepEqual(point.observed,decode(r.observedXYZ_forward),label)
  }
})

test('Inherited controls account for 574 prior misses and reversing the two UEF layers breaks 138 samples',()=>{
  const slots={ual0309:[0,1,2,4,9],uel0309:[0,3,4,5,6,13,14,15]}
  let total=0,changed=0,wrongOrder=0
  for(const t of ticks){
    const current=pose(now,t),prior=pose(before,t)
    let misses=0,reversed=0
    for(const slot of slots[t.id]){
      const {observed}=current(slot)
      if(!isDeepStrictEqual(observed,prior(slot).observed))misses++
      if(!isDeepStrictEqual(observed,current(slot,true).observed))reversed++
      total++
    }
    assert.equal(slots[t.id].length,+t.points)
    assert.equal(misses,+t.differences)
    assert.equal(reversed,t.reversedOrderMisses==='-'?0:+t.reversedOrderMisses)
    changed+=misses
    wrongOrder+=reversed
  }
  assert.deepEqual([ticks.length,total,changed,wrongOrder],[222,1446,574,138])
})
