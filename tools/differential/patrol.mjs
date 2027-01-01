import assert from 'node:assert/strict'
import {engineerRoster} from './service.mjs'

const path='/env/redrocks/props/boulder01_prop.bp'
const target=[74.5,36.9765625,223.5]
const start=[82.5,36.9453125,223.5]
const goal=[70.5,36.98046875,223.5]
const engineer=engineerRoster.find(x=>x.actor==='ual0105')
const orders={move:'IssueMove({actor},destination)',patrol:'IssuePatrol({actor},destination)',reclaim:'IssueReclaim({actor},rock)'}
export const patrol740=Object.keys(orders).flatMap(order=>[false,true].map(probe=>({
  id:'patrol-740-'+order+(probe?'-p':'-a'),kind:'patrol',field:'yard',order,probe
})))
export const patrol741=patrol740.filter(c=>c.order!=='reclaim').map(c=>({...c,id:c.id.replace('740','741')}))

export function patrol(options){
  const queued=options.id.startsWith('patrol-741-')
  assert.deepEqual(options,(queued?patrol741:patrol740).find(c=>c.id===options.id))
  assert.deepEqual(engineer.route,[0])
  const {order,probe}=options
  const cap=queued?320:240
  const plan={...options,actor:engineer.actor,route:engineer.route,path,target,start,goal,cap,...(queued?{queued}: {})}
  const script=`local setup=import('/lua/sim/ScenarioUtilities.lua')
local framework=import('/lua/ScenarioFramework.lua')
function OnPopulate()
    setup.InitializeArmies()
    framework.SetPlayableArea('AREA_1',false)
end
local function mark(stage,...)
    local row={'DIFF',tostring(GetGameTick()),stage}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(row,tostring(v))
    end
    LOG(table.concat(row,'|'))
end
local function entity(u)
    if not u then return -1 end
    if u:BeenDestroyed() then return -2 end
    return u:GetEntityId()
end
local function run()
    WaitTicks(5)
    local brain=GetArmyBrain(1)
    local actor=CreateUnit('ual0105',1,${start.join(',')},0,0,0,1,'Land')
    actor:SetFireState('1')
    local id=entity(actor)
    local x,y,z=actor:GetPositionXYZ()
    local q=actor:GetOrientation()
    mark('spawn',id,actor:GetUnitId(),actor:GetArmy(),actor:GetCurrentLayer(),x,y,z,q[4],q[1],q[2],q[3])
    local balance=brain:GetEconomyStored('MASS')
    brain:TakeResource('MASS',185)
    mark('withdraw',id,185,balance,brain:GetEconomyStored('MASS'))
    local rock,n=nil,0
    for _,p in ipairs(GetReclaimablesInRect(Rect(73,222,76,225)) or {}) do
        if not p:BeenDestroyed() then
            local a,b,c=p:GetPositionXYZ()
            if a>=73 and a<=76 and c>=222 and c<=225 then
                n=n+1
                rock=p
            end
        end
    end
    mark('selection',id,n)
    if n~=1 then return end
    local prop=entity(rock)
    local name=string.lower(rock.Blueprint.BlueprintId)
    local px,py,pz=rock:GetPositionXYZ()
    mark('rock',prop,name,px,py,pz,rock:GetHealth(),rock.MaxMassReclaim,rock.MaxEnergyReclaim,rock.ReclaimLeft)
    if name~='${path}' or px~=74.5 or py~=36.9765625 or pz~=223.5 or rock:GetHealth()~=150
        or rock.MaxMassReclaim~=75 or rock.MaxEnergyReclaim~=0 or rock.ReclaimLeft~=1 then return end${probe?observer(cap,queued):''}
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        local a,b,c=actor:GetPositionXYZ()
        local list=actor:GetCommandQueue()
        mark('travel',id,a,b,c,actor:IsUnitState('Moving'),table.getn(list),list[1] and list[1].commandType or -1)${queued?`
        for n,entry in ipairs(list) do
            mark('queue',id,n,entry.commandType,entry.x or '-',entry.y or '-',entry.z or '-')
        end`:''}
        mark('work',id,actor:IsUnitState('Reclaiming'),entity(actor.EntityBeingReclaimed),actor:GetWorkProgress())
        if rock:BeenDestroyed() then mark('gone',prop)
        else mark('stone',prop,rock:GetHealth(),rock.ReclaimLeft) end
        mark('supply',id,brain:GetEconomyStored('MASS'),brain:GetEconomyStoredRatio('MASS'),
            brain:GetEconomyIncome('MASS'),brain:GetEconomyUsage('MASS'),brain:GetEconomyStored('ENERGY'),
            brain:GetEconomyStoredRatio('ENERGY'),brain:GetEconomyIncome('ENERGY'),brain:GetEconomyUsage('ENERGY'))${probe?'\n        watch()':''}
        if t==12 then
            local destination={${goal.join(',')}}
            mark('order',id,'${order}',${order==='reclaim'?'prop,px,py,pz':'-1,destination[1],destination[2],destination[3]'})
            ${orders[order]}${queued?`
            destination={${start.join(',')}}
            mark('order',id,'${order}',-1,destination[1],destination[2],destination[3])
            ${orders[order]}`:''}
        end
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
  return {plan,script}
}

const observer=(cap,queued)=>`
    local time,energy,mass=actor:GetReclaimCosts(rock)
    mark('cost',id,prop,actor:GetBuildRate(),time,energy,mass,rock.TimeReclaim or '-')
    local draws=0
    local random=Random
    _G.Random=function(...)
        local result=random(unpack(arg))
        if GetGameTick()<${cap-1} then
            draws=draws+1
            mark('random',draws,arg[1] or '-',arg[2] or '-',result)
        end
        return result
    end
    local function hook(u,key,name)
        local old=u[name]
        if old then
            u[name]=function(self,...)
                if GetGameTick()<${cap-1} then
                    local other=arg[1]
                    local peer=-1
                    if other and other.GetEntityId then peer=entity(other) end
                    mark('callback',key,name,peer,draws)
                end
                return old(self,unpack(arg))
            end
        end
    end
    hook(actor,id,'OnStartReclaim')
    hook(actor,id,'OnStopReclaim')
    hook(actor,id,'OnCollisionCheck')
    hook(rock,prop,'OnReclaimed')
    hook(rock,prop,'OnDestroy')
    local motion=actor.OnMotionHorzEventChange
    if motion then
        actor.OnMotionHorzEventChange=function(self,new,old,...)
            if GetGameTick()<${cap-1} then mark('motion',id,new or '-',old or '-') end
            return motion(self,new,old,unpack(arg))
        end
    end
    local function bind(u,key)
        local original=u.GetPosition
        u.GetPosition=function(self,...)
            local p=original(self,unpack(arg))
            if GetGameTick()<${cap-1} and p then
                mark('query',key,type(arg[1]),arg[1] or '-',p[1],p[2],p[3],draws)
            end
            return p
        end
    end
    bind(rock,prop)
    bind(actor,id)
    local function pose(u,key)
        local x,y,z=u:GetPositionXYZ()
        local r=u:GetOrientation()
        mark('pose',key,x,y,z,r[4],r[1],r[2],r[3])
        local i,j,k=u:GetPositionXYZ(0)
        local dx,dy,dz=u:GetBoneDirection(0)
        mark('point',key,0,i,j,k,dx,dy,dz)
    end
    local function clock(name,a)
        local ok,t,d,f,r=pcall(function()
            return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
        end)
        if ok then mark('clock',id,name,'ready',t,d,f,r)
        else mark('clock',id,name,a and 'unavailable' or 'absent','-','-','-','-') end
    end
    local function watch()
        local vx,vy,vz=actor:GetVelocity()
        mark('state',id,entity(actor:GetFocusUnit()),entity(actor:GetGuardedUnit()),vx,vy,vz)
        clock('move',actor.AnimManip)
        clock('work',actor.PrepareToBuildManipulator)${queued?"\n        clock('open',actor.BuildingOpenAnimManip)":''}
        pose(actor,id)
        if not rock:BeenDestroyed() then pose(rock,prop) end
        local endpoint=actor.ReclaimEndpoint
        local x,y,z='-','-','-'
        if entity(endpoint)>=0 then x,y,z=endpoint:GetPositionXYZ() end
        mark('endpoint',id,entity(endpoint),x,y,z)
    end`
