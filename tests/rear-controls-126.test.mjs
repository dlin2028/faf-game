import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { designs } from '../generators/models.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { receivingInputs } from '../generators/model/consumer-controls.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { clip, model, rotate, join, inv, interpolate } from '../spec/v2/evaluate.mjs'
import { inventory } from './helpers/attachment-frames.mjs'
import { ref, table } from './helpers/weapon-models.mjs'

const sha=data=>hash('sha256',data)
const read=(name,fixtures)=>fixtures?table(name):inventory(name)
const current=edition('sim-126'),before=edition('sim-125')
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

const pins=table('T640/pins')
const path=pins[1].path
const mesh=model(encodeMesh(find('meshes',pins[0].path)))
const {old,next}=changes.get(path)
const actions={273:clip(encodeClip(next)),274:clip(encodeClip(find('clips',pins[2].path)))}
const prior=clip(encodeClip(old))
const controls=table('T640/controls')

test('T641 adds only the measured rear channel to the installed transition',()=>{
  assert.deepEqual([...changes.keys()],[path])
  assert.deepEqual(next.tracks.toSpliced(19,1),old.tracks)
  assert.deepEqual({...next,tracks:old.tracks},old)
  assert.equal(next.tracks[19][0],'Lug7')
  assert.deepEqual([next.frames,next.duration,old.tracks.length],[71,7,21])
  const generated=Array.from(designs(ref,'sim-126')).find(t=>t.path===path)
  const bytes=writeSCA(generated.frames,generated.duration,generated.motion)
  assert(bytes.equals(encodeClip(next)))
  const edits=table('../../reproduction/sim-126-changes')
  assert.deepEqual(edits.map(t=>[t.path,+t.bytes,t.sha256]),[['content'+path,bytes.length,sha(bytes)]])
  const layers=table('T640/layers')
  assert.equal(sha(bytes),layers.find(t=>t.arm==='ordered').sha256)
  assert.equal(sha(encodeClip(old)),pins[1].sim125SHA256)
  assert.equal(bytes.length-encodeClip(old).length,1992)
  for(const r of controls){
    const joint=mesh[+r.slot]
    assert.deepEqual([joint.parent,joint.name,hex(joint.rest)],[+r.parent,r.selector,r.restXYZ_WXYZ])
    for(const group of [273,274])assert.equal(trackHash(actions[group],joint.name),r['sha'+group])
  }
  assert.equal(trackHash(prior,'Lug7'),'-')
})

function verifyPoses(label,total,earlier){
  const clocks=table(label+'/clocks'),rows=table(label+'/stages')
  assert.equal(rows.length,total)
  assert.equal(total,clocks.length*controls.length)
  let unequal=0
  for(const [i,c]of clocks.entries()){
    const action=actions[c.group]
    let frame
    if(action){
      frame=f(unpack(c.seconds)[0]*f((action.frames-1)/action.seconds))
      assert.equal(hex([frame]),c.frame)
    }else assert.equal(c.frame,'-')
    const worlds=new Map([[-1,unpack(c.bodyXYZ_WXYZ)]])
    const priorWorlds=new Map(worlds)
    for (const [k,ctrl]of controls.entries()){
      const r=rows[i*controls.length+k]
      assert.deepEqual([r.pair,r.tick,r.n,r.group,r.frame,r.slot,r.parent],
        [c.pair,c.tick,c.n,c.group,c.frame,ctrl.slot,ctrl.parent])
      const {name,parent,rest}=mesh[+r.slot]
      const scaleFactor=unpack(ctrl.scale)[0]
      let local=scale(rest,scaleFactor)
      const track=action?.tracks.indexOf(name)??-1
      if(track>=0){
        const sample=interpolate(action,track,frame)
        assert.equal(hex(sample),r.sample)
        const delta=scale(join(sample,inv(rest)),scaleFactor)
        assert.equal(hex(delta),r.scaledDelta)
        local=join(delta,local)
      }else assert.deepEqual([r.sample,r.scaledDelta],['-','-'])
      assert.equal(hex(local),r.local)
      const world=join(local,worlds.get(parent))
      worlds.set(+r.slot,world)
      assert.equal(hex(world),r.world)
      assert.equal(observe(world),r.observedXYZForward)
      const unbound=c.group==='273'&&prior.tracks.indexOf(name)<0
      const priorLocal=unbound?scale(rest,scaleFactor):local
      const previous=join(priorLocal,priorWorlds.get(parent))
      priorWorlds.set(+r.slot,previous)
      assert.equal(hex(priorLocal),r.sim125ProjectedLocal)
      assert.equal(hex(previous),r.sim125ProjectedWorld)
      const changed=observe(previous)!==r.observedXYZForward
      assert.equal(r.sim125ProjectedRead,changed?'different':'same')
      if(changed){
        assert.equal(c.group,'273')
        assert(['7','19','23','25','44'].includes(r.slot))
        unequal++
      }
    }
  }
  assert.equal(unequal,earlier)
}

test('T641 reproduces the walk, reverse crossing and release through both muzzle chains',()=>{
  verifyPoses('T640',1910,190)
})

test('T641 rejects missing, repeated or altered sources and leaves earlier editions unchanged',()=>{
  const inputs=read('T431/urs0201-273-other-inputs',true)
  const slot=inputs.find(t=>t.slot==='7')
  const altered=change=>receivingInputs((name,root)=>name==='T431/urs0201-273-other-inputs'
    ?change(inputs):read(name,root),true,true,{rear:true})
  assert.throws(()=>altered(a=>a.filter(r=>r.slot!=='7')))
  assert.throws(()=>altered(a=>[...a,slot]))
  for(const key of ['selector','parent','scaleBits','restXYZ_WXYZ','refSha256'])
    assert.throws(()=>altered(a=>a.map(r=>r===slot?{...r,[key]:'-'}:r)))
  const slots=data=>data.bindings.filter(t=>t.clip===path).map(t=>+t.slot)
  assert.deepEqual(slots(receivingInputs(read,true,true)),[0,9,11])
  assert.deepEqual(slots(altered(a=>a)),[0,7,9,11])
})

test('T642 reproduces the independently placed Syrtis actors during all sampled phases',()=>{
  verifyPoses('T642',1190,115)
})
