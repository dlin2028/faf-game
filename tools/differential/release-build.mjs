import assert from 'node:assert/strict'

function pair(id, delay) {
  return [false, true].map(probe => ({
    id: 'releasebuild-' + id + '-' + (probe ? 'p' : 'a'),
    kind: 'releaseBuild', field: 'syrtis', delay, probe,
  }))
}
export const releaseCases = [...pair('691-early', 1), ...pair('691-late', 13)]
export const travelCases = [3, 5, 7].flatMap(delay => pair('694-d' + delay, delay))

export const seraphimCases = [1, 3].flatMap(delay => pair('699-d' + delay, delay))

const aeon = {
  unit: 'ual0301', productKey: 'uab1101', first: 40,
  slots: [0,3,6,11,13,18], exhaust: false,
}
const seraphim = {
  unit: 'xsl0301', productKey: 'xsb1101', first: 30,
  slots: [0,1,2,3,4,5,8,9,10,11,13,16,17], exhaust: true,
}
export function releaseProfile({id, delay, probe}) {
  const entry = [...releaseCases, ...travelCases, ...seraphimCases].find(c => c.id === id)
  assert(entry && entry.delay === delay && entry.probe === probe, 'Unknown release case')
  return seraphimCases.includes(entry) ? seraphim : aeon
}

const observed = {
  pose: 'entity serial stage x y z qw qx qy qz',
  clock: 'entity serial seconds duration fraction rate heading pitch',
  point: 'entity serial slot x y z fx fy fz',
  effect: 'entity serial product key x y z fraction',
  request: 'entity serial kind selector x y z product target',
  source: 'entity serial ordinal selector x y z',
}
export const releaseProbes = Object.keys(observed)
export const releaseFields = {
  spawn: 'entity unit army x y z layer health',
  load: 'entity plane',
  attach: 'entity seat',
  detach: 'entity seat',
  unload: 'entity cargo x y z',
  build: 'entity product x y z rate allowed valid issued',
  bank: 'mass energy incomeMass incomeEnergy usedMass usedEnergy',
  work: 'entity layer building focus count product key x y z progress active health rate',
  final: 'entity plane cargo detached',
  end: '',
  ...observed,
}

const hooks = `local request
local function watch(key)
    local original=_G[key]
    if not original then return end
    _G[key]=function(u,slot,...)
        if request then request(key,u,slot,arg[1],arg[2]) end
        return original(u,slot,unpack(arg))
    end
end
watch('CreateAttachedEmitter')
watch('AttachBeamEntityToEntity')
`

const watch = ({ slots, exhaust }) => `    local serial=0
    local function observe(stage)
        serial=serial+1
        local u=rider
        local x,y,z=u:GetPositionXYZ()
        local q=u:GetOrientation()
        mark('pose',id,serial,stage,x,y,z,q[4],q[1],q[2],q[3])
        local t,d,f,r,h,p='-','-','-','-','-','-'
        local a=u.TransAnimation
        if a then
            t,d,f,r=a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
        end
        local arm=u.BuildArmManipulator
        if arm then h,p=arm:GetHeadingPitch() end
        mark('clock',id,serial,t,d,f,r,h,p)
        for _,slot in ipairs({${slots.join(',')}}) do
            local x,y,z=u:GetPositionXYZ(slot)
            local i,j,k=u:GetBoneDirection(slot)
            mark('point',id,serial,slot,x,y,z,i,j,k)
        end
    end
    local function wrap(key,stage)
        local fn=rider[key]
        if not fn then return end
        rider[key]=function(self,...)
            observe(stage)
            return fn(self,unpack(arg))
        end
    end
    wrap('OnPrepareArmToBuild','prepare')
    wrap('OnStartBuild','start')
    wrap('OnStopBuild','stop')
    local fx=rider.CreateBuildEffects
    rider.CreateBuildEffects=function(self,built,order,...)
        observe('effect')
        local x,y,z=built:GetPositionXYZ()
        mark('effect',id,serial,entity(built),built:GetUnitId(),x,y,z,built:GetFractionComplete())
        for k,selector in self.BuildEffectBones or {} do
            local a,b,c=self:GetPositionXYZ(selector)
            mark('source',id,serial,k,selector,a,b,c)
        end
        return fx(self,built,order,unpack(arg))
    end
    request=function(key,u,slot,other,target)
        if u~=rider or not detached or u:BeenDestroyed() then return end
${exhaust ? "        if slot=='Left_Exhaust' or slot=='Right_Exhaust' then observe('landing') end\n" : ''}        local product=-1
        if key=='AttachBeamEntityToEntity' then product=entity(other) else target='-' end
        local a,b,c=u:GetPositionXYZ(slot)
        mark('request',id,serial,key,slot,a,b,c,product,target)
    end`

export function releaseBuild(options) {
  assert.deepEqual(options, [...releaseCases, ...travelCases, ...seraphimCases].find(c => c.id === options.id))
  const profile = releaseProfile(options)
  const { delay, probe } = options
  const script = (probe ? hooks : '') + `local setup=import('/lua/sim/ScenarioUtilities.lua')
local framework=import('/lua/ScenarioFramework.lua')
function OnPopulate()
    setup.InitializeArmies()
    framework.SetPlayableArea('AREA_1',false)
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
    return u and not u:BeenDestroyed() and u:GetEntityId() or -1
end
local function place(key,x,y,z,layer)
    local u=CreateUnit(key,1,x,y,z,0,0,0,1,layer)
    u:SetFireState('1')
    mark('spawn',entity(u),key,1,x,y,z,layer,u:GetHealth())
    return u
end
local function run()
    WaitTicks(5)
    local brain=GetArmyBrain(1)
    brain:GiveStorage('MASS',30000)
    brain:GiveStorage('ENERGY',3000000)
    brain:GiveResource('MASS',30000)
    brain:GiveResource('ENERGY',3000000)
    local plane=place('ura0104',274,45.890625,170,'Air')
    local rider=place('${profile.unit}',274,36.90625,174,'Land')
    local id,carrier=entity(rider),entity(plane)
    local product='${profile.productKey}'
    local site={328,36.875,186}
    local detached
${probe ? watch(profile) : ''}
    plane:AddOnTransportAttachCallback(function(owner,seat,unit)
        mark('attach',entity(unit),seat)
    end)
    plane:AddOnTransportDetachCallback(function(owner,seat,unit)
        if unit==rider and not detached then detached=GetGameTick() end
        mark('detach',entity(unit),seat)${probe ? "\n        observe('detach')" : ''}
    end)
    while GetGameTick()<=379 do
        local t=GetGameTick()
        if t==10 then
            mark('load',id,carrier)
            IssueTransportLoad({rider},plane)
        elseif t==200 then
            mark('unload',carrier,table.getn(plane:GetCargo()),322,36.9140625,186)
            IssueTransportUnload({plane},{322,36.9140625,186})
        end
        if t>=220 then
            mark('bank',brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'),
                brain:GetEconomyIncome('MASS'),brain:GetEconomyIncome('ENERGY'),
                brain:GetEconomyUsage('MASS'),brain:GetEconomyUsage('ENERGY'))
        end${probe ? "\n        if (t>=" + profile.first + " and t<=115) or t>=220 then observe('tick') end" : ''}
        if detached and t==detached+${delay} then
            local allowed=rider:CanBuild(product)
            local valid=brain:CanBuildStructureAt(product,site)
            mark('build',id,product,site[1],site[2],site[3],rider:GetBuildRate(),allowed,valid,allowed and valid)
            if allowed and valid then IssueBuildMobile({rider},site,product,{},false) end
        end
        if t>=220 then
            local count,built=0,false
            for _,u in ipairs(brain:GetListOfUnits(categories.ALLUNITS,false,false)) do
                if not u:BeenDestroyed() and u:GetUnitId()==product then
                    count=count+1
                    built=u
                end
            end
            local key,x,y,z,progress,active,health='-','-','-','-','-','-','-'
            if count==1 then
                key=built:GetUnitId()
                x,y,z=built:GetPositionXYZ()
                progress,active,health=built:GetFractionComplete(),built:IsBeingBuilt(),built:GetHealth()
            end
            mark('work',id,rider:GetCurrentLayer(),rider:IsUnitState('Building'),entity(rider:GetFocusUnit()),
                count,entity(built),key,x,y,z,progress,active,health,rider:GetBuildRate())
        end
        if t==379 then break end
        WaitTicks(1)
    end
    ${probe ? 'request=nil' : ''}
    mark('final',id,carrier,table.getn(plane:GetCargo()),detached or -1)
    mark('end')
end
function OnStart()
    for army=1,2 do
        GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
  return { plan: { ...options, cap: 380 }, script }
}
