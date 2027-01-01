import assert from 'node:assert/strict'
import { damageCap, runStructureHits, observeDamage } from './structure-points.mjs'
import { structurePointFields, structurePointProbes } from './structure-hits.mjs'

export const effectsCases = [false,true].map(probe => ({
  id:'effects-636-'+(probe?'p':'a'),kind:'creationEffects',field:'flat',probe
}))
export const devices = {
  ueb4203:{hp:225,damage:[27,54,56,54],parents:[-1,0]},
  xsb1104:{hp:360,damage:[43,86,90,86],parents:[-1,0]},
}
export const deviceSites = Object.keys(devices).flatMap((id,k) =>
  Array.from({length:8},(_,i)=>({id,x:18+10*i,z:45+10*k,at:[7+i%2,9+i,18+i,43+i]})))
export const effectsFields = {
  ...structurePointFields,
  opening:'entity id x y z health bones',
  attached:'entity selector',
  rotate:'entity type selector axis',
  sample:'entity site group x y z w qx qy qz control angle',
  frame:'entity slot x y z fx fy fz',
}
export const effectsProbes = [...structurePointProbes,'attached','rotate','sample','frame']

const instrument = `
    local function sample(u,site)
        local entity=u:GetEntityId()
        local control=u.MySpinner and 'spinner' or u.Rotator and 'rotator' or '-'
        local rotator=u.MySpinner or u.Rotator
        local angle='-'
        if rotator then
            local ok,value=pcall(function() return rotator:GetCurrentAngle() end)
            angle=ok and value or 'absent'
        end
        local x,y,z=u:GetPositionXYZ()
        local q=u:GetOrientation()
        mark('sample',entity,site,open,x,y,z,q[4],q[1],q[2],q[3],control,angle)
        for slot=0,1 do
            local px,py,pz=u:GetPositionXYZ(slot)
            local a,b,c=u:GetBoneDirection(slot)
            mark('frame',entity,slot,px,py,pz,a,b,c)
        end
    end
    local attach=CreateAttachedEmitter
    _G.CreateAttachedEmitter=function(u,slot,...)
        if active then
            if slot=='Outer_Tentaclebase' and u:GetUnitId()=='xsl0402' then
                mark('attached',u:GetEntityId(),slot)
                sample(u,'name')
            elseif open>0 and parents[u:GetUnitId()] then
                sample(u,'request')
            end
        end
        return attach(u,slot,unpack(arg))
    end
    local rotate=CreateRotator
    _G.CreateRotator=function(u,slot,axis,...)
        if active and u and u.GetUnitId and parents[u:GetUnitId()] then
            mark('rotate',u:GetEntityId(),type(slot),slot,axis)
        end
        return rotate(u,slot,axis,unpack(arg))
    end`

export function creationEffects(options){
  assert.deepEqual(options,effectsCases[+options.probe])
  const {probe}=options
  const intro=`
    local function place(key,army,x,z)
        local u=CreateUnit(key,army,x,16,z,0,0,0,1,'Land')
        if army==2 then u:SetFireState('1') end
        mark('opening',u:GetEntityId(),u:GetUnitId(),x,16,z,u:GetHealth(),u:GetBoneCount())
        return u
    end
    place('url0001',2,118,120)
    local actor=place('xsl0402',1,112,112)${probe?"\n    sample(actor,'spawn')":''}`
  const observer=probe ? parents=>observeDamage(parents)+instrument : null
  const script=runStructureHits(devices,deviceSites,observer,intro,probe?"\n        sample(u,'spawn')":'')
  return {plan:{...options,cap:damageCap},script}
}

export function inspectCreationEffects(job,rows){
  const {plan}=creationEffects({id:job.id,kind:job.kind,field:job.field,probe:job.probe})
  assert.equal(job.cap,plan.cap)
  const owners=new Map(),inputs=new Map(),spawns=[],calls=[],samples=[],hits=[],draws=[]
  const summary={calls,samples,hits,draws,attached:0,rotators:0}
  const expect=(values,n)=>assert(values.length===n&&values.every(v=>v!==''&&Number.isFinite(+v)))
  let group=0,groups=0,call,sample
  for(const [i,{tick,marker}] of rows.entries()){
    const [stage,...a]=marker.split('|')
    assert(Object.hasOwn(effectsFields,stage),stage)
    assert.equal(a.length,effectsFields[stage].split(' ').filter(Boolean).length,stage)
    if(!job.probe)assert(!effectsProbes.includes(stage))
    const t=+tick
    if(sample&&sample.points.length<2)assert.equal(stage,'frame')
    if(stage==='opening'){
      const [entity,id,x,y,z]=a
      assert.deepEqual([t,id,+x,+y,+z],owners.size?[5,'xsl0402',112,16,112]:[5,'url0001',118,16,120])
      owners.set(entity,id)
    }else if(stage==='spawn'){
      const [lane,entity,id,x,y,z,hp,count]=a
      const site=deviceSites[spawns.length]
      assert.deepEqual([t,+lane,id,+x,+y,+z,+hp],[5,spawns.length+1,site.id,site.x,16,site.z,devices[id].hp])
      assert(!owners.has(entity)&&+count>=2)
      owners.set(entity,id)
      spawns.push({entity,site})
    }else if(stage==='hit'){
      const [entity,source,amount,health]=a
      const {site}=spawns.find(v=>v.entity===entity)
      const index=site.at.indexOf(t)
      assert(index>=0)
      assert.equal(+amount,devices[site.id].damage[index])
      hits.push({tick:t,entity,source,amount:+amount,health:+health})
    }else if(stage==='group'){
      assert.equal(group,0)
      group=++groups
      assert.deepEqual([+a[0],+a[2],+a[3]],[group,draws.length,calls.length])
    }else if(stage==='close'){
      assert.deepEqual(a.map(Number),[group,draws.length,calls.length])
      group=0
    }else if(stage==='draw'){
      assert.deepEqual([+a[0],+a[1]],[draws.length+1,group])
      draws.push({tick:t,group,range:a.slice(2,4),value:+a[4]})
    }else if(stage==='attached'){
      assert.equal(t,5)
      assert.equal(a[1],'Outer_Tentaclebase')
      summary.attached++
    }else if(stage==='rotate'){
      assert.equal(a[3],'y')
      summary.rotators++
    }else if(stage==='sample'){
      const [entity,site,key,...pose]=a
      assert.equal(+key,group)
      expect(pose.slice(0,7),7)
      sample={entity,site,group,tick:t,body:pose.slice(0,7).map(Number),control:pose[7],angle:pose[8],points:[]}
      samples.push(sample)
    }else if(stage==='frame'){
      const [entity,slot,...pose]=a
      expect(pose,6)
      assert.deepEqual([entity,t,+slot],[sample.entity,sample.tick,sample.points.length])
      assert(+slot<2)
      inputs.set(i,{entity,slot:+slot,input:{...sample,path:+slot?[0,1]:[0]}})
      sample.points.push(pose.map(Number))
    }else if(stage==='effect'){
      const [key,order,entity,id,type,slot,descriptor,draw]=a
      assert.deepEqual([+key,+order,id,+draw],[calls.length+1,group,owners.get(entity),draws.length])
      assert.deepEqual([sample.site,sample.entity,sample.tick,sample.group],['request',entity,t,group])
      call={entity,id,tick:t,serial:+key,group,type,slot,descriptor,draw:+draw,path:[]}
      calls.push(call)
    }else if(stage==='point'){
      const [serial,slot,...pose]=a
      assert.deepEqual([+serial,t,+slot],[call.serial,call.tick,call.path.length])
      expect(pose,6)
      assert.deepEqual(pose.map(Number),sample.points[+slot])
      call.path.push(+slot)
      inputs.set(i,{entity:call.entity,slot:+slot,input:{...call,body:sample.body,angle:sample.angle}})
    }else if(stage==='end'){
      assert.deepEqual([t,i],[job.cap-1,rows.length-1])
    }else assert(!['gone','missing'].includes(stage))
  }
  assert.deepEqual([owners.size,spawns.length,hits.length,group],[18,16,64,0])
  assert.equal(rows.at(-1).marker,'end')
  assert.deepEqual([summary.attached,summary.rotators,samples.length,calls.length],job.probe?[6,16,112,89]:[0,0,0,0])
  assert(samples.every(t=>t.points.length===2))
  for(const {entity,site} of spawns)
    assert.deepEqual(hits.filter(r=>r.entity===entity).map(r=>r.tick),site.at)
  if(job.probe){
    assert.deepEqual([groups,draws.length],[48,543])
    assert.equal(samples.filter(t=>t.site==='name').length,6)
    for(const c of calls){
      assert.equal(c.type,'number')
      assert.deepEqual(c.path,c.slot==='1'?[0,1]:[0])
    }
  }
  return {owners,describe:i=>inputs.get(i),summary}
}

export function activateCreationEffects(job,events,add){
  for(const id of Object.keys(devices)){
    add(id,'damage','hit','four hits per structure',events.creationEffects.byUnit[id+'/hit'])
    if(job.probe)add(id,'attachment','point','requested damage paths',events.creationEffects.byUnit[id+'/point'])
  }
  if(job.probe)add('xsl0402','attachment','frame','named emitter and spawn',events.creationEffects.byUnit['xsl0402/frame'])
}
