import assert from 'node:assert/strict'

export const rearTurretFields={
  placed:'entity rider target layer health',load:'rider entity',move:'entity x y z',
  status:'seated attached x y z health layer',bind:'entity weapons bones create',
  pose:'stage serial x y z w qx qy qz openSeconds openRate openDuration motionSeconds motionRate motionDuration heading pitch',
  point:'stage serial slot x y z forwardX forwardY forwardZ',
  launch:'serial selector x y z',aim:'serial target layer x y z w qx qy qz',
  birth:'serial projectile x y z w qx qy qz vx vy vz tx ty tz',empty:'serial'
}
export const rearTurretProbes=['bind','pose','point','launch','aim','birth','empty']
const statusTicks=[8,15,30,70,99,115,140,157]
const shotTicks=[11,14,17,20,23,26,29,103,106,109,112,118,121,124,127]
const numeric=v=>assert(v.trim()&&Number.isFinite(Math.fround(+v)))
const bool=v=>assert(v==='true'||v==='false')

// Status begins with a boolean. Identify the affected actor from placement.
export function rearTurretActor(job,rows,{stage,field}) {
  if(!['placed','status','load','move'].includes(stage))return
  const [,entity,rider,enemy]=rows[0].marker.split('|')
  if(field==='rider'||field==='attached')return {id:job.rider,entity:rider}
  if(['target','health','layer'].includes(field))return {id:job.enemy,entity:enemy}
  return {id:job.unit,entity}
}

function words(values) {
  if(values.every(v=>v==='-'))return null
  return values.map(v=>{
    numeric(v)
    const b=Buffer.alloc(4)
    b.writeFloatBE(+v)
    return b.toString('hex')
  }).join(' ')
}

function inspect(job,rows) {
  const contexts=[],shots=[],status=[]
  let i=0
  const peek=()=>rows[i]?.marker.split('|',1)[0]
  function take(t,stage,expected=[],context={}) {
    const row=rows[i]
    assert.equal(row?.tick,String(t),'missing '+stage+' at '+t)
    const [key,...args]=row.marker.split('|')
    assert.equal(key,stage)
    assert.equal(args.length,rearTurretFields[stage].split(' ').length)
    assert.deepEqual(args.slice(0,expected.length),expected.map(String))
    contexts[i++]=context
    return args.slice(expected.length)
  }
  const [entity,rider,enemy,layer,health]=take(5,'placed')
  assert.equal(new Set([entity,rider,enemy]).size,3)
  for(const id of [entity,rider,enemy])assert.match(id,/^\d+$/)
  contexts[0]={entity}
  assert(layer==='Air'&&+health>0)
  const owners=new Map([[entity,job.unit],[rider,job.rider],[enemy,job.enemy]])
  let bind=null
  if(job.probe){
    const [weapons,bones,create]=take(5,'bind',[entity],{entity})
    assert.match(weapons,/^\d+$/)
    assert.match(bones,/^\d+$/)
    bool(create)
    bind={weapons:+weapons,bones:+bones,create:create==='true'}
  }
  function sample(t,stage,serial) {
    const input={yaw:job.yaw,stage,serial,weapon:job.weapon}
    const pose=take(t,'pose',[stage,serial],{entity,input})
    pose.slice(0,7).forEach(numeric)
    input.body=words(pose.slice(0,7))
    input.open=words(pose.slice(7,10))
    input.motion=words(pose.slice(10,13))
    input.aim=words(pose.slice(13))
    if(input.open) {
      assert(+pose[9]>0)
      input.phase=Math.fround(+pose[7]*Math.fround((job.frames-1)/+pose[9]))
    }
    for(const [n,slot] of job.route.entries()){
      const path=job.route.slice(0,n+1)
      const values=take(t,'point',[stage,serial,slot],{entity,slot,path,input})
      values.forEach(numeric)
      if(slot===job.route.at(-1)){
        input.xyz=words(values.slice(0,3))
        input.forward=words(values.slice(3))
      }
    }
    return input
  }
  function launch(t) {
    assert(bind.create)
    const serial=shots.length+1
    const shot={tick:t,serial,weapon:job.weapon}
    const context={entity,input:shot}
    const [selector,...xyz]=take(t,'launch',[serial],context)
    xyz.forEach(numeric)
    Object.assign(shot,{selector,named:words(xyz)})
    if(selector===job.selector)Object.assign(context,{selector,path:job.route,slot:job.route.at(-1)})
    if(peek()==='aim'){
      const [target,layer,...pose]=take(t,'aim',[serial],{entity,input:shot})
      assert.match(target,/^\d+$/)
      pose.forEach(numeric)
      Object.assign(shot,{target,layer,targetBody:words(pose)})
    }
    shot.before=sample(t,'before',serial)
    if(peek()==='empty')take(t,'empty',[serial],context)
    else {
      const [projectile,...args]=take(t,'birth',[serial],context)
      assert.match(projectile,/^\d+$/)
      args.slice(0,10).forEach(numeric)
      Object.assign(shot,{projectile,birth:words(args.slice(0,7)),velocity:words(args.slice(7,10)),goal:words(args.slice(10))})
    }
    sample(t,'after',serial)
    shots.push(shot)
  }
  for(let t=5;t<=job.cap-3;t++){
    if(t===job.load)take(t,'load',[rider,entity],{entity:rider})
    if(t===job.move)take(t,'move',[entity,112,12,204],{entity})
    if(statusTicks.includes(t)){
      const [seated,attached,x,y,z,hp,layer]=take(t,'status',[],{entity,input:{rider,enemy}})
      bool(seated)
      bool(attached)
      for(const v of [x,y,z,hp])numeric(v)
      status.push({tick:t,seated:seated==='true',attached:attached==='true',xyz:[x,y,z].join(' '),health:hp,layer})
    }
    if(job.probe){
      sample(t,'step',0)
      while(peek()==='launch'&&+rows[i].tick===t)launch(t)
    }
  }
  assert.equal(i,rows.length-1)
  const facts={bind,status,shots,linked:shots.filter(s=>s.selector===job.selector&&s.named===s.before.xyz).length,
    targets:shots.filter(s=>s.target===enemy).length,births:shots.filter(s=>s.birth).length}
  return {facts,owners,describe:i=>contexts[i]}
}

export function inspectRearTurret(job,left,right) {
  const {facts:reference,owners,describe}=inspect(job,left)
  if(job.probe)assert.deepEqual(reference.shots.map(s=>s.tick),shotTicks)
  let candidate=null
  try {
    candidate=inspect(job,right).facts
  }catch(error){
    if(!(error instanceof assert.AssertionError))throw error
    // The ordered comparison still reports a malformed or missing candidate marker.
  }
  return {owners,describe,summary:{reference,candidate}}
}

function linked(job,f) {
  return f?.bind?.weapons===2&&f.bind.bones===job.count&&f.bind.create&&
    f.linked===shotTicks.length&&f.shots.length===shotTicks.length
}

export function activateRearTurret(job,events,add) {
  const {reference:a,candidate:b}=events.rearTurret
  // A health change says nothing about the identity of the projectile that hit.
  // Compare only the relevant columns, retaining signed zeros and original precision.
  function status(id,mechanic,scope,key,observed,start=0) {
    const select=f=>f.status.filter(r=>r.tick>=start)
    const left=select(a),right=b&&select(b)
    let counts=null
    if(right&&observed(left)){
      const changed=left.filter((r,i)=>r[key]!==right[i][key])
      const first=changed[0]
      counts={rows:left.length,different:changed.length,first:first?{
        tick:first.tick,stage:'status',id,field:key,reference:first[key],candidate:right[left.indexOf(first)][key]
      }:null}
    }
    add(id,mechanic,'status',scope,counts)
  }
  status(job.unit,'transport','cargo membership','seated',rows=>rows.some(r=>r.seated))
  status(job.rider,'rider','rider attachment flag','attached',rows=>rows.some(r=>r.attached))
  status(job.unit,'movement','carrier XYZ after move order','xyz',rows=>rows.some(r=>r.xyz!==rows[0].xyz),job.move)
  status(job.enemy,'damage','aircraft health loss at polls','health',rows=>rows.some(r=>+r.health>=0&&+r.health<+rows[0].health))
  if(!job.probe)return
  const linkedBoth=linked(job,a)&&linked(job,b)
  add(job.unit,'attachment','launch',job.selector+' before creation',linkedBoth?events.byStage.launch:null)
  add(job.unit,'targeting','aim','current aircraft target at creation',
    linkedBoth&&a.targets===a.linked&&b.targets===b.linked?events.byStage.aim:null)
  add(job.unit,'weapons','birth','weapon 2 returned projectile',
    linkedBoth&&a.births===a.linked&&b.births===b.linked?events.byStage.birth:null)
}

export function rearTurretSummary(trials,pairs) {
  const group=trials.filter(t=>t.job.kind==='rearTurret')
  if(!group.length)return
  return [...Map.groupBy(group,t=>t.job.yaw)].map(([yaw,runs])=>{
    const {job}=runs[0]
    const probe=runs.find(t=>t.job.probe)
    const neutral=!!pairs.find(p=>p.probe===probe?.job.id)?.sameLiveBehavior
    const reads=runs.flatMap(t=>[t.reads.reference,t.reads.candidate])
    const loaded=path=>reads.length===4&&reads.every(rows=>rows.some(r=>r.path===path&&+r.reads>0))
    const {reference,candidate}=probe?.events.rearTurret??{}
    const active=f=>linked(job,f)&&f.targets===f.linked&&f.births===f.linked
    const model=loaded(job.model),clip=loaded(job.clip)
    return {yaw,neutral,model,clip,active:neutral&&model&&clip&&active(reference)&&active(candidate),
      live:neutral&&runs.every(t=>t.live),ordered:neutral&&runs.every(t=>!t.events.different),
      launches:probe?.events.byStage.launch,births:probe?.events.byStage.birth}
  })
}
