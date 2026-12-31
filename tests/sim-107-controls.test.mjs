import assert from 'node:assert/strict'
import { hash, createHash } from 'node:crypto'
import test from 'node:test'
import { simulationFrames, scaled } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'
import { clip, compose, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'

const f=Math.fround
const bits=n=>{
  const b=Buffer.alloc(4)
  b.writeFloatBE(n)
  return b.toString('hex')
}
const encode=pose=>pose.map(bits).join(' ')
const frames=simulationFrames('sim-107')
const cargo=name=>table('T500/'+name)
const sockets=name=>table('T498/'+name)

test('T502 reproduces every byte from both final interventions while retaining the previous edition',()=>{
  const changes=new Map(table('../../reproduction/sim-107-changes').map(r=>[r.path.slice(7),r]))
  assert.equal(changes.size,9)
  for(const r of cargo('files').concat(sockets('files')).filter(r=>r.layer==='active')){
    const actual=frames.bytes(r.path)
    assert.equal(actual.length,+r.bytes)
    assert.equal(hash('sha256',actual),r.sha256)
    assert.equal(changes.get(r.path).sha256,r.sha256)
    changes.delete(r.path)
  }
  assert.equal(changes.size,0)
})

test('T502 reconstructs the ordered fold and death stages at all 97 measured chain points',()=>{
  const unit='url0303'
  const arms={reference:frames,sim106:simulationFrames('sim-106')}
  const actions={256:'adeath01',257:'adeath02',258:'afold01'}
  const stages=cargo('consumer-stages')
  assert.equal(stages.length,97)
  const world=new Map()
  let parents=0,held=0
  for(const r of stages){
    const rig=arms[r.side]
    const {rest,parent,name}=rig.rig(unit)[r.slot]
    assert.equal(parent,+r.parent)
    const prefix=[r.id,r.side,r.tick,r.role,r.serial,r.leaf].join('/')
    let local=scaled(unit,rest)
    assert.equal(encode(local),r.scaledRest)
    function apply(group,key,phase,delta,after){
      const c=rig.action(unit,actions[group])
      const index=c.tracks.indexOf(name)
      if(group==='258')assert.equal(phase,'00000000')
      else {
        const [time,,duration]=decode(r.deathTimeRateDuration)
        assert.equal(duration,c.seconds)
        assert.equal(bits(f(time*f((c.frames-1)/duration))),phase)
        if(time===duration)held++
      }
      if(index===-1){
        assert.equal(key,'-')
        assert.equal(delta,'-')
      }else{
        const value=interpolate(c,index,decode(phase)[0])
        assert.equal(encode(value),key)
        const offset=scaled(unit,join(value,inv(rest)))
        assert.equal(encode(offset),delta)
        local=join(offset,local)
      }
      assert.equal(encode(local),after)
    }
    apply('258',r.foldKey,r.foldPhase,r.scaledFoldDelta,r.afterFold)
    apply(r.deathGroup,r.deathKey,r.deathPhase,r.scaledDeathDelta,r.afterDeath)
    const input=parent===-1?decode(r.bodyXYZ_WXYZ):world.get(prefix+'/'+parent)
    if(parent!==-1)parents++
    assert(input,prefix)
    assert.equal(encode(input),r.inputParentWorld)
    const result=join(local,input)
    world.set(prefix+'/'+r.slot,result)
    assert.equal(encode(result),r.calculatedWorldXYZ_WXYZ)
    assert.equal(encode(result.slice(0,3)),r.measuredXYZ)
    assert.equal(encode(rotate([0,0,1],result.slice(3))),r.measuredForward)
  }
  assert.equal(held,39)
  assert.equal(parents,61)
  for(const r of cargo('sinkers')){
    const birth=stages.find(s=>s.role==='helper'&&s.id===r.id&&s.side===r.side)
    assert.equal(birth.tick,r.tick)
    assert.equal(birth.calculatedWorldXYZ_WXYZ,r.measuredXYZ_WXYZ)
  }
  for(const r of cargo('reattach')){
    const root=stages.find(s=>s.role==='reattach'&&s.id===r.id&&s.side===r.side)
    assert.equal(root.tick,r.rootTick)
    assert.equal(root.measuredXYZ,r.measuredRootXYZ)
    assert.equal(root.calculatedWorldXYZ_WXYZ,r.calculatedRootXYZ_WXYZ)
    assert.equal(r.parent,r.helper)
    assert.equal(+r.nextTick,+r.rootTick+1)
  }
})

function intervals(records){
  const result=new Map()
  for(const r of records)for(let tick=+r.start;tick<=+r.end;tick++){
    assert(!result.has(tick))
    result.set(tick,r)
  }
  return result
}

test('T502 replays 65,936 numeric socket readings through walk, aim, hatch and launch',()=>{
  const targets=sockets('stages')
  const inputs=Map.groupBy(sockets('sample-inputs'),r=>r.case)
  const pitch=intervals(sockets('pitch'))
  const slide=intervals(sockets('slider').map(r=>({...r,start:r.first,end:r.last})))
  const birth=sockets('shots').find(r=>r.stage==='birth')
  const missile=birth.fields.split(' ').map(Number)
  const axes={ual0001:[14,15],uel0001:[],url0001:[15,15],xsl0001:[12]}
  let points=0,travel=0,launched=0
  for(const plan of sockets('plan')){
    const label=plan.case, id=plan.id, rig=frames.rig(id), walk=clip(frames.bytes(sockets('sources').find(r=>r.id===id).action))
    const instants=intervals(inputs.get(label))
    const slots=plan.slots.split(',').map(Number)
    const expected=targets.filter(r=>r.case===label)
    assert.deepEqual(expected.map(r=>+r.slot),slots)
    const checks=new Map(slots.map(slot=>[slot,createHash('sha256')]))
    for(let tick=5;tick<=plan.cap-2;tick++){
      const sample=instants.get(tick)
      const body=decode(sample.measuredXYZ_WXYZ)
      const [heading,angle]=decode(sample.headingPitch)
      assert.equal(heading,0)
      const active=sample.frame!=='-'
      if(active){
        const [time,,duration]=decode(sample.clockSecondsRateDurationFraction)
        assert.equal(duration,walk.seconds)
        assert.equal(bits(f(time*f((walk.frames-1)/duration))),sample.frame)
      }
      const world=new Map([[-1,body]])
      for(const slot of slots){
        const {name,parent,rest}=rig[slot]
        let local=scaled(id,rest)
        const channel=walk.tracks.indexOf(name)
        if(active){
          travel++
          if(channel!==-1){
            const key=interpolate(walk,channel,decode(sample.frame)[0])
            local=join(scaled(id,join(key,inv(rest))),local)
          }
        }
        const before=local
        let index=0
        if(angle!==0)for(const axis of axes[id])if(slot===axis){
          const turn=[f(Math.cos(-angle/2)),f(Math.sin(-angle/2)),0,0]
          local=[...local.slice(0,3),...compose(turn,local.slice(3))]
          if(label==='cooling'){
            const stage=pitch.get(tick)
            assert.equal(encode(before),stage.pre)
            assert.equal(encode(local),stage['after'+(++index)])
          }
        }
        if(label==='tactical'&&slot===12&&slide.has(tick)){
          const [z]=decode(slide.get(tick).scaledZ)
          const displacement=rotate([0,0,z],local.slice(3))
          local=local.map((v,i)=>i<3?f(v+displacement[i]):v)
        }
        const result=join(local,world.get(parent))
        world.set(slot,result)
        const observed=[...result.slice(0,3),...rotate([0,0,1],result.slice(3))]
        const values=[...before,...local,...result,...observed]
        const row=Buffer.alloc(108)
        for(const [i,v] of values.entries())row.writeFloatBE(v,4*i)
        checks.get(slot).update(row)
        if(label==='tactical'&&slot===22&&tick===+birth.tick){
          assert.deepEqual(result,missile.slice(2,9))
          assert.deepEqual(missile.slice(9),[0,0,0])
          launched++
        }
        points++
      }
    }
    for(const r of expected){
      assert.deepEqual([+r.first,+r.last,+r.rows,+r.parent],[5,+plan.cap-2,+plan.cap-6,rig[r.slot].parent])
      assert.equal(checks.get(+r.slot).digest('hex'),r.stagesSHA256,label+' '+r.slot)
    }
  }
  assert.deepEqual([points,travel,launched],[65936,5192,1])
})
