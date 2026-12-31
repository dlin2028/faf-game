import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { test } from 'node:test'
import { designs } from '../generators/models.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { carrierLiftInputs } from '../generators/model/consumer-controls.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { clip, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { inventory, scaled } from './helpers/attachment-frames.mjs'
import { decode, ref, table } from './helpers/weapon-models.mjs'

const sha=bytes=>hash('sha256',bytes)
const unit='ura0104'
const before=edition('sim-118'),current=edition('sim-119')
const prefix='T604/ura0104-193-lift-'
const read=(key,fixtures)=>fixtures?table(key):inventory(key)
const inputs=table(prefix+'inputs')
const [remove]=table(prefix+'remove')
const target=table('T604/interventions').find(r=>r.profile==='full')
const rows=(source,field)=>source[field].trimEnd().split('\n')
const model=JSON.parse(rows(current,'meshes').find(line=>line.includes(remove.model)))
const names=model.joints.map(([name])=>name)
const find=(source,path)=>JSON.parse(rows(source,'clips').find(line=>line.includes(path)))
const first=find(before,target.path),next=find(current,target.path)
const actions=inventory('actions').filter(t=>t.id===unit && t.group!=='190')

test('T606 both encoders reproduce the isolated full intervention, with no collateral file changes',()=>{
  assert.equal(sha(before.meshes),sha(current.meshes))
  const old=rows(before,'clips'),now=rows(current,'clips')
  assert.equal(old.length,now.length)
  assert.deepEqual(now.flatMap((line,i)=>line===old[i]?[]:[JSON.parse(line).path]),[target.path])
  assert.deepEqual(table('../../reproduction/sim-119-changes'),[
    {path:'content'+target.path,bytes:target.bytes,sha256:target.digest}])
  const generated=[...designs(ref,'sim-119')].find(t=>t.path===target.path)
  const buf=writeSCA(generated.frames,generated.duration,generated.motion)
  assert.equal(sha(buf),target.digest)
  assert(buf.equals(encodeClip(next)))
  assert.deepEqual(first.tracks.map(([n])=>names.indexOf(n)),[1,0,6,20,28])
  assert.deepEqual({...next,tracks:next.tracks.slice(0,4)},{...first,tracks:first.tracks.slice(1)})
  assert.deepEqual(next.tracks.slice(4).map(([n])=>names.indexOf(n)),[18,21,23,26,29,31,38])
  const samples=(action,row)=>{
    const track=action.tracks.indexOf(row.selector)
    assert(track>=0)
    const b=Buffer.alloc(action.frames*28)
    for(let i=0;i<action.frames;i++)action.key(track,i).forEach((v,j)=>b.writeFloatLE(v,i*28+j*4))
    return sha(b)
  }
  assert.equal(samples(clip(encodeClip(first)),remove),remove.sim118Sha256)
  const takeoff=clip(buf)
  assert.equal(takeoff.frames,141)
  for(const r of inputs)assert.equal(samples(takeoff,r),r.refSha256)
  assert(!takeoff.tracks.includes(remove.selector))
})

test('T606 rejects ambiguous bindings, unconfirmed removal and changed parents before generation',()=>{
  const mutate=(key,fn)=>carrierLiftInputs((file,fixtures)=>{
    const data=read(file,fixtures)
    return file===key ? fn(data) : data
  })
  assert.equal(carrierLiftInputs(read).bindings.length,7)
  for(const fn of [rs=>rs.reverse(),rs=>rs.slice(1),rs=>rs.with(1,rs[0]),
    ...['selector','parent','scaleBits','restXYZ_WXYZ','refSha256'].map(k=>rs=>rs.with(0,{...rs[0],[k]:'x'}))])
    assert.throws(()=>mutate(prefix+'inputs',fn),/event/)
  for(const fn of [()=>[],rs=>rs.concat(rs),rs=>rs.with(0,{...rs[0],parent:'4'})])
    assert.throws(()=>mutate(prefix+'remove',fn),/takeoff/)
  assert.throws(()=>mutate('channels',rs=>rs.filter(r=>r.group!=='193'||r.slot!=='1')),/takeoff/)
})

test('T606 composes the opening before flight and verifies every recorded carrier ancestor',()=>{
  const aim=table('T584/aim-controls')[0]
  const clips=new Map(actions.map(t=>[t.group,clip(encodeClip(find(current,t.clip)))]))
  const locals=new Map()
  for(const t of table('T604/stages').filter(r=>r.key.startsWith('r/'))){
    const [name,parent,,,xyz,orientation]=model.joints[+t.slot]
    const rest=[...xyz,...orientation].map(Math.fround)
    assert.equal(parent,+t.parent)
    assert.deepEqual(rest,decode(t.restXYZ_WXYZ))
    let pose=scaled(unit,rest)
    assert.deepEqual(pose,decode(t.scaledRest))
    for(const label of ['A','B']){
      const action=clips.get(t['group'+label])
      const track=action.tracks.indexOf(name)
      if(track>=0){
        const phase=decode(t['phase'+label])[0]
        const key=interpolate(action,track,phase)
        assert.deepEqual(key,decode(t['key'+label]))
        const delta=scaled(unit,join(key,inv(rest)))
        assert.deepEqual(delta,decode(t['delta'+label]))
        pose=join(delta,pose)
      }else assert.equal(t['key'+label],'-')
      assert.deepEqual(pose,decode(t['after'+label]))
    }
    if(t.postController==='saved-aim'){
      const saved=decode(aim['slot'+t.slot+'SavedLocalXYZ_WXYZ'])
      pose=[...pose.slice(0,3),...saved.slice(3)]
    }
    assert.deepEqual(pose,decode(t.finalLocalXYZ_WXYZ))
    locals.set(t.key,pose)
  }
  assert.equal(locals.size,234)
  let observations=0
  for(const t of table('T604/points')){
    if(t.refKey==='-')continue
    let pose=decode(t.bodyXYZ_WXYZ)
    const path=t.path.split('/')
    assert(path.includes(t.slot))
    for(const slot of path){
      pose=join(locals.get(t.refKey.replace(/^r\/\d+\//,'r/'+slot+'/')),pose)
      if(slot===t.slot)break
    }
    const wxyz=pose.slice(3)
    assert.deepEqual(wxyz,decode(t.refDerivedWXYZ))
    assert.deepEqual([...pose.slice(0,3),...rotate([0,0,1],wxyz)],decode(t.refXYZ_forward))
    observations+=t.id==='all'?4:1
  }
  assert.equal(observations,1066)
})
