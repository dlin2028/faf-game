import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { designs } from '../generators/models.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { launcherInputs } from '../generators/model/consumer-controls.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { clip, model, rotate, join, inv, interpolate } from '../spec/v2/evaluate.mjs'
import { inventory } from './helpers/attachment-frames.mjs'
import { ref, table } from './helpers/weapon-models.mjs'

const sha=data=>hash('sha256',data)
const read=(name,fixtures)=>fixtures?table(name):inventory(name)
const current=edition('sim-127'),before=edition('sim-126')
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

const fixtures=n=>table('T644/'+n)
const controls=fixtures('inputs')
const mesh=model(encodeMesh(find('meshes','/units/xel0306/xel0306_lod0.scm')))
const groups=[313,312]
const layers=fixtures('layers').filter(t=>t.arm==='both')
const actions=kind=>Object.fromEntries(layers.map(r=>[r.group,clip(encodeClip(changes.get(r.path)[kind]))]))
const updated=actions('next'),prior=actions('old')
const factor=unpack(controls[0].scale)[0]

test('T645 replaces both launcher actions while preserving the model and clock',()=>{
  const edited=table('../../reproduction/sim-127-changes')
  assert.equal(changes.size,2)
  assert.deepEqual([...changes.keys()].sort(),layers.map(r=>r.path).sort())
  const source=[...designs(ref,'sim-127')].filter(t=>changes.has(t.path))
  assert.equal(source.length,2)
  let delta=0
  for(const {group,path,bytes,sha256} of layers){
    const {old,next}=changes.get(path)
    assert.deepEqual({...next,tracks:old.tracks},old)
    assert.deepEqual(prior[group].tracks,['B05_Launcher'])
    const generated=source.find(t=>t.path===path)
    const buf=writeSCA(generated.frames,generated.duration,generated.motion)
    assert(buf.equals(encodeClip(next)))
    assert.equal(sha(encodeClip(old)),fixtures('sources').find(t=>t.path===path).sim126SHA256)
    const entry=edited.find(t=>t.path==='content'+path)
    assert.deepEqual([buf.length,sha(buf)],[+bytes,sha256])
    assert.deepEqual([entry.bytes,entry.sha256],[bytes,sha256])
    delta+=buf.length-encodeClip(old).length
    assert.deepEqual(updated[group].tracks,mesh.slice(1,10).map(p=>p.name))
    for(const row of controls.filter(t=>t.group===group)){
      const {name,parent,rest}=mesh[+row.slot]
      assert.deepEqual([name,parent,hex(rest),hex(scale(rest,factor))],
        [row.sim126Bind,+row.parent,row.restXYZ_WXYZ,row.scaledXYZ_WXYZ])
      assert.equal(trackHash(updated[group],name),row.refSha256)
      assert.equal(trackHash(prior[group],name),row.sim126SHA256)
    }
  }
  assert.equal(delta,34128)
})

function evaluate(c,provider,verify){
  const body=unpack(c.bodyXYZ_WXYZ)
  const heads=new Map([[-1,body]])
  const frames=new Map()
  for(const group of groups){
    const clock=c['seconds'+group]
    if(clock==='-'){
      if(verify)assert.equal(c['frame'+group],'-')
      continue
    }
    const action=provider[group]
    const frame=f(unpack(clock)[0]*f((action.frames-1)/action.seconds))
    if(verify)assert.equal(hex([frame]),c['frame'+group])
    frames.set(group,frame)
  }
  return mesh.map(({parent,name,rest},slot)=>{
    let value=scale(rest,factor)
    const result={slot,parent}
    for(const group of groups){
      const action=provider[group],track=action.tracks.indexOf(name)
      if(track>=0&&frames.has(group)){
        const key=interpolate(action,track,frames.get(group))
        value=join(scale(join(key,inv(rest)),factor),value)
      }
      result['localAfter'+group]=hex(value)
    }
    const world=join(value,heads.get(parent))
    heads.set(slot,world)
    return {...result,worldXYZ_WXYZ:hex(world),observedXYZForward:observe(world)}
  })
}

function verifyPosition(row,slot,now,old){
  assert.equal(+row.parent,now[slot].parent)
  for(const field of ['localAfter313','localAfter312','worldXYZ_WXYZ','observedXYZForward'])
    assert.equal(now[slot][field],row[field],slot+' '+field)
  assert.equal(old[slot].observedXYZForward,row.projected126XYZForward)
  return +(row.observedXYZForward!==row.projected126XYZForward)
}

test('T645 rebuilds the 8,610 opening, load, hold and reversal samples',()=>{
  const clocks=fixtures('clocks'),frames=fixtures('stages'),poses=fixtures('poses')
  const launches=fixtures('launch')
  assert.equal(frames.length,615)
  assert.equal(clocks.length,frames.length)
  let errors=0,births=0
  for(const [i,c] of clocks.entries()){
    const frame=frames[i]
    assert.deepEqual([frame.pair,frame.ord],[c.pair,c.ord])
    const now=evaluate(c,updated,true),old=evaluate(c,prior,false)
    for(let k=0;k<14;k++){
      const key=frame['s'+k],r=poses[+key-1]
      assert.deepEqual([r.key,+r.slot],[key,k])
      errors+=verifyPosition(r,k,now,old)
    }
    if(c.stage==='shot'){
      const r=launches.find(t=>t.pair===c.pair&&t.ord===c.ord)
      assert.equal(mesh[+r.slot].name,r.selector)
      for(const sample of [now,old])assert.equal(sample[+r.slot].worldXYZ_WXYZ,r.observedXYZ_WXYZ)
      births++
    }
  }
  assert.equal(errors,3293)
  assert.equal(births,18)
})

test('T646 rebuilds the actual damage requests with the old and corrected providers',()=>{
  const clocks=table('T646/clocks'),points=table('T646/damage')
  assert.equal(clocks.length,173)
  const paths=Map.groupBy(points,t=>t.pair+'/'+t.request)
  let rows=0,different=0,selected=0,position=0
  for(const c of clocks){
    const now=evaluate(c,updated,true),old=evaluate(c,prior,false)
    const path=paths.get(c.pair+'/'+c.request)
    assert.equal(path.at(-1).readSlot,c.slot)
    for(const t of path){
      const k=+t.readSlot
      const d=verifyPosition({...t,parent:mesh[k].parent},k,now,old)
      different+=d
      if(k===+c.slot)selected+=d
      if(now[k].observedXYZForward.slice(0,26)!==old[k].observedXYZForward.slice(0,26))position++
      rows++
    }
  }
  assert.deepEqual([rows,different,selected],[386,130,101])
  assert.equal(position,32)
})

test('T645 rejects incomplete bindings and a changed parent, digest or selector',()=>{
  const run=(target,edit)=>launcherInputs((name,fixtures)=>{
    const rows=read(name,fixtures)
    return name===target?edit(rows):rows
  })
  const damage=(field,value)=>rows=>rows.map((r,i)=>i?r:{...r,[field]:value})
  assert.equal(run('',null).bindings.length,18)
  assert.throws(()=>run('T644/channels',rows=>rows.slice(1)))
  for(const [k,v]of [['track','0'],['frames','100'],['refSha256','-']])
    assert.throws(()=>run('T644/channels',damage(k,v)))
  for(const [k,v]of [['sim126Bind','lug1'],['parent','7'],['restXYZ_WXYZ','-']])
    assert.throws(()=>run('T644/inputs',rows=>rows.map(r=>r.slot==='1'?{...r,[k]:v}:r)))
})

test('T646 keeps both sets of 60 projectiles on their measured launch paths',()=>{
  const clocks=table('T646/clocks'),launches=table('T646/launch')
  assert.equal(launches.length,120)
  for(const record of launches){
    const {pair,gun,slot,selector,observedXYZ_WXYZ,tick,shot}=record
    const body=clocks.find(t=>t.pair===pair&&t.gun===gun)
    const pose={bodyXYZ_WXYZ:body.bodyXYZ_WXYZ,seconds313:hex([1.5]),seconds312:'-'}
    assert.equal(mesh[+slot].name,selector)
    assert.equal(+tick,26+10*(+shot))
    assert.equal(record.entryBeat,tick)
    assert.equal(record.projectedFromFirstHitXYZ_WXYZ,observedXYZ_WXYZ)
    for(const provider of [updated,prior])
      assert.equal(evaluate(pose,provider,false)[+slot].worldXYZ_WXYZ,observedXYZ_WXYZ)
  }
})
