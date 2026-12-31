import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { designs } from '../generators/models.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { carrierTimerInputs } from '../generators/model/consumer-controls.mjs'
import { emitterModel } from '../generators/model/unit-emitters.mjs'
import { checkFrames } from '../generators/model/frames.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { clip, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { controls, inventory, scaled } from './helpers/attachment-frames.mjs'
import { decode, ref, table } from './helpers/weapon-models.mjs'

const sha = bytes=>hash('sha256',bytes)
const expected = new Map()
for (const [file,profile] of [['T585/files','held'],['T590/files','exhaust']]) {
  for (const r of table(file)) if (r.profile===profile) expected.set(r.path,r)
}

const changed = new Map()
const before = edition('sim-116'), current = edition('sim-117')
for (const key of ['meshes','clips']) {
  const old=before[key].trimEnd().split('\n'), next=current[key].trimEnd().split('\n')
  assert.equal(old.length,next.length)
  for(const [i,line] of next.entries()) {
    if (line===old[i]) continue
    const a=JSON.parse(old[i]), b=JSON.parse(line)
    assert.equal(a.path,b.path)
    changed.set(b.path,{a,b})
  }
}

const groups = [
  ['120','uea0104',[26,38],37],
  ['191','ura0104',[36],146],
  ['192','ura0104',[36,40],61],
]
const meshes=new Map(current.meshes.trimEnd().split('\n').filter(line=>/\/units\/(uea0104|ura0104|xea0306|xea3204)\//.test(line))
  .map(line=>JSON.parse(line)).map(b=>[b.path,b]))
const model=id=>meshes.get('/units/'+id+'/'+id+'_lod0.scm')
const actions=new Map()

test('T591 reproduces the carrier and pod diagnostic files without changing other forms or geometry',()=>{
  const files = table('../../reproduction/sim-117-changes')
  assert.equal(files.length,4)
  assert.deepEqual(new Set(changed.keys()),new Set(expected.keys()))
  assert.deepEqual(files,[...expected.values()].map(({path,bytes,sha256})=>
    ({path:'content'+path,bytes,sha256})).sort((a,b)=>a.path<b.path?-1:1))
  const pending=new Set(changed.keys())
  for(const {path,design,lod,count,motion,duration,frames} of designs(ref,'sim-117')){
    if(!pending.delete(path))continue
    const {a,b}=changed.get(path)
    const bytes=motion ? writeSCA(frames,duration,motion) : writeSCM(design,surface(design,lod,count),count)
    assert.equal(sha(bytes),expected.get(path).sha256,path)
    assert(bytes.equals(motion ? encodeClip(b) : encodeMesh(b)),path)
    if(motion){
      assert.deepEqual({...b,tracks:b.tracks.slice(0,a.tracks.length)},a)
    }else{
      assert.equal(lod,0)
      assert.deepEqual({...b,joints:a.joints},a)
      assert.equal(design.id,'xea3204')
      const altered=patch=>({...design,bones:design.bones.with(6,{...design.bones[6],...patch})})
      assert.throws(()=>checkFrames(altered({parent:0}),count),/Invalid production controls/)
      assert.throws(()=>checkFrames(altered({local:[0,0,0]}),count),/Invalid production controls/)
    }
  }
  assert.equal(pending.size,0)
})

test('both XEA3204 exhausts retain their engine parent and exact scaled and unscaled inputs',()=>{
  const b=model('xea3204'),{a}=changed.get(b.path)
  assert.deepEqual(b.joints.map(t=>t[1]),[-1,0,0,0,2,1,3,4])
  assert.deepEqual(b.joints.map(t=>t[0]),a.joints.map(t=>t[0]))
  for(const [i,joint] of b.joints.entries()){
    if(i!==3&&i!==6)assert.deepEqual(joint,a.joints[i])
    else assert.notDeepEqual(joint,a.joints[i])
  }
  for(const r of table('T572/controls').slice(1)){
    const [,parent,,,local,q]=b.joints[r.slot]
    const v2=controls.xea3204[+r.slot]
    const source={1:'Engine_Right',3:'Engine_Left',5:'Exhaust01',6:'Exhaust02'}
    assert.equal(r.selector,source[r.slot])
    assert.equal(b.joints[r.slot][0],'Lug'+r.slot)
    assert.deepEqual([String(parent),r.scaleBits,r.localXYZ_WXYZ],[v2.parent,'3c343958',v2.XYZ_WXYZ])
    assert.deepEqual([...local,...q],decode(r.localXYZ_WXYZ))
    assert.deepEqual(scaled('xea3204',[...local,...q]),decode(r.scaledXYZ_WXYZ))
  }
  const invalid={...b,joints:b.joints.with(5,b.joints[5].with(1,0))}
  assert.throws(()=>encodeMesh(invalid))
})

test('T591 composes the deployed pod endpoints from generated joints on all eleven actual selections',()=>{
  const b=model('xea3204')
  const calls=table('T589/calls')
  assert.equal(calls.length,11)
  let checked=0
  for(const call of calls){
    let parent=-1,world=decode(call.observedBodyXYZ_WXYZ)
    for(const index of call.path.split(',')){
      const [name,p,,,local,q]=b.joints[index]
      assert.equal(p,parent,name)
      world=join(scaled('xea3204',[...local,...q]),world)
      parent=+index
      const row=table('T589/poses').find(r=>r.id===call.id&&r.callMarker===call.marker&&r.slot===index)
      assert.deepEqual([...world.slice(0,3),...rotate([0,0,1],world.slice(3))],decode(row.observedXYZ_forward))
      checked++
    }
  }
  assert.equal(checked,26)
})

for(const [group,id,slots,frames] of groups){
  const inputs=table('T584/'+id+'-'+group+'-timer-inputs')
  const {a,b}=changed.get(inputs[0].clip)
  const action=clip(encodeClip(b))
  actions.set(group,action)
  test('carrier '+group+' appends its exact timer channels in numeric slot order',()=>{
    assert.deepEqual(inputs.map(r=>+r.slot),slots)
    assert.deepEqual(action.tracks.slice(a.tracks.length),inputs.map(r=>r.selector))
    assert.equal(action.frames,frames)
    for(const row of inputs){
      const [name,parent,,,local,q]=model(id).joints[row.slot]
      assert.deepEqual([name,parent],[row.selector,+row.parent])
      assert.deepEqual([...local,...q].map(Math.fround),decode(row.restXYZ_WXYZ))
      const track=action.tracks.indexOf(name)
      assert(track>=a.tracks.length)
      const raw=Buffer.alloc(28*frames)
      for(let i=0;i<frames;i++)action.key(track,i).forEach((x,j)=>raw.writeFloatLE(x,28*i+j*4))
      assert.equal(sha(raw),row.refSha256)
    }
  })
}

test('carrier controls reject reordered, duplicated or unbound contributions and a second takeoff binding',()=>{
  const base=(name,fixtures)=>fixtures?table(name):inventory(name)
  const mutate=fn=>carrierTimerInputs((name,fixtures)=>{
    const rows=base(name,fixtures)
    return name==='T584/uea0104-120-timer-inputs'?fn(rows):rows
  })
  assert.equal(carrierTimerInputs(base).bindings.length,5)
  for(const fn of [rs=>rs.reverse(),rs=>[rs[0],rs[0]],rs=>rs.slice(1),
    ...['parent','scaleBits','selector','restXYZ_WXYZ','refSha256'].map(k=>rs=>rs.with(0,{...rs[0],[k]:'invalid'}))]){
    assert.throws(()=>mutate(fn),/event/)
  }
  const bones=model('xea0306').joints.map(([name])=>({name}))
  const pass=names=>emitterModel({lod:0,design:{id:'xea0306',bones:names}},'sim-117')
  assert.equal(pass(bones).design.bones,bones)
  for(const name of ['Lug26','Lug38'])assert.throws(()=>pass([...bones,{name}]),/bind on XEA0306/)
})

test('held opening precedes fractional landing at the carrier consumer, including rounded-away local changes',()=>{
  const paths=table('T584/stages')
  const extras=table('T584/aim-stages')
  const touched=[]
  for(const r of paths){
    const id=r.id.split('-')[2]
    const [name,p,,,local,q]=model(id).joints[r.ancestor]
    const rest=[...local,...q].map(Math.fround)
    assert.equal(p,+r.parent)
    assert.deepEqual(rest,decode(r.restXYZ_WXYZ))
    let state=scaled(id,rest)
    assert.deepEqual(state,decode(r.scaledRest))
    for(const key of ['first','second']){
      const group=r[key+'Group'],action=actions.get(group)
      const track=action?.tracks.indexOf(name)??-1
      if(track>=0){
        const phase=decode(r[key+'Phase'])[0]
        const input=interpolate(action,track,phase)
        const delta=scaled(id,join(input,inv(rest)))
        assert.deepEqual(input,decode(r[key+'Key']))
        assert.deepEqual(delta,decode(r[key+'Delta']))
        state=join(delta,state)
        if(groups.find(([g])=>g===group)[2].includes(+r.ancestor))touched.push(group+'/'+r.ancestor)
      }else assert.equal(r[key+'Key'],'-')
      assert.deepEqual(state,decode(key==='first'?r.afterFirst:r.afterSecond))
    }
    const aimed=extras.find(v=>v.id===r.id&&v.tick===r.tick&&v.slot===r.ancestor)
    if(aimed)assert.deepEqual(state,decode(aimed.after191))
  }
  assert.equal(paths.length,51)
  assert.deepEqual(touched.sort(),['120/26','120/26','120/38','120/38','191/36','192/36','192/40'])
})
