import assert from 'node:assert/strict'
import { projectileProbe } from './strategic.mjs'
import { flareFields, flareProbes, missile, tacticalPose, tacticalSite, tacticalScript } from './tactical.mjs'

const defenders={open:null,beam:'urb4201',round:'xsb4201'}
export const splitCases=Object.keys(defenders).flatMap(guard=>[false,true].map(probe=>({
  id:'split-661-'+guard+'-'+(probe?'p':'a'),kind:'split',field:'syrtis',guard,probe
})))

export function splitLineup(guard){
  assert(Object.hasOwn(defenders,guard))
  return [
    tacticalSite('urb2108','launcher',2,322,36.9140625,186),
    ...(defenders[guard]?[tacticalSite(defenders[guard],'defense',1,328,36.9140625,306)]:[]),
    tacticalSite('ueb3101','radar',1,306,36.921875,280),
    tacticalSite('ueb1301','target',1,322,36.921875,314)
  ]
}

const extra={
  slide:'entity phase count speed',
  beam:'entity phase object enabled startX startY startZ endX endY endZ qw qx qy qz',
  request:'entity phase serial kind selector target',
  hit:'entity serial kind recipient',
  damage:'entity missile instigator amount kind hp',
  killed:'entity missile instigator kind overkill hp',
  intercept:'entity tx ty tz instigator x y z missile',
  split:'entity missile flag',
  child:'entity parent index missile hp',
  assigned:missile,
  steering:'entity missile phase extent frequency'
}
export const splitFields={...flareFields,...extra}
export const splitProbes=[...flareProbes,...Object.keys(extra)]

const probes=projectileProbe+tacticalPose+`
local shots={}
local launches=0
local function safe(v)
    if v==nil then return '-' end
    return v
end
local function optional(o,key)
    local ok,value=pcall(function() return o[key](o) end)
    if ok and type(value)=='number' then return value end
    return '-'
end
local function point(v)
    local ok,x,y,z=pcall(function() return v[1],v[2],v[3] end)
    if ok and type(x)=='number' and type(y)=='number' and type(z)=='number' then return x,y,z end
    return '-','-','-'
end
local function view(site,stage)
    local gun=site.unit:GetWeapon(1)
    pose(site,stage)
    if site.key=='xsb4201' then
        local count='-'
        if gun.RecoilManipulators then
            local ok,n=pcall(function()
                local active=0
                for _,v in gun.RecoilManipulators do
                    if not v:BeenDestroyed() then active=active+1 end
                end
                return active
            end)
            if ok then count=n end
        end
        mark('slide',site.id,stage,count,safe(gun.RackRecoilReturnSpeed))
    end
    local b=site.beam
    if b then
        local first,a,c,d=pcall(function() return point(b:GetPosition(0)) end)
        local last,e,f,g=pcall(function() return point(b:GetPosition(1)) end)
        local active,enabled=pcall(function() return b:IsEnabled() end)
        local valid,w,x,y,z=pcall(function()
            local q=b:GetOrientation()
            return q[4],q[1],q[2],q[3]
        end)
        mark('beam',site.id,stage,entity(b),active and tostring(enabled) or '-',
            first and a or '-',c or '-',d or '-',last and e or '-',f or '-',g or '-',
            valid and w or '-',x or '-',y or '-',z or '-')
    end
end
local function steering(s,stage)
    local o=s.unit
    mark('steering',s.site.id,s.id,stage,optional(o,'GetMaxZigZag'),optional(o,'GetZigZagFrequency'))
end
local function track(site,o,parent,index)
    local s={site=site,unit=o,id=o:GetEntityId(),children={}}
    table.insert(shots,s)
    if parent then
        table.insert(parent.children,s)
        mark('child',site.id,parent.id,index,s.id,optional(o,'GetHealth'))
    end
    projectile(site,'birth',o)
    steering(s,'birth')
    local hit=o.OnImpact
    o.OnImpact=function(self,kind,other,...)
        if GetGameTick()<559 then
            mark('impact',site.id,s.id,kind,entity(other))
            projectile(site,'contact',self)
            view(site,'impact')
        end
        return hit(self,kind,other,unpack(arg))
    end
    local damage=o.OnDamage
    if damage then
        o.OnDamage=function(self,...)
            if GetGameTick()<559 then
                mark('damage',site.id,s.id,entity(arg[1]),safe(arg[2]),safe(arg[4]),optional(self,'GetHealth'))
            end
            return damage(self,unpack(arg))
        end
    end
    local killed=o.OnKilled
    if killed then
        o.OnKilled=function(self,...)
            if GetGameTick()<559 then
                mark('killed',site.id,s.id,entity(arg[1]),safe(arg[2]),safe(arg[3]),optional(self,'GetHealth'))
            end
            return killed(self,unpack(arg))
        end
    end
    local split=o.OnSplit
    if split and not parent then
        local child=o.CreateChildProjectile
        if child then
            o.CreateChildProjectile=function(self,...)
                local function remember(...)
                    local new=arg[1]
                    if GetGameTick()<559 and new and not new:BeenDestroyed() then
                        track(site,new,s,table.getn(s.children)+1)
                    end
                    return unpack(arg)
                end
                return remember(child(self,unpack(arg)))
            end
        end
        o.OnSplit=function(self,...)
            if GetGameTick()>=559 then return split(self,unpack(arg)) end
            mark('split',site.id,s.id,tostring(arg[1]))
            local function finish(...)
                for _,ch in ipairs(s.children) do
                    if not ch.unit:BeenDestroyed() then
                        projectile(site,'assigned',ch.unit)
                        steering(ch,'assigned')
                    end
                end
                return unpack(arg)
            end
            return finish(split(self,unpack(arg)))
        end
    end
end
local function listen(site)
    local u=site.unit
    local gun=u:GetWeapon(1)
    mark('bind',site.id,1,gun:GetBlueprint().Label,u:GetBoneCount())
    if site.role=='launcher' and u.OnMissileIntercepted then
        local receive=u.OnMissileIntercepted
        u.OnMissileIntercepted=function(self,...)
            if GetGameTick()<559 then
                local a,b,c=point(arg[1])
                local x,y,z=point(arg[3])
                mark('intercept',site.id,a,b,c,entity(arg[2]),x,y,z,entity(arg[4]))
            end
            return receive(self,unpack(arg))
        end
    end
    if site.key=='urb4201' then
        local beam=gun.Beams[1].Beam
        site.beam=beam
        local count=0
        local function watch(key,phase)
            local action=gun[key]
            if not action then return end
            gun[key]=function(self,...)
                if GetGameTick()>=559 then return action(self,unpack(arg)) end
                if phase=='start' then count=count+1 end
                local selector=arg[1]
                local kind=type(selector)
                if kind~='number' and kind~='string' then selector='-' end
                mark('request',site.id,phase,count,kind,selector,entity(self:GetCurrentTarget()))
                view(site,phase)
                local function finish(...)
                    view(site,phase..'-after')
                    return unpack(arg)
                end
                return finish(action(self,unpack(arg)))
            end
        end
        watch('PlayFxBeamStart','start')
        watch('PlayFxBeamEnd','stop')
        local hit=beam.OnImpact
        beam.OnImpact=function(self,kind,other,...)
            if GetGameTick()<559 then
                mark('hit',site.id,count,kind,entity(other))
                view(site,'hit')
            end
            return hit(self,kind,other,unpack(arg))
        end
    end
    local fire=gun.CreateProjectileAtMuzzle
    gun.CreateProjectileAtMuzzle=function(self,selector,...)
        if GetGameTick()>=559 then return fire(self,selector,unpack(arg)) end
        launches=launches+1
        local n=launches
        local v=self:GetCurrentTargetPos()
        local x,y,z=u:GetPositionXYZ(selector)
        mark('launch',site.id,n,type(selector),selector,entity(self:GetCurrentTarget()),v[1],v[2],v[3],x,y,z)
        view(site,'launch')
        local function publish(...)
            local o=arg[1]
            if o and not o:BeenDestroyed() then track(site,o)
            else mark('empty',site.id,n) end
            view(site,'return')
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
                steering(s,'flight')
            end
        end
    end
end
`

export function split(options){
  assert.deepEqual(options,splitCases.find(c=>c.id===options.id))
  return tacticalScript(options,splitLineup(options.guard),probes,'view')
}
