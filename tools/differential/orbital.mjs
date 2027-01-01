import assert from 'node:assert/strict'
import {build,cap} from './orbital-probe.mjs'
import {recovery} from './orbital-recovery.mjs'
import {activateRecovery,inspectRecovery,recoveryFields,recoveryProbes} from './orbital-recovery-observations.mjs'

export const orbitalCases=[false,true].map(probe=>({
  id:'lift-632-'+(probe?'p':'a'),kind:'orbital',field:'flat',probe
}))

export function orbital(options){
  if(options.field==='syrtis')return recovery(options)
  assert.deepEqual(options,orbitalCases[+options.probe])
  return {plan:{...options,cap},script:build(options.probe)}
}

export const orbitalFields={
  ...recoveryFields,
  spawn:'lane entity layer bones',rider:'entity product id parent attached',end:'',
  body:'entity x y z qw qx qy qz',clock:'entity time rate duration fraction',
  point:'entity slot x y z fx fy fz',sat:'entity x y z qw qx qy qz',
  beam:'entity slot x y z fx fy fz',read:'entity type selector x y z'
}
export const orbitalProbes=['body','clock','point','sat','beam','read',...recoveryProbes]

const routes=[[0],[0,1],[0,2],[0,2,3],[0,4],[0,4,5],[0,6],[0,6,7]]
const rider=[0,1,7,11,17]

export function inspectOrbital(job,left){
  if(job.field==='syrtis'){
    const {id,kind,field,trigger,probe}=job
    const {plan}=recovery({id,kind,field,trigger,probe})
    assert.equal(job.cap,plan.cap)
    return inspectRecovery(job,left,routes,orbitalFields)
  }
  const {plan}=orbital({id:job.id,kind:job.kind,field:job.field,probe:job.probe})
  assert.equal(job.cap,plan.cap)
  const owners=new Map(),inputs=new Map(),launchers=[],bindings=[]
  let cursor=0,carried=0,released=0
  function take(stage,tick,entity,details){
    const row=left[cursor]
    assert(row&&+row.tick===tick,stage+' at '+tick)
    const [name,...args]=row.marker.split('|')
    assert.equal(name,stage)
    assert.equal(args.length,orbitalFields[stage].split(' ').filter(Boolean).length)
    if(entity!==undefined){
      assert.equal(args.shift(),entity)
      if(details)inputs.set(cursor,{entity,...details})
    }
    cursor++
    return args
  }
  function numeric(values){
    assert(values.every(s=>s.trim()!==''&&Number.isFinite(+s)))
    return values.map(Number)
  }
  for(const [i,heading]of [-60,120,0].entries()){
    const [lane,entity,layer,bones]=take('spawn',5)
    assert(!owners.has(entity))
    assert.deepEqual([+lane,layer,+bones],[i+1,'Land',8])
    owners.set(entity,'xeb2402')
    launchers.push({lane,entity,heading})
  }
  for(let tick=5;tick<job.cap-1;tick++){
    for(const actor of launchers){
      const {lane,entity,heading}=actor
      const attached=tick>=40&&tick<57
      if(tick>=40){
        const [product,id,parent,state]=take('rider',tick,entity)
        assert.equal(id,'xea0002')
        if(tick===40){
          assert(!owners.has(product))
          actor.product=product
          owners.set(product,id)
        }
        assert.deepEqual([product,parent,state],[actor.product,attached?entity:product,String(attached)])
        if(attached)carried++
        else released++
      }
      if(!job.probe)continue
      const body=numeric(take('body',tick,entity))
      const time=take('clock',tick,entity)
      if(time[0]==='-')assert.deepEqual(time,['-','-','-','-'])
      const clock=time[0]==='-'?null:numeric(time)
      actor.sample={lane,heading,body,clock,attached}
      for(const [slot,path]of routes.entries()){
        const [key,...pose]=take('point',tick,entity,{slot,input:{...actor.sample,path}})
        assert.equal(+key,slot)
        const values=numeric(pose)
        if(slot===5)actor.socket=values.slice(0,3)
      }
      if(actor.product){
        const input={...actor.sample,launcher:entity,path:routes[5],socket:actor.socket}
        const satellite=numeric(take('sat',tick,actor.product,{input}))
        for(const [index,slot]of rider.entries()){
          const [key,...pose]=take('beam',tick,actor.product,{
            slot,input:{...input,satellite,riderPath:rider.slice(0,index+1)}
          })
          assert.equal(+key,slot)
          numeric(pose)
        }
      }
    }
    if(job.probe&&tick===39)for(const {entity,sample,socket}of launchers){
      const ordinal=cursor+1
      const context={slot:5,selector:'Attachpoint01',input:{...sample,path:routes[5]}}
      const [type,selector,...xyz]=take('read',tick,entity,context)
      assert.deepEqual([type,selector],['string',context.selector])
      assert.deepEqual(numeric(xyz),socket)
      bindings.push({ordinal,tick,entity,xyz:socket})
    }
  }
  take('end',job.cap-1)
  assert.equal(cursor,left.length)
  assert.deepEqual([carried,released,bindings.length],[51,156,job.probe?3:0])
  return {owners,describe:i=>inputs.get(i),summary:{carried,released,bindings}}
}

export function activateOrbital(job,events,add){
  if(job.field==='syrtis')return activateRecovery(job,events,add)
  add('xeb2402','construction','rider','three automatic launches')
  add('xea0002','transport','rider','carried then detached from launcher')
  if(!job.probe)return
  add('xeb2402','attachment','read','named satellite socket before transfer')
  for(const slot of routes.keys())add('xeb2402','attachment','point','launcher slot '+slot,events.points['xeb2402/'+slot])
  add('xea0002','attachment','beam','satellite muzzle and contributing parents')
}
