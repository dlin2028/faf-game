import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { edition } from '../spec/forms/editions.mjs'
import { simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const actor='xel0305'
const target=table('T468/intervention').find(r=>r.group==='308')
const before=simulationFrames('sim-108')
const after=simulationFrames('sim-109')
const sha=value=>hash('sha256',value)
const word=Buffer.alloc(4)
const bits=values=>values.map(x=>{
  word.writeFloatBE(x)
  return word.toString('hex')
}).join(' ')

test('T515 changes just the activated XEL0305 action and preserves the old root binding',()=>{
  const previous=edition('sim-108'),next=edition('sim-109')
  const others=clips=>clips.trimEnd().split('\n').filter(r=>JSON.parse(r).path!==target.path)
  assert.equal(previous.meshes===next.meshes,true)
  assert.deepEqual(others(previous.clips),others(next.clips))
  const changes=table('../../reproduction/sim-109-changes')
  assert.deepEqual(changes,[{path:'content'+target.path,bytes:target.bytes,sha256:target.sha256}])
  const raw=after.bytes(target.path)
  assert.equal(sha(before.bytes(target.path)),'998a2868223748302be1f397fd4245f11b92eb4410c1db8c70d6891c0366ab8a')
  assert.equal(raw.length,+target.bytes)
  assert.equal(sha(raw),target.sha256)
  const old=before.action(actor,'adeath02'),action=after.action(actor,'adeath02')
  assert.deepEqual([action.frames,action.seconds],[old.frames,old.seconds])
  assert.deepEqual(action.tracks,[...old.tracks,'Torso','Turret'])
  assert.equal(action.tracks[0],'XEL0305')
  const bindings=table('T468/pair/inputs').filter(r=>r.clip===target.path)
  assert.deepEqual(bindings.map(r=>[+r.slot,+r.parent]),[[0,-1],[1,0],[4,1]])
  for(const r of bindings){
    const joint=after.rig(actor)[+r.slot]
    assert.deepEqual([joint.name,joint.parent,bits(joint.rest)],[r.selector,+r.parent,r.restXYZ_WXYZ])
    const index=action.tracks.indexOf(r.selector)
    const bytes=Buffer.alloc(action.frames*7*4)
    for(let t=0;t<action.frames;t++)
      action.key(index,t).forEach((v,i)=>bytes.writeFloatLE(v,(t*7+i)*4))
    assert.equal(sha(bytes),r.refSha256)
  }
})

test('T515 recovers all 65 unequal target reads on the measured phase and hold sequence',()=>{
  const stages=table('T514/stages').filter(r=>r.provider==='reference')
  const flight=table('T514/flight').filter(r=>r.provider==='reference')
  assert.deepEqual([stages.length,flight.length],[114,164])
  const active=Map.groupBy(flight,r=>r.scriptTick+'/'+r.slot)
  for(const [build,errors] of [[before,[75,65]],[after,[0,0]]]){
    const action=build.action(actor,'adeath02')
    let body,controls=0,getters=0,reads=0
    for(const row of stages){
      if(row.slot==='0')body=decode(row.parentXYZ_WXYZ)
      const layers=row.phase==='-'?[]:[[action,decode(row.phase)[0]]]
      const {world,local,observed}=build.evaluate(actor,+row.slot,body,layers)
      if(build===after){
        assert.equal(bits(local),row.localXYZ_WXYZ)
        assert.equal(bits(world),row.computedWorldXYZ_WXYZ)
      }
      if(bits(observed)!==row.observedXYZ_forward)controls++
      for(const shot of active.get(row.scriptTick+'/'+row.slot)??[]){
        if(bits(observed.slice(0,3))!==shot.getterXYZ)getters++
        reads++
      }
    }
    assert.deepEqual([controls,getters,reads],[...errors,164])
  }
})
