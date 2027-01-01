import assert from 'node:assert/strict'

const products={xrl0004:'url0205',xrl0002:'url0309',drlk005:'drlk001',xrl0005:'url0304',xrl0003:'xrl0305'}
const schedules=['xrl0004','xrl0004-retry',...Object.keys(products).slice(1)]
const eggProduction=schedules.flatMap(name=>[false,true].map(probe=>{
  const batch='egg-736-'+name
  return {id:'industry-'+batch+(probe?'-p':'-a'),kind:'industry',batch,field:'syrtis',probe}
}))
export const eggFamilies={eggProduction,eggPilot:eggProduction.slice(0,4),eggRest:eggProduction.slice(4)}

export function eggProductionCase(options){
  assert.deepEqual(options,eggProduction.find(c=>c.id===options.id))
  const {batch,probe}=options
  const target=batch.split('-')[2],product=products[target]
  const retry=batch.endsWith('-retry')
  const sites=[{source:'xrl0403',target,product,mechanic:'factory',role:retry?'retry':'steady',x:701}]
  const orders=[[80,1,'build']]
  if(retry)orders.push([120,1,'cancel'],[140,1,'build'])
  const plan={...options,egg:true,sites,orders,cap:800}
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
    brain:GiveStorage('ENERGY',1000000)
    brain:GiveResource('ENERGY',1000000)
    local actor=CreateUnit('xrl0403',1,701,36.9609375,500,0,0,0,1,'Land')
    actor:SetFireState('1')
    local owner=entity(actor)
    local egg,product='${target}','${product}'
    local tracked,seen={actor},{[actor]=owner}
    mark('spawn',owner,actor:GetUnitId(),actor:GetArmy(),actor:GetPositionXYZ())${probe?observer:''}
    local function remember(u)
        if not u or seen[u] or u:BeenDestroyed() then return end
        local key=u:GetUnitId()
        if key~=egg and key~=product then return end
        seen[u]=entity(u)
        table.insert(tracked,u)${probe?'\n        bind(u,key)':''}
    end
    local function issue()
        local site={708.5,36.9609375,500.5}
        mark('request',owner,egg,product,actor:CanBuild(egg),brain:CanBuildStructureAt(egg,site),site[1],site[2],site[3])
        IssueBuildMobile({actor},site,egg,{},false)
    end
    while GetGameTick()<799 do
        local t=GetGameTick()
        if t==5 or math.mod(t,20)==0 then
            brain:GiveResource('MASS',1000)
            mark('grant',1000,t==5 and 1000000 or 0)
        end
        remember(actor:GetFocusUnit())
        for _,u in ipairs(brain:GetListOfUnits(categories.ALLUNITS,false,false)) do remember(u) end
        for _,u in ipairs(tracked) do
            if not u:BeenDestroyed() and u:GetUnitId()==egg then remember(u.Spawn) end
        end
        mark('frame',table.getn(tracked))
        for _,u in ipairs(tracked) do
            local id=seen[u]
            if u:BeenDestroyed() then
                mark('discarded',id)
            else
                local key=u:GetUnitId()
                local output=-1
                if key==egg then output=entity(u.Spawn) end
                local x,y,z=u:GetPositionXYZ()
                mark('subject',id,key,u:GetArmy(),u:GetFractionComplete(),u:IsBeingBuilt(),u:IsUnitState('Building'),
                    entity(u:GetFocusUnit()),entity(u:GetParent()),output,not not u.Dead,x,y,z)${probe?'\n                watch(u,id,key)':''}
            end
        end${probe?'\n        helpers()':''}
        if t==80 then issue() end${retry?`
        if t==120 then
            mark('cancel',owner,entity(actor:GetFocusUnit()))
            IssueClearCommands({actor})
            IssueStop({actor})
        end
        if t==140 then issue() end`:''}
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

const observer=`
    local draws=0
    local random=Random
    _G.Random=function(...)
        local v=random(unpack(arg))
        if GetGameTick()<799 then
            draws=draws+1
            mark('random',draws,arg[1] or '-',arg[2] or '-',v)
        end
        return v
    end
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
    local function watch(u,id,key)
        pose(u,id,u==actor and {0,42} or key==egg and {0,1,2,3} or {0})
        local a=u.OpenAnimManip or u.AnimManip
        local ok,t,d,f,r=pcall(function()
            return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
        end)
        if ok then mark('clock',id,'ready',t,d,f,r)
        else mark('clock',id,a and 'unavailable' or 'absent','-','-','-','-') end
        if key==egg then
            local s=u.EggSlider
            mark('slider',id,not s and 'absent' or s:BeenDestroyed() and 'gone' or 'present')
        end
    end
    local function helpers()
        local endpoint=actor.BeamEndBots
        local x,y,z='-','-','-'
        if entity(endpoint)>=0 then x,y,z=endpoint:GetPositionXYZ() end
        local n=0
        for i=1,actor.BuildBotTotal or 0 do
            local bot=actor.BuildBots and actor.BuildBots[i]
            if entity(bot)>=0 then
                local id=entity(bot)
                n=n+1
                mark('bot',id,i,bot:GetUnitId(),bot:GetArmy(),entity(bot.SpawnedBy),
                    entity(bot:GetGuardedUnit()),entity(bot:GetFocusUnit()),entity(bot:GetParent()))
                pose(bot,id,{0,1})
            end
        end
        mark('helper',owner,n,(actor.BuildBotsNext or 1)-1,not not actor.ReturnBotsThreadInstance,entity(endpoint),x,y,z)
    end
    local function bind(u,key)
        local id=entity(u)
        local position=u.GetPosition
        u.GetPosition=function(self,...)
            local p=position(self,unpack(arg))
            local s=arg[1]
            if GetGameTick()<799 and p and (type(s)=='number' or type(s)=='string') then
                mark('query',id,type(s),s,p[1],p[2],p[3])
            end
            return p
        end
        local function hook(name)
            local old=u[name]
            if not old then return end
            u[name]=function(self,...)
                if GetGameTick()>=799 then return old(self,unpack(arg)) end
                local other=-1
                if u==actor and name~='OnFailedToBuild' and arg[1] and arg[1].GetEntityId then other=entity(arg[1]) end
                mark('callback',id,name,other,draws)
                if name=='OnStopBeingBuilt' then
                    local x,y,z=self:GetPositionXYZ()
                    mark('finish',id,self:GetFractionComplete(),x,y,z)
                    local function after(...)
                        local child=self.Spawn
                        if entity(child)>=0 then
                            local a,b,c=child:GetPositionXYZ()
                            local q=child:GetOrientation()
                            mark('birth',id,entity(child),child:GetUnitId(),child:GetArmy(),a,b,c,q[4],q[1],q[2],q[3])
                        end
                        return unpack(arg)
                    end
                    return after(old(self,unpack(arg)))
                end
                return old(self,unpack(arg))
            end
        end
        if u==actor then
            for _,k in ipairs({'OnStartBuild','CreateBuildEffects','StopBuildingEffects','OnStopBuild','OnFailedToBuild'}) do hook(k) end
        elseif key==egg then
            for _,k in ipairs({'OnFailedToBeBuilt','OnStopBeingBuilt','OnKilled','OnDestroy'}) do hook(k) end
        end
    end
    bind(actor,'xrl0403')
    local beam=AttachBeamEntityToEntity
    _G.AttachBeamEntityToEntity=function(u,slot,v,bone,army,...)
        if GetGameTick()<799 and (u==actor or (u and u.SpawnedBy==actor)) then
            local a,b,c=u:GetPositionXYZ(slot)
            mark('beam',entity(u),slot,entity(v),bone,army,a,b,c,draws)
        end
        return beam(u,slot,v,bone,army,unpack(arg))
    end`
