import assert from 'node:assert/strict'

export const rideCases = [235,280].flatMap(acquire => [false,true].map(probe => ({
  id: 'ride-' + (acquire===235 ? 'early-' : 'late-') + (probe ? 'p' : 'a'),
  kind: 'ride', acquire, probe, field:'flat',
})))

export function ride({acquire=235,probe=false,field='flat'}={}) {
  assert([235,280].includes(acquire))
  assert.equal(field,'flat')
  assert.equal(typeof probe,'boolean')
  const plan = {
    kind:'ride', field, acquire, probe, cap:360, carrier:'ura0104',
    rider:'url0001', enemy:'xel0305', route:[0,2,10,15,22],
  }
  return {plan, script:arrival(plan)}
}

function instrument(route,cap) {
  return `
    local serial=0
    local function sample(stage)
        serial=serial+1
        local x,y,z=rider:GetPositionXYZ()
        local q=rider:GetOrientation()
        local anim=rider.TransAnimation
        local seconds,rate,duration='-','-','-'
        if anim and anim.GetAnimationTime then
            local ok,t,r,d=pcall(function()
                return anim:GetAnimationTime(),anim:GetRate(),anim:GetAnimationDuration()
            end)
            if ok then seconds,rate,duration=t,r,d end
        end
        log('pose',serial,stage,rider:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],seconds,rate,duration)
        for _,slot in ipairs({${route.join(',')}}) do
            local a,b,c=rider:GetPositionXYZ(slot)
            local i,j,k=rider:GetBoneDirection(slot)
            log('point',serial,slot,a,b,c,i,j,k)
        end
    end
    local function observe(index)
        local gun=rider:GetWeapon(index)
        if not gun or not gun.CreateProjectileForWeapon then return end
        local create=gun.CreateProjectileForWeapon
        gun.CreateProjectileForWeapon=function(self,selector,...)
            if GetGameTick()>${cap} then return create(self,selector,unpack(arg)) end
            sample('launch')
            local seq=serial
            log('launch',seq,index,selector,table.getn(arg))
            local shot=create(self,selector,unpack(arg))
            if shot and not shot:BeenDestroyed() then
                local x,y,z=shot:GetPositionXYZ()
                local q=shot:GetOrientation()
                local a,b,c=shot:GetVelocity()
                log('birth',seq,index,selector,shot:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],a,b,c)
            else
                log('no-shot',seq,index,selector)
            end
            return shot
        end
    end
    for i=1,rider:GetWeaponCount() do observe(i) end`
}

function arrival({acquire,probe,cap,carrier,rider,enemy,route}) {
  return `local scenario=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    scenario.InitializeArmies()
end
local function log(kind,...)
    local fields={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(fields,tostring(v))
    end
    LOG(table.concat(fields,'|'))
end
local function exercise()
    WaitTicks(5)
    local plane=CreateUnit('${carrier}',1,112,25,80,0,0,0,1,'Air')
    plane:SetFireState('1')
    log('spawn',plane:GetEntityId(),'${carrier}',112,25,80)
    local rider=CreateUnit('${rider}',1,112,16,84,0,0,0,1,'Land')
    rider:SetFireState('2')
    log('spawn',rider:GetEntityId(),'${rider}',112,16,84)${probe ? instrument(route,cap) : ''}
    plane:AddOnTransportAttachCallback(function(owner,seat,unit)
        log('attach',unit:GetEntityId(),seat)${probe?"\n        sample('attach')":''}
    end)
    plane:AddOnTransportDetachCallback(function(owner,seat,unit)
        log('detach',unit:GetEntityId(),seat)${probe?"\n        sample('detach')":''}
    end)
    while GetGameTick()<${cap-1} do
        local tick=GetGameTick()${probe?"\n        if tick>=225 and tick<=340 then sample('sample') end":''}
        if tick==10 then
            log('load',rider:GetEntityId(),plane:GetEntityId())
            IssueTransportLoad({rider},plane)
        elseif tick==200 then
            log('unload',table.getn(plane:GetCargo()),160,16,96)
            IssueTransportUnload({plane},{160,16,96})
        elseif tick==${acquire} then
            local target=CreateUnit('${enemy}',2,169,16,100,0,0,0,1,'Land')
            target:SetFireState('1')
            log('target',target:GetEntityId(),'${enemy}',169,16,100)
        elseif tick==${cap-3} then
            log('cargo',table.getn(plane:GetCargo()))
        end
        WaitTicks(1)
    end
    log('end')
end
function OnStart()
    for side=1,2 do
        local acu=GetArmyBrain(side):GetListOfUnits(categories.COMMAND,false,true)[1]
        acu:SetFireState('1')
    end
    ForkThread(exercise)
end
`
}
