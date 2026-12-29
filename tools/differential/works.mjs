import assert from 'node:assert/strict'

export const worksCases=[false,true].flatMap(cancel=>[false,true].map(probe=>({
  id:'works-'+(cancel?'stop-':'finish-')+(probe?'p':'a'),
  kind:'works',field:'flat',cancel,probe,
})))

for(const probe of [false,true]) worksCases.push({
  id:'works-clear-'+(probe?'p':'a'),kind:'works',field:'flat',cancel:false,clear:true,probe,
})

export function works({field='flat',cancel=false,clear=false,probe=false}={}) {
  assert.equal(typeof clear,'boolean')
  assert(!(clear&&cancel))
  assert.equal(field,'flat')
  assert.equal(typeof cancel,'boolean')
  assert.equal(typeof probe,'boolean')
  const plan={kind:'works',field,cancel,probe,cap:720}
  if(clear) plan.clear=true
  return {plan,script:script(plan)}
}

const watch=`
local routes={
    url0105={0,3},
    urb0101={0,64,3,14,36,50,65,4,20,40,54,68},
    urb3101={0,1,3,8},
    urb3201={0,1,3,8},
}
local function contact(unit)
    if unit:BeenDestroyed() then return 'gone' end
    local b=unit:GetBlip(1)
    if not b then return '-' end
    return b:IsOnRadar(1) and 1 or 0
end
local function watch(brain,near,far)
    mark('eco',brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'),
        brain:GetEconomyIncome('MASS'),brain:GetEconomyIncome('ENERGY'),
        brain:GetEconomyUsage('MASS'),brain:GetEconomyUsage('ENERGY'))
    mark('contact',contact(near),contact(far))
    for _,u in ipairs(brain:GetListOfUnits(categories.ALLUNITS,false,false)) do
        if not u:BeenDestroyed() then
            local key=u:GetUnitId()
            local path=routes[key]
            if path or key=='urb1101' or key=='url0101' then
                local id=u:GetEntityId()
                local x,y,z=u:GetPositionXYZ()
                local q=u:GetOrientation()
                mark('work',id,key,u:GetFractionComplete(),u:GetWorkProgress(),u:GetHealth(),
                    u:IsBeingBuilt(),u:IsUnitState('Building'),u:IsUnitState('Upgrading'),
                    entity(u:GetFocusUnit()),entity(u:GetParent()))
                mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
                if key=='urb3101' or key=='urb3201' then
                    mark('radar',id,u:IsIntelEnabled('Radar'),u:GetIntelRadius('Radar'))
                end
                if path then
                    for _,s in ipairs(path) do
                        local a,b,c=u:GetPositionXYZ(s)
                        local i,j,k=u:GetBoneDirection(s)
                        mark('point',id,s,a,b,c,i,j,k)
                    end
                end
            end
        end
    end
end`

function script({cancel,clear,probe,cap}) {
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local row={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(row,tostring(v))
    end
    LOG(table.concat(row,'|'))
end
local function entity(u)
    return u and u:GetEntityId() or -1
end
local function place(key,army,x,z)
    local u=CreateUnit(key,army,x,16,z,0,0,0,1,'Land')
    u:SetFireState('1')
    mark('spawn',entity(u),key,army,x,16,z)
    return u
end
${probe?watch:''}
local function run()
    WaitTicks(5)
    local brain=GetArmyBrain(1)
    place('urb1201',1,56,104)
    local engineer=place('url0105',1,120,128)
    local factory=place('urb0101',1,88,120)
    local station=place('urb3101',1,64,72)
    local near=place('uel0101',2,130,72)
    local far=place('uel0101',2,220,72)
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==10 then
            local site={124,16,128}
            mark('build',entity(engineer),'urb1101',124,16,128,
                engineer:CanBuild('urb1101'),brain:CanBuildStructureAt('urb1101',site))
            IssueBuildMobile({engineer},site,'urb1101',{},false)
            mark('make',entity(factory),'url0101',1,factory:CanBuild('url0101'))
            IssueBuildFactory({factory},'url0101',1)
            mark('upgrade',entity(station),'urb3201',station:CanBuild('urb3201'))
            IssueUpgrade({station},'urb3201')${cancel?`
        elseif t==140 then
            mark('stop',entity(station))
            IssueStop({station})`:clear?`
        elseif t==140 then
            mark('clear',entity(station))
            IssueClearCommands({station})`:''}
        elseif t==100 or t==139 or t==150 or t==280 or t==590 then
            for _,u in ipairs(brain:GetListOfUnits(categories.ALLUNITS,false,false)) do
                if not u:BeenDestroyed() then
                    local key=u:GetUnitId()
                    if key=='urb1101' or key=='url0101' or key=='urb3201' or key=='urb3101' then
                        mark('progress',entity(u),key,u:GetFractionComplete(),u:IsBeingBuilt())
                    end
                end
            end
        elseif t==${cap-3} then
            for _,u in ipairs(brain:GetListOfUnits(categories.ALLUNITS,false,false)) do
                if not u:BeenDestroyed() then
                    mark('census',entity(u),u:GetUnitId(),u:GetFractionComplete())
                end
            end
        end${probe?`
        if t<=65 or math.mod(t,10)==0 or (t>=138 and t<=148)
            or (t>=255 and t<=270) or (t>=545 and t<=566) or t==${cap-3} then
            watch(brain,near,far)
        end`:''}
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for army=1,2 do
        local commander=GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]
        commander:SetFireState('1')
    end
    ForkThread(run)
end
`
}
