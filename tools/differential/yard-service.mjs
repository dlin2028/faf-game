import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const rock='/env/redrocks/props/boulder01_prop.bp'
const positions=[
  ['ual0105',102,202,106,300],
  ['ual0303',80,210,84,300],
  ['url0107',131,224,135,480],
  ['xrl0403',118,160,126,300],
  ['ual0105',82.5,223.5,74.5,150],
  ['ual0303',130.5,176.5,126.5,150],
  ['xrl0403',429.5,288.5,437.5,150]
]
const roster=table(new URL('../../spec/reference/fixtures/T306/capabilities.tsv',import.meta.url))
const slots={ual0105:[0],ual0303:[0,15],url0107:[0,5,10,12,13],xrl0403:[0,42]}
const lanes=positions.map(([actor,x,z,tx,hp],i)=>{
  const reclaim=i>=4
  const entry=roster.find(v=>v.id===actor)
  const action=reclaim?'Reclaim':'Repair'
  assert(entry.commands.split(',').includes('RULEUCC_'+action))
  return {actor,x,z,tx,hp,action,target:reclaim?rock:'ueb1101',rate:+entry.buildRate,slots:slots[actor]}
})
export const service763Pilot=[false,true].map(probe=>({
  id:'service-763-'+(probe?'p':'a'),kind:'yardService',field:'yard',probe
}))
export const service763=service763Pilot.map(c=>({...c,id:c.id.replace('763-',c.probe?'763-complete-fx-':'763-complete-')}))

export function yardService(options){
  const extended=options.id.startsWith('service-763-complete-')
  assert.deepEqual(options,(extended?service763:service763Pilot)[+options.probe])
  const {probe}=options
  const plan={...options,lanes,cap:extended?320:240}
  const script=`${probe&&extended?early:''}local setup=import('/lua/sim/ScenarioUtilities.lua')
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
local function land(key,x,z)
    local u=CreateUnit(key,1,x,GetTerrainHeight(x,z),z,0,0,0,1,'Land')
    u:SetFireState('1')
    return u
end
local function selectRock(x,z)
    local found,n=nil,0
    for _,p in ipairs(GetReclaimablesInRect(Rect(x-1.5,z-1.5,x+1.5,z+1.5)) or {}) do
        if not p:BeenDestroyed() then
            local a,b,c=p:GetPositionXYZ()
            if a==x and c==z then found=p n=n+1 end
        end
    end
    if n==1 and string.lower(found.Blueprint.BlueprintId)=='${rock}' and found:GetHealth()==150
        and found.MaxMassReclaim==75 and found.MaxEnergyReclaim==0 and found.ReclaimLeft==1 then return found end
end
local lanes={
${lanes.map(v=>`    {key='${v.actor}',x=${v.x},z=${v.z},tx=${v.tx},hp=${v.hp},action='${v.action}',slots={${v.slots}}},`).join('\n')}
}${probe?observer(plan.cap,extended):''}
local function run()
    WaitTicks(5)
    local brain=GetArmyBrain(1)
    for n,lane in ipairs(lanes) do
        local u=land(lane.key,lane.x,lane.z)
        lane.u=u
        local v
        if lane.action=='Repair' then
            v=land('ueb1101',lane.tx,lane.z)
            v:SetHealth(u,lane.hp)
        else
            v=selectRock(lane.tx,lane.z)
        end
        if not v then mark('missing',entity(u),n) return end
        lane.v=v
        lane.id=entity(u)
        lane.other=entity(v)
        local x,y,z=u:GetPositionXYZ()
        mark('actor',lane.id,n,u:GetUnitId(),u:GetArmy(),u:GetBuildRate(),x,y,z)
        x,y,z=v:GetPositionXYZ()
        local key,army='-',-1
        if lane.action=='Repair' then key=v:GetUnitId() army=v:GetArmy()
        else key=string.lower(v.Blueprint.BlueprintId) end
        mark('target',lane.other,n,key,army,v:GetHealth(),x,y,z)
    end
    local balance=brain:GetEconomyStored('MASS')
    brain:TakeResource('MASS',320)
    mark('withdraw',320,balance,brain:GetEconomyStored('MASS'))${probe?'\n    instrument()':''}
    while GetGameTick()<${plan.cap-1} do
        local tick=GetGameTick()
        for n,lane in ipairs(lanes) do
            local u,v=lane.u,lane.v
            local hp,left,army,progress='-','-','-','-'
            if not v:BeenDestroyed() then
                hp=v:GetHealth()
                if lane.action=='Reclaim' then left=v.ReclaimLeft
                else army=v:GetArmy() progress=v:GetWorkProgress() end
            end
            local commands=u:GetCommandQueue()
            mark('work',lane.id,n,entity(u:GetFocusUnit()),entity(u.EntityBeingReclaimed),
                u:IsUnitState('Repairing'),u:IsUnitState('Reclaiming'),u:GetWorkProgress(),
                table.getn(commands),commands[1] and commands[1].commandType or -1)
            mark('site',lane.other,n,hp,left,army,progress)${probe?'\n            watch(lane)':''}
        end
        mark('bank',brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'),
            brain:GetEconomyIncome('MASS'),brain:GetEconomyIncome('ENERGY'),
            brain:GetEconomyUsage('MASS'),brain:GetEconomyUsage('ENERGY'))
        if tick==12 then
            for n,lane in ipairs(lanes) do
                if lane.u:BeenDestroyed() or lane.v:BeenDestroyed() then mark('skip',lane.id,n)
                else
                    mark('order',lane.id,n,lane.action,lane.other)
                    if lane.action=='Repair' then IssueRepair({lane.u},lane.v)
                    else IssueReclaim({lane.u},lane.v) end
                end
            end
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

const early=`local request
local function capture(name)
    local old=_G[name]
    if old then
        _G[name]=function(u,slot,...)
            if request then request(name,u,slot,arg[1],arg[2]) end
            return old(u,slot,unpack(arg))
        end
    end
end
capture('CreateAttachedEmitter')
capture('CreateEmitterAtBone')
capture('AttachBeamEntityToEntity')
`

const observer=(cap,extended)=>`
local watched={}
local draws=0
local function pose(u,id,slots)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
    for _,s in ipairs(slots) do
        local a,b,c=u:GetPositionXYZ(s)
        local i,j,k=u:GetBoneDirection(s)
        mark('point',id,s,a,b,c,i,j,k)
    end
end
local function clock(id,key,a)
    local ok,t,d,f,r=pcall(function()
        return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
    end)
    if ok then mark('clock',id,key,'ready',t,d,f,r)
    else mark('clock',id,key,a and 'unavailable' or 'absent','-','-','-','-') end
end
local function watch(lane)
    local u,v=lane.u,lane.v
    pose(u,lane.id,lane.slots)
    clock(lane.id,'open',u.BuildingOpenAnimManip)
    clock(lane.id,'work',u.PrepareToBuildManipulator)
    clock(lane.id,'move',u.AnimManip)
    local endpt=u.ReclaimEndpoint
    local x,y,z='-','-','-'
    if entity(endpt)>=0 then x,y,z=endpt:GetPositionXYZ() end
    mark('endpoint',lane.id,entity(endpt),x,y,z)
    if not v:BeenDestroyed() then pose(v,lane.other,${extended?"lane.action=='Repair' and {0,1,7} or {0}":"{0}"}) end
    for i=1,u.BuildBotTotal or 0 do
        local bot=u.BuildBots and u.BuildBots[i]
        if entity(bot)>=0 then
            local id=entity(bot)
            watched[bot]=id
            mark('bot',id,lane.id,i,bot:GetUnitId(),entity(bot.SpawnedBy),entity(bot:GetFocusUnit()))
            pose(bot,id,{0,1})
        end
    end
end
local function bind(u)
    local id=entity(u)
    watched[u]=id
    local old=u.GetPosition
    u.GetPosition=function(self,...)
        local value=old(self,unpack(arg))
        if GetGameTick()<${cap-1} and value then
            mark('query',id,type(arg[1]),arg[1] or '-',value[1],value[2],value[3],draws)
        end
        return value
    end
    local function hook(key)
        local f=u[key]
        if not f then return end
        u[key]=function(self,...)
            if GetGameTick()<${cap-1} then
                local peer=watched[arg[1]] or -1
                mark('callback',id,key,peer,draws)
            end
            return f(self,unpack(arg))
        end
    end
    for _,key in ipairs({'OnStartBuild','OnStopBuild','OnFailedToBuild','CreateBuildEffects','StopBuildingEffects',
        'OnStartRepair','OnStopRepair','OnStartReclaim','OnStopReclaim','CreateReclaimEffects','OnReclaimed','OnDestroy'}) do hook(key) end
end
local function instrument()
    for _,lane in ipairs(lanes) do bind(lane.u) bind(lane.v) end
    local random=Random
    _G.Random=function(...)
        local result=random(unpack(arg))
        if GetGameTick()<${cap-1} then
            draws=draws+1
            mark('random',draws,arg[1] or '-',arg[2] or '-',result)
        end
        return result
    end
    ${extended?`request=function(name,u,slot,peer,bone)
        if GetGameTick()<319 and watched[u] and not u:BeenDestroyed() then
            local x,y,z='-','-','-'
            if type(slot)=='string' or type(slot)=='number' and slot>=0 then x,y,z=u:GetPositionXYZ(slot) end
            local target,anchor=-1,'-'
            if name=='AttachBeamEntityToEntity' then target=entity(peer) anchor=bone end
            mark('effect',watched[u],name,type(slot),slot,target,anchor,x,y,z,draws)
        end
    end`:`local function listen(name)
        local old=_G[name]
        if not old then return end
        _G[name]=function(u,slot,...)
            if GetGameTick()<239 and watched[u] and not u:BeenDestroyed() then
                local x,y,z=u:GetPositionXYZ(slot)
                local target,anchor=-1,'-'
                if name=='AttachBeamEntityToEntity' then
                    target=entity(arg[1])
                    anchor=arg[2]
                end
                mark('effect',watched[u],name,type(slot),slot,target,anchor,x,y,z,draws)
            end
            return old(u,slot,unpack(arg))
        end
    end
    listen('CreateAttachedEmitter')
    listen('CreateEmitterAtBone')
    listen('AttachBeamEntityToEntity')`}
end`
