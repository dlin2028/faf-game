// T618 independent trial. T610's descending health-band pattern and T454 clocks.
export const damageCap=110
export const structures={
 uab1104:{hp:360,damage:[44,86,90,86],parents:[-1,0,0,0,0,0,0,0,1,1,1,1,1,1,1],fixed:0},
 uab2204:{hp:2450,damage:[294,588,613,588],parents:[-1,0,0,0,0,0,0,1,1,1,7,10,11,11,11,14,14,14,15],fixed:0},
 uab2305:{hp:4000,damage:[480,960,1000,960],parents:[-1,0,0,0,0,0,0,0,0,4,4,4,4],fixed:3},
 uab4302:{hp:3800,damage:[456,912,950,912],parents:[-1,0,0,0,0,0,0,0,0,0,1,1],fixed:5},
 xsb2305:{hp:4000,damage:[480,960,1000,960],parents:[-1,0,0,0,0,0,0,0,0,8,0],fixed:3}
}
export const structures618=[
 ...Array.from({length:20},(_,i)=>['uab1104','uab2204'].map((id,j)=>({
    id,x:36+9*i,z:64+26*j,at:[8+i%4,13+Math.floor(i/2),23+i,56+i]
 }))).flat(),
 ...['uab2305','uab4302','xsb2305'].map((id,i)=>({id,x:48+70*i,z:116,at:[9,15,30,63]}))
]
export function structureDamage(probe=false){
 if(typeof probe!=='boolean')throw new TypeError('probe')
 const schedule=structures618.map(({id,x,z,at})=>{
  const {damage}=structures[id]
  const hits=at.map((t,j)=>'['+t+']='+damage[j]).join(',')
  return "        {'"+id+"',"+x+","+z+",{"+hits+"}}"
 }).join(',\n')
 const parents=Object.entries(structures).map(([id,s])=>id+'={'+s.parents.join(',')+'}').join(',\n        ')
 return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local record={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(record,tostring(v))
    end
    LOG(table.concat(record,'|'))
end
local function exercise(source)
    WaitTicks(5)
    local active=true
    local actors={
${schedule}
    }${probe?observe(parents):''}
    local power=CreateUnit('uab1301',1,112,16,38,0,0,0,1,'Land')
    power:SetFireState('1')
    mark('power',power:GetEntityId(),power:GetUnitId(),112,16,38)
    for i,row in ipairs(actors) do
        local u=CreateUnit(row[1],1,row[2],16,row[3],0,0,0,1,'Land')
        u:SetFireState('1')
        row.actor=u
        row.id=u:GetEntityId()
        mark('spawn',i,row.id,u:GetUnitId(),row[2],16,row[3],u:GetHealth(),u:GetBoneCount(),u:GetCurrentLayer())${probe?'\n        hook(u)':''}
    end
    while GetGameTick()<109 do
        local tick=GetGameTick()
        for _,row in ipairs(actors) do
            local u=row.actor
            local amount=row[4][tick]
            if amount or tick==107 then
                if u:BeenDestroyed() or u.Dead then
                    mark('gone',row.id)
                else
                    if amount then
                        mark('hit',row.id,source:GetEntityId(),amount,u:GetHealth())
                        Damage(source,u:GetPosition(),u,amount,'Normal')
                    end
                    mark('unit',row.id,u:GetHealth(),u:GetCurrentLayer(),u:GetFractionComplete(),not not u.Dead)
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
function observe(parents){
return `
    local parents={
        ${parents}
    }
    local draws,groups,open,serial,effectCount=0,0,0,0,0
    local descriptors={}
    local function clock(a)
        if not a then return '-','-','-','-' end
        local ok,t,d,f,r=pcall(function() return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate() end)
        if not ok then return 'absent','-','-','-' end
        return t,d,f,r
    end
    local function visit(u,path,slot)
        local parent=path[slot+1]
        if not parent then
            mark('missing',serial,slot)
            return
        end
        if parent>=0 then visit(u,path,parent) end
        local x,y,z=u:GetPositionXYZ(slot)
        local a,b,c=u:GetBoneDirection(slot)
        mark('point',serial,slot,x,y,z,a,b,c)
    end
    local function observe(u,slot,descriptor)
        if not descriptors[descriptor] then
            effectCount=effectCount+1
            descriptors[descriptor]=effectCount
        end
        serial=serial+1
        local key=u:GetUnitId()
        mark('effect',serial,open,u:GetEntityId(),key,type(slot),slot,descriptors[descriptor],draws)
        local x,y,z=u:GetPositionXYZ()
        local q=u:GetOrientation()
        mark('body',serial,x,y,z,q[4],q[1],q[2],q[3])
        local source=u.AnimManip and 'open' or u.PermOpenAnimManipulator and 'permanent' or u.Animator and 'animator' or '-'
        local t,d,f,r=clock(u.AnimManip or u.PermOpenAnimManipulator or u.Animator)
        mark('clock',serial,source,t,d,f,r)
        local angle,h,p='-','-','-'
        if u.Rotator and u.Rotator.GetCurrentAngle then angle=u.Rotator:GetCurrentAngle() end
        if key=='uab2204' then
            local gun=u:GetWeapon(1)
            if gun and gun.AimControl and gun.AimControl.GetHeadingPitch then h,p=gun.AimControl:GetHeadingPitch() end
        end
        mark('control',serial,angle,h,p)
        if type(slot)=='number' and slot>=0 and parents[key] then visit(u,parents[key],slot) end
    end
    local random=Random
    _G.Random=function(...)
        local value=random(unpack(arg))
        if active then
            draws=draws+1
            mark('draw',draws,open,arg[1] or '-',arg[2] or '-',value)
        end
        return value
    end
    local emit=CreateAttachedEmitter
    _G.CreateAttachedEmitter=function(u,slot,army,descriptor,...)
        if active and open>0 then observe(u,slot,descriptor) end
        return emit(u,slot,army,descriptor,unpack(arg))
    end
    local function hook(u)
        local id=u:GetEntityId()
        local previous=u.OnHealthChanged
        u.OnHealthChanged=function(self,new,old,...)
            if active then mark('band',id,new,old,draws) end
            return previous(self,new,old,unpack(arg))
        end
        local damage=u.PlayDamageEffect
        u.PlayDamageEffect=function(self,...)
            if not active then return damage(self,unpack(arg)) end
            groups=groups+1
            open=groups
            mark('group',open,id,draws,serial)
            local function finish(...)
                mark('close',open,draws,serial)
                open=0
                return unpack(arg)
            end
            return finish(damage(self,unpack(arg)))
        end
    end`
}
