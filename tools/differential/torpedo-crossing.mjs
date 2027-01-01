// T626. Torpedo releases on crossing from land into water.
export const cap=252
export function crossing(probe=false){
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
    local ship=CreateUnit('urs0201',1,112,14,136,0,0,0,1,'Land')
    ship:SetFireState('2')
    mark('spawn',ship:GetEntityId(),ship:GetUnitId(),ship:GetCurrentLayer(),ship:GetHealth())${probe?'\n    bind(ship)':''}
    local target
    while GetGameTick()<${cap-1} do
        local tick=GetGameTick()
        if tick==160 then
            target=CreateUnit('uab0103',2,112,12,172,0,0,0,1,'Water')
            target:SetFireState('1')
            mark('spawn',target:GetEntityId(),target:GetUnitId(),target:GetCurrentLayer(),target:GetHealth())
        end
        if tick==50 then
            IssueMove({ship},{112,12,158})
            mark('move',ship:GetEntityId(),112,12,158)
        end
        if math.mod(tick,5)==0 then
            local x,y,z=ship:GetPositionXYZ()
            mark('actor',ship:GetEntityId(),ship:GetCurrentLayer(),x,y,z)
            if target then
                mark('health',target:GetEntityId(),target:GetHealth())
            end
        end${probe?'\n        if tick>=168 then pose(ship,0) end':''}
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
    local m=u.AnimManip
    if m and m.GetAnimationTime then
        local ok,t,r,d,f=pcall(function()
            return m:GetAnimationTime(),m:GetRate(),m:GetAnimationDuration(),m:GetAnimationFraction()
        end)
        if ok then mark('clock',n,t,r,d,f) end
    end
    for _,slot in ipairs({0,11,30,9,29}) do
        local a,b,c=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',n,slot,a,b,c,i,j,k)
    end
end
local function bind(u)
    local w=u:GetWeapon(3)
    local create=w.CreateProjectileForWeapon
    mark('bind',u:GetEntityId(),3,w:GetBlueprint().Label)
    local seq=0
    w.CreateProjectileForWeapon=function(self,selector,...)
        if GetGameTick()>=${cap-1} then return create(self,selector,unpack(arg)) end
        seq=seq+1
        local n=seq
        local target=self:GetCurrentTarget()
        mark('launch',n,u:GetEntityId(),3,type(selector),tostring(selector),target and target:GetEntityId() or -1)
        if target and not target:BeenDestroyed() then
            local x,y,z=target:GetPositionXYZ()
            local ok,t=pcall(function() return self:GetCurrentTargetPos() end)
            mark('aim',n,target:GetCurrentLayer(),x,y,z,ok and t and t[1] or '-',ok and t and t[2] or '-',ok and t and t[3] or '-')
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
