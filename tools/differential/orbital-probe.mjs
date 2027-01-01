// T632. Compare automated orbital launch, construction arm emissions and carried positions.
export const cap=110
export function build(probe=false){
 if(typeof probe!=='boolean')throw new TypeError('probe')
 return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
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
    return u and u:GetEntityId() or -1
end${probe?watch:''}
local function run()
    WaitTicks(5)
    local units={}
    for i,a in ipairs({{6,64,-0.5,0.8660253882408142},{6,96,0.8660253882408142,0.5},{144,124,0,1}}) do
        local u=CreateUnit('xeb2402',1,a[1],16,a[2],0,a[3],0,a[4],'Land')
        u:SetFireState('1')
        table.insert(units,u)
        mark('spawn',i,entity(u),u:GetCurrentLayer(),u:GetBoneCount())${probe?'\n        bind(u)':''}
    end
    while GetGameTick()<109 do
        for i,u in ipairs(units) do
            local v=u.Satellite
            if v and not v:BeenDestroyed() then
                mark('rider',entity(u),entity(v),v:GetUnitId(),entity(v:GetParent()),v:IsUnitState('Attached'))
            end${probe?'\n            observe(u,v)':''}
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
    local read=u.GetPosition
    u.GetPosition=function(self,...)
        local pos=read(self,unpack(arg))
        local s=arg[1]
        if pos and (type(s)=='number' or type(s)=='string') and GetGameTick()<109 then
            mark('read',entity(self),type(s),s,pos[1],pos[2],pos[3])
        end
        return pos
    end
end
local function body(kind,u)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark(kind,entity(u),x,y,z,q[4],q[1],q[2],q[3])
end
local function point(kind,u,slot)
    local x,y,z=u:GetPositionXYZ(slot)
    local i,j,k=u:GetBoneDirection(slot)
    mark(kind,entity(u),slot,x,y,z,i,j,k)
end
local function observe(u,v)
    body('body',u)
    local a=u.AnimManip
    local t,r,d,f='-','-','-','-'
    if a then t,r,d,f=a:GetAnimationTime(),a:GetRate(),a:GetAnimationDuration(),a:GetAnimationFraction() end
    mark('clock',entity(u),t,r,d,f)
    for slot=0,7 do point('point',u,slot) end
    if v and not v:BeenDestroyed() then
        body('sat',v)
        for _,slot in ipairs({0,1,7,11,17}) do point('beam',v,slot) end
    end
end`
