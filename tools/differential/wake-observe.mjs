// T629. Opposed Seabed activation with automatic fire.
export const cap=206
export function wake(probe=false){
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
end${probe?observer:''}
local function run()
    WaitTicks(5)
    local army=GetArmyBrain(1)
    local engineer=CreateUnit('url0309',1,112,12,177,0,0,0,1,'Water')
    engineer:SetFireState('1')
    engineer:SetBuildRate(10000)
    mark('builder',engineer:GetEntityId(),engineer:GetCurrentLayer(),engineer:GetBuildRate())
    local site={112,4,192}
    local unit,target
    while GetGameTick()<${cap-1} do
        local tick=GetGameTick()
        if tick==10 then
            mark('build',engineer:CanBuild('xrl0403'),army:CanBuildStructureAt('xrl0403',site))
            IssueBuildMobile({engineer},site,'xrl0403',{})
        end
        if tick>=10 then
            army:GiveResource('MASS',100000)
            army:GiveResource('ENERGY',1000000)
            if not unit then
                for _,obj in army:GetListOfUnits(categories.EXPERIMENTAL,false,true) do
                    if obj:GetUnitId()=='xrl0403' then
                        unit=obj
                        unit:SetFireState('2')
                        mark('spawn',obj:GetEntityId(),obj:GetUnitId(),obj:GetCurrentLayer(),obj:GetBoneCount())${probe?'\n                        bind(unit,3)\n                        bind(unit,4)':''}
                    end
                end
            end
        end
        if unit and not unit:BeenDestroyed() then
            local fraction=unit:GetFractionComplete()
            if fraction>=0.95 and not target then
                target=CreateUnit('ueb2109',2,112,12,215,0,1,0,0,'Water')
                target:SetFireState('2')
                mark('spawn',target:GetEntityId(),target:GetUnitId(),target:GetCurrentLayer(),target:GetHealth())
            end
            local hp='-'
            if target and not target:BeenDestroyed() then hp=target:GetHealth() end
            mark('actor',unit:GetEntityId(),unit:GetCurrentLayer(),fraction,unit:IsUnitState('UnSelectable'),unit:GetHealth(),hp)${probe?'\n            if tick==15 or fraction>=0.92 then pose(unit,0) end':''}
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
const observer=`
local function pose(u,n)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('body',n,u:GetEntityId(),u:GetCurrentLayer(),x,y,z,q[4],q[1],q[2],q[3],u:IsUnitState('Moving'))
    local m=u.AnimationManipulator
    if m and m.GetAnimationTime then
        local ok,t,r,d,f=pcall(function()
            return m:GetAnimationTime(),m:GetRate(),m:GetAnimationDuration(),m:GetAnimationFraction()
        end)
        if ok then mark('clock',n,t,r,d,f) end
    end
    for _,slot in ipairs({0,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41}) do
        local a,b,c=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',n,slot,a,b,c,i,j,k)
    end
end
local seq=0
local function bind(u,index)
    local w=u:GetWeapon(index)
    if not w or not w.CreateProjectileForWeapon then mark('absent',index) return end
    local create=w.CreateProjectileForWeapon
    mark('bind',u:GetEntityId(),index,w:GetBlueprint().Label)
    w.CreateProjectileForWeapon=function(self,selector,...)
        if GetGameTick()>=${cap-1} then return create(self,selector,unpack(arg)) end
        seq=seq+1
        local n=seq
        local target=self:GetCurrentTarget()
        mark('launch',n,u:GetEntityId(),index,type(selector),tostring(selector),target and target:GetEntityId() or -1)
        if target and not target:BeenDestroyed() then
            local x,y,z=target:GetPositionXYZ()
            local ok,t=pcall(function() return self:GetCurrentTargetPos() end)
            local layerOk,layer=pcall(function() return target:GetCurrentLayer() end)
            mark('aim',n,layerOk and layer or '-',x,y,z,ok and t and t[1] or '-',ok and t and t[2] or '-',ok and t and t[3] or '-')
        end
        local a,b,c=u:GetPositionXYZ(selector)
        mark('muzzle',n,a,b,c)
        pose(u,n)
        local function result(...)
            local p=arg[1]
            if p and not p:BeenDestroyed() then
                local x,y,z=p:GetPositionXYZ()
                local q=p:GetOrientation()
                local i,j,k=p:GetVelocity()
                mark('birth',n,p:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],i,j,k)
            else
                mark('no-shot',n)
            end
            pose(u,-n)
            return unpack(arg)
        end
        return result(create(self,selector,unpack(arg)))
    end
end`
