import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { interpolate, inv, join } from '../spec/v2/evaluate.mjs'
import { scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const files=table('T519/files').filter(r=>r.layer==='both')
const actions={245:'adeath01',288:'adeath01',289:'adeath02',290:'adeath03',291:'afold01'}
const prior=simulationFrames('sim-110')
const current=simulationFrames('sim-111')
const sha=bytes=>hash('sha256',bytes)

function track(action,name) {
  const k=action.tracks.indexOf(name)
  if(k<0)return '-'
  const bytes=Buffer.alloc(28*action.frames)
  for(let j=0;j<action.frames;j++)
    action.key(k,j).forEach((x,i)=>bytes.writeFloatLE(x,28*j+4*i))
  return sha(bytes)
}

test('T521 changes only four observed death actions and the XAL0305 fold',()=>{
  const old=edition('sim-110'),now=edition('sim-111')
  assert.equal(now.meshes===old.meshes,true)
  const others=clips=>clips.trimEnd().split('\n').filter(l=>!files.some(r=>r.path===JSON.parse(l).path))
  assert.deepEqual(others(now.clips),others(old.clips))
  const changes=files.map(({path,bytes,sha256})=>({path:'content'+path,bytes,sha256}))
  assert.deepEqual(table('../../reproduction/sim-111-changes'),changes)
  const inputs=table('T519/inputs')
  const bindings=Map.groupBy(table('T519/bindings'),r=>r.group)
  assert.equal(inputs.length,46)
  for(const r of files){
    const id=r.path.split('/')[2]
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

test('T521 composes each measured parent in order through helper creation, timers and reattachment',()=>{
  const f=Math.fround
  const rows=[...table('T519/light/paired-consumer-stages'),...table('T519/heavy/consumer-stages')]
    .filter(r=>r.side==='reference')
  assert.equal(rows.length,87)
  let wrong=0
  for(const r of rows){
    const id=r.id.split('-')[2],fold=current.action(id,'afold01')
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
  assert.equal(wrong,81)
})

test('T521 authenticates all of slot 5 before accepting the crossing on XAL0305 group 289',()=>{
  const {path}=files.find(r=>r.group==='289')
  const action=current.action('xal0305',actions[289])
  const bytes=current.bytes(path)
  const entry={vpath:path,version:bytes.readUInt32LE(4),frame_count:91,duration_seconds:action.seconds}
  checkSca(entry,bytes,'sim-111')
  assert.throws(()=>checkSca(entry,bytes,'sim-110'),/rotation sign at byte 9316/)
  const start=bytes.readUInt32LE(28),stride=8+28*action.tracks.length
  const index=action.tracks.indexOf('Lug5')
  assert.equal(index,3)
  for(const frame of [0,34,35,90]){
    const changed=Buffer.from(bytes)
    changed[start+36+28*index+frame*stride]^=1
    assert.throws(()=>checkSca(entry,changed,'sim-111'),/signed rotation channel mismatch/)
  }
})
