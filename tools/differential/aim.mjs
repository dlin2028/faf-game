import assert from 'node:assert/strict'
import { table } from './tables.mjs'
import { fireActor } from './fire.mjs'

const read=name=>table(new URL('../../spec/v2/attachments/'+name+'.tsv',import.meta.url))
const roster=read('roster')
const controls=Map.groupBy(read('controls'),r=>r.key)
const pair=unit=>[false,true].map(probe=>({
  id:'aim-429-'+unit+'-'+(probe?'p':'a'),unit,kind:'aim',field:'flat',probe
}))
export const aimFamilies={aimPilot:pair('xsl0402'),aimArtillery:pair('uxl0021')}

export function aim(options){
  const {unit,probe,field}=options
  const gun=unit==='uxl0021'
  assert((gun||unit==='xsl0402')&&typeof probe==='boolean')
  assert.deepEqual(options,pair(unit)[+probe])
  const {model,scaleBits,count}=roster.find(r=>r.id===unit)
  const binding=fireActor(unit),[mount]=binding.mounts
  assert.equal(binding.model,model)
  const {label,muzzles:[{selector}]}=mount
  const rows=controls.get(unit),slot=rows.findIndex(r=>r.selector===selector)
  assert.equal(rows.length,+count)
  const route=[]
  for(let n=slot;n>=0;n=+rows[n].parent){
    assert(+rows[n].slot===n&&+rows[n].parent<n)
    route.unshift(n)
  }
  assert.deepEqual([label,selector,route],gun?['MainGun','Turret_Muzzle',[0,1,2,3]]:['PhasonBeam','Muzzle',[0,15]])
  const plan={kind:'aim',unit,field,probe,model,scaleBits,count:+count,label,selector,route,
    x:112,z:112,enemy:'url0001',...(gun?{tx:117,tz:119,cap:150,order:8}:{tx:118,tz:120,cap:100})}
  const reach=Math.hypot(plan.tx-plan.x,plan.tz-plan.z)
  assert(reach>=mount.min&&reach<=mount.max)
  return {plan,script:scenario(plan)}
}

const projectile=cap=>`local function watch(u,v)
    local id=u:GetEntityId()
    local weapon=u:GetWeaponCount()>0 and u:GetWeapon(1)
    local ok,label=pcall(function() return weapon:GetBlueprint().Label end)
    local create=weapon and weapon.CreateProjectileForWeapon
    local damage=v.OnDamage
    local calls=0
    if create then
        weapon.CreateProjectileForWeapon=function(self,selector,...)
            if GetGameTick()>=${cap-1} then return create(self,selector,unpack(arg)) end
            calls=calls+1
            local n=calls
            mark('start',id,n,type(selector),tostring(selector),eid(self:GetCurrentTarget()),'-')
            sample(u,id,'start',n)
            muzzle(u,id,selector,n)
            local function after(...)
                local p=arg[1]
                if p and not p:BeenDestroyed() then
                    local a,b,c=p:GetPositionXYZ()
                    local q=p:GetOrientation()
                    local i,j,k=p:GetVelocity()
                    mark('birth',id,n,p:GetEntityId(),a,b,c,q[4],q[1],q[2],q[3],i,j,k)
                else mark('absent',id,n) end
                return unpack(arg)
            end
            return after(create(self,selector,unpack(arg)))
        end
    end
    if damage then
        v.OnDamage=function(self,...)
            if GetGameTick()<${cap-1} then mark('damage',self:GetEntityId(),calls,eid(arg[1]),arg[2] or '-') end
            return damage(self,unpack(arg))
        end
    end
    mark('bind',id,ok and label or '-',u:GetBoneCount(),not not create,false,not not damage)
end
`

export const observer=({route,cap,order})=>`
local function eid(u)
    local ok,id=pcall(function() return u:GetEntityId() end)
    return ok and id or -1
end
local function sample(u,id,stage,n)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',id,stage,n,x,y,z,q[4],q[1],q[2],q[3])
    for _,s in ipairs({${route}}) do
        if s<u:GetBoneCount() then
            local a,b,c=u:GetPositionXYZ(s)
            local i,j,k=u:GetBoneDirection(s)
            mark('point',id,s,stage,n,a,b,c,i,j,k)
        else mark('missing',id,s,stage,n) end
    end
end
local function muzzle(u,id,selector,n)
    local ok,x,y,z=pcall(function()
        if type(selector)=='string' and u:IsValidBone(selector) or
            type(selector)=='number' and selector>=0 and selector<u:GetBoneCount() then
            return u:GetPositionXYZ(selector)
        end
    end)
    if ok and x then mark('exit',id,n,x,y,z)
    else mark('exit',id,n,'-','-','-') end
end
${order?projectile(cap):`local function beamPose(id,n,beam,stage)
    local active,enabled=pcall(function() return beam:IsEnabled() end)
    local valid,a,b,c=pcall(function()
        local p=beam:GetPosition(0)
        return p[1],p[2],p[3]
    end)
    local oriented,w,x,y,z=pcall(function()
        local q=beam:GetOrientation()
        return q[4],q[1],q[2],q[3]
    end)
    mark('beam',id,n,stage,eid(beam),active and tostring(enabled) or '-',
        valid and a or '-',b or '-',c or '-',oriented and w or '-',x or '-',y or '-',z or '-')
end
local function watch(u,v)
    local id=u:GetEntityId()
    local weapon=u:GetWeaponCount()>0 and u:GetWeapon(1)
    local ok,label=pcall(function() return weapon:GetBlueprint().Label end)
    local beam=weapon and weapon.Beams and weapon.Beams[1] and weapon.Beams[1].Beam
    local calls=0
    local start=weapon and weapon.PlayFxBeamStart
    local impact=beam and beam.OnImpact
    local damage=v.OnDamage
    if start then
        weapon.PlayFxBeamStart=function(self,selector,...)
            if GetGameTick()>=${cap-1} then return start(self,selector,unpack(arg)) end
            calls=calls+1
            local n=calls
            local function after(...)
                local active,enabled=pcall(function() return beam:IsEnabled() end)
                local targeted,target=pcall(function() return self:GetCurrentTarget() end)
                mark('start',id,n,type(selector),tostring(selector),targeted and eid(target) or -1,
                    active and tostring(enabled) or '-')
                sample(u,id,'start',n)
                muzzle(u,id,selector,n)
                beamPose(id,n,beam,'start')
                return unpack(arg)
            end
            return after(start(self,selector,unpack(arg)))
        end
    end
    if impact then
        beam.OnImpact=function(self,...)
            if GetGameTick()<${cap-1} then mark('impact',id,calls,tostring(arg[1]),eid(arg[2])) end
            return impact(self,unpack(arg))
        end
    end
    if damage then
        v.OnDamage=function(self,...)
            if GetGameTick()<${cap-1} then mark('damage',self:GetEntityId(),calls,eid(arg[1]),arg[2] or '-') end
            return damage(self,unpack(arg))
        end
    end
    mark('bind',id,ok and label or '-',u:GetBoneCount(),not not start,not not impact,not not damage)
    return function() beamPose(id,calls,beam,'sample') end
end
`}`

function scenario(plan){
  const {unit,enemy,x,z,tx,tz,cap,probe,order}=plan
  const actor=order?`local ok,actor=pcall(place,'${unit}',1,${x},${z})
    if not ok or not actor then
        actor=nil
        mark('blocked','${unit}')
    else
        actor:SetFireState('1')${probe?'\n        watch(actor,target)':''}
    end`:`local actor=place('${unit}',1,${x},${z})${probe?'\n    local follow=watch(actor,target)':''}`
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
${probe?observer(plan):''}local function place(key,army,x,z)
    local u=CreateUnit(key,army,x,16,z,0,0,0,1,'Land')
    if army==2 then u:SetFireState('1') end
    mark('spawn',u:GetEntityId(),u:GetUnitId(),army,x,16,z,u:GetCurrentLayer(),u:GetHealth())
    return u
end
local function run()
    WaitTicks(5)
    local target=place('${enemy}',2,${tx},${tz})
    local victim=target:GetEntityId()
    ${actor}
    while GetGameTick()<${cap-1} do
        if target:BeenDestroyed() then mark('health',victim,'-',true,true)
        else mark('health',victim,target:GetHealth(),not not target.Dead,false) end${probe?`
        if ${order?'actor and ':''}not actor:BeenDestroyed() then
            sample(actor,actor:GetEntityId(),'sample',0)${order?'':'\n            follow()'}
        end`:''}${order?`
        if GetGameTick()==${order} and actor and not actor:BeenDestroyed() then
            actor:SetFireState('2')
            mark('attack',actor:GetEntityId(),victim)
            IssueAttack({actor},target)
        end`:''}
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for i=1,2 do
        GetArmyBrain(i):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
}
