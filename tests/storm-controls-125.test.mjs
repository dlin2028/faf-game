import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { designs } from '../generators/models.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { stormInputs } from '../generators/model/consumer-controls.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { clip, model, rotate, join, inv, compose, interpolate } from '../spec/v2/evaluate.mjs'
import { inventory } from './helpers/attachment-frames.mjs'
import { ref, table } from './helpers/weapon-models.mjs'

const sha=data=>hash('sha256',data)
const read=(name,fixtures)=>fixtures?table(name):inventory(name)
const current=edition('sim-125'),before=edition('sim-124')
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

const f=Math.fround
const unpack=words=>words.split(' ').map(s=>Buffer.from(s,'hex').readFloatBE())
function hex(values) {
  const word=Buffer.alloc(4)
  return values.map(v=>{word.writeFloatBE(v);return word.toString('hex')}).join(' ')
}
const scale=(local,s)=>local.map((x,i)=>i<3?f(x*s):x)
const observe=a=>hex([...a.slice(0,3),...rotate([0,0,1],a.slice(3))])
const path=id=>'/units/'+id+'/'+id+'_lod0.scm'
const rig=id=>model(encodeMesh(find('meshes',path(id))))
const death=(trial)=>'/units/xsl0401/xsl0401_adeath0'+(trial===637?1:2)+'.sca'

test('T639 builds exactly the five measured differences from sim-124',()=>{
  const files=table('../../reproduction/sim-125-changes')
  assert.equal(changes.size,5)
  assert.deepEqual(files.map(r=>r.path),[...changes.keys()].sort().map(p=>'content'+p))
  const plans=Array.from(designs(ref,'sim-125')).filter(t=>changes.has(t.path))
  assert.equal(plans.length,5)
  let delta=0
  for(const {path:p,design,count,lod,motion,frames,duration} of plans){
    const {old,next}=changes.get(p)
    const encode=motion?encodeClip:encodeMesh
    const bytes=motion?writeSCA(frames,duration,motion):writeSCM(design,surface(design,lod,count),count)
    assert(bytes.equals(encode(next)),p)
    const base=encode(old)
    const file=files.find(t=>t.path==='content'+p)
    assert.deepEqual([+file.bytes,file.sha256],[bytes.length,sha(bytes)])
    const trial=motion?(p===death(637)?637:638):636
    const layers=table('T'+trial+'/layers').filter(r=>r.file===p)
    assert.equal(sha(bytes),layers.find(r=>r.arm==='full').sha256)
    assert.equal(sha(base),layers.find(r=>!+r.overridden).sha256)
    if(motion){
      assert.deepEqual({...next,tracks:old.tracks},old)
      assert.deepEqual(old.tracks.map(t=>t[0]),['XSL0401'])
    }else{
      const joints=next.joints.slice()
      joints[1]=old.joints[1]
      assert.deepEqual({...next,joints},old)
      assert.deepEqual(next.joints[1].slice(0,2),old.joints[1].slice(0,2))
    }
    delta+=bytes.length-base.length
  }
  assert.equal(delta,50972)
})

test('T636 composes both slots at 112 observed creation and damage calls',()=>{
  const frames=table('T636/frames'),calls=table('T636/controls')
  assert.equal(frames.length,224)
  assert.equal(calls.length,112)
  for(const {id,scale:word} of table('T636/pins')){
    const mesh=rig(id),s=unpack(word)[0]
    for(const r of table('T636/inputs').filter(row=>row.id===id)){
      const b=mesh[+r.slot]
      assert.deepEqual([b.parent,hex(b.rest),hex(scale(b.rest,s))],[+r.parent,r.restXYZ_WXYZ,r.scaledXYZ_WXYZ])
    }
    for(const c of calls.filter(row=>row.id===id)){
      const root=join(scale(mesh[0].rest,s),unpack(c.bodyXYZ_WXYZ))
      const local=scale(mesh[1].rest,s)
      if(c.turnWXYZ!=='-')local.splice(3,4,...compose(unpack(c.turnWXYZ),local.slice(3)))
      const child=join(local,root)
      assert.equal(hex(local),c.afterScaledXYZ_WXYZ)
      assert.equal(hex(root.slice(3)),c.worldRootDerivedWXYZ)
      assert.equal(hex(child.slice(3)),c.worldChildDerivedWXYZ)
      const pair=frames.filter(r=>r.serial===c.serial)
      assert.deepEqual(pair.map(r=>r.slot),['0','1'])
      assert.deepEqual(pair.map(r=>r.worldXYZ+' '+r.forward),[observe(root),observe(child)])
    }
  }
})

for(const [trial,count,enabled] of [[637,280,117],[638,276,118]]){
  const read=name=>table('T'+trial+'/'+name)
  test('T'+trial+' reproduces the moving parents, hold and storm replacement',()=>{
    const mesh=rig('xsl0401'),inputs=read('inputs')
    const action=clip(encodeClip(changes.get(death(trial)).next))
    const s=unpack(inputs[0].scale)[0]
    assert.deepEqual([action.frames,action.seconds],[121,4])
    assert.deepEqual(action.tracks,inputs.map(t=>mesh[+t.slot].name))
    for(const t of inputs)assert.equal(trackHash(action,mesh[+t.slot].name),t.refSha256)
    const stages=read('stages')
    assert.equal(stages.length,count)
    const parents=new Map()
    for(const r of stages){
      const point=mesh[+r.slot],rest=point.rest
      assert.equal(point.parent,+r.parent)
      const localRest=scale(rest,s)
      let local=localRest
      if(r.phase!=='-'){
        const sample=interpolate(action,action.tracks.indexOf(point.name),unpack(r.phase)[0])
        assert.equal(hex(sample),r.sampleXYZ_WXYZ)
        const delta=scale(join(sample,inv(rest)),s)
        assert.equal(hex(delta),r.scaledDeltaXYZ_WXYZ)
        local=join(delta,localRest)
      }
      assert.equal(hex(local),r.beforeAimXYZ_WXYZ)
      if(r.pitchModel!=='-'){
        assert.equal(point.i,8)
        const turn=[1,f(-unpack(r.pitchModel)[0]/2),0,0]
        local.splice(3,4,...compose(turn,local.slice(3)))
      }
      assert.equal(hex(local),r.afterLocalXYZ_WXYZ)
      const key=r.tick+'/'+r.burst+'/'
      if(point.parent>=0)assert.equal(parents.get(key+r.parent),r.parentWorldXYZ_WXYZ)
      const world=join(local,unpack(r.parentWorldXYZ_WXYZ))
      assert.equal(hex(world),r.worldXYZ_WXYZ)
      assert.equal(observe(world),r.observedXYZ_forward)
      parents.set(key+r.slot,hex(world))
    }
    const storm=rig('xsl0402'),size=unpack('3dcccccd')[0],rows=read('storm')
    assert.equal(rows.length,trial===637?194:195)
    let exits=0
    for(const r of rows){
      const root=join(scale(storm[0].rest,size),unpack(r.bodyXYZ_WXYZ))
      const child=join(scale(storm[1].rest,size),root)
      assert.equal(hex(root),r.rootDerivedXYZ_WXYZ)
      assert.equal(hex(child),r.slot1DerivedXYZ_WXYZ)
      assert.equal(observe(child),r.slot1ObservedXYZ_forward)
      if(r.enabled==='true'){
        assert.equal(r.exitMatch,'1')
        assert.equal(r.beamObservedXYZ,r.slot15ObservedXYZ_forward.split(' ').slice(0,3).join(' '))
        exits++
      }
    }
    assert.equal(exits,enabled)
  })
}

test('T639 keeps the measured signed pelvis channel and rejects a single flipped quaternion',()=>{
  const vpath=death(637),b=encodeClip(changes.get(vpath).next)
  const entry={vpath,frame_count:121,duration_seconds:4,version:5}
  checkSca(entry,b,'sim-125')
  assert.throws(()=>checkSca(entry,b,'sim-124'),/rotation sign/)
  const p=b.readUInt32LE(28)+36+88*(8+28*b.readUInt32LE(16))+28+12
  for(let i=0;i<4;i++)b.writeFloatLE(-b.readFloatLE(p+i*4),p+i*4)
  assert.throws(()=>checkSca(entry,b,'sim-125'),/signed rotation channel mismatch/)
})

test('T639 rejects missing, out-of-order and misbound control measurements',()=>{
  const mutate=(file,change)=>stormInputs((name,base)=>{
    const rows=read(name,base)
    return name===file?change(rows):rows
  })
  for(const file of ['T636/inputs','T637/inputs','T638/inputs','T637/channels','T638/channels']){
    assert.throws(()=>mutate(file,a=>a.slice(1)))
    assert.throws(()=>mutate(file,a=>a.toReversed()))
  }
  for(const name of ['T636/inputs','T637/inputs','T638/inputs']){
    for(const key of ['slot','parent','selector','restXYZ_WXYZ','scale'])
      assert.throws(()=>mutate(name,a=>a.map((r,i)=>i===1?{...r,[key]:'invalid'}:r)))
  }
  assert.throws(()=>mutate('T638/channels',a=>a.map((r,i)=>i?r:{...r,QW:'3f800000'})))
})
