import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { designs } from '../generators/models.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { receivingInputs } from '../generators/model/consumer-controls.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { clip, model } from '../spec/v2/evaluate.mjs'
import { inventory } from './helpers/attachment-frames.mjs'
import { decode, ref, table } from './helpers/weapon-models.mjs'

const sha=data=>hash('sha256',data)
const read=(name,fixtures)=>fixtures?table(name):inventory(name)
const current=edition('sim-123'),before=edition('sim-122')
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

const path='/units/urs0201/urs0201_atransform02.sca'
const awake='/units/xrl0403/xrl0403_awake.sca'
const scripts = Array.from(designs(ref,'sim-123')).filter(t=>changes.has(t.path))

test('T630 only changes two actions and preserves nineteen existing tracks on URS0201',()=>{
  assert.deepEqual([...changes.keys()],[path,awake])
  const {old,next}=changes.get(path)
  assert.deepEqual({...next,tracks:old.tracks},old)
  assert.deepEqual([next.frames,next.duration,old.tracks.length,next.tracks.length],[71,7,19,21])
  assert.deepEqual(next.tracks.slice(0,19),old.tracks)
  assert.deepEqual(next.tracks.slice(19).map(t=>t[0]),['Lug9','Torp_Launcher_L'])
  const plan=scripts.find(t=>t.path===path)
  const bytes=writeSCA(plan.frames,plan.duration,plan.motion)
  assert(bytes.equals(encodeClip(next)))
  const files=table('../../reproduction/sim-123-changes')
  assert.deepEqual(files.map(r=>r.path),['content'+path,'content'+awake])
  assert.deepEqual([+files[0].bytes,files[0].sha256],[bytes.length,sha(bytes)])
  const layers=table('T626/layers')
  assert.equal(sha(bytes),layers.find(r=>r.arm==='both').sha256)
  assert.equal(sha(encodeClip(old)),layers.find(r=>r.arm==='stable').sha256)
  for(const [i,arm]of ['right','left'].entries()){
    const one=encodeClip({...next,tracks:[...old.tracks,next.tracks[i+19]]})
    assert.equal(sha(one),layers.find(r=>r.arm===arm).sha256)
  }
})

test('T628 pins the observed launcher paths, rest and motion by numeric slot',()=>{
  const rig=model(encodeMesh(find('meshes','/units/urs0201/urs0201_lod0.scm')))
  const motion=clip(encodeClip(changes.get(path).next))
  for(const row of table('T626/controls')){
    const joint=rig[+row.slot]
    assert.deepEqual([joint.name,joint.parent],[row.selector,+row.parent])
    assert.deepEqual(joint.rest,decode(row.restXYZ_WXYZ))
    assert.equal(trackHash(motion,joint.name),row.sha273)
  }
  const shots=table('T626/launch')
  assert.deepEqual(shots.map(s=>[+s.tick,+s.parent,+s.slot]),[
    [187,11,30],[195,9,29],[227,11,30],[235,9,29]
  ])
  for(const r of shots){
    assert.equal(rig[r.slot].name,r.selector)
    assert.equal(rig[r.slot].parent,+r.parent)
    assert.equal(rig[r.parent].parent,0)
    assert.equal(r.muzzleXYZ,r.birthXYZ_WXYZ.split(' ').slice(0,3).join(' '))
    assert.equal(r.projectedSim122XYZ_WXYZ===r.birthXYZ_WXYZ,+r.n>2)
  }
})

test('T628 rejects missing or ambiguous torpedo parents without adding unrelated channels',()=>{
  const earlier=receivingInputs(read,true)
  const current=receivingInputs(read,true,true)
  const slots=rows=>rows.bindings.filter(r=>r.clip===path).map(r=>+r.slot)
  assert.deepEqual(slots(earlier),[0])
  assert.deepEqual(slots(current),[0,9,11])
  assert.deepEqual(current.anchors,earlier.anchors)
  assert(!earlier.reads.has(awake))
  assert.deepEqual(current.reads,new Set([...earlier.reads,awake]))
  const changed=(name,change)=>receivingInputs((key,root)=>{
    const rows=read(key,root)
    return key==='T431/urs0201-273-other-'+name?change(rows):rows
  },true,true)
  for(const slot of ['9','11']){
    assert.throws(()=>changed('inputs',rows=>rows.filter(r=>r.slot!==slot)))
    assert.throws(()=>changed('inputs',rows=>rows.concat(rows.find(r=>r.slot===slot))))
    for(const key of ['parent','scaleBits','restXYZ_WXYZ','selector','refSha256'])
      assert.throws(()=>changed('inputs',rows=>rows.map(r=>r.slot===slot?{...r,[key]:'bad'}:r)),key)
  }
  assert.throws(()=>changed('values',()=>[]))
  assert.deepEqual(slots(changed('inputs',rows=>rows.filter(r=>['9','11'].includes(r.slot)))),[0,9,11])
})


test('T630 preserves the root and hips and appends only the measured torpedo and flare exits',()=>{
  const {old,next}=changes.get(awake)
  assert.deepEqual({...next,tracks:old.tracks},old)
  assert.deepEqual([next.frames,next.duration,old.tracks.length,next.tracks.length],[151,5,5,22])
  assert.deepEqual(next.tracks.slice(0,5),old.tracks)
  const controls=table('T629/controls')
  const exits=controls.filter(t=>+t.slot>=25)
  assert.deepEqual(exits.map(t=>+t.slot),Array.from({length:17},(_,i)=>i+25))
  assert.deepEqual(next.tracks.slice(5).map(t=>t[0]),exits.map(t=>t.selector))
  const plan=scripts.find(t=>t.path===awake)
  const bytes=writeSCA(plan.frames,plan.duration,plan.motion)
  assert(bytes.equals(encodeClip(next)))
  const file=table('../../reproduction/sim-123-changes')[1]
  assert.deepEqual([+file.bytes,file.sha256],[bytes.length,sha(bytes)])
  const action=clip(bytes)
  for(const c of controls){
    assert.equal(trackHash(action,c.selector),c.refSha256,c.selector)
    if(+c.slot>0)assert.equal(c.parent,'0')
  }
  for(const r of table('T629/layers')){
    const keep=exits.map((c,i)=>({slot:+c.slot,track:next.tracks[i+5]})).filter(({slot})=>
      r.arm==='both'||r.arm===(slot>=27&&slot<=32?'flare':'torpedo'))
    const data=encodeClip({...next,tracks:old.tracks.concat(keep.map(v=>v.track))})
    assert.deepEqual([data.length,sha(data)],[+r.bytes,r.sha256])
  }
})

test('T630 rejects a missing, duplicated, misbound or altered activation channel',()=>{
  const changed=(file,fn)=>receivingInputs((name,base)=>{
    const rows=read(name,base)
    return name==='T629/'+file?fn(rows):rows
  },true,true)
  for(const slot of ['25','32','41']){
    assert.throws(()=>changed('controls',rows=>rows.filter(t=>t.slot!==slot)))
    assert.throws(()=>changed('channels',rows=>rows.filter(t=>t.slot!==slot)))
    for(const file of ['controls','channels'])
      assert.throws(()=>changed(file,rows=>rows.concat(rows.find(t=>t.slot===slot))))
    for(const key of ['parent','selector','scale','restXYZ_WXYZ','refSha256'])
      assert.throws(()=>changed('controls',rows=>rows.map(r=>r.slot===slot?{...r,[key]:'bad'}:r)),key)
  }
})
