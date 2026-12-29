import assert from 'node:assert/strict'

export const shieldCases = [true,false].flatMap(enabled => [false,true].map(probe => ({
  id:'shield-'+(enabled?'on-':'off-')+(probe?'p':'a'),kind:'shield',field:'flat',enabled,probe,
})))

export const powerCases = [39,72].flatMap(restore => [false,true].map(probe => ({
  id:'power-'+restore+'-'+(probe?'p':'a'),kind:'shield',field:'flat',enabled:true,restore,probe,
})))

export function shield({enabled=true,probe=false,field='flat',restore}={}) {
  assert.equal(field,'flat')
  assert.equal(typeof enabled,'boolean')
  assert.equal(typeof probe,'boolean')
  const plan = {
    kind:'shield',field,probe,enabled,cap:300,
    actor:'ual0301',enemy:'uel0303',station:'urb3101',power:'ueb1201',
    route:[0,3,7,12,14,19],
  }
  if(restore!==undefined) {
    assert(enabled && Number.isSafeInteger(restore) && [39,72].includes(restore))
    plan.restore=restore
  }
  return {plan,script:scenario(plan)}
}

function observe({route,cap,restore}) {
  const extra = restore===undefined ? '' : `
        mark('supply',id,owner:GetEconomyIncome('ENERGY'),owner:GetEconomyRequested('ENERGY'),enemy:GetResourceConsumed())
        local x,y,z=actor:GetPositionXYZ(19)
        local i,j,k=actor:GetBoneDirection(19)
        mark('aim',actor:GetEntityId(),19,x,y,z,i,j,k)`
  return `
    local serial=0
    local gun=actor:GetWeapon(1)
    local function selected()
        local aim=gun:GetCurrentTarget()
        return aim and aim:GetEntityId() or -1
    end
    local function sensors()
        local blip=enemy:GetBlip(1)
        local radar=station and station:IsIntelEnabled('Radar') or false
        local seen=blip and blip:IsSeenNow(1) or false
        local contact=blip and blip:IsOnRadar(1) or false
        mark('contact',id,radar,contact,seen,selected())
        status('shield')${extra}
    end
    local fire=gun.CreateProjectileForWeapon
    gun.CreateProjectileForWeapon=function(self,selector,...)
        if GetGameTick()>=${cap-1} then return fire(self,selector,unpack(arg)) end
        serial=serial+1
        local n=serial
        local x,y,z=actor:GetPositionXYZ()
        local q=actor:GetOrientation()
        mark('pose',n,actor:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3])
        for _,slot in ipairs({${route.join(',')}}) do
            local a,b,c=actor:GetPositionXYZ(slot)
            local i,j,k=actor:GetBoneDirection(slot)
            mark('point',n,slot,a,b,c,i,j,k)
        end
        mark('launch',n,1,selector,table.getn(arg),selected())
        local p=fire(self,selector,unpack(arg))
        if p and not p:BeenDestroyed() then
            local a,b,c=p:GetPositionXYZ()
            local w=p:GetOrientation()
            local i,j,k=p:GetVelocity()
            mark('birth',n,1,selector,p:GetEntityId(),a,b,c,w[4],w[1],w[2],w[3],i,j,k)
        else
            mark('no-shot',n,1,selector)
        end
        return p
    end`
}

function scenario(plan) {
  const {actor,enemy,power,station,cap,enabled,probe,restore}=plan
  const generator=`place('${power}',2,176,72,'1')`
  const outage=restore===undefined ? '' : `
        elseif t==40 then
            local amount=owner:GetEconomyStored('ENERGY')
            owner:TakeResource('ENERGY',amount)
            mark('drain',id,amount,owner:GetEconomyStored('ENERGY'))
        elseif t==${restore} then
            ${generator}`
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
local function place(key,army,x,z,fire)
    local u=CreateUnit(key,army,x,16,z,0,0,0,1,'Land')
    u:SetFireState(fire)
    mark('spawn',u:GetEntityId(),key,army,x,16,z,fire)
    return u
end
local function run()
    WaitTicks(5)
    local actor=place('${actor}',1,96,96,'2')
    local enemy=place('${enemy}',2,125,96,'1')
    ${restore===undefined?generator:'-- Power arrives during the test.'}
    local id=enemy:GetEntityId()
    local station
    local owner=GetArmyBrain(2)
    local toggle='RULEUTC_ShieldToggle'
    local function status(kind)
        local dome=enemy.MyShield
        local hp=dome and dome:GetHealth() or -1
        mark(kind,id,enemy:GetHealth(),hp,enemy:ShieldIsOn() or false,enemy:GetScriptBit(toggle),
             owner:GetEconomyStored('ENERGY'),owner:GetEconomyUsage('ENERGY'))
    end${probe?observe(plan):''}
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==30 then
            mark('toggle',id,${enabled})
            enemy:SetScriptBit(toggle,${enabled})${outage}
        elseif t==60 then
            station=place('${station}',1,64,96,'1')
        elseif t==126 then
            mark('hold',actor:GetEntityId(),1)
            actor:SetFireState('1')
        end
        if t==24 or t==35 or t==59 or t==100 or t==140 or t==200 or t==297 then
            status('checkpoint')
        end${probe?"\n        sensors()":''}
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
