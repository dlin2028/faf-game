import assert from 'node:assert/strict'
import test from 'node:test'
import { hash } from 'node:crypto'
import { diveInputs, receivingInputs } from '../generators/model/consumer-controls.mjs'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { clip, compose, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { inventory, scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { checkActionChanges } from './helpers/signed-actions.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const before=simulationFrames('sim-97'),now=simulationFrames('sim-98')
const source=(name,root)=>root ? table(name) : inventory(name)
const actions=new Map(inventory('actions').map(r=>[r.group,r]))
const reader=variant=>variant==='reference' ? now : before
const f=Math.fround

test('Consumer controls preserve sample order and signed values on nine actions',()=>{
  const dive=diveInputs(source),other=receivingInputs(source)
  assert.deepEqual([...dive.sources.values(),...other.sources.values()],['186','187','51','86','87','88','198','273','423'])
  for(const plan of [dive,other])checkActionChanges(before,now,plan,actions)
  for(const group of ['200','274']){
    const path=actions.get(group).clip
    assert(now.bytes(path).equals(before.bytes(path)))
  }
})

for(const [group,name] of [['86','Lug3'],['186','B03'],['187','Back_Panel'],['198','Lug3'],['198','Lug4']]){
  test('The sign boundary for '+group+' '+name+' requires the whole measured track',()=>{
    const path=actions.get(group).clip
    const b=now.bytes(path),c=clip(b),index=c.tracks.indexOf(name)
    assert(index>=0)
    const entry={vpath:path,version:b.readUInt32LE(4),frame_count:c.frames,duration_seconds:c.seconds}
    checkSca(entry,b,'sim-98')
    assert.throws(()=>checkSca(entry,b,'sim-97'),/rotation sign/)
    const changed=Buffer.from(b)
    changed[changed.readUInt32LE(28)+36+28*index]^=1
    assert.throws(()=>checkSca(entry,changed,'sim-98'),/signed rotation channel mismatch/)
  })
}

test('S50 held takeoff restores the 41-slot carrier timer and sibling chains',()=>{
  const rows=table('T434/S50-21174-stages')
  const clocks=table('T434/S50-21174-clock')
  assert.equal(rows.length,60)
  const id='ura0401'
  const timers=new Map()
  for(const r of rows){
    const rig=reader(r.variant),slot=+r.slot
    const clock=clocks.find(t=>t.variant===r.variant)
    const [rate,seconds,phase]=decode(clock.measuredRateSecondsPhase)
    assert.deepEqual([rate,seconds,phase],[1,4,120])
    const c=rig.action(id,'afoldup')
    // Track ordinals are local to a clip. The two designs share numeric slots.
    assert.equal(c.tracks.includes(rig.rig(id)[slot].name),+r.track>=0)
    const pose=rig.evaluate(id,slot,decode(r.bodyXYZ_WXYZ),[[c,phase]])
    assert.deepEqual(pose.local,decode(r.verifiedLocalXYZ_WXYZ))
    assert.deepEqual(pose.world,decode(r.composedXYZ_WXYZ))
    if(slot===13&&r.pose==='current')timers.set(r.variant,pose.world)
  }
  assert(timers.get('reference')[1]>17.5)
  assert(timers.get('sim97')[1]<17.5)
})

test('S37 composes held death before barrel pitch under the saved previous body',()=>{
  const rows=table('T431/S37-13947-stages')
  assert.equal(rows.length,32)
  const id='xsl0205',saved=new Map()
  for(const r of rows){
    const rig=reader(r.edition),slot=+r.slot,points=rig.rig(id)
    const key=[r.edition,r.frame,r.skinBeat].join('/')
    if(!slot)saved.set(key,new Map([[-1,decode(r.bodyXYZ_WXYZ)]]))
    const chain=saved.get(key),joint=points[slot]
    assert.equal(joint.parent,+r.parent)
    const action=rig.action(id,'adeath')
    const index=action.tracks.indexOf(joint.name)
    assert.equal(index,+r.track)
    const phase=decode(r.rateSecondsPhase)[2]
    let local=scaled(id,joint.rest)
    if(index>=0){
      const delta=join(interpolate(action,index,phase),inv(joint.rest))
      local=join(scaled(id,delta),local)
    }
    assert.deepEqual(local,decode(r.afterDeath))
    if(r.aimWXYZ!=='-')local=[...local.slice(0,3),...compose(decode(r.aimWXYZ),local.slice(3))]
    assert.deepEqual(local,decode(r.savedXYZ_WXYZ))
    const world=join(local,chain.get(joint.parent))
    assert.deepEqual(world,decode(r.worldXYZ_WXYZ))
    chain.set(slot,world)
    if(slot===4&&+r.skinBeat===13946)assert.equal(world[1]<17.5,r.edition==='reference')
  }
})

test('S51 retains the aircraft root and restores the observed trailing point',()=>{
  const id='ura0302',rows=table('T432/S51-38958-controls')
  assert.equal(rows.length,8)
  assert.deepEqual(now.rig(id)[0],before.rig(id)[0])
  for(const point of inventory('controls').filter(p=>p.key===id)){
    const joint=now.rig(id)[+point.slot]
    assert.equal(joint.name,point.selector)
    assert.equal(joint.parent,+point.parent)
    assert.deepEqual(joint.rest,decode(point.XYZ_WXYZ))
  }
  for(const r of rows){
    const rig=reader(r.variant),slot=+r.slot
    const pose=rig.evaluate(id,slot,decode(r.bodyXYZ_WXYZ))
    assert.deepEqual(pose.local,decode(r.observedLocalXYZ_WXYZ))
    assert.deepEqual(pose.world,decode(r.composedWorldXYZ_WXYZ))
    if(slot===4)assert.equal(pose.world[1]<15,r.variant==='reference')
  }
})

test('S54 reads the beam from the current body after aim on slot 15',()=>{
  const beams=table('T431/S54-22911-beam')
  const stages=table('T431/S54-22911-stages')
  assert.deepEqual([beams.length,stages.length],[4,16])
  for(const r of stages){
    const id='xsl0402',slot=+r.slot,rig=reader(r.variant)
    const joint=rig.rig(id)[slot],local=decode(r.savedLocalXYZ_WXYZ)
    const rest=scaled(id,joint.rest)
    assert.deepEqual(rest,decode(r.scaledRestXYZ_WXYZ))
    assert.equal(joint.parent,+r.parent)
    assert.deepEqual(local.slice(0,3),rest.slice(0,3))
    if(slot===0)assert.deepEqual(local,rest)
    const parent=slot ? rig.evaluate(id,0,decode(r.bodyXYZ_WXYZ)).world : decode(r.bodyXYZ_WXYZ)
    const world=join(local,parent)
    assert.deepEqual(world,decode(r.composedWorldXYZ_WXYZ))
    if(slot===15){
      const beam=beams.find(b=>b.variant===r.variant&&b.frame===r.frame)
      assert.equal(+r.equalsBeam,Number(r.stage==='current'))
      if(+r.equalsBeam)assert.deepEqual(world,decode(beam.beamXYZ_WXYZ))
      else assert.notDeepEqual(world,decode(beam.beamXYZ_WXYZ))
    }
  }
})

test('S54 applies fractional root motion before yaw, pitch and recoil for both cannons',()=>{
  const id='urs0201',stages=table('T431/S54-23046-stages')
  const shots=table('T431/S54-23046-launch')
  assert.deepEqual([stages.length,shots.length],[40,4])
  const worlds=new Map()
  let launches=0
  for(const r of stages){
    const rig=reader(r.variant),slot=+r.slot
    const joint=rig.rig(id)[slot],c=rig.action(id,'atransform02')
    assert.equal(joint.parent,+r.parent)
    if(!slot)worlds.set(-1,decode(r.bodyXYZ_WXYZ))
    const phase=decode(r.phase)[0],index=c.tracks.indexOf(joint.name)
    assert.equal(index,+r.track)
    let local=scaled(id,joint.rest)
    if(index>=0){
      const key=interpolate(c,index,phase)
      assert.deepEqual(key,decode(r.keyXYZ_WXYZ))
      const delta=scaled(id,join(key,inv(joint.rest)))
      assert.deepEqual(delta,decode(r.scaledDelta))
      local=join(delta,local)
    }
    assert.deepEqual(local,decode(r.afterTransform))
    if(r.aimWXYZ!=='-')local=[...local.slice(0,3),...compose(decode(r.aimWXYZ),local.slice(3))]
    assert.deepEqual(local,decode(r.aimedLocal))
    const dz=decode(r.recoilZ)[0]
    if(dz)local=join([0,0,dz,1,0,0,0],local)
    assert.deepEqual(local,decode(r.savedLocalXYZ_WXYZ))
    const world=join(local,worlds.get(joint.parent))
    worlds.set(slot,world)
    assert.deepEqual(world,decode(r.worldXYZ_WXYZ))
    if(slot<31||r.frame!=='23046')continue
    const shot=shots.find(s=>s.variant===r.variant&&s.slot===r.slot)
    const birth=decode(shot.birthXYZ_WXYZ).slice(0,3)
    if(r.skinBeat==='23045'){
      assert.equal(phase,65.9999771118164)
      assert.deepEqual(world,decode(shot.muzzleXYZ_WXYZ))
      assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(shot.muzzleForward))
      assert.deepEqual(world.slice(0,3),birth)
      launches++
    }else{
      assert.equal(phase,67.9999771118164)
      assert.notDeepEqual(world.slice(0,3),birth)
    }
  }
  assert.equal(launches,4)
})

test('S30 keeps the reverse fold active at zero before applying the death endpoint',()=>{
  const id='ual0303',stages=table('T435/S30-20149-stages')
  const clocks=table('T435/S30-20149-clocks')
  assert.equal(stages.length,28)
  const observed=table('T435/S30-20149-water').filter(t=>t.slot==='5')
  assert.equal(observed.length,2)
  let samples=0
  for(const r of stages){
    const rig=reader(r.variant),slot=+r.slot
    const clock=clocks.find(c=>c.variant===r.variant)
    const [rate,seconds,fold]=decode(clock.foldRateSecondsPhase)
    const death=decode(clock.deathRateSecondsPhase)[2]
    assert.deepEqual([rate,seconds,fold,death],[-1,0,0,33])
    const layers=[[rig.action(id,'afold01'),fold],[rig.action(id,'adeath02'),death]]
    const body=decode(r.bodyXYZ_WXYZ)
    const start=rig.evaluate(id,slot,body,layers.slice(0,1))
    const final=rig.evaluate(id,slot,body,layers)
    assert.deepEqual(start.local,decode(r.afterFold))
    assert.deepEqual(final.local,decode(r.afterDeath))
    assert.deepEqual(final.local,decode(r.savedLocal))
    assert.deepEqual(final.world,decode(r.composedWorld))
    if(slot===5&&r.pose==='previous'){
      const row=observed.find(t=>t.variant===(r.variant==='reference'?'reference':'candidate'))
      assert.equal(final.world[1],+row.worldY)
      assert.equal(final.world[1]>Number(row.surface),r.variant==='reference')
      const root=rig.evaluate(id,0,body,layers).local
      assert.notDeepEqual(rig.evaluate(id,0,body,layers.toReversed()).local,root)
      samples++
    }
  }
  assert.equal(samples,2)
})

test('UES0401 preserves the order of the three opening actions and the dive slider',()=>{
  const id='ues0401'
  const poses=table('T430/ues0401-stages')
  const phases=new Map(table('T430/ues0401-phases').map(r=>[r.scriptTick,r]))
  const retained=new Map(table('T430/open188').map(r=>[r.slot,r]))
  const names=new Map(diveInputs(source).bindings.map(b=>[b.slot,b.name]))
  const channels=new Map(inventory('channels').filter(r=>r.group==='188').map(r=>[r.slot,r]))
  const constants=new Map()
  for(const slot of new Set(poses.map(r=>r.slot))){
    const channel=channels.get(slot)
    const key=channel.reference==='rest'?now.rig(id)[+slot].rest:decode(retained.get(slot).keyXYZ_WXYZ)
    const repeated=Buffer.alloc(97*28)
    for(let i=0;i<97;i++)key.forEach((x,j)=>repeated.writeFloatLE(x,28*i+4*j))
    assert.equal(hash('sha256',repeated),channel.refSha256)
    constants.set(slot,key)
  }
  assert.equal(phases.size,294)
  assert.equal(poses.length,272)
  const worlds=new Map()
  for(const r of poses){
    const rig=r.variant==='ref'?now:before
    const p=phases.get(r.scriptTick),slot=+r.slot
    const joint=rig.rig(id)[slot],times=decode(p.frames186_187_188)
    if(slot===0)worlds.set(-1,decode(r.bodyXYZ_WXYZ))
    let local=scaled(id,joint.rest)
    assert.deepEqual(local,decode(r.scaledRestXYZ_WXYZ))
    for(const [i,group] of ['186','187','188'].entries()){
      const action=group==='188'?null:clip(rig.bytes(actions.get(group).clip))
      const index=action?action.tracks.indexOf(names.get(r.slot)??joint.name):slot
      const expected=r['after'+group]
      if(p.scriptTick==='5'||index<0){
        assert.equal(expected,'-')
        continue
      }
      const key=action?interpolate(action,index,times[i]):constants.get(r.slot)
      local=join(scaled(id,join(key,inv(joint.rest))),local)
      assert.deepEqual(local,decode(expected))
    }
    if(!slot)local[1]=f(local[1]+decode(p.sliderY)[0])
    assert.deepEqual(local,decode(r.finalLocal))
    const world=join(local,worlds.get(joint.parent))
    assert.deepEqual(world,decode(r.worldXYZ_WXYZ))
    worlds.set(slot,world)
    assert.deepEqual([...world.slice(0,3),...rotate([0,0,1],world.slice(3))],decode(r.observedXYZ_forward))
  }
})

test('Target points follow opening, held rotation and both firing directions',()=>{
  const stages=table('T433/motion-stages'),shots=table('T433/motion-shots')
  const clocks=table('T433/motion-clocks'),poses=new Map(),bodies=new Map()
  assert.deepEqual([stages.length,clocks.length,shots.length],[96,32,56])
  const worlds=new Map()
  for(const r of stages){
    const id=actions.get(r.group).id,slot=+r.slot
    const c=clip(now.bytes(actions.get(r.group).clip))
    const clock=clocks.find(t=>t.job===r.job&&t.source===r.source&&t.frame===r.frame)
    const phase=decode(clock.previousRateSecondsPhase)[2]
    const joint=now.rig(id)[slot],index=c.tracks.indexOf(joint.name)
    assert.equal(joint.parent,+r.parent)
    const body=decode(r.bodyXYZ_WXYZ)
    if(!slot){
      worlds.set(-1,body)
      bodies.set(r.job.split('-')[3],body)
    }
    let local=scaled(id,joint.rest)
    assert.deepEqual(local,decode(r.scaledRestXYZ_WXYZ))
    if(index>=0){
      const key=interpolate(c,index,phase)
      assert.deepEqual(key,decode(r.interpolatedKeyXYZ_WXYZ))
      const delta=scaled(id,join(key,inv(joint.rest)))
      assert.deepEqual(delta,decode(r.scaledDeltaXYZ_WXYZ))
      if(r.finalLayer!=='rest')local=join(delta,local)
    }else assert.equal(r.finalLayer,'unbound')
    if(r.afterClipXYZ_WXYZ!=='-')assert.deepEqual(local,decode(r.afterClipXYZ_WXYZ))
    const saved=decode(r.savedLocalXYZ_WXYZ)
    if(r.finalLayer==='rotator'){
      assert.equal(slot,1)
      assert.deepEqual(saved.slice(0,3),local.slice(0,3))
      // The speed is randomized. The signed local is the measured rotation after that controller.
      local=saved
    }else assert.deepEqual(local,saved)
    const world=join(local,worlds.get(joint.parent))
    assert.deepEqual(world,decode(r.composedWorldXYZ_WXYZ))
    worlds.set(slot,world)
    if(r.source==='shots')poses.set([r.job,r.frame,r.slot].join('/'),world)
  }
  for(const shot of shots){
    const slot=+shot.selectedSlot
    let actual
    if(shot.evidence==='frame'){
      assert.equal(slot,8)
      actual=poses.get([shot.job,shot.scriptTick,shot.selectedSlot].join('/'))
    }else{
      assert.equal(shot.evidence,'constant-route')
      assert.equal(slot,4)
      const c=now.action('xrb3301','aopen')
      const body=bodies.get(shot.job.split('-')[3])
      actual=now.evaluate('xrb3301',slot,body,[[c,decode(shot.previousRateSecondsPhase)[2]]]).world
    }
    assert.deepEqual(actual,decode(shot.composedXYZ_WXYZ))
    assert.deepEqual(actual.slice(0,3),decode(shot.reportedAimXYZ))
    assert.deepEqual(rotate([0,0,1],actual.slice(3)),decode(shot.forwardXYZ))
  }
})
