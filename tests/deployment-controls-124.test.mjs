import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { designs } from '../generators/models.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { deploymentInputs } from '../generators/model/consumer-controls.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { clip, model } from '../spec/v2/evaluate.mjs'
import { inventory } from './helpers/attachment-frames.mjs'
import { decode, ref, table } from './helpers/weapon-models.mjs'

const sha=data=>hash('sha256',data)
const read=(name,fixtures)=>fixtures?table(name):inventory(name)
const current=edition('sim-124'),before=edition('sim-123')
const changes=new Map()
for(const kind of ['meshes','clips']){
  const prior=before[kind].trimEnd().split('\n'),now=current[kind].trimEnd().split('\n')
  assert.equal(now.length,prior.length)
  for(const [i,line] of now.entries()){
    if(line===prior[i])continue
    const old=JSON.parse(prior[i]),next=JSON.parse(line)
    assert.equal(old.path,next.path)
    assert(!changes.has(old.path))
    changes.set(next.path,{old,next})
  }
}

function trackHash(action,name) {
  const track=action.tracks.indexOf(name)
  if(track<0)return '-'
  assert.equal(action.tracks.lastIndexOf(name),track)
  const words=Buffer.alloc(action.frames*28)
  for(let i=0;i<action.frames;i++)action.key(track,i).forEach((x,j)=>words.writeFloatLE(x,i*28+j*4))
  return sha(words)
}

const find=(key,path)=>JSON.parse(current[key].split('\n').find(s=>s.includes(path)))

const fold='/units/xel0209/xel0209_afold.sca'
const first='/units/xeb2402/xeb2402_aopen.sca'
const second='/units/xeb2402/xeb2402_aopen01.sca'
const scripts=Array.from(designs(ref,'sim-124')).filter(t=>changes.has(t.path))

test('T633 encodes three actions independently and preserves all other forms',()=>{
  assert.deepEqual([...changes.keys()],[first,second,fold])
  const files=table('../../reproduction/sim-124-changes')
  assert.deepEqual(files.map(t=>t.path),[first,second,fold].map(t=>'content'+t))
  let extra=0
  for(const [path,{old,next}]of changes){
    assert.deepEqual({...next,tracks:old.tracks},old)
    const plan=scripts.find(t=>t.path===path)
    const data=writeSCA(plan.frames,plan.duration,plan.motion)
    assert(data.equals(encodeClip(next)))
    const file=files.find(t=>t.path==='content'+path)
    assert.deepEqual([+file.bytes,file.sha256],[data.length,sha(data)])
    extra+=data.length-encodeClip(old).length
    const layers=table(path===fold?'T631/layers':'T632/layers').filter(t=>t.path===path)
    assert.equal(layers.length,4)
    assert.equal(sha(data),layers.find(r=>r.arm==='both').sha256)
    assert.equal(sha(encodeClip(old)),layers.find(r=>r.arm==='stable').sha256)
    for(const [i,track]of old.tracks.entries()){
      assert.equal(track[0],next.tracks[i][0])
      if(path===first&&i===0||path===second&&i===2)assert.notDeepEqual(track,next.tracks[i])
      else assert.deepEqual(track,next.tracks[i])
    }
  }
  assert.equal(extra,12840)
})

test('T633 changes the two constant construction locals and keeps the intermediate link at rest',()=>{
  const {old,next}=changes.get(fold)
  const rig=model(encodeMesh(find('meshes','/units/xel0209/xel0209_lod0.scm')))
  const action=clip(encodeClip(next))
  assert.deepEqual(action.tracks.slice(5),['Arm02','Arm_Muzzle'])
  assert.equal(action.frames,51)
  for(const t of table('T631/controls')){
    const joint=rig[+t.slot]
    assert.deepEqual([joint.name,joint.parent,joint.rest],[t.selector,+t.parent,decode(t.restXYZ_WXYZ)])
    if(t.slot==='8'){
      assert.equal(trackHash(action,t.selector),'-')
      assert.equal(t.constantKeyXYZ_WXYZ,t.restXYZ_WXYZ)
    }else{
      assert.equal(trackHash(action,t.selector),t.refSha256)
      if(t.slot!=='0')assert.notEqual(t.constantKeyXYZ_WXYZ,t.restXYZ_WXYZ)
    }
  }
  for(const [i,arm]of ['arm','socket'].entries()){
    const layer=table('T631/layers').find(r=>r.arm===arm)
    const mixed=encodeClip({...next,tracks:[...old.tracks,next.tracks[5+i]]})
    assert.equal(sha(mixed),layer.sha256)
  }
})

test('T633 separates the satellite socket from both sets of emitter controls',()=>{
  const controls=table('T632/controls')
  assert.equal(controls.length,16)
  for(const [group,path]of [['304',first],['305',second]]){
    const {old,next}=changes.get(path)
    const action=clip(encodeClip(next)),prior=clip(encodeClip(old))
    const selected=controls.filter(t=>t.group===group)
    assert.equal(selected.length,8)
    assert.deepEqual(action.tracks.slice(prior.tracks.length),group==='304'?['B01','B02']:['Tower_B04','B01','B02'])
    for(const t of selected){
      assert.equal(action.frames,+t.frames)
      assert.equal(prior.tracks.indexOf(t.selector),+t.sim123Track)
      assert.equal(trackHash(prior,t.selector),t.sim123Digest)
      assert.equal(trackHash(action,t.selector),t.referenceDigest)
    }
    for(const r of table('T632/layers').filter(t=>t.path===path)){
      const slots=r.tracks==='-'?[]:r.tracks.split(',')
      const tracks=new Map(old.tracks)
      for(const slot of slots){
        const name=selected.find(t=>t.slot===slot).selector
        tracks.set(name,next.tracks.find(t=>t[0]===name)[1])
      }
      const data=encodeClip({...old,tracks:[...tracks]})
      assert.deepEqual([data.length,sha(data)],[+r.bytes,r.sha256])
    }
  }
})

test('T633 rejects missing, repeated and misbound deployment channels',()=>{
  const mutate=(file,fn)=>deploymentInputs((name,base)=>{
    const rows=read(name,base)
    return name===file?fn(rows):rows
  })
  for(const [name,slot]of [['T632/controls','5'],['T355/other-inputs','6']]){
    const selected=t=>t.slot===slot&&(!t.group||t.group==='305')
    assert.throws(()=>mutate(name,rows=>rows.filter(r=>!selected(r))))
    assert.throws(()=>mutate(name,rows=>rows.concat(rows.find(selected))))
    for(const field of ['parent','restXYZ_WXYZ','scaleBits','selector']){
      assert.throws(()=>mutate(name,rows=>rows.map(t=>selected(t)?{...t,[field]:'bad'}:t)),field)
    }
  }
  assert.throws(()=>mutate('T632/channels',rows=>rows.slice(1)))
  assert.throws(()=>mutate('T355/other-values',()=>[]))
})
