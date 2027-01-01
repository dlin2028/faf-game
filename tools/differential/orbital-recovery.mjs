import assert from 'node:assert/strict'

const cap=1500
export const recoveryCases=['command','loss'].flatMap(trigger=>[false,true].map(probe=>({
  id:'lift-732-'+trigger+'-'+(probe?'p':'a'),kind:'orbital',field:'syrtis',trigger,probe
})))

const attempt={
  command:`if OkayToMessWithArmy and OkayToMessWithArmy(1) then
                    mark('trigger',id,'command','permitted')
                    import('/lua/SimCallbacks.lua').DoCallback('ToggleSelfDestruct',{owner=1,noDelay=false},{satellite})
                else
                    mark('trigger',id,'command','blocked')
                end`,
  loss:`mark('trigger',id,'loss','scripted')
                satellite:Kill()`
}

export function recovery(options){
  assert.deepEqual(options,recoveryCases.find(r=>r.id===options.id))
  const {trigger,probe}=options
  const script=`local setup=import('/lua/sim/ScenarioUtilities.lua')
local framework=import('/lua/ScenarioFramework.lua')
function OnPopulate()
    setup.InitializeArmies()
    framework.SetPlayableArea('AREA_1',false)
end
local function mark(kind,...)
    local a={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(a,tostring(v))
    end
    LOG(table.concat(a,'|'))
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
    local base=CreateUnit('xeb2402',1,706,36.9609375,502,0,0,0,1,'Land')
    base:SetFireState('1')
    local launcher=entity(base)
    local x,y,z=base:GetPositionXYZ()
    local q=base:GetOrientation()
    mark('site',launcher,base:GetUnitId(),base:GetCurrentLayer(),x,y,z,q[4],q[1],q[2],q[3],base:GetBoneCount())
    local products,seen={},{}${probe?observer:''}
    local function remember(u)
        if u and not seen[u] and not u:BeenDestroyed() and u:GetUnitId()=='xea0002' then
            local id=entity(u)
            seen[u]=id
            table.insert(products,u)${probe?'\n            bind(u,id)':''}
        end
    end
    while GetGameTick()<${cap-1} do
        local tick=GetGameTick()
        if tick==5 or math.mod(tick,20)==0 then
            brain:GiveResource('MASS',1000)
            mark('grant',launcher,1000,tick==5 and 1000000 or 0)
        end
        local focus=base:GetFocusUnit()
        local satellite=base.Satellite
        remember(focus)
        remember(satellite)
        for _,u in ipairs(brain:GetListOfUnits(categories.ALLUNITS,false,false)) do remember(u) end
        mark('factory',launcher,base:GetArmy(),base:GetFractionComplete(),not not base.Dead,
            entity(focus),entity(satellite),base:IsUnitState('Building'),not not base.waitingForLaunch,table.getn(products))${probe?"\n        watch(base,launcher,base.AnimManip,baseSlots)":''}
        for _,u in ipairs(products) do
            local id=seen[u]
            if u:BeenDestroyed() then
                mark('discarded',id)
            else
                mark('product',id,u:GetUnitId(),u:GetArmy(),u:GetFractionComplete(),u:IsBeingBuilt(),
                    entity(u:GetParent()),u:IsUnitState('Attached'),not not u.Dead,not not u.IsDying,
                    not not u.SelfDestructThread,entity(u.colliderProj))${probe?'\n                watch(u,id,u.OpenAnim,satelliteSlots)':''}
            end
        end
        if tick==180 then
            local id=entity(satellite)
            if not seen[satellite] or id<0 or satellite.Dead or satellite.IsDying or satellite:GetArmy()~=1
                or satellite:IsUnitState('Attached') or entity(satellite:GetParent())~=id or satellite:GetFractionComplete()~=1 then
                mark('trigger',id,'${trigger}','unavailable')
            else
                ${attempt[trigger]}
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
  return {plan:{...options,cap},script}
}

const observer=`
    local baseSlots={0,1,2,3,4,5,6,7}
    local satelliteSlots={0,1,3,4,5,6,7,11,17}
    local draws=0
    local function watch(u,id,a,slots)
        local x,y,z=u:GetPositionXYZ()
        local q=u:GetOrientation()
        local vx,vy,vz=u:GetVelocity()
        mark('body',id,x,y,z,q[4],q[1],q[2],q[3])
        mark('motion',id,vx,vy,vz)
        local ok,t,r,d,f=pcall(function()
            return a:GetAnimationTime(),a:GetRate(),a:GetAnimationDuration(),a:GetAnimationFraction()
        end)
        if ok then mark('clock',id,t,r,d,f)
        else mark('clock',id,'-','-','-','-') end
        for _,s in ipairs(slots) do
            local i,j,k=u:GetPositionXYZ(s)
            local dx,dy,dz=u:GetBoneDirection(s)
            mark('point',id,s,i,j,k,dx,dy,dz)
        end
    end
    local function observeRead(u,id)
        local position=u.GetPosition
        u.GetPosition=function(self,...)
            local p=position(self,unpack(arg))
            local s=arg[1]
            if p and (type(s)=='number' or type(s)=='string') and GetGameTick()<${cap-1} then
                mark('read',id,type(s),s,p[1],p[2],p[3])
            end
            return p
        end
    end
    observeRead(base,launcher)
    local random=Random
    _G.Random=function(...)
        local result=random(unpack(arg))
        if GetGameTick()<${cap-1} then
            draws=draws+1
            mark('draw',draws,arg[1] or '-',arg[2] or '-',result)
        end
        return result
    end
    local function countdown(name)
        local old=_G[name]
        if old then
            _G[name]=function(id,...)
                if GetGameTick()<${cap-1} then mark('counter',id,name,arg[1] or '-') end
                return old(id,unpack(arg))
            end
        end
    end
    countdown('StartCountdown')
    countdown('CancelCountdown')
    local build=IssueBuildFactory
    if build then
        _G.IssueBuildFactory=function(units,key,count,...)
            if units[1]==base and GetGameTick()<${cap-1} then mark('order',launcher,string.lower(key),count,draws) end
            return build(units,key,count,unpack(arg))
        end
    end
    local function bind(u,id)
        observeRead(u,id)
        local function hook(key)
            local old=u[key]
            if old then
                u[key]=function(self,...)
                    if GetGameTick()<${cap-1} then
                        mark('branch',id,key,draws)
                        if key=='OnKilled' then
                            local vx,vy,vz=self:GetVelocity()
                            mark('velocity',id,vx,vy,vz)
                        end
                    end
                    return old(self,unpack(arg))
                end
            end
        end
        for _,k in ipairs({'OnKilled','OnDestroy','OnImpact','CreateUnitAirDestructionEffects','DeathThread'}) do hook(k) end
        local attach=u.AttachBoneTo
        if attach then
            u.AttachBoneTo=function(self,slot,target,anchor,...)
                if GetGameTick()<${cap-1} then
                    mark('link',id,slot,entity(target),anchor,draws)
                end
                return attach(self,slot,target,anchor,unpack(arg))
            end
        end
        local projectile=u.CreateProjectileAtBone
        if projectile then
            u.CreateProjectileAtBone=function(self,key,slot,...)
                local p=projectile(self,key,slot,unpack(arg))
                if GetGameTick()<${cap-1} and p and not p:BeenDestroyed() then
                    local x,y,z=p:GetPositionXYZ()
                    local q=p:GetOrientation()
                    local vx,vy,vz=p:GetVelocity()
                    mark('debris',id,slot,entity(p),x,y,z,q[4],q[1],q[2],q[3],vx,vy,vz,draws)
                end
                return p
            end
        end
    end`
