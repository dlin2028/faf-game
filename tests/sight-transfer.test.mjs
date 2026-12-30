import assert from 'node:assert/strict'
import test from 'node:test'
import { compose, join, rotate } from '../spec/v2/evaluate.mjs'
import { scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { relativeRack } from './helpers/rack-orientation.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const f=Math.fround
const id='dra0202',actor=simulationFrames('sim-100')
const points=actor.rig(id),rest=points[8].rest.slice(3)
const stages=table('T464/stages')
const pose=(role,tick,slot)=>stages.find(r=>r.role===role&&+r.poseTick===+tick&&+r.slot===+slot)

test('S52 preserves the firing model and applies both sight controllers in priority order',()=>{
  const anchors=table('T464/anchors')
  assert.equal(anchors.length,8)
  for(const r of anchors){
    const joint=points[+r.slot]
    assert.deepEqual([joint.name,joint.parent],[r.name,+r.parent])
    assert.deepEqual(joint.rest,decode(r.bindXYZ_WXYZ))
    assert.deepEqual(scaled(id,joint.rest),decode(r.scaledXYZ_WXYZ))
  }
  const groups=Map.groupBy(table('T464/aim'),r=>r.role+'/'+r.snapshot)
  assert.equal(groups.size,8)
  for(const rows of groups.values()){
    assert.deepEqual(rows.map(r=>r.controller),['AA','ground'])
    let q=rest
    for(const r of rows){
      const h=decode(r.heading)[0],p=decode(r.pitch)[0]
      const heading=[f(Math.cos(h/2)),0,f(Math.sin(h/2)),0]
      const elevation=[f(Math.cos(-p/2)),f(Math.sin(-p/2)),0,0]
      assert.deepEqual(heading,decode(r.headingWXYZ))
      assert.deepEqual(elevation,decode(r.negativePitchWXYZ))
      assert.deepEqual(q,decode(r.beforeWXYZ))
      q=compose(heading,q)
      assert.deepEqual(q,decode(r.afterHeadingWXYZ))
      q=compose(elevation,q)
      assert.deepEqual(q,decode(r.afterPitchWXYZ))
    }
    const [first]=rows
    assert.deepEqual(q,decode(pose(first.role,first.snapshot,8).localXYZ_WXYZ).slice(3))
  }
})

test('Both launchers inherit the preceding sight rotation, then supply the prior pose on release',()=>{
  const transitions=table('T464/relative')
  assert.equal(transitions.length,14)
  for(const r of transitions){
    assert.equal(+r.sourceTick+1,+r.rackTick)
    const aim=decode(pose(r.role,r.sourceTick,8).localXYZ_WXYZ).slice(3)
    assert.deepEqual(aim,decode(r.previous8WXYZ))
    const rack=relativeRack(rest,aim)
    assert.deepEqual(rack,decode(r.predictedAndObserved5And6WXYZ))
    for(const slot of [5,6]){
      const local=decode(pose(r.role,r.rackTick,slot).localXYZ_WXYZ)
      assert.deepEqual(local,[...scaled(id,points[slot].rest).slice(0,3),...rack])
    }
  }
  assert.equal(stages.length,64)
  for(const r of stages){
    const parent=decode(r.parentXYZ_WXYZ)
    if(+r.slot!==0)assert.deepEqual(parent,decode(pose(r.role,r.poseTick,0).worldXYZ_WXYZ))
    const world=join(decode(r.localXYZ_WXYZ),parent)
    assert.deepEqual(world,decode(r.worldXYZ_WXYZ))
    assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(r.forwardXYZ))
  }
  const arms=Map.groupBy(table('T464/transfer'),r=>r.projectile)
  assert.equal(arms.size,4)
  const changed=[]
  for(const [projectile,pair] of arms){
    assert.equal(pair.length,2)
    for(const r of pair){
      const exit=pose(r.role,+r.birthTick-1,r.slot)
      assert.equal(exit.worldXYZ_WXYZ,r.previousMuzzleXYZ_WXYZ)
      assert.deepEqual(decode(exit.worldXYZ_WXYZ).slice(0,3),decode(r.observedBirthXYZ_WXYZ).slice(0,3))
    }
    if(pair[0].observedBirthXYZ_WXYZ!==pair[1].observedBirthXYZ_WXYZ)changed.push(projectile)
  }
  assert.deepEqual(changed,['10100003','10100007'])
})
