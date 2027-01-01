// T622 independent stationary damage trial using the T618 request observer.
export const damageCap=62
export const structures={
 uab2301:{hp:2000,damage:[240,480,500,480],count:23,parents:[-1,0,0,0,0,0,0,3,3,7,9,10,10,10,12]},
 uab2303:{hp:2200,damage:[264,528,550,528],count:20,parents:[-1,0,0,0,1,4,5,6,6,8,8,6]},
 uab2304:{hp:5000,damage:[600,1200,1250,1200],count:23,parents:[-1,0,0,1,1,1,1,1,1,8,9,9,9,9,9]},
 urb2108:{hp:900,damage:[108,216,225,216],count:23,parents:[-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0]},
 xsb2302:{hp:13500,damage:[1620,3240,3375,3240],count:14,parents:[-1,0,1,1,1,2,2,2,2,2]},
 xsb2303:{hp:2850,damage:[342,684,713,684],count:11,parents:[-1,0,1,2,2,2,2]},
 xsb2304:{hp:5000,damage:[600,1200,1250,1200],count:10,parents:[-1,0,1,1,2,2,2]},
 xrb3301:{hp:500,damage:[60,120,125,120],count:11,parents:[-1,0,0,0,0,0]},
 ueb2305:{hp:4000,damage:[480,960,1000,960],count:10,parents:[-1,0,0,0,0,0]}
}
export const structures622=Object.entries(structures).flatMap(([id,s],j)=>
 Array.from({length:s.count},(_,i)=>({
  id,x:18+10*i,z:45+10*j,at:[7+i%2,9+i%8,18+i%13,43+i%14]
 })))
export function structureDamage(probe=false){
 if(typeof probe!=='boolean')throw new TypeError('probe')
 return runStructureHits(structures,structures622,probe?observeDamage:null)
}

export function runStructureHits(models,sites,observer,intro='',spawn=''){
 const schedule=sites.map(({id,x,z,at})=>{
  const {damage}=models[id]
  const hits=at.map((t,j)=>'['+t+']='+damage[j]).join(',')
  return "        {'"+id+"',"+x+","+z+",{"+hits+"}}"
 }).join(',\n')
 const parents=Object.entries(models).map(([id,s])=>id+'={'+s.parents.join(',')+'}').join(',\n        ')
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
    }${observer?observer(parents):''}${intro}
    for i,row in ipairs(actors) do
        local u=CreateUnit(row[1],1,row[2],16,row[3],0,0,0,1,'Land')
        u:SetFireState('1')
        row.actor=u
        row.id=u:GetEntityId()
        mark('spawn',i,row.id,u:GetUnitId(),row[2],16,row[3],u:GetHealth(),u:GetBoneCount(),u:GetCurrentLayer())${observer?'\n        hook(u)':''}${spawn}
    end
    while GetGameTick()<61 do
        local tick=GetGameTick()
        for _,row in ipairs(actors) do
            local u=row.actor
            local amount=row[4][tick]
            if amount or tick==60 then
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
export function observeDamage(parents){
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
        local gun=u:GetWeaponCount()>0 and u:GetWeapon(1)
        local unpacker=gun and gun.UnpackAnimator
        local source=u.PermOpenAnimManipulator and 'permanent' or u.AnimManip and 'open' or unpacker and 'unpack' or u.Animator and 'animator' or '-'
        local a=u.PermOpenAnimManipulator or u.AnimManip or unpacker or u.Animator
        mark('clock',serial,source,clock(a))
        for i=1,u:GetWeaponCount() do
            local w=u:GetWeapon(i)
            local aim=w.AimControl or w.AimControlRight
            if aim and aim.GetHeadingPitch then
                local h,p=aim:GetHeadingPitch()
                mark('aim',serial,i,tostring(w.WeaponAimIsEnabled),h,p)
            end
        end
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
        local bp=u:GetBlueprint()
        local fixed=bp.Display.DamageEffects
        mark('rules',id,bp.SizeDamageEffects,fixed and table.getn(fixed) or 0)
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
