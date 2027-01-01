// T612. Keep probe-only hooks separate from the two command schedules.
export const footCap=360
export const approachCap=180
export const approachLanes=[[48,62,0,5],[121,62,7,0],[197,62,6,-7],[48,164,-10,8],[121,164,4,14],[197,164,13,-15]]

const top=`local scenario=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    scenario.InitializeArmies()
end
local function mark(kind,...)
    local fields={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(fields,tostring(v))
    end
    LOG(table.concat(fields,'|'))
end
local function exercise()
    WaitTicks(5)
`
const tail=`function OnStart()
    for side=1,2 do
        local acu=GetArmyBrain(side):GetListOfUnits(categories.COMMAND,false,true)[1]
        acu:SetFireState('1')
    end
    ForkThread(exercise)
end
`

export function footRide(probe){
  const instruments=probe?observer(false):''
  return top+`    local plane=CreateUnit('ura0104',1,112,25,80,0,0,0,1,'Air')
    local rider=CreateUnit('url0001',1,112,16,84,0,0,0,1,'Land')
    plane:SetFireState('1')
    rider:SetFireState('1')
    mark('spawn',plane:GetEntityId(),plane:GetUnitId(),112,25,80)
    mark('spawn',rider:GetEntityId(),rider:GetUnitId(),112,16,84)
    local active=true${instruments}
    plane:AddOnTransportAttachCallback(function(owner,seat,unit)
        mark('attach',unit:GetEntityId(),seat)${probe?"\n        sample('attach')":''}
    end)
    plane:AddOnTransportDetachCallback(function(owner,seat,unit)
        mark('detach',unit:GetEntityId(),seat)${probe?"\n        sample('detach')":''}
    end)
    while GetGameTick()<359 do
        local tick=GetGameTick()${probe?"\n        if tick<=140 or tick==150 or tick==160 or tick==170 or tick==180 or tick==190 or tick==200 or tick==210 or tick==220 or tick>=224 then sample('tick') end":''}
        if tick==10 then
            mark('load',rider:GetEntityId(),plane:GetEntityId())
            IssueTransportLoad({rider},plane)
        elseif tick==200 then
            mark('unload',table.getn(plane:GetCargo()),160,16,96)
            IssueTransportUnload({plane},{160,16,96})
        elseif tick==277 then
            mark('move',rider:GetEntityId(),176,16,106)
            IssueMove({rider},{176,16,106})
        elseif tick==357 then
            mark('cargo',table.getn(plane:GetCargo()))
        end
        WaitTicks(1)
    end
    active=false
    mark('end')
end
`+tail
}

export function approachRide(probe){
  const watch=probe?observer(true):''
  const lanes=approachLanes.map(v=>'{'+v.join(',')+'}').join(',')
  return top+`    local active=true${watch}
    local actors={}
    local function place(key,x,y,z,layer)
        local u=CreateUnit(key,1,x,y,z,0,0,0,1,layer)
        u:SetFireState('1')
        mark('spawn',u:GetEntityId(),key,x,y,z)
        return u
    end
    for i,loc in ipairs({${lanes}}) do
        local x,z,dx,dz=loc[1],loc[2],loc[3],loc[4]
        local plane=place('ura0104',x,25,z-4,'Air')
        local a=place('url0001',x-dx,16,z-dz,'Land')
        local b=place('url0001',x+dx,16,z+dz,'Land')
        actors[i]={plane,a,b}${probe?'\n        observe(a,plane)\n        observe(b,plane)':''}
        plane:AddOnTransportAttachCallback(function(owner,seat,unit)
            mark('attach',unit:GetEntityId(),owner:GetEntityId(),seat)${probe?"\n            readers[unit:GetEntityId()]('attach')":''}
        end)
    end
    while GetGameTick()<179 do
        local tick=GetGameTick()
        for _,v in ipairs(actors) do
            local plane,a,b=v[1],v[2],v[3]${probe?`
            readers[a:GetEntityId()]('tick')
            readers[b:GetEntityId()]('tick')`:''}
            if tick==10 then
                mark('load',a:GetEntityId(),b:GetEntityId(),plane:GetEntityId())
                IssueTransportLoad({a,b},plane)
            elseif tick==177 then
                mark('cargo',plane:GetEntityId(),table.getn(plane:GetCargo()))
            end
        end
        WaitTicks(1)
    end
    active=false
    mark('end')
end
`+tail
}

export const turnCap=380

export function releaseTurn(probe,delay){
  const instruments=probe?observer(false,true):''
  return top+`    local brain=GetArmyBrain(1)
    brain:GiveStorage('MASS',30000)
    brain:GiveStorage('ENERGY',3000000)
    brain:GiveResource('MASS',30000)
    brain:GiveResource('ENERGY',3000000)
    local plane=CreateUnit('ura0104',1,274,45.890625,170,0,0,0,1,'Air')
    local rider=CreateUnit('xsl0301',1,274,36.90625,174,0,0,0,1,'Land')
    plane:SetFireState('1')
    rider:SetFireState('1')
    local id=rider:GetEntityId()
    mark('spawn',plane:GetEntityId(),plane:GetUnitId(),274,45.890625,170)
    mark('spawn',id,rider:GetUnitId(),274,36.90625,174)
    local detached
    local active=true${instruments}
    plane:AddOnTransportAttachCallback(function(owner,seat,unit)
        mark('attach',unit:GetEntityId(),seat)${probe?"\n        sample('attach')":''}
    end)
    plane:AddOnTransportDetachCallback(function(owner,seat,unit)
        if unit==rider and not detached then detached=GetGameTick() end
        mark('detach',unit:GetEntityId(),seat)${probe?"\n        sample('detach')":''}
    end)
    local function move(kind,x,z)
        local y=GetTerrainHeight(x,z)
        mark(kind,id,x,y,z)
        IssueMove({rider},{x,y,z})
    end
    while GetGameTick()<379 do
        local tick=GetGameTick()${probe?"\n        sample('tick')":''}
        if tick==10 then
            mark('load',id,plane:GetEntityId())
            IssueTransportLoad({rider},plane)
        elseif tick==200 then
            mark('unload',table.getn(plane:GetCargo()),322,36.9140625,186)
            IssueTransportUnload({plane},{322,36.9140625,186})
        elseif detached and tick==detached+1 then
            move('move',334,198)
        elseif detached and tick==detached+${delay} then
            IssueClearCommands({rider})
            move('redirect',310,198)
        elseif detached and tick==detached+80 then
            mark('halt',id)
            IssueClearCommands({rider})
            IssueStop({rider})
        end
        if tick==377 then
            mark('cargo',table.getn(plane:GetCargo()))
            local x,y,z=rider:GetPositionXYZ()
            mark('settle',id,x,y,z,rider:IsUnitState('Moving'))
        end
        WaitTicks(1)
    end
    active=false
    mark('end')
end
`+tail
}

const contactRandom=`    local random=_G.Random
    if random then
        _G.Random=function(...)
            local value=random(unpack(arg))
            if active and watch then mark('draw',n,arg[1] or '-',arg[2] or '-',value) end
            return value
        end
    end
`

function observer(approach,turn=false){
  const entity=approach?'rider:GetEntityId(),':''
  const splat=`    local splat=_G.CreateSplatOnBone
    _G.CreateSplatOnBone=function(self,offset,angle,key,sx,sz,level,life,army,...)
        if watch and self==${approach?'watch':'rider'} then mark('tread',n,offset[1],offset[2],offset[3],angle,sx,sz,level,life,army) end
        return splat(self,offset,angle,key,sx,sz,level,life,army,unpack(arg))
    end
`
  const localObs=`    local function clock(a)
        if not a then return '-','-','-','-' end
        local ok,t,d,f,r=pcall(function() return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate() end)
        if not ok then return 'absent','-','-','-' end
        return t,d,f,r
    end
    local function sample(stage)
        n=n+1
        local x,y,z=rider:GetPositionXYZ()
        local q=rider:GetOrientation()
        local t,d,f,r=clock(rider.Animator)
        local a,b,c,e=clock(rider.TransAnimation)
        mark('pose',n,stage,rider:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],rider:GetCurrentLayer(),rider:IsUnitState('Moving'),table.getn(plane:GetCargo()))
        mark('clock',n,t,d,f,r,a,b,c,e)
        for _,slot in ipairs({${turn?'0,1,3,4,8,9,10,11':'0,1,3,4,12,13,16,20,23'}}) do
            local px,py,pz=rider:GetPositionXYZ(slot)
            local dx,dy,dz=rider:GetBoneDirection(slot)
            mark('point',n,slot,px,py,pz,dx,dy,dz)${turn?`
            if slot==10 or slot==11 then mark('floor',n,slot,GetTerrainHeight(px,pz)) end`:''}
        end
    end
${approach?'':'    local watch=false\n'}${turn?contactRandom:''}    local collide=rider.OnAnimCollision
    rider.OnAnimCollision=function(self,bone,x,y,z,...)
        if active then
            sample('contact')
            mark('collision',n,bone,x or '-',y or '-',z or '-')
            watch=${approach?'rider':'true'}
        end
        local function done(...)
            watch=false
            return unpack(arg)
        end
        return done(collide(self,bone,x,y,z,unpack(arg)))
    end
    local read=rider.GetPosition
    rider.GetPosition=function(self,slot,...)
        local function seen(pos,...)
            if watch${approach?'==rider':''} then mark('read',n,slot or '-',pos[1],pos[2],pos[3]) end
            return pos,unpack(arg)
        end
        if slot==nil then return read(self) end
        return seen(read(self,slot,unpack(arg)))
    end
${approach?'':splat}    local horz=rider.OnMotionHorzEventChange
    rider.OnMotionHorzEventChange=function(self,new,old,...)
        if active then mark('motion',${entity}new,old) end
        return horz(self,new,old,unpack(arg))
    end
    local beam=rider.OnStartTransportBeamUp
    rider.OnStartTransportBeamUp=function(self,owner,bone,...)
        if active then ${approach?'startTick=GetGameTick() ':''}mark('beam',${entity}owner:GetEntityId(),bone) end
        return beam(self,owner,bone,unpack(arg))
    end`
  if(!approach)return `
    local n=0
${localObs}`
  return `
    local n=0
    local watch=false
    local readers={}
${splat}    local function observe(rider,plane)
        local startTick=nil
${localObs}
        readers[rider:GetEntityId()]=function(stage)
            if stage~='tick' or (startTick and GetGameTick()<=startTick+33) then sample(stage) end
        end
    end`
}
