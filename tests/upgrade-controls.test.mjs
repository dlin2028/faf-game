import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { upgradeInputs } from '../generators/model/consumer-controls.mjs'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { clip, compose, interpolate, inv, join } from '../spec/v2/evaluate.mjs'
import { inventory, scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { checkActionChanges } from './helpers/signed-actions.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const before=simulationFrames('sim-104'),now=simulationFrames('sim-105')
const source=(name,root)=>root?table(name):inventory(name)
const plan=upgradeInputs(source)
const fixture=name=>table('T486/'+name)

test('T488 reproduces the 14 isolated files in the installed edition',()=>{
  const changes=table('../../reproduction/sim-105-changes')
  assert.equal(changes.length,14)
  const files=fixture('layers').filter(r=>r.trial==='local')
  assert.deepEqual(new Set(changes.map(r=>r.path)),new Set(files.map(r=>r.path)))
  for(const {path,bytes,sha256} of files){
    const data=now.bytes(path.slice(7))
    assert.equal(data.length,+bytes)
    assert.equal(hash('sha256',data),sha256)
    assert.deepEqual(changes.find(r=>r.path===path),{path,bytes,sha256})
  }
  assert.equal(plan.bindings.length,77)
  assert.equal(plan.sources.size,10)
  checkActionChanges(before,now,plan,plan.actions)
})

test('Extractor roots and source models stay fixed while 33 product children change',()=>{
  let children=0,parents=0
  for(const r of fixture('upgrade/rest')){
    const point=now.rig(r.id)[+r.slot]
    const old=before.rig(r.id)[+r.slot]
    assert.deepEqual(point,{i:+r.slot,name:r.selector,parent:+r.parent,rest:decode(r.restXYZ_WXYZ)})
    assert.deepEqual(old,{i:+r.slot,name:r.selector,parent:+r.sim104Parent,rest:decode(r.sim104RestXYZ_WXYZ)})
    if(r.id.endsWith('1302')&&+r.slot){
      assert.notDeepEqual(old,point)
      children++
      if(old.parent!==point.parent)parents++
    }else assert.deepEqual(old,point)
  }
  assert.deepEqual([children,parents],[33,22])
})

test('Reject an altered shared control, model scale or signed pump crossing',()=>{
  function change(name,transform){
    return ()=>upgradeInputs((id,root)=>{
      const rows=source(id,root)
      return name===id?transform(rows):rows
    })
  }
  assert.throws(change('roster',rows=>rows.map(r=>r.id==='urb3103'?{...r,scaleBits:'3cdd2f1c'}:r)),/scout control owner/)
  assert.throws(change('T486/upgrade/local-reuse',rows=>[{...rows[0],line:'24'}]),/pump sample/)
  assert.throws(change('T486/upgrade/local-inputs',rows=>rows.slice(1)),/event channel/)
  for(const [id,slot,frame] of [['uab1302',1,130],['urb1302',2,241],['urb1302',3,241]]){
    const vpath='/units/'+id+'/'+id+'_apump.sca'
    const bytes=Buffer.from(now.bytes(vpath)),c=clip(bytes)
    const entry={version:5,vpath,frame_count:c.frames,duration_seconds:c.seconds}
    checkSca(entry,bytes,'sim-105')
    assert.throws(()=>checkSca(entry,bytes,'sim-104'),/rotation sign/)
    const index=c.tracks.indexOf('Lug'+slot)
    assert(index>=0)
    const offset=bytes.readUInt32LE(28)+36+index*28+frame*(8+28*c.tracks.length)
    for(let j=0;j<4;j++)bytes[offset+15+4*j]^=128
    assert.throws(()=>checkSca(entry,bytes,'sim-105'),/signed rotation channel mismatch/)
  }
})

const f=Math.fround
function hex(pose) {
  const word=Buffer.alloc(4)
  return pose.map(v=>{
    word.writeFloatBE(v)
    return word.toString('hex')
  }).join(' ')
}
const digest=rows=>hash('sha256',rows.join('\n')+'\n')

function rotor(local,angle,slot) {
  const half=f(angle*(slot===1?-0.5:0.5))
  const s=f(Math.sin(half)),w=f(Math.cos(half)),z=f(0*s)
  const q=slot===1?[w,z,z,s]:[w,z,s,z]
  return [...local.slice(0,3),...compose(q,local.slice(3))]
}

function project(id,clocks) {
  const stages=[],worlds=[]
  const rig=now.rig(id),actions=new Map()
  const pi=f(Math.PI),step=f(10*f(0.0017453292))
  let tick=5,angle=0
  for(const row of clocks){
    const body=decode(row.bodyXYZ_WXYZ)
    const world=[]
    const spin=id==='ueb4202'&&+row.tick>5
    if(spin)while(tick<+row.tick){
      angle=f(angle+step)
      if(angle>pi)angle=f(angle-2*pi)
      tick++
    }
    const active=[]
    for(const k of [1,2]){
      const group=row['group'+k],bits=row['frame'+k]
      if(bits==='-')continue
      const action=plan.actions.get(group)
      assert.equal(action.id,id)
      if(!actions.has(group))actions.set(group,clip(now.bytes(action.clip)))
      active.push([actions.get(group),decode(bits)[0]])
    }
    for(const [slot,{name,rest,parent}] of rig.entries()){
      let local=scaled(id,rest)
      if(spin&&(slot===1||slot===2)){
        local=rotor(local,angle,slot)
        stages.push(hex(local))
      }
      for(const [c,phase] of active){
        const track=c.tracks.indexOf(name)
        if(track>=0){
          const delta=join(interpolate(c,track,phase),inv(rest))
          local=join(scaled(id,delta),local)
        }
        stages.push(hex(local))
      }
      world[slot]=join(local,parent<0?body:world[parent])
      worlds.push(hex(world[slot]))
    }
  }
  return [stages.length,worlds.length,digest(stages),digest(worlds)]
}

test('Pump, hold, rotor and upgrade preserve signed transforms at the recorded phases',()=>{
  const clocks=Object.groupBy(fixture('upgrade/clocks'),r=>r.id)
  let locals=0,worlds=0
  for(const r of fixture('upgrade/local-verify')){
    const poses=clocks[r.id]
    assert.equal(poses.length,+r.ticks)
    const check=project(r.id,poses)
    assert.deepEqual(check,[+r.localStages,+r.projectedPoses,r.signedLocalStagesSHA256,r.signedWorldSHA256],r.id)
    locals+=check[0]
    worlds+=check[1]
  }
  assert.deepEqual([locals,worlds],[20287,24261])
})

test('The scout walk reproduces all three levels of the inherited release point',()=>{
  const id='url0101'
  const stages=fixture('url0101/stages')
  const verify=fixture('url0101/local-verify')
  assert.equal(stages.length,120)
  assert.equal(verify.length,120)
  const groups=Object.groupBy(stages,r=>r.tick)
  for(const {tick,fittedFrame} of fixture('url0101/fit')){
    const points=groups[tick]
    assert.deepEqual(points.map(p=>+p.slot),[0,7,14])
    const body=decode(points[0].parentWorldXYZ_WXYZ)
    for(const r of points){
      const expected=verify.find(x=>x.tick===tick&&x.slot===r.slot)
      assert.equal(expected.frameBits,fittedFrame)
      const point=now.evaluate(id,+r.slot,body,[[now.action(id,'awalk'),decode(fittedFrame)[0]]])
      assert.deepEqual(point.local,decode(expected.originalProjectedLocal))
      assert.deepEqual(point.world,decode(r.worldXYZ_WXYZ))
      assert.deepEqual(point.observed,decode(r.measuredXYZ_forward))
    }
  }
})
