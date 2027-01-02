import assert from 'node:assert/strict'
import { helperSetup,helperWatch } from './yard-helpers.mjs'

export const pods778=[false,true].map(probe=>({
  id:'pods-778-'+(probe?'p':'a'),kind:'podOrders',field:'yard',probe
}))

export function podOrders(options){
  assert.deepEqual(options,pods778[+options.probe])
  const lanes=[
    {owner:'uel0301_engineer',pod:'uea0003',x:102,z:202,reclaim:180,capture:240,slots:[0,3,7,14,16,19,23]},
    {owner:'uel0001',pod:'uea0001',x:118,z:160,reclaim:460,capture:560,slots:[0,1,5,10,15,20,25]}
  ]
  const plan={...options,cap:720,lanes}
  return {plan,script:scenario(plan)}
}

const extra=",'OnStartCapture','OnStopCapture','OnStartBeingCaptured','OnStopBeingCaptured','OnCaptured','OnCapturedNewUnit','CreateCaptureEffects'"
function scenario({lanes,cap,probe}){
  return `${helperSetup(probe)}${probe?helperWatch(cap-1,extra):''}
local identities={}
local count=0
local function identity(u)
    if not live(u) then return -1 end
    if not identities[u] then
        count=count+1
        identities[u]=count${probe?'\n        bind(u)':''}
    end
    return identities[u]
end
local function queue(u)
    local cmds=u:GetCommandQueue()
    local types={}
    for _,c in ipairs(cmds) do table.insert(types,tostring(c.commandType)) end
    return table.getn(cmds),types[1] and table.concat(types,',') or '-'
end
local function state(n,role,u,slots)
    if not live(u) then mark('absent',n,role) return end
    local id=entity(u)
    local depth,types=queue(u)
    mark('unit',id,n,role,identity(u),u:GetUnitId(),u:GetArmy(),u:GetCurrentLayer(),entity(u:GetParent()),
        u:IsUnitState('Attached'),entity(u.Parent),entity(u:GetGuardedUnit()),u:IsPaused(),u:GetBuildRate() or '-')
    mark('activity',id,entity(u:GetFocusUnit()),entity(u.EntityBeingReclaimed),u:IsUnitState('Repairing'),
        u:IsUnitState('Reclaiming'),u:IsUnitState('Capturing'),u:GetWorkProgress(),depth,types)${probe?'\n    observe(u,id,slots)':''}
end
local function children(l)
    local child,num=nil,0
    for _,u in ipairs(GetArmyBrain(1):GetListOfUnits(categories.ALLUNITS,false,false)) do
        if live(u) and u:GetUnitId()==l.pod then
            num=num+1
            child=u
        end
    end
    return child,num
end
local function order(n,l,action)
    local u,v=l.owner,l.friendly
    local capture=action=='Capture'
    local num=1
    if capture then u,num=children(l) v=l.hostile end
    local status='issue'
    local attached,eligible,depth,types='-','-',-1,'-'
    if not live(u) or not live(v) or not live(l.owner) then status='absent'
    else
        attached=u:IsUnitState('Attached')
        depth,types=queue(u)
        if capture then eligible=v:IsCapturable() end
        if u:GetArmy()~=1 or v:GetArmy()~=(capture and 2 or 1) then status='army'
        elseif capture and (num~=1 or u.Parent~=l.owner) then status='association'
        elseif n==2 and not l.owner:HasEnhancement('LeftPod') then status='enhancement'
        elseif v:IsBeingBuilt() or v:GetHealth()~=600 or capture and not eligible then status='site'
        elseif (depth>0 and not (capture and types=='29')) or u:GetFocusUnit() or u:IsPaused()
            or u:IsUnitState('Building') or u:IsUnitState('Reclaiming') or u:IsUnitState('Repairing')
            or u:IsUnitState('Capturing') then status='busy' end
    end
    mark('order',n,action,entity(u),identity(u),entity(v),num,attached,depth,types,eligible,status)
    if status~='issue' then return end
    if capture then IssueCapture({u},v) else IssueReclaim({u},v) end
end
local function sites(n,role,x,z,all)
    local found={}
    for _,u in ipairs(all) do
        if live(u) and u:GetUnitId()=='ueb1101' then
            local a,b,c=u:GetPositionXYZ()
            if a==x and c==z then table.insert(found,u) end
        end
    end
    mark('census',n,role,table.getn(found))
    for _,u in ipairs(found) do
        local id=entity(u)
        local a,b,c=u:GetPositionXYZ()
        mark('site',id,n,role,identity(u),u:GetUnitId(),u:GetArmy(),a,b,c,u:GetHealth(),u:GetWorkProgress(),
            u:IsBeingBuilt(),u:IsUnitState('BeingCaptured'))${probe?'\n        observe(u,id,{0,1,2,3,4,5,6,7})':''}
    end
end
local function run()
    WaitTicks(5)
    local brain=GetArmyBrain(1)
    local lanes={
${lanes.map(l=>`        {key='${l.owner}',pod='${l.pod}',x=${l.x},z=${l.z},reclaim=${l.reclaim},capture=${l.capture},slots={${l.slots}}},`).join('\n')}
    }
    for n,l in ipairs(lanes) do
        l.owner=land(l.key,l.x,l.z)
        l.friendly=land('ueb1101',l.x+4,l.z)
        l.hostile=CreateUnit('ueb1101',2,l.x-4,GetTerrainHeight(l.x-4,l.z),l.z,0,0,0,1,'Land')
        l.hostile:SetFireState('1')
        for i,u in ipairs({l.owner,l.friendly,l.hostile}) do
            local a,b,c=u:GetPositionXYZ()
            mark('spawn',entity(u),n,i,identity(u),u:GetUnitId(),u:GetArmy(),u:GetCurrentLayer(),a,b,c)
        end
    end${probe?'\n    randomObserver()':''}
    local acu=lanes[2].owner
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==15 then
            mark('enhance',entity(acu),'LeftPod')
            IssueScript({acu},{TaskName='EnhanceTask',Enhancement='LeftPod'})
        end
        for n,l in ipairs(lanes) do
            if t==l.reclaim then order(n,l,'Reclaim') end
            if t==l.capture then order(n,l,'Capture') end
        end
        local all={}
        for army=1,2 do
            for _,u in ipairs(GetArmyBrain(army):GetListOfUnits(categories.ALLUNITS,false,true)) do
                if live(u) then table.insert(all,u) end
            end
        end
        mark('equipped',entity(acu),not not acu:HasEnhancement('LeftPod'))
        for n,l in ipairs(lanes) do
            state(n,'owner',l.owner,l.slots)
            local pod,num=children(l)
            mark('pods',n,num)
            state(n,'pod',pod,{0,1})
            if live(pod) then state(n,'anchor',pod.guardDummy,{0,1}) end
            sites(n,'friendly',l.x+4,l.z,all)
            sites(n,'hostile',l.x-4,l.z,all)
        end
        mark('bank',brain:GetEconomyStored('MASS'),brain:GetEconomyStoredRatio('MASS'),
            brain:GetEconomyIncome('MASS'),brain:GetEconomyUsage('MASS'),brain:GetEconomyStored('ENERGY'),
            brain:GetEconomyStoredRatio('ENERGY'),brain:GetEconomyIncome('ENERGY'),brain:GetEconomyUsage('ENERGY'))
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
