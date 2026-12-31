import assert from 'node:assert/strict'
import {table} from './tables.mjs'
import {lockPlan, lockProbe, orders} from './plant-locks.mjs'

const points=table(new URL('../../spec/v2/attachments/controls.tsv',import.meta.url)).filter(r=>r.key==='url0402')
const slots=[0,4,5,6,7,8,9,13,14,15,16,17,18,20,21,22,23,24,25,38,39,40,41,42,43]
const seat=slots.map(n=>{
  const r=points[n]
  assert.equal(+r.slot,n)
  assert(n===0?+r.parent===-1:slots.includes(+r.parent)&&+r.parent<n)
  assert.match(r.selector,/^[a-zA-Z0-9_]+$/)
  return {slot:n,parent:+r.parent,name:r.selector}
})
const plans=(label,seed=448)=>[false,true].map(probe=>({
  id:'plant-'+seed+'-'+label+'-'+(probe?'p':'a'),kind:'plant',field:'flat',seed,label,probe
}))
export const plantFamilies={plantPilot:plans('north'),plantFunded:plans('funded'),plantLocks:plans('locks',594)}
export function plant(request){
  const family=request.label==='locks'?plantFamilies.plantLocks:
    request.label==='funded'?plantFamilies.plantFunded:plantFamilies.plantPilot
  assert.deepEqual(request,family[+request.probe])
  const plan={...request,unit:'url0402',builder:'url0301',scout:'uel0101',site:[112.5,16,112.5],
    helpers:[[0,-7],[5,-5],[7,0],[5,5],[0,7],[-5,5],[-7,0],[-5,-5]],obstacle:[-1.4,2],
    build:10,assist:12,travel:[0,32],cap:1000,controls:seat}
  if(request.label!=='north')plan.grant=[1000,10000]
  if(request.label==='locks'){
    delete plan.travel
    Object.assign(plan,lockPlan(points))
  }
  return {plan,script:scenario(plan)}
}

function probe(controls){
  const names=controls.map(r=>r.name+'='+r.slot).join(',')
  return `
local function observe(u)
    local number={${names}}
    local original=u.OnAnimCollision
    if not original then
        mark('unobserved',u:GetEntityId(),'OnAnimCollision')
        return
    end
    u.OnAnimCollision=function(self,bone,x,y,z,...)
        local n=type(bone)=='number' and bone or number[bone]
        if n then
            local a,b,c=self:GetPositionXYZ(n)
            mark('contact',self:GetEntityId(),bone,n,x,y,z,a,b,c,GetTerrainHeight(a,c))
        else
            mark('unobserved',self:GetEntityId(),tostring(bone))
        end
        return original(self,bone,x,y,z,unpack(arg))
    end
end
local function observePose(u)
    local a,b,c=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('body',u:GetEntityId(),a,b,c,q[4],q[1],q[2],q[3])
    for _,slot in ipairs({${controls.map(r=>r.slot).join(',')}}) do
        local x,y,z=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',u:GetEntityId(),slot,x,y,z,i,j,k,GetTerrainHeight(x,z))
    end
end`
}

function scenario(p){
  const offsets=p.helpers.map(pair=>'{'+pair.join(',')+'}').join(',')
  const locks=p.label==='locks'
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local row={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(row,tostring(v))
    end
    LOG(table.concat(row,'|'))
end${p.probe?(locks?lockProbe(p):probe(p.controls)):''}
local function run()
    WaitTicks(5)
    local army=GetArmyBrain(1)
    army:GiveStorage('MASS',100000)
    army:GiveStorage('ENERGY',1000000)
    army:GiveResource('MASS',100000)
    army:GiveResource('ENERGY',1000000)
    local site={${p.site.join(',')}}
    local engineers={}
    for i,d in ipairs({${offsets}}) do
        local x,z=site[1]+d[1],site[3]+d[2]
        local u=CreateUnit('${p.builder}',1,x,16,z,0,0,0,1,'Land')
        u:SetFireState('1')
        engineers[i]=u
        mark('spawn',u:GetEntityId(),u:GetUnitId(),x,16,z)
    end
    local actor,rect,departed=false,false,false
    while GetGameTick()<${p.cap-1} do
        local t=GetGameTick()${p.grant?`
        if math.mod(t,10)==0 then
            mark('supply',engineers[1]:GetEntityId(),army:GetEconomyStored('MASS'),
                army:GetEconomyIncome('MASS'),army:GetEconomyRequested('MASS'),
                army:GetEconomyStored('ENERGY'),army:GetEconomyIncome('ENERGY'),army:GetEconomyRequested('ENERGY'))
            army:GiveResource('MASS',${p.grant[0]})
            army:GiveResource('ENERGY',${p.grant[1]})
        end`:''}
        if t==${p.build} then
            mark('build',engineers[1]:GetEntityId(),'${p.unit}',engineers[1]:CanBuild('${p.unit}'),
                army:CanBuildStructureAt('${p.unit}',site))
            IssueBuildMobile({engineers[1]},site,'${p.unit}',{},false)
        elseif t==${p.assist} then
            for i=2,8 do
                mark('guard',engineers[i]:GetEntityId(),engineers[1]:GetEntityId())
                IssueGuard({engineers[i]},engineers[1])
            end
        end
        if not actor and t>${p.build} then
            for _,u in ipairs(army:GetListOfUnits(categories.ALLUNITS,false,false)) do
                if not u:BeenDestroyed() and u:GetUnitId()=='${p.unit}' then
                    actor=u
                    actor:SetFireState('1')
                    local x,y,z=u:GetPositionXYZ()
                    mark('walker',actor:GetEntityId(),actor:GetUnitId(),x,y,z)${p.probe&&!locks?`
                    observe(actor)`:''}
                    break
                end
            end
        end
        if actor and not actor:BeenDestroyed() then
            local id=actor:GetEntityId()
            local x,y,z=actor:GetPositionXYZ()
            local progress=actor:GetFractionComplete()
            local building=actor:IsBeingBuilt()
            mark('progress',id,x,y,z,progress,building)
            if progress>=0.90 and not rect then
                local a,c=x+(${p.obstacle[0]}),z+(${p.obstacle[1]})
                local b=GetTerrainHeight(a,c)
                rect=Rect(a-1,c-1,a+1,c+1)
                local count=table.getn(GetReclaimablesInRect(rect) or {})
                local scout=CreateUnit('${p.scout}',1,a,b,c,0,0,0,1,'Land')
                mark('obstacle',scout:GetEntityId(),scout:GetUnitId(),a,b,c,count)
                scout:Kill()
            end
            if progress>=1 and not building and not departed then
                departed=t${locks?orders(p):`
                local a,c=x+${p.travel[0]},z+${p.travel[1]}
                local b=GetTerrainHeight(a,c)
                mark('move',id,a,b,c)
                IssueMove({actor},{a,b,c})
            end${p.probe?`
            if progress>=0.95 and (not departed or t<=departed+60) then observePose(actor) end`:''}`}
        end
        if rect then
            local items=GetReclaimablesInRect(rect) or {}
            mark('census',actor:GetEntityId(),table.getn(items))
        end
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for i=1,2 do
        GetArmyBrain(i):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
}
