// T631 · compare UEF arm work while the water transformation is active.
export const cap=300
export function build(probe=false){
 if(typeof probe!=='boolean')throw new TypeError('probe')
 return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local fields={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(fields,tostring(v))
    end
    LOG(table.concat(fields,'|'))
end
local function entity(u)
    return u and u:GetEntityId() or -1
end${probe?watch:''}
local function run()
    WaitTicks(5)
    local brain=GetArmyBrain(1)
    local lanes={{x=1.25,site={4,12,158}},{x=10,site={13,12,156}},{x=64,site={67,12,158}}}
    for i,l in ipairs(lanes) do
        local u=CreateUnit('xel0209',1,l.x,16,128,0,0,0,1,'Land')
        l.u=u
        u:SetFireState('1')
        mark('spawn',i,entity(u),u:GetCurrentLayer(),u:GetBuildRate())${probe?'\n        bind(u)':''}
    end
    while GetGameTick()<299 do
        local t=GetGameTick()
        if t>=117 and t<=190 then
            brain:GiveResource('MASS',100000)
            brain:GiveResource('ENERGY',1000000)
        end
        for i,l in ipairs(lanes) do
            local u=l.u
            if t==12 or t==190 then
                local z=t==12 and 156 or 120
                IssueClearCommands({u})
                IssueMove({u},{l.x,GetSurfaceHeight(l.x,z),z})
                mark('move',entity(u),l.x,z)
            elseif t==118 then
                local allowed=u:CanBuild('ueb2109')
                local valid=brain:CanBuildStructureAt('ueb2109',l.site)
                mark('order',entity(u),u:GetCurrentLayer(),allowed,valid)
                if allowed and valid then
                    IssueClearCommands({u})
                    IssueBuildMobile({u},l.site,'ueb2109',{},false)
                end
            end
            if t>=118 and t<=190 then
                local v=u:GetFocusUnit()
                if v and v:GetUnitId()=='ueb2109' then l.product=v end
                local p=l.product
                mark('work',entity(u),u:GetCurrentLayer(),u:IsUnitState('Building'),entity(v),entity(p),
                     p and not p:BeenDestroyed() and p:GetFractionComplete() or '-')
            end${probe?'\n            observe(u)':''}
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
}
const watch=`
local function bind(u)
    local layer=u.OnLayerChange
    u.OnLayerChange=function(self,a,b,...)
        mark('layer',entity(self),a,b)
        return layer(self,a,b,unpack(arg))
    end
    local fx=u.CreateBuildEffects
    u.CreateBuildEffects=function(self,v,order,...)
        local x,y,z=v:GetPositionXYZ()
        mark('effect',entity(self),entity(v),v:GetUnitId(),x,y,z)
        for k,selector in self.BuildEffectBones or {} do
            local a,b,c=self:GetPositionXYZ(selector)
            mark('binding',entity(self),k,type(selector),selector,a,b,c)
        end
        return fx(self,v,order,unpack(arg))
    end
end
local function observe(u)
    local id=entity(u)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('body',id,u:GetCurrentLayer(),u:IsUnitState('Moving'),x,y,z,q[4],q[1],q[2],q[3])
    local m=u.TransformManipulator
    local s,r,d,f='-','-','-','-'
    if m then s,r,d,f=m:GetAnimationTime(),m:GetRate(),m:GetAnimationDuration(),m:GetAnimationFraction() end
    local h,p=u.BuildArmManipulator:GetHeadingPitch()
    mark('clock',id,s,r,d,f,h,p)
    for _,slot in ipairs({0,6,8,14}) do
        local a,b,c=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',id,slot,a,b,c,i,j,k)
    end
end`
