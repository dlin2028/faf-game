import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { deathAndTargetInputs } from '../generators/model/consumer-controls.mjs'
import { compose, join, rotate } from '../spec/v2/evaluate.mjs'
import { inventory, simulationFrames } from './helpers/attachment-frames.mjs'
import { checkActionChanges } from './helpers/signed-actions.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const prior=simulationFrames('sim-101'),now=simulationFrames('sim-102')
const source=(name,root)=>root?table(name):inventory(name)
const f=Math.fround,xyz=pose=>pose.slice(0,3)
const height=(v,h)=>[v[0],f(v[1]+h),v[2]]

// T460 launch order. A different grouping of the spread changes binary32 results.
function launchInputs(point,body,draws){
  const delta=xyz(point).map((v,i)=>f(v-body[i]))
  const [x,y,z]=delta.map(v=>f(v*v))
  const scale=f(1/f(Math.sqrt(f(f(x+y)+z))))
  const direction=delta.map((v,i)=>{
    const vertical=i===1
    const spread=f(draws[i]*f(vertical?0.3:0.6))
    const sum=f(f(v*scale)+spread)
    return vertical?sum:f(sum-f(0.3))
  })
  return {direction,acceleration:f(-1-draws[3]),speed:f(1+f(3*draws[4]))}
}

test('The four actions reproduce the isolated controls and preserve their previous clocks',()=>{
  const plan=deathAndTargetInputs(source)
  assert.equal(plan.bindings.length,19)
  checkActionChanges(prior,now,plan,new Map(inventory('actions').map(a=>[a.group,a])))
  const a=table('T460/intervention').find(r=>r.layer==='all')
  const b=table('T458/prefix').find(r=>r.layer==='both')
  const turret=table('T463/intervention').find(r=>r.layer==='all')
  const target=table('T462/intervention')[0]
  for(const r of [a,b,turret,target]){
    const bytes=now.bytes(r.path)
    assert.equal(bytes.length,+r.bytes)
    assert.equal(hash('sha256',bytes),r.sha256)
    assert(!bytes.equals(prior.bytes(r.path)))
  }
})

test('A different parent or controller phase cannot stand in for the signed target pose',()=>{
  const swapped=(name,root)=>source(name,root).map(r=>
    name==='T458/target/411-inputs'&&r.slot==='2'?{...r,parent:'0'}:r)
  assert.throws(()=>deathAndTargetInputs(swapped),/Unexpected event attachment on xsl0104 at 2/)
  const stages=table('T458/target/stages')
  const id='xsl0104',body=decode(stages[0].parentXYZ_WXYZ)
  const sample=stages.find(r=>r.variant==='reference'&&r.state==='8110'&&r.slot==='2')
  const c=now.action(id,'adeath'),phase=decode(sample.phase)[0]
  const pose=t=>now.evaluate(id,2,body,[[c,t]]).world
  assert.deepEqual(pose(phase),decode(sample.worldXYZ_WXYZ))
  assert.notDeepEqual(pose(Math.floor(phase)),pose(phase))
})

test('The dying XSL0104 projects both observed goal rectangles and all four signed target poses',()=>{
  const id='xsl0104',c=now.action(id,'adeath')
  const states=table('T458/target/stages')
  const body=decode(states[0].parentXYZ_WXYZ)
  assert.deepEqual(c.tracks,['XSL0104','Torso','Turret'])
  assert.equal(states.length,36)
  for(const r of states){
    const arm=r.variant==='reference'?now:prior
    const slot=+r.slot,phase=decode(r.phase)[0]
    const t=arm.evaluate(id,slot,body,[[arm.action(id,'adeath'),phase]])
    assert.equal(arm.rig(id)[slot].parent,+r.parent)
    assert.deepEqual(t.local,decode(r.savedLocalXYZ_WXYZ))
    assert.deepEqual(t.world,decode(r.worldXYZ_WXYZ))
    assert.deepEqual(t.observed.slice(3),decode(r.forward))
  }
  const cells=table('T458/target/centers')
  for(const r of table('T458/target/controls')){
    const phase=decode(r.phase)[0]
    for(const [variant,mask] of [['sim100',0],['torsoOnly',1],['turretOnly',2],['both',3]]){
      const tracks=c.tracks.map((name,i)=>!i||(mask&i)?name:'')
      const {world}=now.evaluate(id,2,body,[[{...c,tracks},phase]])
      assert.deepEqual(world,decode(r[variant]),variant+' '+r.state)
      const x=Math.round(world[0]),z=Math.round(world[2])
      const cell=cells.find(t=>t.poseState===r.state&&t.variant===variant)
      assert.deepEqual([x,z],[+cell.nearestX,+cell.nearestZ])
      assert.equal([x-9,z-9,x+9,z+9].join(' '),cell.projectedMinMaxXZ)
    }
    assert.deepEqual(xyz(decode(r.torsoOnly)),xyz(decode(r.both)))
    assert.notDeepEqual(decode(r.torsoOnly),decode(r.both))
  }
})

const id='xrl0403'
function at(arm,body,r){
  const layers=['-','00000000'].includes(r.phase)?[]:[[arm.action(id,'adeath'),decode(r.phase)[0]]]
  return arm.evaluate(id,+r.slot,body,layers)
}

test('Both S28 pose buffers reproduce the 52 signed locals and only the earlier one explains all six origins',()=>{
  const births=table('T458/stock/S28-23958-births')
  const poses=table('T458/stock/S28-23958-poses')
  assert.equal(poses.length,52)
  let launches=0
  for(const clock of table('T458/stock/S28-23958-clocks')){
    const arm=clock.role==='reference'?now:prior,body=decode(clock.bodyXYZ_WXYZ)
    for(const r of poses.filter(v=>v.role===clock.role)){
      assert.equal(r.phase,r.buffer==='previous'?clock.inferredDispatchPhase:clock.savedPhase)
      const t=at(arm,body,r)
      assert.deepEqual(t.local,decode(r.savedLocalXYZ_WXYZ))
      assert.deepEqual(t.world,decode(r.worldXYZ_WXYZ))
      assert.deepEqual(t.observed.slice(3),decode(r.forwardXYZ))
      const birth=births.find(s=>s.slot===r.slot&&s.role===r.role)
      if(!birth)continue
      const match=r.buffer==='previous'
      const origin=height(t.world,0.5),expected=xyz(decode(birth.birthXYZ_WXYZ))
      if(match){
        assert.deepEqual(origin,expected)
        const step=decode(birth.stepXYZ)
        assert.deepEqual(origin.map((p,i)=>f(p+step[i])),xyz(decode(birth.completedXYZ_WXYZ)))
        const requested=launchInputs(t.world,body,decode(birth.sampledFive))
        assert.deepEqual(requested.direction,decode(birth.inferredDirectionXYZ))
        assert.equal(requested.acceleration,decode(birth.acceleration)[0])
        assert.equal(requested.speed,decode(birth.inferredSpeed)[0])
        ++launches
      }else assert.notDeepEqual(origin,expected)
    }
  }
  assert.equal(launches,6)
})

test('The focused death case keeps the initial rest frame, fractional phases, area calls and terminal hold',()=>{
  const stages=table('T460/pair/stages'),body=decode(stages[0].computedParentXYZ_WXYZ)
  const reads=table('T460/pair/calls')
  for(const r of stages){
    const t=at(now,body,r)
    if(r.effectiveLocalXYZ_WXYZ==='-'){
      assert.equal(r.tick,'65')
      assert.deepEqual(xyz(t.world),decode(r.observedXYZ))
    }else{
      assert.deepEqual(t.local,decode(r.effectiveLocalXYZ_WXYZ))
      assert.deepEqual(t.world,decode(r.computedWorldXYZ_WXYZ))
    }
  }
  for(const r of [...reads,...table('T460/pair/points')]){
    const t=at(now,body,r)
    const rotation=r.computedWXYZ??r.composedWXYZ
    if(rotation==='-'){
      assert(['-','00000000'].includes(r.phase))
    }else{
      assert.deepEqual(t.observed,decode(r.observedXYZ+' '+r.observedForward))
      assert.deepEqual(t.world.slice(3),decode(rotation))
    }
  }
  const [, ...areas]=table('T460/pair/areas')
  assert.deepEqual(areas.map(r=>+r.slot),[4,1,10,7,3,6,12,12])
  for(const area of areas){
    const call=reads.find(r=>r.read===area.read)
    assert.equal(call.slot,area.slot)
    assert.equal(call.observedXYZ,area.XYZ)
  }
  const plumes=table('T460/pair/plumes')
  assert.deepEqual(plumes.map(p=>+p.slot),[0,1,4,10,1,4,10,33])
  for(const r of plumes){
    const point=at(now,body,r).world
    const launch=height(point,decode(r.yOffset)[0])
    const requested=launchInputs(point,body,decode(r.randomFive))
    assert.deepEqual(requested.direction,decode(r.directionXYZ))
    assert.equal(requested.acceleration,decode(r.predictedAcceleration)[0])
    assert.equal(requested.speed,decode(r.predictedSpeed)[0])
    assert.deepEqual(launch,xyz(decode(r.birthXYZ_WXYZ)))
    assert.deepEqual(decode(r.birthVelocity),[0,0,0])
    const velocity=decode(r.nextVelocity)
    assert.deepEqual(launch.map((p,i)=>f(p+velocity[i])),xyz(decode(r.nextXYZ_WXYZ)))
  }
})

function activate(arm,r){
  const actions={192:'aopen',193:'atakeoff',191:'aland'}
  const layers=[]
  if(r.tick==='5')return layers
  for(const [group,clock] of [[192,r.openSecondsRateDurationPhase],[r.motionGroup,r.motionSecondsRateDurationPhase]]){
    const c=arm.action('ura0104',actions[group])
    const [s,,duration,phase]=decode(clock)
    assert.equal(duration,c.seconds)
    assert.equal(Math.min(c.frames-1,f(s*f((c.frames-1)/duration))),phase)
    layers.push([c,phase])
  }
  return layers
}

function turret(local,clock){
  const [yaw,pitch]=decode(clock.headingPitch)
  const heading=[f(Math.cos(yaw/2)),0,f(Math.sin(yaw/2)),0]
  const elevation=[f(Math.cos(-pitch/2)),f(Math.sin(-pitch/2)),0,0]
  const rotation=compose(elevation,compose(heading,local.slice(3)))
  const recoil=decode(clock.recoilZ)[0]
  const aimed=[...xyz(local),...rotation]
  return recoil?join([0,0,recoil,1,0,0,0],aimed):aimed
}

test('Rear mount retains both heading cases through pickup, recoil, held opening and all 30 launches',()=>{
  const id='ura0104',slots=[0,5,17,25,57]
  const clocks=table('T463/pair/clock'),stages=table('T463/pair/stages')
  const births=table('T463/pair/births')
  assert.deepEqual([clocks.length,stages.length,births.length],[68,340,30])
  for(const arm of [prior,now]){
    let shots=0
    for(const clock of clocks){
      const points=stages.filter(r=>r.case===clock.case&&r.tick===clock.tick)
      assert.deepEqual(points.map(r=>+r.slot),slots)
      const layers=activate(arm,clock)
      let world=decode(clock.bodyXYZ_WXYZ)
      for(const [i,r] of points.entries()){
        const slot=slots[i]
        assert.equal(arm.rig(id)[slot].parent,slots[i-1]??-1)
        let {local}=arm.evaluate(id,slot,world,layers)
        if(arm===now)assert.deepEqual(local,decode(r.preAimLocalXYZ_WXYZ))
        if(slot===17&&clock.tick!=='5')local=turret(local,clock)
        const value=(v,other)=>decode(arm===prior&&other!=='-'?other:v)
        assert.deepEqual(local,value(r.finalLocalXYZ_WXYZ,r.sim101LocalIfDifferent),r.case+' '+r.tick+' '+slot)
        world=join(local,world)
        assert.deepEqual(world,value(r.worldXYZ_WXYZ,r.sim101WorldIfDifferent))
        if(arm===now)assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(r.forward))
      }
      if(+clock.shot){
        const b=births.find(r=>r.case===clock.case&&r.shot===clock.shot)
        assert.equal(b.tick,clock.tick)
        assert.deepEqual(world,decode(arm===prior?b.sim101BirthXYZ_WXYZ:b.referenceBirthXYZ_WXYZ))
        shots++
      }
    }
    assert.equal(shots,30)
  }
})

test('The changed rear shot survives two integration steps before reaching the same contact face',()=>{
  const trajectory=table('T463/pair/trajectory')
  const birth=table('T463/pair/births').find(r=>r.case==='turn463'&&r.shot==='1')
  const velocity=decode(birth.forward).map(x=>f(x*35))
  assert.deepEqual(decode(birth.observedVelocityAtReturn),[0,0,0])
  const grouped=Map.groupBy(trajectory,r=>r.provider)
  for(const [arm,rows] of grouped){
    assert.deepEqual(rows.map(r=>+r.frame),[11,12,13])
    let position=decode(arm==='reference'?birth.referenceBirthXYZ_WXYZ:birth.sim101BirthXYZ_WXYZ)
    for(const r of rows){
      assert.deepEqual(xyz(position),xyz(decode(r.previousXYZ_WXYZ)))
      assert.deepEqual(decode(r.velocityXYZ),velocity)
      const step=velocity.map((v,i)=>f(position[i]+f(v*f(0.1))))
      assert.deepEqual(step,decode(r.freeStepXYZ))
      position=decode(r.currentXYZ_WXYZ)
      if(r.observed==='flight')assert.deepEqual(xyz(position),step)
      else{
        assert.equal(r.observed,'nearBoxFace')
        assert.equal(position[2],121-4.5/2)
      }
    }
  }
  assert.equal(grouped.size,2)
  const [a,b]=[...grouped.values()].map(rows=>decode(rows.at(-1).currentXYZ_WXYZ))
  assert.notEqual(a[1],b[1])
  assert.deepEqual(a.slice(2),b.slice(2))
})

test('The held activation keeps the cached target and recovers the missile-selected point',()=>{
  const id='url0402'
  const all=['15039','15043'].flatMap(beat=>table('T462/target/S52-'+beat+'-poses'))
  const targets=all.filter(r=>r.id===id)
  assert.equal(targets.length,48)
  let changes=0
  for(const r of targets){
    const arm=r.role==='reference'?now:prior
    assert.equal(r.phase,'00000000')
    const body=decode(r.bodyXYZ_WXYZ)
    const t=arm.evaluate(id,+r.slot,body,[[arm.action(id,'aactivate'),0]])
    assert.deepEqual(t.local,decode(r.effectiveXYZ_WXYZ))
    assert.deepEqual(t.world,decode(r.worldXYZ_WXYZ))
    assert.deepEqual(t.observed.slice(3),decode(r.forwardXYZ))
    if(arm===prior){
      const corrected=now.evaluate(id,+r.slot,body,[[now.action(id,'aactivate'),0]])
      if(r.slot==='31'){
        assert.deepEqual(xyz(corrected.world),decode('4501482c 41cc0b70 43cace24'))
        assert.deepEqual(xyz(t.world),decode('4501482c 41cc0b71 43cace24'))
        ++changes
      }else assert.deepEqual(t.world,corrected.world)
    }
  }
  assert.equal(changes,8)
})
