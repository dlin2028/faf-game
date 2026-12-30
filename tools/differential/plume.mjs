import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const input=probe=>({id:'plume-460-'+(probe?'p':'a'),kind:'plume',unit:'xrl0403',field:'flat',probe})
export const plumeCases=[false,true].map(input)
const read=name=>table(new URL('../../spec/'+name+'.tsv',import.meta.url))

export function plume(options){
  const {kind,unit,field,probe}=options
  assert.equal(typeof probe,'boolean')
  assert.deepEqual(options,input(probe))
  const {model,scaleBits,count}=read('v2/attachments/roster').find(r=>r.id===unit)
  const slots=read('v2/attachments/controls').filter(r=>r.key===unit)
  const actions=read('v2/attachments/actions').filter(r=>r.id===unit)
    .map(r=>({group:+r.group,path:r.clip,frames:+r.frames,secondsBits:r.secondsBits}))
  assert.deepEqual(actions.map(a=>a.group),[341,342,343])
  const tracked=read('reference/fixtures/T458/paths/341-inputs')
  assert.equal(slots.length,+count)
  const parents=slots.map((r,n)=>{
    assert.equal(+r.slot,n)
    assert(+r.parent<n&&+r.parent>=(n?0:-1))
    assert.match(r.selector,/^[A-Za-z][A-Za-z0-9_]*$/)
    return +r.parent
  })
  for(const r of tracked){
    const s=slots[+r.slot]
    assert.deepEqual([model,scaleBits,actions[0].path,s.parent,s.selector,s.XYZ_WXYZ],
      [r.model,r.scaleBits,r.clip,r.parent,r.selector,r.restXYZ_WXYZ])
  }
  const route=[...tracked.map(r=>+r.slot),3,6,9,12].sort((a,b)=>a-b)
  const plan={kind,unit,field,probe,model,scaleBits,parents,labels:slots.map(r=>r.selector),actions,route,
    projectile:'/effects/entities/destructionfireplume01/destructionfireplume01_proj.bp',at:65,cap:200}
  return {plan,script:scenario(plan)}
}

function observer({cap,labels,parents,route,projectile}){
  return `
local active,actor,id,frame,last
local draws,reads,areas,shots=0,0,0,0
local pending={}
local function live()
    return active and GetGameTick()<${cap-1}
end
local random=_G.Random
if random then
    _G.Random=function(...)
        local v=random(unpack(arg))
        if live() then
            draws=draws+1
            mark('draw',id,draws,reads,arg[1] or '-',arg[2] or '-',v)
        end
        return v
    end
end
local damage=_G.DamageArea
if damage then
    _G.DamageArea=function(...)
        local owner,p,radius,amount,kind=unpack(arg)
        if live() and owner==actor then
            areas=areas+1
            mark('area',id,areas,reads,draws,kind,radius,amount,p[1],p[2],p[3])
            frame('area',areas,kind=='TreeForce' and last or 0)
        end
        return damage(unpack(arg))
    end
end
local function clock(name,a,n,stage)
    local ok,t,d,f,r=pcall(function()
        if a then return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate() end
    end)
    mark('clock',id,stage,n,name,ok and t or '-',d or '-',f or '-',r or '-')
end
local function projectile(stage,n,p)
    if not p or p:BeenDestroyed() then
        mark('absent',id,n,stage)
        return false
    end
    local x,y,z=p:GetPositionXYZ()
    local q=p:GetOrientation()
    local a,b,c=p:GetVelocity()
    mark(stage,id,n,p:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],a,b,c)
    return true
end
local function observe(u)
    actor,id=u,u:GetEntityId()
    local xyz,position,create=u.GetPositionXYZ,u.GetPosition,u.CreateProjectile
    local labels={${labels.map((v,i)=>v+'='+i).join(',')}}
    local parents={${parents}}
    mark('bind',id,u:GetBoneCount(),not not create,not not damage,not not random)
    frame=function(stage,n,slot)
        local x,y,z=xyz(u)
        local q=u:GetOrientation()
        mark('pose',id,stage,n,x,y,z,q[4],q[1],q[2],q[3])
        clock('awake',u.AnimationManipulator,n,stage)
        clock('walk',u.Animator,n,stage)
        clock('death',u.DeathAnimManip,n,stage)
        local route={}
        if not slot then route={${route}}
        else
            while slot and slot>=0 do
                table.insert(route,1,slot)
                slot=parents[slot+1]
            end
        end
        for _,s in ipairs(route) do
            local a,b,c=xyz(u,s)
            local i,j,k=u:GetBoneDirection(s)
            mark('point',id,s,stage,n,a,b,c,i,j,k)
        end
    end
    local function sample(method,selector,x,y,z)
        if not live() or not selector then return end
        local kind=type(selector)
        last=labels[selector]
        if kind=='number' and selector>=0 and selector<table.getn(parents) then last=selector end
        reads=reads+1
        mark('read',id,reads,method,kind,tostring(selector),last or '-',draws,x,y,z)
        frame('read',reads,last or 0)
    end
    u.GetPositionXYZ=function(self,...)
        local x,y,z=xyz(self,unpack(arg))
        sample('xyz',arg[1],x,y,z)
        return x,y,z
    end
    u.GetPosition=function(self,...)
        local p=position(self,unpack(arg))
        if p then sample('position',arg[1],p[1],p[2],p[3]) end
        return p
    end
    if create then
        u.CreateProjectile=function(self,...)
            if not live() or type(arg[1])~='string' or string.lower(arg[1])~='${projectile}' then
                return create(self,unpack(arg))
            end
            shots=shots+1
            local n=shots
            mark('launch',id,n,reads,draws,arg[1],arg[2],arg[3],arg[4],arg[5],arg[6],arg[7])
            frame('launch',n,last or 0)
            local function result(...)
                if projectile('birth',n,arg[1]) then
                    table.insert(pending,{n=n,p=arg[1],tick=GetGameTick()})
                end
                return unpack(arg)
            end
            return result(create(self,unpack(arg)))
        end
    end
    local function hook(name)
        local original=u[name]
        if not original then return end
        u[name]=function(self,...)
            if live() then mark('stage',id,name,reads,draws) end
            return original(self,unpack(arg))
        end
    end
    hook('OnKilled')
    hook('DeathThread')
    hook('CreateWreckage')
    hook('OnDestroy')
end
`
}

function scenario(plan){
  const {probe,unit,at,cap}=plan
  return `local function mark(kind,...)
    local fields={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(fields,tostring(v))
    end
    LOG(table.concat(fields,'|'))
end
${probe?observer(plan):''}local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function run()
    WaitTicks(5)
    local u=CreateUnit('${unit}',1,112,16,80,0,0,0,1,'Land')
    u:SetFireState('1')
    local entity=u:GetEntityId()
    mark('spawn',entity,u:GetUnitId(),u:GetCurrentLayer(),112,16,80,u:GetHealth())${probe?'\n    observe(u)':''}
    local gone=false
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==${at} then${probe?`
            frame('before',0)
            active=true`:''}
            mark('kill',entity,u:GetFractionComplete(),u:GetCurrentLayer())
            u:Kill()
        end
        if not gone and u:BeenDestroyed() then
            gone=true${probe?'\n            active=false':''}
            mark('gone',entity)
        end${probe?`
        if not gone and (t==5 or t==6 or t==55 or t>=${at}) then frame('poll',0) end
        while pending[1] and pending[1].tick<t do
            local shot=table.remove(pending,1)
            projectile('next',shot.n,shot.p)
        end`:''}
        WaitTicks(1)
    end
    if not gone then mark('present',entity) end
    mark('end')
end
function OnStart()
    for army=1,2 do
        GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
}
