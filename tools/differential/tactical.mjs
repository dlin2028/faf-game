import assert from 'node:assert/strict'
import { clocks, projectileProbe } from './strategic.mjs'
import { fireActor } from './fire.mjs'

const launchers=['uab2108','xsb2108','ueb2108']
export const tacticalCases=launchers.flatMap(launcher=>[false,true].flatMap(defended=>[false,true].map(probe=>({
  id:'flare-659-'+launcher+'-'+(defended?'defense':'open')+'-'+(probe?'p':'a'),
  kind:'flare',field:'syrtis',launcher,defended,probe
}))))

export function tacticalSite(key,role,army,x,y,z){
  const armed=role==='launcher'||role==='defense'
  const main=armed?fireActor(key).mounts[0]:null
  const muzzle=main?.muzzles[0]
  if(armed)assert(main.index===1&&main.muzzles.length&&main.muzzles.every(m=>m.route.length))
  return {key,role,army,x,y,z,route:armed?[...new Set(main.muzzles.flatMap(m=>m.route))]:[],selector:muzzle?.selector,label:main?.label}
}

export function tacticalLineup(launcher,defended){
  assert(launchers.includes(launcher)&&typeof defended==='boolean')
  return [
    tacticalSite(launcher,'launcher',2,322,36.9140625,186),
    ...(defended?[tacticalSite('uab4201','defense',1,328,36.9140625,306)]:[]),
    tacticalSite('ueb3101','radar',1,306,36.921875,280),
    tacticalSite('ueb1301','target',1,322,36.921875,314)
  ]
}

export const missile='entity missile x y z qw qx qy qz vx vy vz goalX goalY goalZ'
export const flareFields={
  bank:'army mass energy',
  spawn:'entity unit role army x y z health',
  health:'entity alive health',
  stock:'entity ammo building progress rate',
  order:'entity action',
  strike:'entity x y z',
  finish:'entity alive ammo health',
  bind:'entity mount label slots',
  pose:'entity phase x y z qw qx qy qz heading pitch',
  clock:'entity phase controller time duration fraction rate',
  point:'entity phase slot x y z fx fy fz',
  launch:'entity serial kind selector target tx ty tz x y z',
  birth:missile,flight:missile,contact:missile,
  impact:'entity missile kind recipient',
  divert:'entity missile redirected count',
  lost:'entity missile',
  empty:'entity serial',
  end:''
}
export const flareProbes=['bind','pose','clock','point','launch','birth','flight','contact','impact','divert','lost','empty']

export const tacticalPose=`local function pose(site,stage)
    local u=site.unit
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    local h,p='-','-'
    local gun=u:GetWeapon(1)
    if gun and gun.AimControl then h,p=gun.AimControl:GetHeadingPitch() end
    mark('pose',site.id,stage,x,y,z,q[4],q[1],q[2],q[3],h,p)${clocks}
    for _,index in ipairs(site.route) do
        local a,b,c=u:GetPositionXYZ(index)
        local i,j,k=u:GetBoneDirection(index)
        mark('point',site.id,stage,index,a,b,c,i,j,k)
    end
end`

const instrumentation=projectileProbe+`
local shots={}
local serial=0
${tacticalPose}
local function diversion(s,o)
    local n=o.RedirectedMissiles
    if type(n)=='table' then
        local count=0
        for _,v in n do count=count+1 end
        n=count
    end
    if type(n)~='number' then n='-' end
    mark('divert',s.id,o:GetEntityId(),not not o.IsRedirected,n)
end
local function listen(site)
    local u=site.unit
    local gun=u:GetWeapon(1)
    mark('bind',site.id,1,gun:GetBlueprint().Label,u:GetBoneCount())
    local fire=gun.CreateProjectileAtMuzzle
    gun.CreateProjectileAtMuzzle=function(self,selector,...)
        if GetGameTick()>=559 then return fire(self,selector,unpack(arg)) end
        serial=serial+1
        local seq=serial
        local v=self:GetCurrentTargetPos()
        local x,y,z=u:GetPositionXYZ(selector)
        mark('launch',site.id,seq,type(selector),selector,entity(self:GetCurrentTarget()),v[1],v[2],v[3],x,y,z)
        pose(site,'launch')
        local function publish(...)
            local o=arg[1]
            if o and not o:BeenDestroyed() then
                projectile(site,'birth',o)
                diversion(site,o)
                table.insert(shots,{site=site,unit=o,id=o:GetEntityId()})
                local hit=o.OnImpact
                o.OnImpact=function(m,kind,other,...)
                    if GetGameTick()<559 then
                        mark('impact',site.id,m:GetEntityId(),kind,entity(other))
                        projectile(site,'contact',m)
                        diversion(site,m)
                    end
                    return hit(m,kind,other,unpack(arg))
                end
            else
                mark('empty',site.id,seq)
            end
            pose(site,'return')
            return unpack(arg)
        end
        return publish(fire(self,selector,unpack(arg)))
    end
end
local function follow()
    for _,s in ipairs(shots) do
        if not s.done then
            if s.unit:BeenDestroyed() then
                mark('lost',s.site.id,s.id)
                s.done=true
            else
                projectile(s.site,'flight',s.unit)
                diversion(s.site,s.unit)
            end
        end
    end
end
`

export function flare(options){
  assert.deepEqual(options,tacticalCases.find(c=>c.id===options.id))
  const lineup=tacticalLineup(options.launcher,options.defended)
  return tacticalScript(options,lineup,instrumentation)
}

export function tacticalScript(options,lineup,instrumentation,poll='pose'){
  const {probe}=options
  const units=lineup.map(t=>`{key='${t.key}',role='${t.role}',army=${t.army},x=${t.x},y=${t.y},z=${t.z},route={${t.route.join(',')}}}`)
  const script=`local setup=import('/lua/sim/ScenarioUtilities.lua')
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
local sites={${units.join(',\n    ')}}
local function alive(u)
    return not u:BeenDestroyed() and not u.Dead
end
${probe?instrumentation:''}
local function create(s)
    local u=CreateUnit(s.key,s.army,s.x,s.y,s.z,0,0,0,1,'Land')
    s.unit=u
    s.id=u:GetEntityId()
    if s.role=='launcher' then
        u:SetAutoMode(false)
        u:StopSiloBuild()
    end
    if s.role~='defense' then u:SetFireState('1') end
    mark('spawn',s.id,u:GetUnitId(),s.role,s.army,s.x,s.y,s.z,u:GetHealth())${probe?`
    if table.getn(s.route)>0 then listen(s) end`:''}
end
local function sample(s,t)
    local u=s.unit
    local present=alive(u)
    local hp=present and u:GetHealth() or 0
    if s.hp~=hp or s.present~=present then
        mark('health',s.id,present,hp)
        s.hp=hp
        s.present=present
    end
    if present and s.role=='launcher' then
        local ammo=u:GetTacticalSiloAmmoCount()
        local building=u:IsUnitState('SiloBuildingAmmo')
        if s.stock~=ammo or s.building~=building or t==340 then
            mark('stock',s.id,ammo,building,u:GetWorkProgress(),u:GetBuildRate())
            s.stock=ammo
            s.building=building
        end
    end${probe?`
    if present and table.getn(s.route)>0 and (t==5 or t>=339) then ${poll}(s,'tick') end`:''}
end
local function run()
    WaitTicks(5)
    local army=GetArmyBrain(2)
    army:GiveStorage('MASS',30000)
    army:GiveStorage('ENERGY',3000000)
    army:GiveResource('MASS',30000)
    army:GiveResource('ENERGY',3000000)
    mark('bank',2,30000,3000000)
    for _,s in ipairs(sites) do create(s) end
    local gun=sites[1]
    local goal=sites[table.getn(sites)]
    while GetGameTick()<559 do
        local t=GetGameTick()
        for _,s in ipairs(sites) do sample(s,t) end${probe?'\n        follow()':''}
        if t==12 then
            IssueSiloBuildTactical({gun.unit})
            mark('order',gun.id,'build')
        elseif t==340 then
            gun.unit:SetFireState('2')
            mark('order',gun.id,'release')
            IssueTactical({gun.unit},{goal.x,goal.y,goal.z})
            mark('strike',gun.id,goal.x,goal.y,goal.z)
        end
        WaitTicks(1)
    end
    for _,s in ipairs(sites) do
        local u=s.unit
        mark('finish',s.id,alive(u),s.stock or '-',alive(u) and u:GetHealth() or 0)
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
  return {plan:{...options,cap:560},script}
}
