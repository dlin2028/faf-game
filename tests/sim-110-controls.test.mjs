import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { edition } from '../spec/forms/editions.mjs'
import { interpolate, inv, join } from '../spec/v2/evaluate.mjs'
import { scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const id='xsl0104'
const files=table('T516/files').filter(r=>r.name==='all')
const actions={411:'adeath',412:'adeath02',414:'afold01'}
const prior=simulationFrames('sim-109')
const current=simulationFrames('sim-110')
const sha=bytes=>hash('sha256',bytes)

function track(action,name) {
  const k=action.tracks.indexOf(name)
  if(k<0)return '-'
  const bytes=Buffer.alloc(28*action.frames)
  for(let j=0;j<action.frames;j++)
    action.key(k,j).forEach((x,i)=>bytes.writeFloatLE(x,28*j+4*i))
  return sha(bytes)
}

test('T517 changes only the two observed XSL0104 deaths and the held fold',()=>{
  const old=edition('sim-109'),now=edition('sim-110')
  assert.equal(now.meshes===old.meshes,true)
  const others=clips=>clips.trimEnd().split('\n').filter(l=>!files.some(r=>r.path===JSON.parse(l).path))
  assert.deepEqual(others(now.clips),others(old.clips))
  const changes=files.map(({path,bytes,sha256})=>({path:'content'+path,bytes,sha256}))
  assert.deepEqual(table('../../reproduction/sim-110-changes'),changes)
  const inputs=table('T516/inputs')
  const bindings=Map.groupBy(table('T516/bindings'),r=>r.group)
  assert.equal(inputs.length,16)
  for(const r of files){
    const name=actions[r.group],before=prior.action(id,name),after=current.action(id,name)
    assert.equal(sha(current.bytes(r.path)),r.sha256)
    assert.deepEqual([after.seconds,after.frames],[before.seconds,before.frames])
    const rows=bindings.get(r.group)
    const added=rows.filter(b=>b.priorIndex==='-1').sort((a,b)=>a.slot-b.slot)
    assert.deepEqual(after.tracks,[...before.tracks,...added.map(b=>b.selector)])
    for(const b of rows){
      const control=current.rig(id)[+b.slot]
      assert.deepEqual([control.name,control.parent],[b.selector,+b.parent])
      assert.equal(before.tracks.indexOf(b.selector),+b.priorIndex)
      assert.equal(track(before,b.selector),b.priorSHA256)
      assert.equal(track(after,b.selector),b.requiredSHA256)
    }
    for(const name of before.tracks){
      const change=inputs.find(v=>v.clip===r.path&&v.selector===name)
      if(!change)assert.equal(track(after,name),track(before,name))
    }
  }
})

test('T517 composes each measured parent in order through helper creation, timers and reattachment',()=>{
  const f=Math.fround
  const fold=current.action(id,'afold01')
  const rows=table('T516/consumer-stages')
  assert.equal(rows.length,29)
  let wrong=0
  for(const r of rows){
    const body=decode(r.bodyXYZ_WXYZ),slot=+r.slot
    const death=current.action(id,actions[r.deathGroup])
    const [seconds,,duration]=decode(r.deathTimeRateDuration)
    assert.equal(death.seconds,duration)
    const phase=f(seconds*f((death.frames-1)/duration))
    assert.deepEqual([phase],decode(r.deathPhase))
    const {name,rest,parent}=current.rig(id)[slot]
    assert.equal(parent,+r.parent)
    const layers=[[fold,decode(r.foldPhase)[0]],[death,phase]]
    let local=scaled(id,rest)
    assert.deepEqual(local,decode(r.scaledRest))
    for(const [i,[action,pos]]of layers.entries()){
      const which=i?'Death':'Fold'
      const index=action.tracks.indexOf(name)
      assert(index>=0,name)
      const key=interpolate(action,index,pos)
      const delta=scaled(id,join(key,inv(rest)))
      assert.deepEqual(key,decode(r[which.toLowerCase()+'Key']))
      assert.deepEqual(delta,decode(r['scaled'+which+'Delta']))
      local=join(delta,local)
      assert.deepEqual(local,decode(r['after'+which]))
    }
    const world=join(local,decode(r.inputParentWorld))
    const result=current.evaluate(id,slot,body,layers)
    assert.deepEqual(world,decode(r.calculatedWorldXYZ_WXYZ))
    assert.deepEqual(result.world,world)
    assert.deepEqual(result.observed,decode(r.measuredXYZ+' '+r.measuredForward))
    const old=prior.evaluate(id,slot,body,[[prior.action(id,'afold01'),layers[0][1]],
      [prior.action(id,actions[r.deathGroup]),phase]])
    if(!old.observed.every((v,i)=>Object.is(v,result.observed[i])))wrong++
  }
  assert.equal(wrong,18)
})
