import assert from 'node:assert/strict'

export const helpers771=[false,true].map(probe=>({
  id:'helpers-771-'+(probe?'p':'a'),kind:'yardHelpers',field:'yard',probe
}))

export function yardHelpers(options){
  assert.deepEqual(options,helpers771[+options.probe])
  const spawns=[
    ['uel0301_engineer',102,202,[0,3,7,14,16,19,23]],
    ['ueb1201',94,202,[0]],
    ['url0301_combat',118,160,[0,3,12,18,26,28,40]],
    ['ueb1201',126,160,[0]],
    ['ueb1101',106,202,[0,1,7]]
  ]
  const plan={...options,cap:240,spawns}
  return {plan,script:scenario(plan)}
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

export function helperSetup(probe){
  return `${probe?early:''}local setup=import('/lua/sim/ScenarioUtilities.lua')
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
local function live(u)
    return u and not u:BeenDestroyed() and not u.Dead
end`
}

function scenario({probe,spawns,cap}){
  return `${helperSetup(probe)}
local function work(u,id)
    local q=u:GetCommandQueue()
    mark('work',id,entity(u:GetFocusUnit()),entity(u.EntityBeingReclaimed),
        u:IsUnitState('Repairing'),u:IsUnitState('Reclaiming'),u:GetWorkProgress(),
        table.getn(q),q[1] and q[1].commandType or -1)
end
local function order(t,i,u,v)
    local request=t==180 and 'Reclaim' or t==100 and 'Clear' or 'Repair'
    local hp=live(v) and v:GetHealth() or '-'
    local status='issue'
    if not live(u) or not live(v) then status='absent'
    elseif u:GetArmy()~=1 or v:GetArmy()~=1 then status='army'
    elseif t==80 and hp~=2500 then status='unexpected'
    elseif t==104 and hp==2500 then status='complete'
    elseif t==180 then
        if hp~=600 then status='changed'
        elseif table.getn(u:GetCommandQueue())~=0 or u:IsUnitState('Repairing') or u:IsUnitState('Reclaiming')
            or u:GetFocusUnit() or u:IsUnitState('Building') then status='busy' end
    end
    if status=='issue' and t==80 then v:SetHealth(u,2150) end
    mark('order',i,request,entity(u),entity(v),hp,live(v) and v:GetHealth() or '-',status)
    if status~='issue' then return end
    if t==100 then IssueClearCommands({u})
    elseif t==180 then IssueReclaim({u},v)
    else IssueRepair({u},v) end
end${probe?helperWatch(cap-1):''}
local lifetimes={}
local serial=0
local function link(owner,u,kind,n)
    if not live(u) then
        mark('vacant',entity(owner),kind,n,u and 'disposed' or 'absent')
        return
    end
    if not lifetimes[u] then
        serial=serial+1
        lifetimes[u]=serial${probe?'\n        bind(u)':''}
    end
    local id=entity(u)
    mark('link',entity(owner),kind,n,id,lifetimes[u],u:GetUnitId(),u:GetArmy(),u:GetCurrentLayer(),
        entity(u:GetParent()),u:IsUnitState('Attached'),entity(u.Parent),entity(u.SpawnedBy),
        entity(u:GetGuardedUnit()),u:IsPaused(),u:GetBuildRate() or '-')
    work(u,id)${probe?'\n    observe(u,id,{0,1})':''}
end
local function run()
    WaitTicks(5)
    local brain=GetArmyBrain(1)
    local rows={
${spawns.map(([key,x,z,slots])=>`        {land('${key}',${x},${z}),{${slots}}},`).join('\n')}
    }
    for i,row in ipairs(rows) do
        local u=row[1]
        row[3]=entity(u)
        local x,y,z=u:GetPositionXYZ()
        mark('spawn',row[3],i,u:GetUnitId(),u:GetArmy(),u:GetCurrentLayer(),x,y,z,u:GetBuildRate() or '-')${probe?'\n        bind(u)':''}
    end
    ${probe?'randomObserver()':''}
    local a,b,c,d,e=rows[1][1],rows[2][1],rows[3][1],rows[4][1],rows[5][1]
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==80 or t==100 or t==104 then
            order(t,1,a,b)
            order(t,2,c,d)
        elseif t==180 then
            if live(b) and b:GetHealth()==2500 then order(t,3,a,e)
            else mark('order',3,'Reclaim',entity(a),entity(e),'-','-','incomplete') end
        end
        for i,row in ipairs(rows) do
            local u,id=row[1],row[3]
            if not live(u) then mark('gone',id)
            else
                if i==1 or i==3 then work(u,id)
                else mark('site',id,u:GetHealth(),u:GetArmy(),u:GetWorkProgress()) end${probe?'\n                observe(u,id,row[2])':''}
            end
        end
        local pod,count=nil,0
        for _,u in ipairs(brain:GetListOfUnits(categories.ALLUNITS,false,false)) do
            if live(u) and u:GetUnitId()=='uea0003' then pod=u count=count+1 end
        end
        mark('helpers',count,c.BuildBotTotal or 0,c.BuildBotsNext or -1,c.BotBone or -1,
            c.ReturnBotsThreadInstance and true or false)
        link(a,pod,'pod',1)
        if live(pod) then link(pod,pod.guardDummy,'anchor',1) end
        for j=1,c.BuildBotTotal or 0 do link(c,c.BuildBots and c.BuildBots[j],'bot',j) end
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

export const helperWatch=(end,extra='')=>`
local function arm(a)
    if not a then return '-','-' end
    local ok,h,p=pcall(function() return a:GetHeadingPitch() end)
    if ok then return h,p end
    return 'error','error'
end
local function opening(a)
    if not a then return '-','-','-','-' end
    local ok,t,d,f,r=pcall(function()
        return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
    end)
    if ok then return t,d,f,r end
    return 'error','error','error','error'
end
local function observe(u,id,route)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
    local h,p=arm(u.BuildArmManipulator)
    local h2,p2=arm(u.BuildArm2Manipulator)
    local t,d,f,r=opening(u.BuildingOpenAnimManip)
    mark('clock',id,u:IsPaused(),h,p,h2,p2,t,d,f,r)
    mark('move',id,opening(u.AnimManip))
    for _,slot in ipairs(route) do
        if slot<u:GetBoneCount() then
            local a,b,c=u:GetPositionXYZ(slot)
            local i,j,k=u:GetBoneDirection(slot)
            mark('point',id,slot,a,b,c,i,j,k)
        else
            mark('point',id,slot,'-','-','-','-','-','-')
        end
    end
end
local watched={}
local draws=0
local function bind(u)
    local id=entity(u)
    watched[u]=id
    local original=u.GetPosition
    u.GetPosition=function(self,...)
        local pos=original(self,unpack(arg))
        if GetGameTick()<${end} and pos then
            mark('query',id,type(arg[1]),arg[1] or '-',pos[1],pos[2],pos[3],draws)
        end
        return pos
    end
    local function hook(key)
        local fn=u[key]
        if not fn then return end
        u[key]=function(self,...)
            if GetGameTick()<${end} then mark('callback',id,key,watched[arg[1]] or -1,draws) end
            return fn(self,unpack(arg))
        end
    end
    for _,name in ipairs({'OnStartBuild','OnStopBuild','CreateBuildEffects','StopBuildingEffects',
        'OnStartRepair','OnStopRepair','OnStartReclaim','OnStopReclaim','CreateReclaimEffects','OnReclaimed',
        'OnTransportAttach','OnTransportDetach','OnDestroy'${extra}}) do hook(name) end
end
request=function(name,u,slot,peer,bone)
    if GetGameTick()<${end} and watched[u] and live(u) then
        local x,y,z='-','-','-'
        if (type(slot)=='string' or type(slot)=='number' and slot>=0) and u:IsValidBone(slot) then
            x,y,z=u:GetPositionXYZ(slot)
        end
        local target,anchor=-1,'-'
        if name=='AttachBeamEntityToEntity' then target=entity(peer) anchor=bone or '-' end
        mark('effect',watched[u],name,type(slot),slot or '-',target,anchor,x,y,z,draws)
    end
end
local function randomObserver()
    local old=Random
    _G.Random=function(...)
        local value=old(unpack(arg))
        if GetGameTick()<${end} then
            draws=draws+1
            mark('random',draws,arg[1] or '-',arg[2] or '-',value)
        end
        return value
    end
end`
