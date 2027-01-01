import assert from 'node:assert/strict'
import { slotCounts } from './industry-plan.mjs'

const paired=trial=>['steady','pause'].flatMap(role=>[false,true].map(probe=>{
  const batch='clearance-'+trial+'-'+role
  return {id:'industry-'+batch+(probe?'-p':'-a'),kind:'industry',field:trial===731?'yard':'syrtis',batch,probe}
}))

export const clearanceCases=paired(722)
export const arrivalCases=paired(726)
export const yardCases=paired(731)

const shipSlots=[0,1,2,3,4,8,9,10,11,12]
const yardSlots=[0,6,12,14]
const legSlots=[0,1,3,4,8,9,10,11,15,16]
const hallSlots=[0,1,6,15,16,18]

export function clearanceSlots(yard){
  return yard ? {factory:yardSlots,product:shipSlots,socket:12} :
    {factory:hallSlots,product:legSlots,socket:15}
}

function shipPlan({kind,batch,field,probe},role){
  const sites=[{source:'xsb0103',target:'xss0103',x:214,role,mechanic:'factory'}]
  const orders=[[12,1,'factory']]
  if(role==='pause')orders.push([210,1,'pause'],[225,1,'resume'])
  return {kind,batch,field,probe,sites,y:25,z:167,layer:'Water',orders,
    clearance:{rally:[214,25,177],yard:true},cap:950,slots:slotCounts(sites)}
}

export function clearancePlan(options){
  const {id,kind,field,batch,probe}=options
  const arrival=arrivalCases.some(t=>t.id===id)
  const yard=yardCases.some(t=>t.id===id)
  assert.deepEqual(options,(yard?yardCases:arrival?arrivalCases:clearanceCases).find(t=>t.id===id))
  const role=batch.endsWith('-pause')?'pause':'steady'
  if(yard)return shipPlan(options,role)
  const sites=[{source:'xsb0201',target:'xsl0202',x:322,role,mechanic:'factory'}]
  const orders=[[10,1,'rally'],[12,1,'factory']]
  if(role==='pause')orders.push([210,1,'pause'],[225,1,'resume'])
  return {kind,batch,field,probe,sites,y:36.9140625,z:186,layer:'Land',orders,
    clearance:{rally:[338,36.890625,186],...(arrival?{arrival}: {})},cap:arrival?750:550,slots:slotCounts(sites)}
}

export const clearanceFields={
  goal:'entity x y z',
  sample:'entity reason x y z qw qx qy qz',lift:'entity reason status fraction parent',
  angle:'entity reason build left right',absent:'entity method',notify:'entity method',
  join:'entity slot owner selector',release:'entity keep',motion:'entity next previous',
  collision:'entity selector x y z',read:'entity source x y z',start:'entity child order',
  vacate:'entity selector',busy:'entity value',block:'entity value',exit:'entity spin x y z',
  moveoff:'entity x y z',emitter:'entity slot army',effect:'entity slot target targetSlot army',
  tread:'entity x y z angle sx sz level life army',draw:'entity first second value'
}

const yardWatch=`
    local xyz=f.GetPositionXYZ
    f.GetPositionXYZ=function(self,...)
        local function tap(x,y,z,...)
            if running then mark('read',self:GetEntityId(),'exit',x,y,z) end
            return x,y,z,unpack(arg)
        end
        if arg[1]=='Attachpoint' then return tap(xyz(self,unpack(arg))) end
        return xyz(self,unpack(arg))
    end`

export const clearanceProbe=({arrival,yard})=>{
  const {factory,product,socket}=clearanceSlots(yard)
  return `
local running=true
local source
local sourcePosition
local child
local clearing=false
local function angle(a)
    if not a then return '-' end
    local ok,v=pcall(function() return a:GetCurrentAngle() end)
    if ok and type(v)=='number' then return v end
    return 'unavailable'
end
local function slider(u)
    local s=u.ConstructionSlider
    if not s then return 'absent' end
    if s:BeenDestroyed() then return 'gone' end
    return 'present'
end
local function sample(u,stage)
    local id=u:GetEntityId()
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('sample',id,stage,x,y,z,q[4],q[1],q[2],q[3])
    local lifting=u~=source
    if lifting then
        mark('lift',id,stage,slider(u),u:GetFractionComplete(),entity(u:GetParent()))
    else
        mark('angle',id,stage,angle(u.BuildBoneRotator),angle(u.Rotator1),angle(u.Rotator2))
    end
    for _,slot in ipairs(lifting and {${product}} or {${factory}}) do
        local px,py,pz=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',id,slot,px,py,pz,i,j,k)
    end
end
local function watch(u,id,key)
    mark('work',id,u:GetBuildRate(),u:GetWorkProgress(),u:IsUnitState('Building'),u:IsUnitState('Upgrading'))
    local a=u.Animator
    if a then
        local ok,t,d,f,r=pcall(function()
            return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
        end)
        if ok then mark('clock',id,'ready',t,d,f,r)
        else mark('clock',id,'unavailable',-1,-1,-1,-1) end
    else
        mark('clock',id,'absent',-1,-1,-1,-1)
    end
    sample(u,'poll')
    if u==source then
        local p=sourcePosition(u,'Attachpoint')
        mark('socket',id,${socket},'Attachpoint',p[1],p[2],p[3])${arrival||yard?`
        if GetGameTick()>10 then
            local r=u:GetRallyPoint()
            mark('goal',id,r[1],r[2],r[3])
        end`:''}
    end
end
local function before(u,name,report)
    local call=u[name]
    if not call then
        mark('absent',u:GetEntityId(),name)
        return
    end
    u[name]=function(self,...)
        if running then report(self,unpack(arg)) end
        return call(self,unpack(arg))
    end
end
local function signal(u,name)
    before(u,name,function(self)
        mark('notify',self:GetEntityId(),name)
        sample(self,name)
    end)
end
local function observeProduct(u)
    if child then return end
    child=u
    before(u,'AttachBoneTo',function(self,slot,f,other)
        mark('join',self:GetEntityId(),slot,f:GetEntityId(),other)
        sample(f,'attach')
        sample(self,'attach')
    end)
    before(u,'DetachFrom',function(self,flag)
        mark('release',self:GetEntityId(),flag)
        sample(source,'detach')
        sample(self,'detach')
    end)
    signal(u,'OnStopBeingBuilt')
    before(u,'OnMotionHorzEventChange',function(self,new,old)
        mark('motion',self:GetEntityId(),new,old)
        sample(self,'motion')
    end)
    local collision=u.OnAnimCollision
    local contact=false
    local random=_G.Random
    if random then
        _G.Random=function(...)
            local value=random(unpack(arg))
            if running and contact then mark('draw',u:GetEntityId(),arg[1] or '-',arg[2] or '-',value) end
            return value
        end
    end
    local tread=_G.CreateSplatOnBone
    _G.CreateSplatOnBone=function(self,offset,angle,key,sx,sz,level,life,army,...)
        if running and contact and self==u then
            mark('tread',u:GetEntityId(),offset[1],offset[2],offset[3],angle,sx,sz,level,life,army)
        end
        return tread(self,offset,angle,key,sx,sz,level,life,army,unpack(arg))
    end
    if collision then
        u.OnAnimCollision=function(self,bone,x,y,z,...)
            if running then
                mark('collision',self:GetEntityId(),bone,x or '-',y or '-',z or '-')
                sample(self,'contact')
                contact=true
            end
            local function finish(...)
                contact=false
                return unpack(arg)
            end
            return finish(collision(self,bone,x,y,z,unpack(arg)))
        end
    end
    local position=u.GetPosition
    u.GetPosition=function(self,...)
        local function tap(p,...)
            if running and (contact or clearing) then
                mark('read',self:GetEntityId(),contact and 'contact' or 'clear',p[1],p[2],p[3])
            end
            return p,unpack(arg)
        end
        return tap(position(self,unpack(arg)))
    end
end
local function observe(f)
    source=f
    sourcePosition=f.GetPosition
    before(f,'OnStartBuild',function(self,p,order)
        mark('start',self:GetEntityId(),p:GetEntityId(),order)
        observeProduct(p)
    end)
    for _,name in ipairs({'OnPaused','OnUnpaused','OnStopBuild','StartBuildingEffects','StopBuildingEffects','CreateBuildEffects','FinishBuildThread'}) do
        signal(f,name)
    end
    before(f,'DetachAll',function(self,slot)
        mark('vacate',self:GetEntityId(),slot)
    end)
    before(f,'SetBlockCommandQueue',function(self,flag)
        mark('block',self:GetEntityId(),flag)
        if not flag then clearing=false end
    end)
    before(f,'SetBusy',function(self,flag)
        mark('busy',self:GetEntityId(),flag)
    end)
    before(f,'RolloffBody',function(self)
        clearing=true
        mark('notify',self:GetEntityId(),'RolloffBody')
        sample(self,'RolloffBody')
    end)
    local position=f.GetPosition
    f.GetPosition=function(self,slot,...)
        local function tap(p,...)
            if running and slot=='Attachpoint' then
                mark('read',self:GetEntityId(),'release',p[1],p[2],p[3])
            end
            return p,unpack(arg)
        end
        if slot==nil then return position(self) end
        return tap(position(self,slot,unpack(arg)))
    end
    local roll=f.CalculateRollOffPoint${yard?yardWatch:''}
    if roll then
        f.CalculateRollOffPoint=function(self,...)
            local function tap(spin,x,y,z,...)
                if running then mark('exit',self:GetEntityId(),spin,x,y,z) end
                return spin,x,y,z,unpack(arg)
            end
            return tap(roll(self,unpack(arg)))
        end
    end
    local move=_G.IssueToUnitMoveOffFactory
    _G.IssueToUnitMoveOffFactory=function(p,xyz,...)
        if running and p==child then
            mark('moveoff',p:GetEntityId(),xyz[1],xyz[2],xyz[3])
            sample(p,'moveoff')
        end
        return move(p,xyz,unpack(arg))
    end
    local emitter=_G.CreateAttachedEmitter
    _G.CreateAttachedEmitter=function(u,slot,army,key,...)
        if running and (u==child or u==source) then mark('emitter',u:GetEntityId(),slot,army) end
        return emitter(u,slot,army,key,unpack(arg))
    end
    local beam=_G.AttachBeamEntityToEntity
    _G.AttachBeamEntityToEntity=function(u,slot,target,bone,army,...)
        if running and u==source and target==child then
            mark('effect',u:GetEntityId(),slot,target:GetEntityId(),bone,army)
        end
        return beam(u,slot,target,bone,army,unpack(arg))
    end
end
`
}
