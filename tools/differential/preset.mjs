import assert from 'node:assert/strict'
import { table } from './tables.mjs'
import { fireActor } from './fire.mjs'

const source=name=>table(new URL('../../spec/reference/fixtures/T306/'+name+'.tsv',import.meta.url))
const bases=['ual0301','uel0301','url0301','xsl0301']
const pilots=['ual0301_simplecombat','uel0301_combat','url0301_combat','xsl0301_combat']
const ids=source('capabilities').filter(t=>bases.includes(t.base)&&t.id.startsWith(t.base+'_')).map(t=>t.id).sort()
assert.equal(ids.length,25)
assert.equal(new Set(ids).size,25)
assert(pilots.every(id=>ids.includes(id)))
assert(ids.every(id=>/^[a-z]{3}0301_[a-z0-9]+$/.test(id)))
const assigned=source('enhancements').filter(t=>ids.includes(t.id)&&t.inCategories==='1')
assert.equal(assigned.length,45)

export function presetActor(id){
  assert(ids.includes(id)||bases.includes(id))
  const base=id.split('_')[0]
  const items=assigned.filter(t=>t.id===id)
  assert(items.every(t=>/^[a-zA-Z0-9_]+$/.test(t.name)))
  const {index,label,muzzles}=fireActor(id).mounts[0]
  assert(index===1&&muzzles.length===1&&muzzles[0].route.length)
  const {selector,route}=muzzles[0]
  return {id,base,items,index,label,selector,route}
}

function cases(units){
  return units.flatMap(unit=>[false,true].map(probe=>({
    id:'preset-656-'+unit.replace('_','-')+'-'+(probe?'p':'a'),unit,kind:'preset',field:'syrtis',probe
  })))
}
export const presetPilot=cases([...bases,...pilots])
export const presetRest=cases(ids.filter(id=>!pilots.includes(id)))
export const presetCases=[...presetPilot,...presetRest]

export const presetFields={
  create:'role entity type layer',
  order:'kind entity',
  finish:'actor target spotter',
  assigned:'entity name base items',
  equipped:'entity phase shot item present',
  bind:'entity weapon label bones available',
  body:'entity phase shot x y z qw qx qy qz vx vy vz',
  control:'entity phase shot time duration fraction rate heading pitch recoil speed radius',
  path:'entity phase shot slot x y z fx fy fz',
  target:'entity alive id seen radar selected x y z qw qx qy qz',
  launch:'entity shot target kind selector x y z',
  birth:'entity shot projectile x y z qw qx qy qz vx vy vz',
  failed:'entity shot',
  end:''
}
export const presetProbes=['assigned','equipped','bind','body','control','path','target','launch','birth','failed']

function observation({items,route}){
  return `
    local id=actor:GetEntityId()
    local info=actor:GetBlueprint().EnhancementPresetAssigned
    mark('assigned',id,info and info.Name or '-',info and info.BaseBlueprintId or '-',
         info and table.concat(info.Enhancements,',') or '-')
    local items={${items.map(t=>"'"+t.name+"'").join(',')}}
    local path={${route.join(',')}}
    local function equipped(phase,n)
        for _,item in ipairs(items) do
            mark('equipped',id,phase,n,item,not not actor:HasEnhancement(item))
        end
    end
    local gun=actor:GetWeapon(1)
    local create=gun and gun.CreateProjectileForWeapon
    mark('bind',id,1,gun and gun:GetBlueprint().Label or '-',actor:GetBoneCount(),not not create)
    local function chosen()
        local current=gun and gun:GetCurrentTarget()
        return alive(current) and current:GetEntityId() or -1
    end
    local function sample(phase,n)
        local x,y,z=actor:GetPositionXYZ()
        local q=actor:GetOrientation()
        local vx,vy,vz=actor:GetVelocity()
        mark('body',id,phase,n,x,y,z,q[4],q[1],q[2],q[3],vx,vy,vz)
        local a=actor.Animator
        local t,d,f,r='-','-','-','-'
        if a then
            local ok,time,duration,fraction,rate=pcall(function()
                return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
            end)
            if ok then t,d,f,r=time,duration,fraction,rate end
        end
        local h,p='-','-'
        if gun and gun.AimControl then h,p=gun.AimControl:GetHeadingPitch() end
        local count='-'
        if gun and gun.RecoilManipulators then
            local ok,value=pcall(function()
                local live=0
                for _,slider in gun.RecoilManipulators do
                    if not slider:BeenDestroyed() then live=live+1 end
                end
                return live
            end)
            if ok then count=value end
        end
        local ok,radius=pcall(function() return gun:GetMaxRadius() end)
        mark('control',id,phase,n,t,d,f,r,h,p,count,gun and gun.RackRecoilReturnSpeed or '-',ok and radius or '-')
        for _,s in ipairs(path) do
            local a,b,c=actor:GetPositionXYZ(s)
            local i,j,k=actor:GetBoneDirection(s)
            mark('path',id,phase,n,s,a,b,c,i,j,k)
        end
    end
    local shots=0
    if create then
        gun.CreateProjectileForWeapon=function(self,selector,...)
            if GetGameTick()>=179 then return create(self,selector,unpack(arg)) end
            shots=shots+1
            local n=shots
            local x,y,z=actor:GetPositionXYZ(selector)
            mark('launch',id,n,chosen(),type(selector),selector,x,y,z)
            equipped('launch',n)
            sample('before',n)
            local function result(...)
                local projectile=arg[1]
                if alive(projectile) then
                    local a,b,c=projectile:GetPositionXYZ()
                    local q=projectile:GetOrientation()
                    local u,v,w=projectile:GetVelocity()
                    mark('birth',id,n,projectile:GetEntityId(),a,b,c,q[4],q[1],q[2],q[3],u,v,w)
                else
                    mark('failed',id,n)
                end
                sample('after',n)
                return unpack(arg)
            end
            return result(create(self,selector,unpack(arg)))
        end
    end
    local function observe(tick)
        if tick<=10 then equipped('tick',0) end
        sample('tick',0)
        if alive(target) then
            local b=target:GetBlip(1)
            local x,y,z=target:GetPositionXYZ()
            local q=target:GetOrientation()
            mark('target',id,true,target:GetEntityId(),b and b:IsSeenNow(1) or false,
                b and b:IsOnRadar(1) or false,chosen(),x,y,z,q[4],q[1],q[2],q[3])
        else
            mark('target',id,false,-1,false,false,chosen(),'-','-','-','-','-','-','-')
        end
    end`
}

export function preset(options){
  assert.deepEqual(options,presetCases.find(t=>t.id===options.id))
  const def=presetActor(options.unit)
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
local function alive(unit)
    return unit and not unit:BeenDestroyed() or false
end
local function spawn(role,id,army,x,z)
    local u=CreateUnit(id,army,x,GetTerrainHeight(x,z),z,0,0,0,1,'Land')
    u:SetFireState('1')
    mark('create',role,u:GetEntityId(),u:GetUnitId(),u:GetCurrentLayer())
    return u
end
local function run()
    WaitTicks(5)
    local actor=spawn('actor','${def.id}',1,328,342)
    local spotter=spawn('spotter','uel0103',1,350,348)
    local target=nil${options.probe?observation(def):''}
    while GetGameTick()<179 do
        local tick=GetGameTick()
        if tick==10 then
            actor:SetFireState('2')
            mark('order','free',actor:GetEntityId())
        elseif tick==20 then
            target=spawn('target','xel0305',2,360,342)
        elseif tick==60 then
            IssueMove({actor},{340,GetTerrainHeight(340,342),342})
            mark('order','move',actor:GetEntityId())
        end${options.probe?'\n        observe(tick)':''}
        WaitTicks(1)
    end
    mark('finish',alive(actor),alive(target),alive(spotter))
    mark('end')
end
function OnStart()
    for army=1,2 do
        GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
  return {plan:{...options,cap:180},script}
}
