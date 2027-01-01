import assert from 'node:assert/strict'
import { isLift, liftEffects, liftOccupancy } from './lift.mjs'
import { cargoHooks } from './cargo-water.mjs'

const cases = {
  drop: {unit:'url0107', cap:430, parents:[-1,0,0,0,0,0,1,2,3,4,5,0,10,10]},
  ship: {unit:'ues0202', cap:415, parents:[-1,0,0,0,0,0,0,0,6,7,7,8,0,0,0,0,0,0,0,0,0,0,0,0,5,5,5,5,9]},
}

export const sinkCases = Object.keys(cases).flatMap(subject =>
  [false,true].map(probe => ({
    id:'sink-'+subject+'-'+(probe?'p':'a'),kind:'sink',subject,probe,field:'flat',
  })))

export function sink({subject='drop',probe=false,field='flat'}={}) {
  assert.equal(field,'flat')
  assert.equal(typeof probe,'boolean')
  assert(Object.hasOwn(cases,subject))
  const plan={kind:'sink',subject,probe,field,...cases[subject]}
  return {plan,script:subject==='drop'?cargo(plan):scenario(plan)}
}

export function observation({parents,carrierParents,seed}) {
  return `${carrierParents?'\n    do\n    local unit=plane':''}
    local sequence=0
    local draw=0
    local parents={${(carrierParents??parents).join(',')}}
    local utility=import('/lua/utilities.lua')
    local function observeRandom(name)
        local original=utility[name]
        utility[name]=function(...)
            local value=original(unpack(arg))
            if active then
                draw=draw+1
                mark('random',draw,name,arg[1] or '-',arg[2] or '-',value)
            end
            return value
        end
    end
    observeRandom('GetRandomInt')
    observeRandom('GetRandomFloat')
    local function sample(slot,x,y,z)
        sequence=sequence+1
        local a,b,c=unit:GetPositionXYZ()
        local q=unit:GetOrientation()
        local clock=unit.DeathAnimManip
        local seconds,rate,duration='-','-','-'
        if clock and clock.GetAnimationTime then
            local ok,t,r,d=pcall(function()
                return clock:GetAnimationTime(),clock:GetRate(),clock:GetAnimationDuration()
            end)
            if ok then seconds,rate,duration=t,r,d end
        end
        mark('read',sequence,slot,x,y,z,draw)
        mark('pose',sequence,a,b,c,q[4],q[1],q[2],q[3],seconds,rate,duration)${carrierParents?'\n        observeFlight(sequence)':''}
        local chain={}
        local index=slot
        while index and index>=0 do
            table.insert(chain,1,index)
            index=parents[index+1]
        end
        for _,s in ipairs(chain) do
            local i,j,k=unit:GetPositionXYZ(s)
            local dx,dy,dz=unit:GetBoneDirection(s)
            mark('point',sequence,s,i,j,k,dx,dy,dz)
        end
    end
    local position=unit.GetPosition
    unit.GetPosition=function(self,...)
        local result=position(self,unpack(arg))
        local slot=arg[1]
        if active and type(slot)=='number' then
            local x,y,z=result[1],result[2],result[3]
            sample(slot,x,y,z)
        end
        return result
    end
    local offset=unit.GetRandomOffset
    unit.GetRandomOffset=function(self,...)
        local x,y,z=offset(self,unpack(arg))
        if active then mark('offset',sequence,x,y,z,draw) end
        return x,y,z
    end
    local projectile=unit.CreateProjectileAtBone
    unit.CreateProjectileAtBone=function(self,...)
        local p=projectile(self,unpack(arg))
        if active and p and not p:BeenDestroyed() then
            local x,y,z=p:GetPositionXYZ()
            local q=p:GetOrientation()
            mark('projectile',arg[2] or '-',p:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],draw)
        end
        return p
    end
    local function event(name)
        local original=unit[name]
        if not original then return end
        unit[name]=function(self,...)
            if active then mark('stage',name,sequence,draw) end
            return original(self,unpack(arg))
        end
    end
    event('StartSinking')
    event('SeabedWatcher')
    event('CreateWreckage')
    event('SinkDestructionEffects')${isLift(seed)?'\n'+liftEffects+'    end':carrierParents?'\n    end':''}
`
}

export function waterScript(plan) {
  assert(plan.water)
  return plan.subject==='drop'?cargo(plan):scenario(plan)
}

function impactProbe(seed) {
  const listener=`    unit.OnImpact=function(self,...)
        if active then mark('impact',id,arg[1],self.GroundImpacted and 1 or 0) end
        return impact(self,unpack(arg))
    end
`
  const lookup='    local impact=unit.OnImpact\n'
  if(seed!==508)return lookup+listener
  return lookup+"    if type(impact)=='function' then\n"+listener.replace(/^ +/gm,'    $&')+"    end\n"
}

function scenario(plan) {
  const {unit,cap,probe,x=112,z=192,at=10,heading=0}=plan
  const aircraft=plan.subject==='aircraft'
  const scoutCoordinates=plan.prelude>8
    ? '80+16*(n>8 and n-8 or n),16,n>8 and 80 or 64' : '80+16*n,16,64'
  const prelude=plan.prelude?`
    local scouts={}
    for n=1,${plan.prelude} do
        local scout=CreateUnit('uel0101',1,${scoutCoordinates},0,0,0,1,'Land')
        scout:SetFireState('1')
        scouts[n]=scout
    end
    ${aircraft?'':'WaitTicks(1)\n    '}for _,scout in ipairs(scouts) do
        local actor,layer=scout:GetEntityId(),scout:GetCurrentLayer()
        local i,j,k=scout:GetPositionXYZ()
        scout:Kill()
        mark('prelude',actor,'uel0101',layer,i,j,k)
    end`:''
  const turn=['0,0,0,1','0,0.7071067811865476,0,0.7071067811865476','0,1,0,0','0,-0.7071067811865476,0,0.7071067811865476'][heading]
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
local function run()
    WaitTicks(5)
    local x,z=${x},${z}
    local y=GetSurfaceHeight(x,z)
    local unit=CreateUnit('${unit}',1,x,${aircraft?plan.y:'y'},z,${turn},'${aircraft?'Air':'Water'}')
    local id=unit:GetEntityId()
    unit:SetFireState('1')
    local a,b,c=unit:GetPositionXYZ()
    mark('spawn',id,'${unit}',unit:GetCurrentLayer(),a,b,c,y,GetTerrainHeight(x,z))${aircraft?"\n    mark('completion',id,unit:GetFractionComplete())":''}${prelude}
    local active=false
${probe?observation(plan):''}${probe&&aircraft?impactProbe(plan.seed):''}
    while GetGameTick()<${cap-1} do
        if GetGameTick()==${at} then
            local i,j,k=unit:GetPositionXYZ()
            mark('kill',id,unit:GetCurrentLayer(),i,j,k)
            active=true
            unit:Kill()
        end
        if active and unit:BeenDestroyed() then
            active=false
            mark('gone',id)
        end
        WaitTicks(1)
    end
    if active then mark('present',id) end
    active=false
    mark('end')
end
function OnStart()
    for army=1,2 do
        local acu=GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]
        acu:SetFireState('1')
    end
    ForkThread(run)
end
`
}
function cargo(plan) {
  const {unit,probe,cap,at=250,x=112,carrier='ura0104'}=plan
  const {hooks='',before='',check=''}=plan.carried?cargoHooks(plan):{}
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
local function run()
    WaitTicks(5)
    local plane=CreateUnit('${carrier}',1,112,25,108,0,0,0,1,'Air')
    plane:SetFireState('1')
    mark('spawn',plane:GetEntityId(),'${carrier}',plane:GetCurrentLayer(),112,25,108)
    local unit=CreateUnit('${unit}',1,112,16,112,0,0,0,1,'Land')
    local id=unit:GetEntityId()
    unit:SetFireState('1')
    mark('spawn',id,'${unit}',unit:GetCurrentLayer(),112,16,112)
    plane:AddOnTransportAttachCallback(function(owner,seat,rider)
        mark('attach',rider:GetEntityId(),seat)
    end)
    plane:AddOnTransportDetachCallback(function(owner,seat,rider)
        mark('detach',rider:GetEntityId(),seat)
    end)
    local active=false${hooks}
${probe?observation(plan):''}
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()${before}${probe&&isLift(plan.seed)?'\n'+liftOccupancy:''}
        if t==10 then
            mark('load',id,plane:GetEntityId())
            IssueTransportLoad({unit},plane)
        elseif t==100 then${check}
            mark('move',plane:GetEntityId(),table.getn(plane:GetCargo()),${x},12,204)
            IssueMove({plane},{${x},12,204})
        elseif t==${at} then${check}
            local x,y,z=plane:GetPositionXYZ()
            mark('kill',plane:GetEntityId(),plane:GetCurrentLayer(),x,y,z,
                 table.getn(plane:GetCargo()),GetSurfaceHeight(x,z),GetTerrainHeight(x,z))
            active=true
            plane:Kill()
        end
        if active and unit:BeenDestroyed() then
            active=false
            mark('gone',id)
        end
        WaitTicks(1)
    end
    if active then mark('present',id) end
    active=false
    mark('end')
end
function OnStart()
    for army=1,2 do
        local acu=GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]
        acu:SetFireState('1')
    end
    ForkThread(run)
end
`
}
