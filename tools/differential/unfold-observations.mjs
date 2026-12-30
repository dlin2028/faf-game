import assert from 'node:assert/strict'
import { unfoldWeapons } from './unfold.mjs'

export const unfoldFields={
  placed:'entity ground left right',free:'entity',status:'x y z groundHealth leftHealth rightHealth',
  bind:'weapon entity weapons bones create',
  pose:'stage serial weapon x y z w qx qy qz unfoldSeconds unfoldRate unfoldDuration landSeconds landRate landDuration heading pitch',
  point:'stage serial weapon slot x y z forwardX forwardY forwardZ',
  launch:'serial weapon selector x y z',aim:'serial target layer x y z w qx qy qz',
  birth:'serial projectile x y z w qx qy qz vx vy vz tx ty tz',empty:'serial'
}
export const unfoldProbes=['bind','pose','point','launch','aim','birth','empty']
const statusTicks=[5,12,20,40,70,97]

export function unfoldActor(job,rows,{stage,field}) {
  if(!['placed','free','status'].includes(stage))return
  const [,entity,ground,left,right]=rows[0].marker.split('|')
  if(field.startsWith('ground'))return {id:job.ground,entity:ground}
  if(field.startsWith('left'))return {id:job.air,entity:left}
  if(field.startsWith('right'))return {id:job.air,entity:right}
  return {id:job.unit,entity}
}

function words(values) {
  return values.map(v=>{
    assert(v.trim()&&Number.isFinite(Math.fround(+v)))
    const b=Buffer.alloc(4)
    b.writeFloatBE(+v)
    return b.toString('hex')
  }).join(' ')
}

function inspect(job,rows) {
  const banks=unfoldWeapons(job.unit)
  const contexts=[],shots=[],binds=[]
  let i=0
  function take(t,stage,expected=[],context={}) {
    const row=rows[i]
    assert.equal(row?.tick,String(t),'missing '+stage+' at '+t)
    const [key,...args]=row.marker.split('|')
    assert.equal(key,stage)
    assert.equal(args.length,unfoldFields[stage].split(' ').length)
    assert.deepEqual(args.slice(0,expected.length),expected.map(String))
    contexts[i++]=context
    return args.slice(expected.length)
  }
  const [entity,ground,left,right]=take(job.spawn,'placed')
  const owners=new Map([[entity,job.unit],[ground,job.ground],[left,job.air],[right,job.air]])
  assert.equal(owners.size,4)
  for(const id of owners.keys())assert.match(id,/^\d+$/)
  if(job.probe)for(const n of job.weapons){
    const [weapons,bones,create]=take(job.spawn,'bind',[n,entity],{entity})
    assert.match(weapons,/^\d+$/)
    assert.match(bones,/^\d+$/)
    assert(['true','false'].includes(create))
    binds.push({weapon:n,weapons:+weapons,bones:+bones,create:create==='true'})
  }
  take(job.spawn,'free',[entity],{entity})
  function sample(t,stage,serial,weapon) {
    const {branch}=banks[weapon-1],input={weapon,serial,stage}
    const prefix=[stage,serial,weapon]
    const pose=take(t,'pose',prefix,{entity,input})
    input.body=words(pose.slice(0,7))
    for(const [k,offset]of [['unfold',7],['land',10],['aim',13]]){
      const v=pose.slice(offset,offset+3)
      if(!v.every(x=>x==='-'))input[k]=words(v)
    }
    if(input.unfold)input.phase=Math.fround(+pose[7]*Math.fround((job.frames-1)/+pose[9]))
    for(const [j,slot]of branch.entries()){
      const path=branch.slice(0,j+1)
      const v=take(t,'point',[...prefix,slot],{entity,path,slot,input})
      words(v)
      if(j===branch.length-1)input.tip=words(v)
    }
    return input
  }
  const peek=()=>rows[i]?.marker.split('|',1)[0]
  function launch(t) {
    const serial=shots.length+1,input={tick:t,serial},context={entity,input}
    const [n,selector,...xyz]=take(t,'launch',[serial],context)
    const bank=banks[+n-1]
    assert(bank&&binds[+n-1]?.create)
    const muzzle=bank.muzzles.find(m=>m.selector===selector)
    Object.assign(input,{weapon:+n,selector,xyz:words(xyz)})
    if(muzzle){
      input.slot=muzzle.route.at(-1)
      Object.assign(context,{selector,slot:input.slot,path:muzzle.route})
    }
    if(peek()==='aim'){
      const [target,layer,...pose]=take(t,'aim',[serial],{entity,input})
      assert.match(target,/^\d+$/)
      Object.assign(input,{target,layer,targetBody:words(pose)})
    }
    input.before=sample(t,'before',serial,+n)
    if(peek()==='empty')take(t,'empty',[serial],context)
    else{
      const [projectile,...v]=take(t,'birth',[serial],context)
      assert.match(projectile,/^\d+$/)
      input.projectile=projectile
      input.birth=words(v.slice(0,7))
      input.velocity=words(v.slice(7,10))
      if(!v.slice(10).every(s=>s==='-'))input.goal=words(v.slice(10))
    }
    shots.push(input)
  }
  for(let t=job.spawn;t<=job.cap-3;t++){
    if(statusTicks.includes(t))words(take(t,'status',[],{entity}))
    if(job.probe){
      if(t<=24||t===40)for(const n of job.weapons)sample(t,'step',0,n)
      while(peek()==='launch'&&+rows[i].tick===t)launch(t)
    }
  }
  assert.equal(i,rows.length-1)
  const facts={binds,shots,exits:new Set(shots.map(s=>s.slot).filter(Number.isInteger)).size,
    linked:shots.filter(s=>Number.isInteger(s.slot)&&s.birth?.startsWith(s.xyz+' ')).length,
    targets:shots.filter(s=>[ground,left,right].includes(s.target)).length}
  return {facts,owners,describe:i=>contexts[i]}
}

export function inspectUnfold(job,left,right) {
  const {facts:reference,owners,describe}=inspect(job,left)
  if(job.probe)assert.deepEqual([reference.shots.length,reference.exits],[56,26])
  let candidate=null
  try{candidate=inspect(job,right).facts}
  catch(error){
    if(!(error instanceof assert.AssertionError))throw error
    // Keep the ordered difference even when the candidate lacks a valid event sequence.
  }
  return {owners,describe,summary:{reference,candidate}}
}

export function activateUnfold(job,events,add) {
  const {reference,candidate}=events.unfoldFire
  const confirmed=[reference,candidate].every(s=>s&&s.exits===26&&s.linked===s.shots.length&&
    s.binds.every(b=>b.bones===job.count&&b.create))
  const targeted=confirmed&&[reference,candidate].every(s=>s.targets===s.shots.length)
  add(job.unit,'attachment','launch','exit at projectile creation',confirmed?events.byStage.launch:null)
  add(job.unit,'targeting','aim','current air and ground targets',targeted?events.byStage.aim:null)
  add(job.unit,'weapons','birth','projectile returned from all six weapons',confirmed?events.byStage.birth:null)
}
