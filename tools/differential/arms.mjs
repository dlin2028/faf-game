import assert from 'node:assert/strict'

export const armsCases = [false,true].map(probe => ({
  id:'arms-ual0301-'+(probe?'p':'a'),kind:'arms',field:'flat',probe,
}))

export function arms({field='flat',probe=false}={}) {
  assert.equal(field,'flat')
  assert.equal(typeof probe,'boolean')
  const plan = {
    kind:'arms',field,probe,cap:150,idUnit:'ual0301',build:'uab1101',
    enemy:'xel0305',route:[0,3,6,11,13,18,7,12,14,19],
  }
  return {plan,script:trial(plan)}
}

function observe({route,cap}) {
  return `
    local seq=0
    local function pose(stage)
        seq=seq+1
        local x,y,z=actor:GetPositionXYZ()
        local q=actor:GetOrientation()
        local project=actor:GetFocusUnit()
        mark('pose',seq,stage,actor:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],
             actor:IsUnitState('Building'),project and project:GetEntityId() or -1)
        for _,slot in ipairs({${route.join(',')}}) do
            local a,b,c=actor:GetPositionXYZ(slot)
            local i,j,k=actor:GetBoneDirection(slot)
            mark('point',seq,slot,a,b,c,i,j,k)
        end
    end
    local gun=actor:GetWeapon(1)
    local create=gun.CreateProjectileForWeapon
    gun.CreateProjectileForWeapon=function(self,selector,...)
        if GetGameTick()>=${cap-1} then return create(self,selector,unpack(arg)) end
        pose('launch')
        local sample=seq
        mark('launch',sample,1,selector,table.getn(arg))
        local p=create(self,selector,unpack(arg))
        if p and not p:BeenDestroyed() then
            local x,y,z=p:GetPositionXYZ()
            local q=p:GetOrientation()
            local a,b,c=p:GetVelocity()
            mark('birth',sample,1,selector,p:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],a,b,c)
        else
            mark('no-shot',sample,1,selector)
        end
        return p
    end`
}

function trial({probe,cap,idUnit,build,enemy,route}) {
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
local function place(key,army,x,z,fire)
    local unit=CreateUnit(key,army,x,16,z,0,0,0,1,'Land')
    unit:SetFireState(fire)
    mark('spawn',unit:GetEntityId(),key,army,x,16,z)
    return unit
end
local function run()
    WaitTicks(5)
    local brain=GetArmyBrain(1)
    local actor=place('${idUnit}',1,100,96,'2')
    place('urb1201',1,56,88,'1')
    local target
${probe?observe({route,cap}):''}
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==10 then
            local site={104,16,96}
            mark('build',actor:GetEntityId(),'${build}',104,16,96,
                 actor:CanBuild('${build}'),brain:CanBuildStructureAt('${build}',site))
            IssueBuildMobile({actor},site,'${build}',{},false)
        elseif t==25 or t==70 then
            for _,u in ipairs(brain:GetListOfUnits(categories.ALLUNITS,false,false)) do
                if not u:BeenDestroyed() and u:GetUnitId()=='${build}' then
                    mark('progress',u:GetEntityId(),'${build}',u:GetFractionComplete(),u:IsBeingBuilt())
                end
            end
        elseif t==75 then
            target=place('${enemy}',2,114,112,'1')
            mark('health',target:GetEntityId(),target:GetHealth())
        elseif t==${cap-3} then
            mark('health',target:GetEntityId(),target:GetHealth())
        end${probe?"\n        pose('sample')":''}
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
