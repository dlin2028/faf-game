import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { table } from './tables.mjs'

const source=name=>table(new URL('../../spec/reference/fixtures/T306/'+name+'.tsv',import.meta.url))
const start=20, width=36, life=18
const ids='dalk003 del0204 delk002 drl0204 drlk001 dslk004 ual0103 ual0104 ual0106 ual0111 ual0202 ual0303 ual0304 uel0103 uel0104 uel0106 uel0111 uel0201 uel0202 uel0205 uel0303 uel0304 uel0307 url0103 url0104 url0106 url0107 url0111 url0202 url0205 url0303 url0304 xal0305 xel0306 xrl0302 xsl0104 xsl0111 xsl0201 xsl0202 xsl0304 xsl0305'.split(' ')

const structures={
  10:'uab1102 uab1103 uab1106 uab5202 ueb1102 ueb1103 ueb1106 ueb5202 urb1102 urb1103 urb1106 urb5202 xsb1102 xsb1103 xsb1106 xsb5202',
  14:'xeb0104 xeb0204 xrb0104 xrb0204 xrb0304',
  20:'uab1202 uab1302 uab4202 uab4301 ueb1202 ueb1302 ueb4202 ueb4301 urb1202 urb1302 urb4202 urb4204 urb4205 urb4206 urb4207 xsb1202 xsb1302 xsb4202 xsb4301'
}
const radii=new Map(Object.entries(structures).flatMap(([radius,names])=>
  names.split(' ').map(id=>[id,+radius])))
const mobile={cap:1500,positions:[340,350,360],ids,select:r=>r.motion==='RULEUMT_Land'}
const stationary={cap:1500,positions:[334,340,350],ids:[...radii.keys()].sort(),
  select:r=>r.motion==='RULEUMT_None'&&r.categories.split(',').includes('STRUCTURE')&&
    r.factory==='0'&&r.weaponCount==='0'}

const pair=n=>[false,true].map(probe=>({
  id:'vision-'+n+'-'+(probe?'p':'a'),kind:'vision',field:'syrtis',probe
}))
const groundStructure=r=>r.motion==='RULEUMT_None'&&r.categories.split(',').includes('STRUCTURE')
const shortFactory=new Set(['drlk005','xrl0002','xrl0003','xrl0004','xrl0005'])
const amphibious=new Set(['RULEUMT_Hover','RULEUMT_Amphibious','RULEUMT_AmphibiousFloating'])
const sightGroups={
  factories:{cap:1650,positions:[336,340,350],select:r=>groundStructure(r)&&r.factory==='1'&&!shortFactory.has(r.id),
    digest:'bcec6f35c144e92598c88d7cbd5cbf5040e1b6567b08cf6ed93374a8c8fa3c19'},
  deployment:{cap:250,positions:[330,334,340],select:r=>groundStructure(r)&&r.factory==='1'&&shortFactory.has(r.id),
    digest:'3bed39e2f280fd2a8530b427de1050f5d1502e4418b81910516da527323c61cb'},
  power:{cap:950,positions:[336,340,350],select:r=>groundStructure(r)&&r.weaponKinds==='Death',
    digest:'65100aae7f240bdc0bc33e00d486936b2e406734bb235d2ce96c1bbd5bd57912'},
  defenses:{cap:1750,positions:[340,350,360],select:r=>groundStructure(r)&&+r.weaponCount>0&&r.weaponKinds!=='Death',
    digest:'515e578ddea22fda75bd415fbde64e4ea0930c2133e3a6ccaa05f6e66d42ebf7'},
  shore:{cap:1100,positions:[340,350,382],select:r=>amphibious.has(r.motion),
    digest:'fb05ef49fdff5d812875c50e7f4c1cef245a30d07345cfcb05e919ec52062de2'}
}

const panels=new Map(), optionsById=new Map()
function register(name,panel){
  const cases=pair(name)
  for(const job of cases){
    assert(!panels.has(job.id))
    panels.set(job.id,panel)
    optionsById.set(job.id,Object.freeze(job))
  }
  return Object.freeze(cases)
}
export const visionCases=register(655,mobile)
export const structureVisionCases=register(802,stationary)
export const landSightFamilies=Object.fromEntries(Object.entries(sightGroups)
  .map(([name,panel])=>['landSight'+name[0].toUpperCase()+name.slice(1),register('803-'+name,panel)]))
landSightFamilies.landSight=Object.values(landSightFamilies).flat()
landSightFamilies.producerSight=register('804-isolated',sightGroups.deployment)

const cached=new Map()
export function visionActors(caseId='vision-655-a'){
  const panel=panels.get(caseId)
  assert(panel,'Unknown sight test')
  if(cached.has(panel))return cached.get(panel)
  const list=source('capabilities').filter(r=>r.variant==='base'&&r.layer==='Land'&&
    panel.select(r)&&r.intel==='VisionRadius,WaterVisionRadius').map(r=>r.id).sort()
  if(panel.ids)assert.deepEqual(list,panel.ids)
  const elements=source('behaviors').filter(r=>r.group==='intel'&&list.includes(r.id))
  assert.equal(elements.length,list.length)
  const inputs=new Map(elements.map(r=>[r.id,r.measuredFields]))
  assert.equal(inputs.size,list.length)
  const actors=list.map((id,i)=>{
    const radius=Number(inputs.get(id).match(/(?:^|,)VisionRadius=(\d+)(?:,|$)/)[1])
    if(panel===stationary)assert.equal(radius,radii.get(id),id)
    const tick=start+width*i
    return Object.freeze({id,radius,tick,removed:tick+life})
  })
  if(panel===mobile)assert.deepEqual([18,20,22,24,26].map(v=>actors.filter(t=>t.radius===v).length),[11,12,4,2,12])
  if(panel.digest){
    const values=actors.map(a=>a.id+'\t'+a.radius+'\n').join('')
    assert.equal(sha256(values),panel.digest,caseId+' sight declarations')
  }
  assert(start+width*actors.length<panel.cap)
  cached.set(panel,Object.freeze(actors))
  return actors
}

const isolated=id=>id.startsWith('vision-804-')
const recipes=new Map(table(new URL('../../spec/reference/fixtures/T736/recipes.tsv',import.meta.url))
  .map(r=>[r.id,r.target]))

function isolateProducts(actors){
  const products=actors.map(({id})=>recipes.get(id))
  assert(products.every(id=>/^[a-z0-9]+$/.test(id??'')))
  assert.equal(new Set(products).size,actors.length)
  return `
    local products={${products.map(id=>"'"+id+"'").join(',')}}
    local outputs={}
    for _,key in ipairs(products) do outputs[key]=true end
    local army=GetArmyBrain(1)
    local function census()
        local child=nil
        local count=0
        for _,u in ipairs(army:GetListOfUnits(categories.ALLUNITS,false,false)) do
            if u and not u:BeenDestroyed() and outputs[u:GetUnitId()] then
                count=count+1
                child=u
            end
        end
        return count,child
    end
    local function isolate(actor,id,n)
        local count,child=census()
        if count~=1 then mark('gone','product',n,'count',count) return false end
        if child==actor or child:GetUnitId()~=products[n] then
            mark('gone','product',n,'type',child:GetUnitId()) return false
        end
        for i=1,3 do
            if child==targets[i] then mark('gone','product',n,'target',i) return false end
        end
        if child:IsBeingBuilt() or child:GetFractionComplete()~=1 then
            mark('gone','product',n,'incomplete') return false
        end
        local pointer=actor.Spawn
        local linked=false
        if pointer then
            local kind=type(pointer)
            if (kind~='table' and kind~='userdata') or not pointer.BeenDestroyed then
                mark('gone','product',n,'pointer-type',kind) return false
            end
            if not pointer:BeenDestroyed() then
                if child~=pointer then mark('gone','product',n,'pointer-conflict') return false end
                linked=true
            end
        end
        mark('product',id,n,child:GetEntityId(),child:GetUnitId(),linked,count)
        child:Destroy()
        if not child:BeenDestroyed() or census()~=0 then
            mark('gone','product',n,'disposal') return false
        end
        return true
    end`
}

const readVision=`
    local function sample(actor,id)
        if actor then
            local x,y,z=actor:GetPositionXYZ()
            local q=actor:GetOrientation()
            mark('observer',id,actor:IsIntelEnabled('Vision'),actor:GetIntelRadius('Vision'),
                 x,y,z,q[4],q[1],q[2],q[3])
        end
        for i=1,3 do
            local unit=targets[i]
            local blip=unit:GetBlip(1)
            local present=blip and true or false
            local sight=blip and blip:IsSeenNow(1) or false
            local radar=blip and blip:IsOnRadar(1) or false
            local x,y,z=unit:GetPositionXYZ()
            local q=unit:GetOrientation()
            mark('sight',id,i,unit:GetEntityId(),present,sight,radar,x,y,z,q[4],q[1],q[2],q[3])
        end
    end`

export function vision(options){
  assert.deepEqual(options,optionsById.get(options.id))
  const actors=visionActors(options.id)
  const {positions,cap}=panels.get(options.id)
  const heights=positions.map(x=>x===336?36.9375:x===382?36.8515625:36.9453125)
  const varied=new Set(heights).size>1
  const isolate=isolated(options.id)
  const guarded=isolate||options.id.startsWith('vision-803-')
  const targetCheck=guarded?"\n        if not target or target:BeenDestroyed() then mark('gone','target',i) return end":''
  const observerCheck=guarded?"\n            if not actor or actor:BeenDestroyed() then mark('gone','observer',names[n]) return end":''
  const activeCheck=guarded?`
        for i=1,3 do
            if targets[i]:BeenDestroyed() then mark('gone','target',i) return end
        end
        if actor and actor:BeenDestroyed() then mark('gone','observer',names[n]) return end`:''
  const script=`local setup=import('/lua/sim/ScenarioUtilities.lua')
local framework=import('/lua/ScenarioFramework.lua')
function OnPopulate()
    setup.InitializeArmies()
    framework.SetPlayableArea('AREA_1',false)
end
local function mark(kind,...)
    local fields={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(fields,tostring(v))
    end
    LOG(table.concat(fields,'|'))
end
local function run()
    WaitTicks(5)
    local names={${actors.map(a=>"'"+a.id+"'").join(',')}}
    local targets={}
    local locations={${positions.join(',')}}${varied?'\n    local elevations={'+heights.join(',')+'}':''}
    for i=1,3 do
        local target=CreateUnit('uel0103',2,locations[i],${varied?'elevations[i]':heights[0]},342,0,0,0,1,'Land')${targetCheck}
        target:SetFireState('1')
        targets[i]=target
        mark('target',i,target:GetEntityId(),target:GetUnitId(),target:GetCurrentLayer())
    end${isolate?isolateProducts(actors):''}${options.probe?readVision:''}
    local n=1
    local actor=nil
    local id=-1
    local nextAt=20
    while GetGameTick()<${cap-1} do
        local tick=GetGameTick()${activeCheck}${isolate?"\n        if census()~=0 then mark('gone','product',n,'remaining') return end":''}
        if n<=${actors.length} and tick==nextAt then
            actor=CreateUnit(names[n],1,328,36.953125,342,0,0,0,1,'Land')${observerCheck}
            actor:SetFireState('1')
            id=actor:GetEntityId()
            mark('observe',id,n,actor:GetUnitId(),actor:GetCurrentLayer())${isolate?"\n            if not isolate(actor,id,n) then return end":''}
        elseif actor and tick==nextAt+18 then
            actor:Destroy()
            mark('remove',id,n)
            actor=nil
            n=n+1
            nextAt=nextAt+36
        end${options.probe?'\n        sample(actor,id)':''}
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for army=1,2 do
        GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
  return {plan:{...options,cap},script}
}

export const visionFields={
  target:'index target type layer',observe:'entity index type layer',remove:'entity index',
  product:'entity index child type linked count',
  observer:'entity enabled radius x y z qw qx qy qz',
  sight:'entity index target present seen radar x y z qw qx qy qz',end:''
}

export const visionProbes=['observer','sight']

// Discover each visibility transition at the sampled tick. A blip can
// survive loss of sight, so do not substitute its presence for LOS.
export function inspectVision(job,rows){
  const {id,kind,probe,field}=job
  assert.equal(vision({id,kind,probe,field}).plan.cap,job.cap)
  if(isolated(id)||id.startsWith('vision-803-')){
    const gone=rows.find(row=>row.marker.startsWith('gone|'))
    if(gone){
      const [,role,unit,...why]=gone.marker.split('|')
      if(role==='product')assert.fail('invalid product '+unit+' at '+gone.tick+' '+why.join(' '))
      assert.fail('missing '+role+' '+unit+' at '+gone.tick)
    }
  }
  const actors=visionActors(id)
  const {positions:slots,cap}=panels.get(id)
  const targets=[], owners=new Map(), trace=new Map(),windows=[]
  const context=new Map()
  let at=0
  function take(tick,tag){
    const row=rows[at++]
    assert(row&&+row.tick===tick,'missing '+tag+' at '+tick)
    const [name,...parts]=row.marker.split('|')
    assert.equal(name,tag)
    assert.equal(parts.length,visionFields[tag].split(' ').filter(Boolean).length)
    return parts
  }
  function position(parts){
    assert.equal(parts.length,7)
    assert(parts.every(s=>s!==''&&Number.isFinite(+s)))
    return parts.map(Number)
  }
  function flag(s){
    assert(['true','false'].includes(s))
    return s==='true'
  }
  for(let i=1;i<=slots.length;i++){
    const [index,entity,type,layer]=take(5,'target')
    assert.deepEqual([index,type,layer],[String(i),'uel0103','Land'])
    assert(/^\d+$/.test(entity)&&!owners.has(entity))
    context.set(at-1,{entity,id:type,input:{army:2,index:i,field}})
    targets.push(entity)
    owners.set(entity,type)
  }
  let window,entity='-1',body,previous=false,preexisting=false
  for(let tick=5;tick<cap-1;tick++){
    const spec=actors[windows.length]
    if(tick===spec?.tick){
      const [key,index,type,layer]=take(tick,'observe')
      assert.deepEqual([+index,type,layer],[windows.length+1,spec.id,'Land'])
      assert(/^\d+$/.test(key)&&!targets.includes(key))
      owners.set(key,type)
      entity=key
      window={...spec,entity,preexisting:previous||preexisting,enabled:true,nominal:true,
        active:0,samples:0,rows:0,different:0,first:null,
        targets:targets.map(target=>({target,present:0,radar:0,seen:0,acquired:null,lost:null}))}
      context.set(at-1,{entity,id:type,input:{army:1,index:+index,start:tick,field}})
      if(isolated(id)){
        const [parent,step,child,product,linked,count]=take(tick,'product')
        assert.deepEqual([parent,step,product,count],[entity,index,recipes.get(type),'1'])
        assert(/^(?:0|[1-9]\d*)$/.test(child)&&child!==entity&&!targets.includes(child))
        window.product={child,type:product,linked:flag(linked),count:+count}
        context.set(at-1,{entity,id:type,input:{army:1,index:+index,start:tick,field,product:window.product}})
      }
      windows.push(window)
    }
    if(tick===window?.removed){
      assert.deepEqual(take(tick,'remove'),[entity,String(windows.length)])
      context.set(at-1,{entity,id:window.id,input:{army:1,index:windows.length,start:window.tick,field}})
    }
    if(!probe)continue
    if(window&&tick<window.removed){
      const [key,enabled,radius,...xyz]=take(tick,'observer')
      assert.equal(key,entity)
      body=position(xyz)
      window.active++
      assert(radius.trim()!==''&&Number.isFinite(+radius))
      window.enabled=flag(enabled)&&window.enabled
      window.nominal=+radius===window.radius&&window.nominal
      trace.set(at-1,{window,body})
      window.rows++
    }else body=null
    previous=false
    for(let i=0;i<slots.length;i++){
      const [key,index,target,exists,now,echo,...xyz]=take(tick,'sight')
      assert.deepEqual([key,+index,target],[entity,i+1,targets[i]])
      const present=flag(exists),seen=flag(now),radar=flag(echo),targetBody=position(xyz)
      assert(present||!(seen||radar))
      previous||=seen||radar
      if(!window){
        preexisting||=seen||radar
        continue
      }
      const track=window.targets[i]
      track.present+=+present
      track.seen+=+seen
      track.radar+=+radar
      if(seen&&track.acquired===null)track.acquired=tick
      if(!seen&&track.acquired!==null&&track.lost===null)track.lost=tick
      window.rows++
      window.samples++
      trace.set(at-1,{window,body,target,targetBody})
    }
    if(window)window.carryover=previous
  }
  take(cap-1,'end')
  assert.equal(at,rows.length)
  assert.equal(windows.length,actors.length)
  if(probe)for(const w of windows){
    const [near,,far]=w.targets
    w.exercised=w.enabled&&w.nominal&&!w.preexisting&&!w.carryover&&w.active===life&&
      w.samples>=width*3&&near.acquired!==null&&near.acquired<w.removed&&
      near.lost!==null&&near.lost>=w.removed&&far.seen===0&&w.targets.every(t=>!t.radar)
  }
  return {owners,summary:{windows},describe(i){
    const hit=trace.get(i)
    if(!hit)return context.get(i)
    const {window:w,body,target,targetBody}=hit
    return {entity:w.entity,id:w.id,input:{army:1,field,index:1+(w.tick-start)/width,radius:w.radius,start:w.tick,removed:w.removed,
      body,target,targetBody}}
  },difference(i,delta){
    const hit=trace.get(i)
    if(hit){hit.window.different++;hit.window.first??=delta}
    const control=context.get(i)?.input
    if(control?.product)windows[control.index-1].exercised=false
  }}
}

export function activateVision(events,add,caseId){
  const [near,middle,far]=panels.get(caseId).positions.map(x=>x-328)
  const scope='stationary army-one sight and clearance at '+near+', '+middle+' and '+far+
    (isolated(caseId)?' after product disposal':'')
  for(const w of events.vision.windows){
    const counts=w.exercised?{rows:w.rows,different:w.different,first:w.first}:null
    add(w.id,'intel','sight',scope,counts)
  }
}
