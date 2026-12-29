import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { eventInputs } from '../generators/model/event-controls.mjs'
import { contactMotion } from '../generators/model/contact-actions.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { clip, compose, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { inventory, scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const before=simulationFrames('sim-94'), now=simulationFrames('sim-95')
const source=(name,root)=>root ? table(name) : inventory(name)
const plan=eventInputs(source)
const actions=new Map(inventory('actions').map(r=>[r.group,r]))
const f=Math.fround

test('sim-95 changes only the measured channels and six air points, with one new clock',()=>{
  const affected=new Set([...plan.anchors.map(r=>'/units/'+r.id+'/'+r.id+'_lod0.scm'),...plan.reads])
  const delta=table('../../reproduction/sim-95-changes')
  assert.equal(delta.length,30)
  assert.deepEqual(new Set(delta.map(r=>r.path.slice(7))),affected)
  assert.deepEqual([...plan.additions],[actions.get('298').clip])
  for(const {path,bytes,sha256} of delta){
    const key=path.slice(7),body=now.bytes(key),prior=before.bytes(key)
    assert.equal(body.length,+bytes)
    assert.equal(hash('sha256',body),sha256,path)
    if(plan.additions.has(key))assert.equal(prior,null)
    else assert(!body.equals(prior))
  }
  for(const [id,points] of Map.groupBy(plan.anchors,r=>r.id)){
    const a=before.rig(id),b=now.rig(id)
    const changed=a.flatMap((r,i)=>{
      assert.equal(r.name,b[i].name)
      assert.equal(r.parent,b[i].parent)
      return r.rest.some((v,k)=>!Object.is(v,b[i].rest[k]))?[i]:[]
    })
    assert.deepEqual(changed,points.map(r=>+r.slot))
  }
  const path=actions.get('298').clip
  const motion=contactMotion(path,61,2,'sim-95')
  assert(writeSCA(61,2,motion).equals(now.bytes(path)))
  assert.throws(()=>contactMotion(path,60,2,'sim-95'),/clock/)
  assert.throws(()=>contactMotion(path,61,1.9,'sim-95'),/clock/)
})

test('Recompute every signed control and preserve earlier unrelated tracks byte for byte',()=>{
  for(const [path,bindings] of Map.groupBy(plan.bindings,r=>r.clip)){
    const c=clip(now.bytes(path))
    const group=plan.sources.get(path), action=actions.get(group)
    assert.equal(c.frames,+action.frames)
    assert.equal(c.seconds,decode(action.secondsBits)[0])
    const prev=before.bytes(path)
    const old=prev ? clip(prev) : null
    const byName=new Map(bindings.map(b=>[b.name,b.sha256]))
    const order=old?.tracks??[]
    assert.deepEqual(c.tracks,[...order,...bindings.map(r=>r.name).filter(n=>!order.includes(n))],path)
    for(const [index,name] of c.tracks.entries()){
      const samples=Buffer.alloc(c.frames*28)
      for(let i=0;i<c.frames;i++){
        const row=c.key(index,i)
        if(!byName.has(name))assert.deepEqual(row,old.key(index,i))
        row.forEach((x,k)=>samples.writeFloatLE(x,i*28+k*4))
      }
      if(byName.has(name))assert.equal(hash('sha256',samples),byName.get(name),path+' '+name)
    }
  }
})

test('A single sign change is rejected even when the rotation represents the same pose',()=>{
  const signed=table('T401/signed')
  assert.equal(signed.length,12)
  for(const r of signed){
    const data=Buffer.from(now.bytes(r.clip)),c=clip(data)
    const entry={version:5,vpath:r.clip,frame_count:c.frames,duration_seconds:c.seconds}
    checkSca(entry,data,'sim-95')
    const frame=Number(r.reversedAtFrame.split(',')[0])
    const index=c.tracks.indexOf(r.selector)
    assert(index>=0)
    const offset=data.readUInt32LE(28)+36+index*28+frame*(8+28*c.tracks.length)
    for(let i=0;i<4;i++)data[offset+15+4*i]^=128
    assert.throws(()=>checkSca(entry,data,'sim-95'),/signed rotation channel mismatch/)
  }
})

test('S09 uses the preceding skin for both sampled water decisions',()=>{
  for(const tick of [17532,17558]){
    const base='T396/S09-'+tick
    const stages=table(base+'-stages')
    for(const r of stages){
      const frames=r.variant==='reference'?now:before
      const {world,local}=frames.evaluate('xsa0303',+r.slot,decode(r.bodyXYZ_WXYZ))
      assert.deepEqual(local,decode(r.localXYZ_WXYZ))
      assert.deepEqual(world,decode(r.composedXYZ_WXYZ))
      assert.equal(world[1],+r.worldY)
    }
    for(const r of table(base+'-water')){
      const rows=stages.filter(t=>t.slot===r.slot&&(t.variant==='reference')===(r.variant==='reference'))
      const prior=rows.find(t=>t.pose==='previous')
      assert.equal(prior.worldY,r.worldY)
      assert.equal(+r.surface-Number(prior.worldY),+r.depth)
      assert.equal(+r.depth<0?'above':'shallow',r.route)
    }
  }
})

test('S09 only the tail crosses terrain on the two measured XSA0402 skins',()=>{
  const rows=table('T404/S09-17947-terrain')
  assert.equal(rows.length,16)
  for(const set of Map.groupBy(rows,r=>r.variant+r.pose).values()){
    assert.deepEqual(set.map(r=>Number(r.slot)),[4,5,2,3])
    for(const r of set){
      const frames=r.variant==='reference'?now:before
      const {local,world}=frames.evaluate('xsa0402',+r.slot,decode(r.bodyXYZ_WXYZ))
      assert.deepEqual(local,decode(r.localXYZ_WXYZ))
      assert.deepEqual(world,decode(r.worldXYZ_WXYZ))
      assert.equal(world[1],+r.worldY)
      assert.equal(f(world[1]-Number(r.floorY)),+r.clearance)
      assert.equal(+r.enabled,1)
      assert.equal(+r.clearance<0,r.slot==='3'&&frames===now)
      assert.equal(+r.notifiedInSnapshot,Number(+r.clearance<0))
    }
  }
})

function checkStages(group,rows,count){
  const {id,clip:path}=actions.get(group)
  const c=clip(now.bytes(path))
  assert.equal(rows.length,count)
  for(const r of rows){
    const b=now.rig(id)[+r.slot]
    assert.equal(b.parent,+r.parent)
    const binding=plan.bindings.find(t=>t.clip===path&&t.slot===r.slot)
    const idx=c.tracks.indexOf(binding?.name??b.name)
    assert(idx>=0,group+'/'+r.slot)
    const phase=r.phase?decode(r.phase)[0]:r.rateTimePhase==='constant'?0:
      decode(r.rateTimePhase??r.timeRatePhase).at(-1)
    const key=interpolate(c,idx,phase),rest=scaled(id,b.rest),delta=scaled(id,join(key,inv(b.rest)))
    const motion=join(delta,rest)
    assert.deepEqual(key,decode(r.keyXYZ_WXYZ))
    assert.deepEqual(rest,decode(r.scaledRest??r.scaledRestXYZ_WXYZ))
    assert.deepEqual(delta,decode(r.deltaXYZ_WXYZ))
    if(r.motionLocalXYZ_WXYZ)assert.deepEqual(motion,decode(r.motionLocalXYZ_WXYZ))
    const aim=r.fittedAimWXYZ??r.fittedPitchWXYZ
    let local=motion
    if(aim&&aim!=='-')local=[...motion.slice(0,3),...compose(decode(aim),motion.slice(3))]
    if(r.controller&&r.controller!=='-'){
      // At these two stages the engine supplies a pitch or follower result.
      assert.equal(group,'181')
      assert.equal(r.controller,r.slot==='15'?'pitch':'follows15')
      local=decode(r.observedLocalXYZ_WXYZ)
    }
    assert.deepEqual(local,decode(r.afterAimXYZ_WXYZ??r.localXYZ_WXYZ??r.observedLocalXYZ_WXYZ))
    const world=join(local,decode(r.parentXYZ_WXYZ))
    assert.deepEqual(world,decode(r.worldXYZ_WXYZ))
    if(r.forwardXYZ)assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(r.forwardXYZ))
    if(group==='181'&&r.slot==='31'){
      assert.deepEqual([...world.slice(0,3),...rotate([0,0,1],world.slice(3))],decode(r.measuredXYZ_forward))
      assert.notEqual(r.measuredXYZ_forward,r.end401XYZ_forward)
    }
  }
}

test('Compose fractional local and world outputs with measured parent and aim inputs',()=>{
  checkStages('437',table('T394/aa-stages'),24)
  checkStages('272',table('T397/stages').filter(r=>r.side==='reference'),4)
  checkStages('282',table('T399/urs0303-282-emitter-stages').filter(r=>r.variant==='reference'),3)
  checkStages('283',table('T400/urs0303-283-emitter-stages'),6)
  checkStages('181',table('T401/pitch/stages'),6)
  checkStages('304',table('T402/S50-21873-stages').filter(r=>r.arm==='reference'&&r.pose==='prior'),3)
  checkStages('298',table('T403/S50-21965-stages').filter(r=>r.arm==='reference'),10)
})

test('Missing, duplicate, reparented and mutated inputs cannot silently change the event selection',()=>{
  for(const [target,change] of [
    ['T396/S09-17558-anchors',rows=>rows.slice(0,1)],
    ['T404/anchors',rows=>rows.toReversed()],
    ['T403/animation-timing',rows=>[{...rows[0],duration_seconds:'1'}]],
    ['T401/pitch/inputs',rows=>rows.concat(rows[0])],
    ['T401/eighth/inputs',rows=>[{...rows[0],parent:'1'}]],
    ['T403/values',rows=>rows.slice(1)],
  ])assert.throws(()=>eventInputs((name,root)=>{
    const rows=source(name,root)
    return name===target?change(rows):rows
  }),undefined,target)
})
