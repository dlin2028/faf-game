import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { planIndustry, slotCounts } from './industry-plan.mjs'

const {batches}=planIndustry()
const pilot=new Set(['flat-1','beach-1','held'])
const paired=batches.flatMap(({batch,field})=>[false,true].map(probe=>({
  id:'industry-'+batch+'-'+(probe?'p':'a'),kind:'industry',batch,field,probe,
})))
function isolate({batch,field},only,short){
  return [false,true].map(probe=>({
    id:'industry-'+batch+'-'+only+'-'+(short?'short-':'')+(probe?'p':'a'),
    kind:'industry',batch,field,only,short,probe,
  }))
}
export const industryFamilies={
  industry:paired,
  industryPilot:paired.filter(o=>pilot.has(o.batch)),
  industryRest:paired.filter(o=>!pilot.has(o.batch)),
  industrySingle:batches[0].routes.flatMap(r=>isolate(batches[0],r.source,true)),
}

export function reduceIndustry({job},source){
  const {plan,script}=industry(job)
  assert.deepEqual(job,{id:job.id,...plan,digest:sha256(script)},'stale industry feedback')
  assert(job.sites.some(s=>s.source===source),'select a source in the prior job')
  return isolate(job,source,false)
}

export function industry({batch,field,probe,only,short}) {
  const group=batches.find(g=>g.batch===batch)
  assert(group && group.field===field && typeof probe==='boolean','unknown industry plan')
  const {routes,held=false}=group
  const sites=routes.map(({source,target,mechanic},i)=>({
    source,target,mechanic,x:52+48*i,role:['steady','pause','pause',held?'held':'retry'][i],
  }))
  const [y,z,layer]=field==='flat'?[16,104,'Land']:[12,192,'Water']
  const orders=[[12,1,'factory'],[12,2,'factory'],[12,3,'upgrade'],[12,4,'upgrade'],
    [30,2,'pause'],[30,3,'pause'],[30,4,'pause'],[45,2,'resume'],[45,3,'resume']]
  if(!held)orders.push([45,4,'clear'],[76,4,'upgrade'])
  const cap=200+50*Math.ceil(Math.max(...routes.map(r=>r.ticks))/50)
  const plan={kind:'industry',batch,field,probe,sites,y,z,layer,orders,cap,slots:slotCounts(sites)}
  if(only!==undefined){
    const i=sites.findIndex(s=>s.source===only)
    assert(i>=0 && typeof short==='boolean','unknown isolated source')
    const selected=[sites[i]]
    Object.assign(plan,{only,short,sites:selected,slots:slotCounts(selected),cap:short?100:cap,
      orders:orders.filter(([,n])=>n===i+1).map(([t,,op])=>[t,1,op])})
  }else assert.equal(short,undefined)
  return {plan,script:script(plan)}
}

const watch=`
local function watch(u,id,key)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
    mark('work',id,u:GetBuildRate(),u:GetWorkProgress(),u:IsUnitState('Building'),u:IsUnitState('Upgrading'))
    local a=u:IsUnitState('Upgrading') and u.AnimatorUpgradeManip
    if a then
        local ok,time,length,phase,rate=pcall(function()
            return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
        end)
        if ok then
            mark('clock',id,'ready',time,length,phase,rate)
        else
            mark('clock',id,'unavailable',-1,-1,-1,-1)
        end
    else
        mark('clock',id,'absent',-1,-1,-1,-1)
    end
    for slot=0,slots[key]-1 do
        local px,py,pz=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',id,slot,px,py,pz,i,j,k)
    end
end
`

function script({sites,orders,y,z,layer,slots,probe,cap}) {
  const commands=orders.map(([tick,site,op])=>{
    const {target}=sites[site-1]
    const issue={
      factory:"IssueBuildFactory({u},'"+target+"',1)",
      upgrade:"IssueUpgrade({u},'"+target+"')",
      pause:'u:SetPaused(true)',resume:'u:SetPaused(false)',
      clear:'IssueClearCommands({u})\n                IssueStop({u})\n                u:SetPaused(false)',
    }[op]
    assert(issue)
    return `        if t==${tick} then
            local u=owners[${site}]
            if u:BeenDestroyed() then
                mark('skip',-1,${site},'${op}','${target}',false)
            else
                mark('order',u:GetEntityId(),${site},'${op}','${target}',u:CanBuild('${target}'))
                ${issue}
            end
        end`
  })
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(stage,...)
    local row={'DIFF',tostring(GetGameTick()),stage}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(row,tostring(v))
    end
    LOG(table.concat(row,'|'))
end
local slots={${Object.entries(slots).map(([k,n])=>k+'='+n).join(',')}}
local owners={}
local function spawn(key,x)
    local u=CreateUnit(key,1,x,${y},${z},0,0,0,1,'${layer}')
    u:SetFireState('1')
    table.insert(owners,u)
    mark('spawn',u:GetEntityId(),key,1,x,${y},${z})
end
local function entity(u)
    return u and u:GetEntityId() or -1
end
${probe?watch:''}
local function run()
    WaitTicks(5)
    local b=GetArmyBrain(1)
    b:GiveStorage('ENERGY',1000000)
    b:GiveResource('ENERGY',1000000)
${sites.map(s=>"    spawn('"+s.source+"',"+s.x+")").join('\n')}
    local last={}
    local previous=0
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==5 or math.mod(t,20)==0 then
            b:GiveResource('MASS',1000)
            mark('grant',1000,t==5 and 1000000 or 0)
        end
        local now={}
        local live={}
        local changed=false
        for _,u in ipairs(b:GetListOfUnits(categories.ALLUNITS,false,false)) do
            if not u:BeenDestroyed() and slots[u:GetUnitId()] then
                local id=u:GetEntityId()
                local parent=entity(u:GetParent())
                local building=u:IsBeingBuilt()
                now[id]=tostring(building)..'/'..tostring(parent)
                if last[id]~=now[id] then changed=true end
                table.insert(live,u)
                mark('census',id,u:GetUnitId(),u:GetFractionComplete(),building,u:IsPaused(),entity(u:GetFocusUnit()),parent)
            end
        end
        if table.getn(live)~=previous then changed=true end
        previous=table.getn(live)
        last=now
        mark('frame',table.getn(live))
${probe?`        if changed or t==5 or (t>=11 and t<=90) or math.mod(t,10)==0 or t==${cap-2} then
            mark('bank',b:GetEconomyStored('MASS'),b:GetEconomyStored('ENERGY'),
                b:GetEconomyIncome('MASS'),b:GetEconomyIncome('ENERGY'),
                b:GetEconomyUsage('MASS'),b:GetEconomyUsage('ENERGY'))
            for _,u in ipairs(live) do
                watch(u,u:GetEntityId(),u:GetUnitId())
            end
        end
`:''}${commands.join('\n')}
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
}
