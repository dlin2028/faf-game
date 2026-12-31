// Independent T617 rider exercise, following T610 and T612 marker conventions.
export const riderCap=320
export const approaches=[[48,72,12,0],[118,72,0,14],[188,72,10,-9]]
export function riderDamage(probe=false){
 if(typeof probe!=='boolean')throw new TypeError('probe')
 const lanes=approaches.map(r=>'{'+r.join(',')+'}').join(',')
 return `local field=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    field.InitializeArmies()
end
local function mark(kind,...)
    local items={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(items,tostring(v))
    end
    LOG(table.concat(items,'|'))
end
local function exercise(source)
    WaitTicks(5)
    local active=true
    local actors={}
    local function spawn(key,x,y,z,layer)
        local u=CreateUnit(key,1,x,y,z,0,0,0,1,layer)
        u:SetFireState('1')
        mark('spawn',u:GetEntityId(),key,x,y,z,u:GetHealth(),u:GetBoneCount(),u:GetCurrentLayer())
        return u
    end${probe?instruments:''}
    local function placed(x,z,dx,dz)
        local plane=spawn('ura0104',x,25,z-4,'Air')
        local first=spawn('ual0303',x-dx,16,z-dz,'Land')
        local second=spawn('ual0303',x+dx,16,z+dz,'Land')
        local id=plane:GetEntityId()${probe?'\n        hook(first,plane)\n        hook(second,plane)':''}
        plane:AddOnTransportAttachCallback(function(owner,seat,u)
            mark('attach',u:GetEntityId(),owner:GetEntityId(),seat)${probe?"\n            sample(u,'attach')":''}
        end)
        plane:AddOnTransportDetachCallback(function(owner,seat,u)
            mark('detach',u:GetEntityId(),owner:GetEntityId(),seat)${probe?"\n            released[u:GetEntityId()]=GetGameTick()\n            sample(u,'detach')":''}
        end)
        return {plane=plane,id=id,x=x,riders={first,second}}
    end
    for i,loc in ipairs({${lanes}}) do
        actors[i]=placed(loc[1],loc[2],loc[3],loc[4])
    end
    local function check(v,u)
        local parent=u:GetParent()
        local cargo=false
        for _,r in ipairs(v.plane:GetCargo()) do
            if r:GetEntityId()==u:GetEntityId() then cargo=true end
        end
        local x,y,z=u:GetPositionXYZ()
        mark('unit',u:GetEntityId(),v.id,parent and parent:GetEntityId() or -1,cargo,u:IsUnitState('Attached'),u:IsUnitState('Moving'),u:GetCurrentLayer(),x,y,z,u:GetHealth(),u:ShieldIsOn() or false,u:GetScriptBit('RULEUTC_ShieldToggle'))
    end
    local hits={432,864,900,864}
    local inspect={[8]=true,[22]=true,[29]=true,[135]=true,[160]=true,[245]=true,[251]=true,[260]=true,[275]=true,[281]=true,[317]=true}
    while GetGameTick()<319 do
        local t=GetGameTick()
        for _,v in ipairs(actors) do
            local a,b=v.riders[1],v.riders[2]
            if t==10 then
                mark('load',a:GetEntityId(),b:GetEntityId(),v.id)
                IssueTransportLoad({a,b},v.plane)
            elseif t==160 then
                mark('unload',v.id,table.getn(v.plane:GetCargo()),v.x+17,16,104)
                IssueTransportUnload({v.plane},{v.x+17,16,104})
            end
            for i,u in ipairs(v.riders) do
                local id=u:GetEntityId()
                if u:BeenDestroyed() or u.Dead then
                    mark('gone',id)
                else${probe?'\n                    poll(u,t)':''}
                    if (i==1 and t==8) or (i==2 and t==248) then
                        mark('toggle',id,false)
                        u:SetScriptBit('RULEUTC_ShieldToggle',false)
                    end
                    if t==260 then
                        local x=v.x+(i==1 and 4 or 37)
                        local z=i==1 and 93 or 91
                        mark('move',id,x,16,z)
                        IssueMove({u},{x,16,z})
                    end
                    local amount=hits[t-(i==1 and 23 or 275)]
                    if amount then
                        mark('hit',id,source:GetEntityId(),amount,u:GetHealth(),u:ShieldIsOn() or false)
                        Damage(source,u:GetPosition(),u,amount,'Normal')
                    end
                    if inspect[t] or amount then check(v,u) end
                end
            end
        end
        WaitTicks(1)
    end
    active=false
    mark('end')
end
function OnStart()
    local source=nil
    for i=1,2 do
        source=GetArmyBrain(i):GetListOfUnits(categories.COMMAND,false,true)[1]
        source:SetFireState('1')
    end
    ForkThread(exercise,source)
end
`
}
const instruments=`
    local sequence,groups,draws,open,emits=0,0,0,0,0
    local loaded,released,owners={},{},{}
    local effects,effectCount={},0
    local function clock(a)
        if not a then return '-','-','-','-' end
        local ok,t,d,f,r=pcall(function() return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate() end)
        if not ok then return 'absent','-','-','-' end
        return t,d,f,r
    end
    local function sample(u,stage)
        sequence=sequence+1
        local id=u:GetEntityId()
        local x,y,z=u:GetPositionXYZ()
        local q=u:GetOrientation()
        local vx,vy,vz=u:GetVelocity()
        local t,d,f,r=clock(u.Animator)
        local a,b,c,e=clock(u.TransAnimation)
        mark('pose',sequence,stage,id,x,y,z,q[4],q[1],q[2],q[3],vx,vy,vz)
        mark('clock',sequence,t,d,f,r,a,b,c,e)
        local route={0,2,3,4,5,7,8,9,10,11,12,13,14}
        if stage=='effect' then route={0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17} end
        for _,slot in ipairs(route) do
            local i,j,k=u:GetPositionXYZ(slot)
            local dx,dy,dz=u:GetBoneDirection(slot)
            mark('point',sequence,slot,i,j,k,dx,dy,dz)
        end
    end
    local function poll(u,t)
        local id=u:GetEntityId()
        local beam,drop=loaded[id],released[id]
        if t==5 or t==10 or t==15 or t==16 or (t>=22 and t<=29) or t==135 or t==160 or t==245 or t==260 or (t>=274 and t<=281) or t==300 or t==317 or
            (beam and t<=beam+33) or (drop and t<=drop+33) then sample(u,'tick') end
    end
    local function hook(u,plane)
        local id=u:GetEntityId()
        owners[id]=plane:GetEntityId()
        local motion=u.OnMotionHorzEventChange
        u.OnMotionHorzEventChange=function(self,new,old,...)
            if active then mark('motion',id,new,old) end
            return motion(self,new,old,unpack(arg))
        end
        local beam=u.OnStartTransportBeamUp
        u.OnStartTransportBeamUp=function(self,carrier,seat,...)
            if active then
                loaded[id]=GetGameTick()
                mark('beam',id,carrier:GetEntityId(),seat)
                sample(self,'beam')
            end
            return beam(self,carrier,seat,unpack(arg))
        end
        local health=u.OnHealthChanged
        u.OnHealthChanged=function(self,new,old,...)
            if active then mark('band',id,new,old,draws) end
            return health(self,new,old,unpack(arg))
        end
        local play=u.PlayDamageEffect
        u.PlayDamageEffect=function(self,...)
            if not active then return play(self,unpack(arg)) end
            groups=groups+1
            open=groups
            mark('group',open,id,draws,emits)
            local function close(...)
                mark('close',open,draws,emits)
                open=0
                return unpack(arg)
            end
            return close(play(self,unpack(arg)))
        end
    end
    local random=Random
    _G.Random=function(...)
        local v=random(unpack(arg))
        if active then
            draws=draws+1
            mark('draw',draws,open,arg[1] or '-',arg[2] or '-',v)
        end
        return v
    end
    local attach=CreateAttachedEmitter
    _G.CreateAttachedEmitter=function(u,slot,army,descriptor,...)
        if active and open>0 and owners[u:GetEntityId()] then
            if not effects[descriptor] then effectCount=effectCount+1; effects[descriptor]=effectCount end
            emits=emits+1
            mark('effect',emits,open,u:GetEntityId(),slot,effects[descriptor],draws,sequence+1)
            sample(u,'effect')
        end
        return attach(u,slot,army,descriptor,unpack(arg))
    end`
