import assert from 'node:assert/strict'

const schedules = {
  experimental: {
    cap:1050, attack:690, target:[112,16,176],
    units:[
      {key:'xsb2401',x:112,z:48,lane:'nuke',rate:2160,slots:[0,1,2,3,4,5]},
      {key:'ueb1301',x:112,z:176,lane:'target',slots:[]},
    ],
  },
  interception: {
    cap:3450, attack:3100, target:[196,16,94],
    units:[
      {key:'ueb4302',x:196,z:98,lane:'tactical',rate:1080,slots:[0,4]},
      {key:'ueb2305',x:36,z:98,lane:'nuke',rate:1500,slots:[0,5]},
    ],
  },
}

function interception(prefix,defense,attack) {
  const scenario = structuredClone(schedules.interception)
  for (const [i,slots] of [defense,attack].entries()) {
    const unit = scenario.units[i]
    unit.key = prefix + unit.key.slice(3)
    unit.slots = slots
  }
  return scenario
}

const extended = {
  aeon:interception('uab',[0,1],[0,4,12]),
  cybran:interception('urb',[0,5],[0,7]),
  seraphim:interception('xsb',[0,7,8],[0,10]),
  restart:schedules.experimental,
}

const cases = (profiles,trial) => Object.keys(profiles).flatMap(variant =>
  [false,true].map(probe => ({
    id:'strategic-'+trial+'-'+variant+'-'+(probe?'p':'a'), kind:'strategic', field:'flat', variant, probe,
  })))

export const strategicCases = cases(schedules,559)
export const strategicExtended = cases(extended,561)

export function strategic({id,kind,field,variant,probe}) {
  const request = {id,kind,field,variant,probe}
  const later = Object.hasOwn(extended,variant)
  const group = later ? strategicExtended : strategicCases
  assert.deepEqual(request,group.find(r => r.id === id))
  const plan = {...request,seed:9821,...structuredClone((later ? extended : schedules)[variant])}
  return {plan,script:scenario(plan)}
}

export const clocks = `
    local function clock(name,a)
        if a then
            mark('clock',site.id,stage,name,a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate())
        else
            mark('clock',site.id,stage,name,'-','-','-','-')
        end
    end
    clock('unpack',u:GetWeapon(1).UnpackAnimator)
    clock('construction',u.PermOpenAnimManipulator)`

export const projectileProbe=`local function entity(o)
    if o and o.GetEntityId then return o:GetEntityId() end
    return -1
end
local function projectile(site,stage,o)
    local x,y,z=o:GetPositionXYZ()
    local q=o:GetOrientation()
    local a,b,c=o:GetVelocity()
    local t=o:GetCurrentTargetPosition()
    mark(stage,site.id,o:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],a,b,c,t[1],t[2],t[3])
end
`

function observer(variant) {
  const full = Object.hasOwn(extended,variant) && variant!=='restart'
  const owner = full ? 'uab2305' : 'xsb2401'
  const selected = full ? 'B04=4' : 'N01=1,N02=2,N03=3,Nuke=4,Attachpoint=5'
  const polling = full ? "true" : "site.key=='xsb2401' or t<=45 or t>=3098"
  return `
local function point(u,slot,context)
    local x,y,z=u:GetPositionXYZ(slot)
    local i,j,k=u:GetBoneDirection(slot)
    mark('point',u:GetEntityId(),slot,context,x,y,z,i,j,k)
end
local chosen={${selected}}
local function observeFactory(key)
    local original=_G[key]
    _G[key]=function(unit,bone,...)
        if chosen[bone] and unit.GetUnitId and unit:GetUnitId()=='${owner}' then
            mark('consume',unit:GetEntityId(),key,bone)
            point(unit,chosen[bone],key)
        end
        return original(unit,bone,unpack(arg))
    end
end
observeFactory('CreateSlider')
observeFactory('CreateAttachedEmitter')
${projectileProbe}local function path(site,stage)
    local u=site.unit
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',site.id,stage,x,y,z,q[4],q[1],q[2],q[3])
    for _,slot in ipairs(site.slots) do point(u,slot,stage) end${full?clocks:''}
end
local function listen(site)
    local u=site.unit
    local function capture(key)
        local original=u[key]
        if not original then return end
        u[key]=function(self,...)
            local bone=arg[1]
            if type(bone)~='string' and type(bone)~='number' then bone='-' end
            mark('callback',site.id,key,bone,self:GetWorkProgress())
            if site.key=='${owner}' and chosen[bone] then point(self,chosen[bone],key) end
            return original(self,unpack(arg))
        end
    end
    for _,key in ipairs({'ShowBone','HideBone','OnSiloBuildStart','OnSiloBuildEnd','OnNukeArmed'}) do capture(key) end
    local weapon=u:GetWeapon(1)
    local create=weapon.CreateProjectileAtMuzzle
    mark('bind',site.id,1,weapon:GetBlueprint().Label,u:GetBoneCount())
    weapon.CreateProjectileAtMuzzle=function(self,bone,...)
        local v=self:GetCurrentTargetPos()
        mark('launch',site.id,type(bone),bone,entity(self:GetCurrentTarget()),v[1],v[2],v[3])
        path(site,'launch')
        local function created(...)
            local shot=arg[1]
            if shot and not shot:BeenDestroyed() then
                projectile(site,'birth',shot)
                site.shot=shot
                local impact=shot.OnImpact
                shot.OnImpact=function(missile,kind,other,...)
                    mark('impact',site.id,missile:GetEntityId(),kind,entity(other))
                    projectile(site,'contact',missile)
                    return impact(missile,kind,other,unpack(arg))
                end
            else
                mark('empty',site.id)
            end
            return unpack(arg)
        end
        return created(create(self,bone,unpack(arg)))
    end
end
local function inspect(site,t)
    local u=site.unit
    local brain=GetArmyBrain(site.army)
    mark('work',site.id,u:GetWorkProgress(),brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'))
    if ${polling} then path(site,'poll') end
    if site.shot then
        if site.shot:BeenDestroyed() then
            mark('lost',site.id)
            site.shot=nil
        elseif not site.followed then
            projectile(site,'follow',site.shot)
            site.followed=true
        end
    end
end
`
}

function scenario({units,attack,cap,target,probe,variant}) {
  const intercept=units[0].lane==='tactical'
  const middle = variant==='restart' ? `    elseif t==40 then
        u:StopSiloBuild()
        mark('order',s.id,'stop')
    elseif t==65 then
        IssueSiloBuildNuke({u})
        mark('order',s.id,'restart')` : `    elseif t==40 or t==65 then
        u:SetPaused(t==40)
        mark('order',s.id,t==40 and 'pause' or 'resume')`
  const lineup=units.map(({key,x,z,lane,slots},i) =>
    `    {key='${key}',army=${i+1},x=${x},z=${z},lane='${lane}',slots={${slots.join(',')}}},`).join('\n')
  const supply=intercept ? `            if math.mod(t,100)==0 and t<=3000 then
                GetArmyBrain(site.army):GiveResource('MASS',500)
                mark('supply',site.id,500)
            end
` : ''
  return `local function mark(kind,...)
    local parts={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(parts,tostring(v))
    end
    LOG(table.concat(parts,'|'))
end
${probe?observer(variant):''}local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local sites={
${lineup}
}
local function spawn(s)
    local brain=GetArmyBrain(s.army)
    local silo=s.lane~='target'
    if silo then
        brain:GiveStorage('MASS',30000)
        brain:GiveStorage('ENERGY',3000000)
        brain:GiveResource('MASS',30000)
        brain:GiveResource('ENERGY',3000000)
        mark('bank',s.army,30000,3000000)
    end
    local u=CreateUnit(s.key,s.army,s.x,16,s.z,0,0,0,1,'Land')
    s.unit=u
    s.id=u:GetEntityId()
    if silo then
        u:SetAutoMode(false)
        u:StopSiloBuild()
    end
    u:SetFireState('1')
    mark('spawn',s.id,u:GetUnitId(),s.army,s.x,16,s.z,s.lane)
${probe?'    if silo then listen(s) end\n':''}end
local function sample(s,t)
    local u=s.unit
    if u:BeenDestroyed() then
        if not s.gone then mark('gone',s.id) end
        s.gone=true
    elseif s.lane=='target' then
        local hp=u:GetHealth()
        if hp~=s.hp then mark('hp',s.id,hp) end
        s.hp=hp
    else
        local n=u:GetNukeSiloAmmoCount()
        local d=u:GetTacticalSiloAmmoCount()
        local active=u:IsUnitState('SiloBuildingAmmo')
        local held=u:IsPaused()
        if n~=s.n or d~=s.d or active~=s.active or held~=s.held or t==40 or t==65 or t==${attack} then
            mark('stock',s.id,n,d,active,held,u:GetWorkProgress(),u:GetBuildRate())
        end
        s.n,s.d,s.active,s.held=n,d,active,held
${probe?'        inspect(s,t)\n':''}    end
end
local function order(s,t)
    if s.lane=='target' then return end
    local u=s.unit
    if t==12 then
        if s.lane=='nuke' then IssueSiloBuildNuke({u}) else IssueSiloBuildTactical({u}) end
        mark('order',s.id,s.lane)
${middle}
    elseif t==${attack} then
        u:SetFireState('2')
        mark('order',s.id,'release')
        if s.lane=='nuke' then
            IssueNuke({u},{${target.join(',')}})
            mark('ground',s.id,${target.join(',')})
        end
    end
end
local function run()
    WaitTicks(5)
    for _,site in ipairs(sites) do spawn(site) end
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        for _,site in ipairs(sites) do
${supply}            sample(site,t)
        end
        for _,site in ipairs(sites) do order(site,t) end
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
