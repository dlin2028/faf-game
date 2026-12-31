// T610 independently authored laboratory schedule. Inputs are V2 controls.tsv rows.
export function effectSchedule(controls,probe){
 const actors=[
   ['url0402',72,112,45000],
   ['url0401',72,72,17000],
   ['xsl0401',112,72,67000],
   ['ual0205',152,72,1000]
 ]
 const routes=actors.map(([id])=>{
   const p=controls.filter(r=>r.key===id).sort((a,b)=>a.slot-b.slot)
   if(!p.length||p.some((x,i)=>Number(x.slot)!==i||Number(x.parent)>=i))throw new Error('Missing parents for '+id)
   return id+'={'+p.map(r=>r.parent).join(',')+'}'
 }).join(',\n        ')
 const spawn=actors.map(([id,x,z,max])=>'        {key=\''+id+'\',x='+x+',z='+z+',hp='+max+'}').join(',\n')
 const watcher=`
    local parents={
        ${routes}
    }
    local names={Exhaust01=30,Exhaust02=31,Exhaust03=32,Exhaust06=34,Exhaust05=33}
    local draws,emitters,groups,nextFx=0,0,0,0
    local ids={}
    local open,range=0,0
    local function clock(u,name,handle)
        local ok,t,d,f,r=pcall(function()
            if handle then
                return handle:GetAnimationTime(),handle:GetAnimationDuration(),handle:GetAnimationFraction(),handle:GetRate()
            end
        end)
        mark('clock',emitters,name,ok,t or '-',d or '-',f or '-',r or '-')
    end
    local function point(u,index,choice)
        local x,y,z=u:GetPositionXYZ(choice)
        local a,b,c=u:GetBoneDirection(choice)
        mark('point',emitters,index,choice,x,y,z,a,b,c)
    end
    local function chain(u,p,s)
        if p[s+1]>=0 then chain(u,p,p[s+1]) end
        point(u,s,s)
    end
    local function watch(u,argSlot,descriptor,api)
        if not active or not u or not u.GetUnitId then return end
        local key=u:GetUnitId()
        if not parents[key] then return end
        local s=type(argSlot)=='number' and argSlot or names[argSlot]
        if not ids[descriptor] then nextFx=nextFx+1; ids[descriptor]=nextFx end
        emitters=emitters+1
        mark('effect',emitters,u:GetEntityId(),key,api,type(argSlot),argSlot,ids[descriptor],open,draws)
        if s and parents[key][s+1] then
            local x,y,z=u:GetPositionXYZ()
            local q=u:GetOrientation()
            mark('body',emitters,x,y,z,q[4],q[1],q[2],q[3])
            clock(u,'walk',u.Animator)
            clock(u,'activation',u.AnimationManipulator)
            chain(u,parents[key],s)
            if type(argSlot)=='string' then point(u,s,argSlot) end
        end
    end
    local attach=CreateAttachedEmitter
    _G.CreateAttachedEmitter=function(u,s,army,descriptor,...)
        watch(u,s,descriptor,'attach')
        return attach(u,s,army,descriptor,unpack(arg))
    end
    local at=CreateEmitterAtBone
    _G.CreateEmitterAtBone=function(u,s,army,descriptor,...)
        watch(u,s,descriptor,'at')
        return at(u,s,army,descriptor,unpack(arg))
    end
    local random=Random
    _G.Random=function(...)
        local v=random(unpack(arg))
        if active then
            draws=draws+1
            mark('draw',draws,open,range,arg[1] or '-',arg[2] or '-',v)
        end
        return v
    end
    local util=import('/lua/utilities.lua')
    local float=util.GetRandomFloat
    util.GetRandomFloat=function(a,b)
        range=range+1
        local v=float(a,b)
        if active then mark('range',draws,a,b,v) end
        range=range-1
        return v
    end
    local effects=import('/lua/effectutilities.lua')
    local cleanup=effects.CleanupEffectBag
    effects.CleanupEffectBag=function(u,k,...)
        if active and k=='AmbientExhaustEffectsBag' then mark('cleanup',u:GetEntityId(),draws,emitters) end
        return cleanup(u,k,unpack(arg))
    end
    local function hook(u)
        local prior=u.OnHealthChanged
        u.OnHealthChanged=function(self,new,old,...)
            if active then mark('band',self:GetEntityId(),new,old,draws) end
            return prior(self,new,old,unpack(arg))
        end
        local play=u.PlayDamageEffect
        u.PlayDamageEffect=function(self,...)
            if not active then return play(self,unpack(arg)) end
            groups=groups+1
            open=groups
            mark('group',groups,self:GetEntityId(),draws,emitters)
            local function finish(...)
                mark('close',open,draws,emitters)
                open=0
                return unpack(arg)
            end
            return finish(play(self,unpack(arg)))
        end
    end`
 return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local row={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(row,tostring(v))
    end
    LOG(table.concat(row,'|'))
end
local function run(source)
    WaitTicks(5)
    local active=true
    local actors={
${spawn}
    }${probe?watcher:''}
    for i,a in ipairs(actors) do
        local u=CreateUnit(a.key,1,a.x,16,a.z,0,0,0,1,'Land')
        u:SetFireState('1')
        a.u=u
        a.id=u:GetEntityId()
        mark('spawn',a.id,u:GetUnitId(),u:GetArmy(),u:GetHealth(),u:GetBoneCount(),u:GetCurrentLayer())${probe?'\n        hook(u)':''}
    end
    local percentages={12,24,25,24}
    while GetGameTick()<179 do
        local t=GetGameTick()
        if t==10 then
            IssueMove({actors[1].u},{168,16,112})
            mark('move',actors[1].id,168,16,112)
        end
        for i,a in ipairs(actors) do
            local u=a.u
            if t>=30 and t<=33 and not u:BeenDestroyed() and not u.Dead then
                local amount=a.hp*percentages[t-29]/100
                mark('hit',a.id,source:GetEntityId(),amount,u:GetHealth())
                Damage(source,u:GetPosition(),u,amount,'Normal')
            end
            if u:BeenDestroyed() then
                mark('gone',a.id)
            else
                local x,y,z=u:GetPositionXYZ()
                mark('unit',a.id,x,y,z,u:GetHealth(),u:GetCurrentLayer(),u:IsUnitState('Moving'),not not u.Dead)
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
    ForkThread(run,source)
end
`
}
