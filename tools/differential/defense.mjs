import assert from 'node:assert/strict'
import { clocks, projectileProbe } from './strategic.mjs'
import { injuryActions, injuryProbe } from './injury.mjs'
import { wreckProbe } from './wreck.mjs'

const schedules={
  tactical:{
    attack:340, cap:560, target:[112,16,136],
    units:[
      {key:'ueb2108',army:2,x:112,z:8,role:'missile',route:[0,1,2,3,4,5,6,7],injure:350,lethal:412},
      {key:'ueb4201',army:1,x:118,z:128,role:'interceptor',route:[0,1,3,4,5]},
      {key:'ueb3101',army:1,x:96,z:102,role:'radar',route:[]},
      {key:'ueb1301',army:1,x:112,z:136,role:'target',route:[]},
      {key:'ueb4302',army:1,x:64,z:84,role:'spare',route:[0,1,2,3,4],injure:10,lethal:15},
    ],
  },
  strategic:{
    attack:3100, cap:3450, target:[196,16,94],
    units:[
      {key:'ueb4302',army:1,x:196,z:98,role:'antinuke',route:[0,1,2,3,4],injure:3260,lethal:3295},
      {key:'ueb2305',army:2,x:36,z:98,role:'nuke',route:[0,5]},
    ],
  },
}
export const defenseCases=Object.keys(schedules).flatMap(variant=>[false,true].map(probe=>({
  id:'defense-570-'+variant+'-'+(probe?'p':'a'),kind:'defense',field:'flat',variant,probe
})))

export function defense(request) {
  assert.deepEqual(request,defenseCases.find(v=>v.id===request.id))
  const plan={...request,seed:9821,...structuredClone(schedules[request.variant])}
  return {plan,script:scenario(plan)}
}

const observation=`
local byUnit={}
local shots={}
local named={
    ueb2108={UEB2108=0,Door_Left=1,Door_Right=2,Muzzle=3,Light_01=4,Light_02=5,Light_03=6,Light_04=7},
    ueb4302={UEB4302=0,B01=1,B02=2,Floatation=3,Turret_Muzzle01=4},
}
local function point(s,slot,context)
    local x,y,z=s.xyz(s.unit,slot)
    local i,j,k=s.unit:GetBoneDirection(slot)
    mark('point',s.id,slot,context,x,y,z,i,j,k)
end
local function query(s,key,raw)
    local kind=type(raw)
    local bone=(kind=='string' or kind=='number') and raw or '-'
    local slot=named[s.key][bone]
    if kind=='number' then slot=bone end
    mark('request',s.id,key,kind,bone,slot or -1)
    if slot and slot>=0 and slot<s.unit:GetBoneCount() then point(s,slot,key) end
end
local function watch(key)
    local create=_G[key]
    _G[key]=function(e,slot,...)
        local id=e and e.GetEntityId and e:GetEntityId()
        local s=byUnit[id]
        if s then query(s,key,slot) end
        if key=='CreateAttachedEmitter' and byProp[id] then
            mark('attached',byProp[id].id,id,type(slot),slot)
            capture(byProp[id],e,'attached')
        end
        return create(e,slot,unpack(arg))
    end
end
watch('CreateAttachedEmitter')
watch('CreateEmitterAtBone')
local function activity(s)
    local u=s.unit
    byUnit[s.id]=s
    observe(s)
    bindWreck(s)
    local function wrap(key)
        local old=u[key]
        if not old then return end
        u[key]=function(self,...)
            query(s,key,arg[1])
            return old(self,unpack(arg))
        end
    end
    wrap('HideBone')
    wrap('ShowBone')
    local valid=u.IsValidBone
    if valid then
        u.IsValidBone=function(self,...)
            local result=valid(self,unpack(arg))
            mark('valid',s.id,type(arg[1]),arg[1],tostring(result))
            return result
        end
    end
end
local function path(site,stage)
    local u=site.unit
    local x,y,z=site.xyz(u)
    local q=u:GetOrientation()
    mark('pose',site.id,stage,x,y,z,q[4],q[1],q[2],q[3])
    for _,slot in ipairs(site.route) do point(site,slot,stage) end
    if u.Dead then return end${clocks}
end
local function listen(s)
    local u=s.unit
    s.xyz=u.GetPositionXYZ
    if s.injure then activity(s) end
    local weapon=u:GetWeapon(1)
    local fire=weapon.CreateProjectileAtMuzzle
    mark('bind',s.id,1,weapon:GetBlueprint().Label,u:GetBoneCount())
    weapon.CreateProjectileAtMuzzle=function(self,bone,...)
        local v=self:GetCurrentTargetPos()
        mark('launch',s.id,type(bone),bone,entity(self:GetCurrentTarget()),v[1],v[2],v[3])
        path(s,'launch')
        local function result(...)
            local shot=arg[1]
            if shot and not shot:BeenDestroyed() then
                projectile(s,'birth',shot)
                table.insert(shots,{site=s,shot=shot,id=shot:GetEntityId()})
                local hit=shot.OnImpact
                shot.OnImpact=function(missile,kind,other,...)
                    mark('impact',s.id,missile:GetEntityId(),kind,entity(other))
                    projectile(s,'contact',missile)
                    return hit(missile,kind,other,unpack(arg))
                end
            else
                mark('empty',s.id)
            end
            return unpack(arg)
        end
        return result(fire(self,bone,unpack(arg)))
    end
end
local function poll(s,t,attack)
    local u=s.unit
    if t<=55 or t>=attack-2 then path(s,'poll') end
    if s.injure and t>=s.injure then
        local clock=u.DeathAnimManip
        if clock and clock.GetAnimationTime then
            local ok,a,b,c=pcall(function()
                return clock:GetAnimationTime(),clock:GetRate(),clock:GetAnimationDuration()
            end)
            if ok then mark('death',s.id,a,b,c) end
        end
    end
end
local function followShots()
    for _,v in ipairs(shots) do
        if not v.done then
            if v.shot:BeenDestroyed() then
                mark('lost',v.site.id,v.id)
                v.done=true
            elseif not v.followed then
                projectile(v.site,'follow',v.shot)
                v.followed=true
            end
        end
    end
end
`

function scenario({units,attack,cap,target,variant,probe}) {
  const strategic=variant==='strategic'
  const lineup=units.map(({key,x,z,army,role,route,injure,lethal})=>
    `    {key='${key}',army=${army},x=${x},z=${z},role='${role}',route={${route.join(',')}}${injure?',injure='+injure+',lethal='+lethal:''}},`).join('\n')
  const supply=strategic?`
            if math.mod(t,100)==0 and t<=3000 then
                GetArmyBrain(s.army):GiveResource('MASS',500)
                mark('supply',s.id,500)
            end`:''
  const pause=strategic?`
        elseif t==40 or t==65 then
            u:SetPaused(t==40)
            mark('order',s.id,t==40 and 'pause' or 'resume')`:''
  const observe=probe?injuryProbe+wreckProbe+projectileProbe+observation:''
  return `local function mark(kind,...)
    local parts={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(parts,tostring(v))
    end
    LOG(table.concat(parts,'|'))
end
${observe}local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local commanders={}
local sites={
${lineup}
}
local function spawn(s)
    s.paid=s.role=='missile' or s.role=='nuke' or s.role=='antinuke'
    if s.paid then
        local brain=GetArmyBrain(s.army)
        brain:GiveStorage('MASS',30000)
        brain:GiveStorage('ENERGY',3000000)
        brain:GiveResource('MASS',30000)
        brain:GiveResource('ENERGY',3000000)
        mark('bank',s.army,30000,3000000)
    end
    local u=CreateUnit(s.key,s.army,s.x,16,s.z,0,0,0,1,'Land')
    s.unit=u
    s.id=u:GetEntityId()
    s.max=u:GetMaxHealth()
    if s.paid or s.role=='spare' then
        u:SetAutoMode(false)
        u:StopSiloBuild()
    end
    if s.role~='interceptor' then u:SetFireState('1') end
    mark('spawn',s.id,u:GetUnitId(),s.army,s.x,16,s.z,s.role,s.max)${probe?'\n    if table.getn(s.route)>0 then listen(s) end':''}
end
local function sampleSite(s,t)
    local u=s.unit
    if u:BeenDestroyed() then
        if not s.gone then mark('gone',s.id) end
        s.gone=true
        return
    end
    local hp=u:GetHealth()
    if s.hp~=hp then mark('hp',s.id,hp) end
    s.hp=hp
    if not u.Dead and s.paid then
        local n=u:GetNukeSiloAmmoCount()
        local d=u:GetTacticalSiloAmmoCount()
        local active=u:IsUnitState('SiloBuildingAmmo')
        local held=u:IsPaused()
        if n~=s.n or d~=s.d or active~=s.active or held~=s.held or t==40 or t==65 or t==${attack} then
            mark('stock',s.id,n,d,active,held,u:GetWorkProgress(),u:GetBuildRate())
        end
        s.n,s.d,s.active,s.held=n,d,active,held${probe?`
        local brain=GetArmyBrain(s.army)
        mark('work',s.id,u:GetWorkProgress(),brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'))`:''}
    end${probe?'\n    if s.xyz then poll(s,t,'+attack+') end':''}
end
${injuryActions}local function order(s,t)
    local u=s.unit
    if s.paid and not s.gone and not u.Dead then
        if t==12 then
            if s.role=='nuke' then IssueSiloBuildNuke({u}) else IssueSiloBuildTactical({u}) end
            mark('order',s.id,s.role)${pause}
        elseif t==${attack} then
            u:SetFireState('2')
            mark('order',s.id,'release')
            if s.role~='antinuke' then
                ${strategic?'IssueNuke':'IssueTactical'}({u},{${target.join(',')}})
                mark('ground',s.id,${target.join(',')})
            end
        end
    end
    if not s.injure then return end
    if t==s.injure then apply(s,commanders[3-s.army],'injure')
    elseif t==s.lethal then apply(s,commanders[3-s.army],'lethal')
    elseif t==s.injure+1 then result(s,'injure','follow')
    elseif t==s.lethal+1 then result(s,'lethal','follow') end
    if t==${cap-2} then census(s) end
end
local function run()
    WaitTicks(5)
    for _,s in ipairs(sites) do spawn(s) end
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        for _,s in ipairs(sites) do${supply}
            sampleSite(s,t)
        end${probe?'\n        followShots()\n        resample(t)':''}
        for _,s in ipairs(sites) do order(s,t) end
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for army=1,2 do
        local u=GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]
        commanders[army]=u
        u:SetFireState('1')
    end
    ForkThread(run)
end
`
}
