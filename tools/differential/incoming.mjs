import assert from 'node:assert/strict'
import { fireActor } from './fire.mjs'
import { table } from './tables.mjs'
import { projectileProbe } from './strategic.mjs'

const riders=['xsl0001','uel0001']
const sets=riders.map(rider=>[225,305].flatMap(release=>[false,true].map(probe=>({
  id:'incoming-663-'+rider+'-'+(release===225?'early':'late')+'-'+(probe?'p':'a'),
  kind:'incoming',field:'syrtis',rider,release,probe
}))))
export const incomingFamilies={incomingFirst:sets[0],incomingSecond:sets[1],incoming:sets.flat()}

const funded=incomingFamilies.incoming.map(t=>({...t,id:t.id.replace('663','664'),funded:true}))
incomingFamilies.funded=funded
incomingFamilies.fundedFirst=funded.slice(0,4)
incomingFamilies.fundedSecond=funded.slice(4)

const sustained=funded.map(t=>({...t,id:t.id.replace('664','665'),sustained:true}))
incomingFamilies.sustained=sustained
incomingFamilies.sustainedFirst=sustained.slice(0,4)
incomingFamilies.sustainedSecond=sustained.slice(4)

const support=incomingFamilies.incoming.filter(t=>t.release===225).map(t=>({...t,id:t.id.replace('663','668'),support:true}))
incomingFamilies.incomingSupports=support
const other=['ual0001','url0001'].map((rider,i)=>sets[i].map(t=>({...t,
  id:t.id.replace('663','670').replace(t.rider,rider),rider,support:true,other:true})))
incomingFamilies.incomingOther=other.flat()
incomingFamilies.incomingAeon=other[0]
incomingFamilies.incomingCybran=other[1]
const assignment=[['ual0001','laser'],['url0001','laser'],['url0001',258],['url0001',259]]
  .flatMap(([rider,kind])=>[false,true].map(probe=>({
    id:'incoming-672-'+rider+'-'+kind+'-'+(probe?'p':'a'),kind:'incoming',field:'syrtis',
    rider,probe,release:225,support:true,assign:true,
    ...(kind==='laser'?{funded:true,sustained:true}:{attack:kind})
  })))
incomingFamilies.incomingAssignment=assignment
const supportAssignment=[false,true].map(probe=>({
  id:'incoming-679-uel0301-laser-'+(probe?'p':'a'),kind:'incoming',field:'syrtis',
  rider:'uel0301',probe,release:225,support:true,assign:true,funded:true,sustained:true
}))
incomingFamilies.incomingSupportAssignment=supportAssignment
const pickup=supportAssignment.map(t=>({...t,id:t.id.replace('679-uel0301','685-url0301'),
  rider:'url0301',release:18,pickup:true}))
incomingFamilies.incomingPickup=pickup
const held=pickup.map(t=>({...t,id:t.id.replace('-laser-','-held-'),release:68}))
incomingFamilies.incomingHeld=held
const scenarios=new Map()
for(const family of Object.values(incomingFamilies)){
  for(const trial of family){
    const prior=scenarios.get(trial.id)
    if(prior)assert.deepEqual(prior,trial)
    else scenarios.set(trial.id,trial)
  }
}

export function incomingCase(id){
  const options=scenarios.get(id)
  assert(options,'Unknown incoming case '+id)
  return options
}

const controls=table(new URL('../../spec/v2/attachments/controls.tsv',import.meta.url))
const declared={url0301:[3,13],uel0301:[0,9],xsl0001:[-1,8,7,3,2,4],uel0001:[4,6,5,1,3,2],
  ual0001:[4,6,5,1,3,2],url0001:[5,2,10,6,9,13,16]}
const feet={url0301:[20,22],uel0301:[11,12],xsl0001:[22,24],uel0001:[23,24],ual0001:[20,21],url0001:[20,23]}
export function incomingPaths(rider,includeFeet=false){
  assert(Object.hasOwn(declared,rider))
  const rows=controls.filter(r=>r.key===rider)
  const slots=rows.filter(r=>r.roles.split(',').includes('target')).map(r=>+r.slot)
  assert.deepEqual(slots,declared[rider].filter(k=>k>=0).sort((a,b)=>a-b))
  const route=new Set()
  const watched=includeFeet?[...slots,...feet[rider]]:slots
  for(const slot of watched){
    for(let k=slot;k>=0;k=+rows[k].parent){
      assert(+rows[k].slot===k&&+rows[k].parent<k)
      route.add(k)
    }
  }
  const weapons=fireActor('url0001').mounts
  const mounts=[2,6].map(i=>{
    const w=weapons[i-1],m=w.muzzles[0]
    assert(w.index===i&&m.route.length&&w.muzzles.length===1)
    return {index:i,label:w.label,route:m.route,selector:m.selector}
  })
  return {route:[...route].sort((a,b)=>a-b),ordinals:declared[rider].slice(),mounts,
    shooter:[...new Set(mounts.flatMap(m=>m.route))].sort((a,b)=>a-b)}
}

const watched={
  bind:'entity index label slots beam',
  frame:'rider serial phase seconds duration fraction rate',
  body:'entity serial x y z qw qx qy qz',
  point:'entity serial slot x y z fx fy fz',
  absent:'entity serial x y z',
  target:'entity serial index recipient x y z heading pitch',
  beam:'entity serial object enabled x y z tx ty tz qw qx qy qz',
  create:'entity serial index sequence kind selector x y z',
  birth:'entity missile x y z qw qx qy qz vx vy vz goalX goalY goalZ',
  empty:'entity sequence',
  request:'entity serial phase count kind selector',
  hit:'entity serial count kind recipient',
  damage:'entity serial instigator amount type health'
}
export const incomingProbes=Object.keys(watched)
export const incomingFields={
  supply:'army before after progress active',
  balance:'army stage mass energy',
  bank:'army mass energy',
  spawn:'entity unit army x y z layer health',
  load:'entity plane',
  attach:'entity seat',
  detach:'entity seat',
  unload:'entity cargo x y z',
  upgrade:'entity rate item',
  active:'entity ready progress',
  release:'entity state',
  command:'entity target',
  health:'entity alive hp',
  final:'entity carrier cargo ready',
  end:'',
  ...watched
}

function watch(paths,assign){
  const assignment=assign?`    local function follow(gun,which)
        local nextTarget=gun.OnGotTarget
        gun.OnGotTarget=function(self,...)
            if GetGameTick()<379 then observe(which) end
            return nextTarget(self,unpack(arg))
        end
    end
    follow(first,'assigned-2')
    follow(laser,'assigned-6')
`:''
  return projectileProbe+`
    local count=0
    local shots=0
    local cycles=0
    local first=enemy:GetWeapon(2)
    local laser=enemy:GetWeapon(6)
    local beam=laser.Beams and laser.Beams[1] and laser.Beams[1].Beam
    local function body(u,id,n,route)
        if u:BeenDestroyed() then return end
        local x,y,z=u:GetPositionXYZ()
        local q=u:GetOrientation()
        mark('body',id,n,x,y,z,q[4],q[1],q[2],q[3])
        for _,slot in ipairs(route) do
            local a,b,c=u:GetPositionXYZ(slot)
            local i,j,k=u:GetBoneDirection(slot)
            mark('point',id,n,slot,a,b,c,i,j,k)
        end
    end
    local function inspect(gun,index,n)
        local ok,id=pcall(function() return entity(gun:GetCurrentTarget()) end)
        local valid,x,y,z=pcall(function()
            if not ok or id==-1 then return '-', '-', '-' end
            local p=gun:GetCurrentTargetPos()
            return p[1],p[2],p[3]
        end)
        local active,h,p=pcall(function() return gun.AimControl:GetHeadingPitch() end)
        mark('target',attacker,n,index,ok and id or -1,valid and x or '-',y or '-',z or '-',
            active and h or '-',p or '-')
    end
    local function observe(phase)
        count=count+1
        local n=count
        local ok,t,d,f,r=pcall(function()
            local a=rider.TransAnimation
            return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
        end)
        mark('frame',carried,n,phase,ok and t or '-',d or '-',f or '-',r or '-')
        body(rider,carried,n,{${paths.route.join(',')}})
        if not rider:BeenDestroyed() then
            local valid,a,b,c=pcall(function() return rider:GetPositionXYZ(-1) end)
            mark('absent',carried,n,valid and a or '-',b or '-',c or '-')
        end
        body(enemy,attacker,n,{${paths.shooter.join(',')}})
        inspect(first,2,n)
        inspect(laser,6,n)
        if beam then
            local active,value=pcall(function() return beam:IsEnabled() end)
            local valid,x,y,z,tx,ty,tz,w,i,j,k=pcall(function()
                local a,b,q=beam:GetPosition(0),beam:GetPosition(1),beam:GetOrientation()
                return a[1],a[2],a[3],b[1],b[2],b[3],q[4],q[1],q[2],q[3]
            end)
            mark('beam',attacker,n,entity(beam),active and tostring(value) or '-',
                valid and x or '-',y or '-',z or '-',tx or '-',ty or '-',tz or '-',
                w or '-',i or '-',j or '-',k or '-')
        end
        return n
    end
    mark('bind',attacker,2,first:GetBlueprint().Label,enemy:GetBoneCount(),false)
    mark('bind',attacker,6,laser:GetBlueprint().Label,enemy:GetBoneCount(),not not beam)
${assignment}    local fire=first.CreateProjectileForWeapon
    first.CreateProjectileForWeapon=function(self,selector,...)
        if GetGameTick()>=379 then return fire(self,selector,unpack(arg)) end
        shots=shots+1
        local seq=shots
        local n=observe('launch')
        local x,y,z=enemy:GetPositionXYZ(selector)
        mark('create',attacker,n,2,seq,type(selector),selector,x,y,z)
        local function publish(...)
            local o=arg[1]
            if o and not o:BeenDestroyed() then projectile({id=attacker},'birth',o)
            else mark('empty',attacker,seq) end
            return unpack(arg)
        end
        return publish(fire(self,selector,unpack(arg)))
    end
    local function listen(key,phase)
        local action=laser[key]
        if not action then return end
        laser[key]=function(self,...)
            if GetGameTick()>=379 then return action(self,unpack(arg)) end
            if phase=='start' then cycles=cycles+1 end
            local n=observe(phase)
            local v=arg[1]
            local kind=type(v)
            if kind~='number' and kind~='string' then v='-' end
            mark('request',attacker,n,phase,cycles,kind,v)
            local function done(...)
                observe(phase..'-after')
                return unpack(arg)
            end
            return done(action(self,unpack(arg)))
        end
    end
    listen('PlayFxBeamStart','start')
    listen('PlayFxBeamEnd','stop')
    if beam then
        local hit=beam.OnImpact
        beam.OnImpact=function(self,kind,obj,...)
            if GetGameTick()<379 then
                local n=observe('hit')
                mark('hit',attacker,n,cycles,kind,entity(obj))
            end
            return hit(self,kind,obj,unpack(arg))
        end
    end
    local damage=rider.OnDamage
    rider.OnDamage=function(self,...)
        if GetGameTick()<379 then
            local n=observe('damage')
            mark('damage',carried,n,entity(arg[1]),arg[2] or '-',arg[4] or '-',self:GetHealth())
        end
        return damage(self,unpack(arg))
    end
    observe('spawn')`
}

export function incoming(options){
  assert.deepEqual(options,incomingCase(options.id))
  const {probe,rider,release}=options
  const sustain=options.sustained?`
        if t>=13 and t<=40 then
            local before=brain:GetEconomyStored('MASS')
            brain:GiveResource('MASS',1300)
            mark('supply',2,before,brain:GetEconomyStored('MASS'),enemy:GetWorkProgress(),active())
        end`:''
  const grant=options.funded?`
            mark('balance',2,'before',brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'))
            brain:GiveResource('MASS',30000)
            brain:GiveResource('ENERGY',3000000)
            mark('balance',2,'after',brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'))`:''
  const balance=name=>options.funded?`
            mark('balance',2,'${name}',brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'))`:''
  const paths=incomingPaths(rider,options.support)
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
local function place(key,army,x,y,z,layer)
    local u=CreateUnit(key,army,x,y,z,0,0,0,1,layer)
    u:SetFireState('1')
    mark('spawn',u:GetEntityId(),key,army,x,y,z,layer,u:GetHealth())
    return u
end
local function run()
    WaitTicks(5)
    local brain=GetArmyBrain(2)
    brain:GiveStorage('MASS',30000)
    brain:GiveStorage('ENERGY',3000000)
    brain:GiveResource('MASS',30000)
    brain:GiveResource('ENERGY',3000000)
    mark('bank',2,30000,3000000)
    local plane=place('ura0104',1,274,45.890625,170,'Air')
    local rider=place('${rider}',1,274,36.90625,174,'Land')
    local enemy=place('url0001',2,${options.pickup?'290,36.9375,174':'322,36.9765625,170'},'Land')
    local carrier,carried,attacker=plane:GetEntityId(),rider:GetEntityId(),enemy:GetEntityId()
    local upgrade='MicrowaveLaserGenerator'
    local function active()
        return not not enemy:HasEnhancement(upgrade)
    end
    ${probe?watch(paths,options.assign):''}
    plane:AddOnTransportAttachCallback(function(owner,seat,unit)
        mark('attach',unit:GetEntityId(),seat)${probe?"\n        observe('attach')":''}
    end)
    plane:AddOnTransportDetachCallback(function(owner,seat,unit)
        mark('detach',unit:GetEntityId(),seat)${probe?"\n        observe('detach')":''}
    end)
    local health={}
    local function check(u,id)
        local alive=not u:BeenDestroyed() and not u.Dead
        local hp=alive and u:GetHealth() or 0
        if health[id]~=hp then
            mark('health',id,alive,hp)
            health[id]=hp
        end
    end
    local ready
    while GetGameTick()<379 do
        local t=GetGameTick()${sustain}
        check(plane,carrier)
        check(rider,carried)
        check(enemy,attacker)
        local now=active()
        if now~=ready or t==200 or t==${release} then
            mark('active',attacker,now,enemy:GetWorkProgress())
            ready=now
        end${probe?"\n        if "+(options.pickup?"(t>=6 and t<=115) or ":options.support?"(t>=40 and t<=115) or ":"")+"t==200 or t>=220 then observe('tick') end":''}
        if t==10 then${grant}${options.pickup?`
        elseif t==25 then`:''}
            mark('load',carried,carrier)
            IssueTransportLoad({rider},plane)
        elseif t==12 then${balance('task')}
            enemy:SetBuildRate(10000)
            mark('upgrade',attacker,enemy:GetBuildRate(),upgrade)
            IssueScript({enemy},{TaskName='EnhanceTask',Enhancement=upgrade})
        elseif t==200 then${balance('drop')}
${options.pickup?`            if plane:BeenDestroyed() then
                mark('unload',carrier,-1,322,36.9140625,186)
            else
                mark('unload',carrier,table.getn(plane:GetCargo()),322,36.9140625,186)
                IssueTransportUnload({plane},{322,36.9140625,186})
            end`:`            mark('unload',carrier,table.getn(plane:GetCargo()),322,36.9140625,186)
            IssueTransportUnload({plane},{322,36.9140625,186})`}
        elseif t==${release} then
            enemy:SetFireState('2')
            mark('release',attacker,2)${options.attack?`
        elseif t==${options.attack} then
            mark('command',attacker,carried)
            IssueAttack({enemy},rider)`:''}
        end
        WaitTicks(1)
    end
    check(plane,carrier)
    check(rider,carried)
    check(enemy,attacker)
    mark('final',carried,carrier,plane:BeenDestroyed() and -1 or table.getn(plane:GetCargo()),active())
    mark('end')
end
function OnStart()
    for army=1,2 do
        GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
  return {plan:{...options,cap:380},script}
}
