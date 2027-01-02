import assert from 'node:assert/strict'
import {slotCounts} from './industry-plan.mjs'

export const hqCases=[false,true].map(probe=>({
  id:'industry-hq-785-'+(probe?'p':'a'),kind:'industry',batch:'hq-785',field:'syrtis',probe
}))

export function hqPlan(options,support){
  assert.deepEqual(options,hqCases[+options.probe])
  const {kind,batch,field,probe}=options
  const land=support.filter(g=>g.batch.endsWith('-land'))
  const sites=['uab0301','urb0301','ueb0301','xsb0301'].map((source,i)=>{
    const {x,y,rally}=land[0].routes[i]
    const matches=land.map(g=>g.routes[1]).filter(r=>r.source===source)
    assert.equal(matches.length,1)
    const [{target,mechanic}]=matches
    return {source,target,mechanic,x,y,rally,role:'pause',socket:[30,64,28,15][i]}
  })
  assert.deepEqual(sites.map(s=>s.target),['ual0106','url0106','uel0106','xsl0104'])
  const orders=[[10,'rally'],[12,'factory'],[20,'pause'],[35,'resume']]
    .flatMap(([t,op])=>sites.map((s,i)=>[t,i+1,op]))
  return {kind,batch,field,probe,hq:true,sites,y:sites[0].y,z:502,layer:'Land',orders,cap:150,slots:slotCounts(sites)}
}

export const hqLife=`
local serials={}
local lastSerial=0
local function serial(u)
    if not serials[u] then
        lastSerial=lastSerial+1
        serials[u]=lastSerial
    end
    return serials[u]
end
`

// Install forwarding calls on the factories and their own products only.
// Read world transforms at the call, apart from the ordinary polling pass.
export const hqProbe=sites=>`
local socket={${sites.map(s=>s.source+'='+s.socket).join(',')}}
local tracked={}
local draws=0
local function before(u,name,report)
    local fn=u[name]
    if not fn then mark('hcall',entity(u),'missing',name,draws) return end
    u[name]=function(self,...)
        if GetGameTick()<149 then report(self,unpack(arg)) end
        return fn(self,unpack(arg))
    end
end
local function signal(u,name)
    before(u,name,function(self)
        mark('hcall',entity(self),name,'-',draws)
    end)
end
local function at(u,name,slot)
    if not tracked[u] or u:BeenDestroyed() then return end
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    local a,b,c,i,j,k='-','-','-','-','-','-'
    if (type(slot)=='string' or type(slot)=='number' and slot>=0) and u:IsValidBone(slot) then
        a,b,c=u:GetPositionXYZ(slot)
        local ok,f,g,h=pcall(function() return u:GetBoneDirection(slot) end)
        if ok and type(f)=='number' and type(g)=='number' and type(h)=='number' then i,j,k=f,g,h end
    end
    mark('hat',entity(u),name,type(slot),slot or '-',x,y,z,q[4],q[1],q[2],q[3],a,b,c,i,j,k,draws)
end
local function observeProduct(p,f)
    if tracked[p] then return end
    tracked[p]=f
    before(p,'AttachBoneTo',function(self,slot,parent,bone)
        mark('hlink',entity(self),'attach',slot,entity(parent),bone,draws)
        at(parent,'attach',bone)
        at(self,'anchor',slot)
        at(self,'attach',0)
    end)
    before(p,'DetachFrom',function(self,flag)
        mark('hlink',entity(self),'detach',flag,entity(f),'Attachpoint',draws)
        at(f,'detach','Attachpoint')
        at(self,'detach',0)
    end)
    signal(p,'OnStopBeingBuilt')
    before(p,'OnMotionHorzEventChange',function(self,new,old)
        mark('hcall',entity(self),'motion',new or '-',draws)
    end)
    local position=p.GetPosition
    p.GetPosition=function(self,...)
        local function tap(v,...)
            if GetGameTick()<149 then mark('hread',entity(self),'product',v[1],v[2],v[3],draws) end
            return v,unpack(arg)
        end
        return tap(position(self,unpack(arg)))
    end
end
local function observe(f)
    tracked[f]=f
    before(f,'OnStartBuild',function(self,p,order)
        mark('hcall',entity(self),'OnStartBuild',entity(p),draws)
        observeProduct(p,f)
    end)
    for _,name in ipairs({'OnPaused','OnUnpaused','OnStopBuild','StartBuildingEffects','StopBuildingEffects',
        'CreateBuildEffects','FinishBuildThread','RolloffBody'}) do signal(f,name) end
    for _,name in ipairs({'DetachAll','SetBlockCommandQueue','SetBusy'}) do
        local method=name
        before(f,method,function(self,v) mark('hcall',entity(self),method,tostring(v),draws) end)
    end
    local get=f.GetPosition
    f.GetPosition=function(self,slot,...)
        if slot==nil then return get(self) end
        local function tap(v,...)
            if GetGameTick()<149 then mark('hread',entity(self),slot,v[1],v[2],v[3],draws) end
            return v,unpack(arg)
        end
        return tap(get(self,slot,unpack(arg)))
    end
    local roll=f.CalculateRollOffPoint
    if roll then
        f.CalculateRollOffPoint=function(self,...)
            local function tap(spin,x,y,z,...)
                if GetGameTick()<149 then mark('hexit',entity(self),spin,x,y,z,draws) end
                return spin,x,y,z,unpack(arg)
            end
            return tap(roll(self,unpack(arg)))
        end
    end
end
local function shared()
    for _,f in ipairs(owners) do observe(f) end
    local random=_G.Random
    _G.Random=function(...)
        local result=random(unpack(arg))
        if GetGameTick()<149 then
            draws=draws+1
            mark('hrandom',draws,arg[1] or '-',arg[2] or '-',result)
        end
        return result
    end
    local move=_G.IssueToUnitMoveOffFactory
    _G.IssueToUnitMoveOffFactory=function(p,v,...)
        if GetGameTick()<149 and tracked[p] then
            mark('hread',entity(p),'moveoff',v[1],v[2],v[3],draws)
            at(p,'moveoff',0)
        end
        return move(p,v,unpack(arg))
    end
    local emitter=_G.CreateAttachedEmitter
    _G.CreateAttachedEmitter=function(u,slot,army,key,...)
        if GetGameTick()<149 and tracked[u] then at(u,'emitter',slot) end
        return emitter(u,slot,army,key,unpack(arg))
    end
    local beam=_G.AttachBeamEntityToEntity
    _G.AttachBeamEntityToEntity=function(u,slot,target,bone,army,...)
        if GetGameTick()<149 and tracked[u] then
            mark('hlink',entity(u),'beam',slot,entity(target),bone,draws)
            at(u,'beam',slot)
            at(target,'destination',bone)
        end
        return beam(u,slot,target,bone,army,unpack(arg))
    end
end
local function angle(a)
    if not a then return '-' end
    local ok,value=pcall(function() return a:GetCurrentAngle() end)
    if ok and type(value)=='number' then return value end
    return 'unavailable'
end
local function driver(id,a)
    if not a then mark('hclock',id,'absent',-1,-1,-1,-1) return end
    local ok,t,d,f,r=pcall(function()
        return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
    end)
    if ok then mark('hclock',id,'ready',t,d,f,r)
    else mark('hclock',id,'unavailable',-1,-1,-1,-1) end
end
local baseWatch=watch
watch=function(u,id,key)
    baseWatch(u,id,key)
    local commands={}
    for _,cmd in ipairs(u:GetCommandQueue()) do table.insert(commands,tostring(cmd.commandType)) end
    local slide=u.ConstructionSlider
    mark('hstate',id,angle(u.BuildBoneRotator),angle(u.Rotator1),angle(u.Rotator2),angle(u.Rotator3),
        not slide and 'absent' or slide:BeenDestroyed() and 'gone' or 'present',
        table.getn(commands),table.getn(commands)>0 and table.concat(commands,',') or '-')
    driver(id,u.BuildAnimManip)
    if socket[key] then
        local x,y,z=u:GetPositionXYZ('Attachpoint')
        mark('socket',id,socket[key],'Attachpoint',x,y,z)
        if GetGameTick()>10 then
            local v=u:GetRallyPoint()
            if v then mark('hgoal',id,v[1],v[2],v[3]) else mark('hgoal',id,'-','-','-') end
        end
    end
end
`
