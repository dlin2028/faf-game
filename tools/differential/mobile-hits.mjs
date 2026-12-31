// T620 mobile damage, adapted from the T618 observed emitter harness.
export const damageCap=121
export const landActors={
 ual0205:{hp:1000,damage:[120,240,250,240],parents:[-1,0,0,1,1,1,2,2,2,5,8,0,9,9,10,10,10]},
 xel0209:{hp:1040,damage:[125,250,260,250],parents:[-1,0,0,0,0,0,0,2,6,0,0,3,4,7,8]},
 xsl0401:{hp:67000,damage:[8040,16080,16750,16080],parents:[-1,0,1,1,1,1,1,1,1,3,4,5,6,9,10,11,11,12,12,13,14,16,17,17,18,15,17,19,20,21,24]},
 url0401:{hp:17000,damage:[2040,4080,4250,4080],parents:[-1,0,0,1,2,2,5,5,5,5,5,5,6,7,8,9,10,11,12,13,14,15,16,17,0,0,0,0,4,18,19,20,21,22,23]}
}
export const land620=[
 ...Array.from({length:24},(_,i)=>['ual0205','xel0209'].map((id,j)=>({
    id,x:62+6*i,z:10+9*j,at:[12+i%4,21+i%7,33+i%9,56+i%13]
 }))).flat(),
 ...Array.from({length:18},(_,i)=>({id:'xsl0401',x:70+7*i,z:44,at:[9+i%4,19+i%6,27+i%6,34+i%6]})),
 ...Array.from({length:20},(_,i)=>({id:'url0401',x:12+13*(i%4),z:46+18*Math.floor(i/4),at:[13+i%4,20+i,62+i%11,97+i]}))
]
export function landDamage(probe=false){
 if(typeof probe!=='boolean')throw new TypeError('probe')
 const schedule=land620.map(({id,x,z,at})=>{
  const {damage}=landActors[id]
  const hits=at.map((t,j)=>'['+t+']='+damage[j]).join(',')
  return "        {'"+id+"',"+x+","+z+",{"+hits+"}}"
 }).join(',\n')
 const parents=Object.entries(landActors).map(([id,s])=>id+'={'+s.parents.join(',')+'}').join(',\n        ')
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
    local function support(key,army,x,z)
        local u=CreateUnit(key,army,x,16,z,0,0,0,1,'Land')
        u:SetFireState('1')
        mark('support',u:GetEntityId(),key,army,x,16,z,u:GetHealth())
        return u
    end
    local target=support('ueb1301',2,224,122)
    support('uel0105',1,216,122)
    for i=0,8 do support('xsl0401',2,74+14*i,84) end
    for i,row in ipairs(actors) do
        local u=CreateUnit(row[1],1,row[2],16,row[3],0,0,0,1,'Land')
        u:SetFireState('1')
        row.actor=u
        row.id=u:GetEntityId()
        mark('spawn',i,row.id,u:GetUnitId(),row[2],16,row[3],u:GetHealth(),u:GetBoneCount(),u:GetCurrentLayer())${probe?'\n        hook(u)':''}
    end
    while GetGameTick()<120 do
        local tick=GetGameTick()
        for _,row in ipairs(actors) do
            local u=row.actor
            local amount=row[4][tick]
            if tick==8 and row[1]=='url0401' then
                u:SetFireState('2')
                IssueAttack({u},target)
                mark('attack',row.id,target:GetEntityId())
            end
            if row[1]=='xsl0401' then
                if tick==8 then
                    IssueMove({u},{row[2],16,74})
                    mark('move',row.id,row[2],16,74)
                end
                if tick==10 or tick==58 then
                    local fire=tick==10 and '2' or '1'
                    u:SetFireState(fire)
                    mark('fire',row.id,fire)
                end
            end
            if amount or tick==119 then
                if u:BeenDestroyed() or u.Dead then
                    mark('gone',row.id)
                else
                    if amount then
                        mark('hit',row.id,source:GetEntityId(),amount,u:GetHealth())
                        Damage(source,u:GetPosition(),u,amount,'Normal')
                    end
                    local x,y,z=u:GetPositionXYZ()
                    mark('unit',row.id,u:GetHealth(),u:GetCurrentLayer(),u:GetFractionComplete(),not not u.Dead,x,y,z)
                end
            end
        end
        if tick==119 then mark('target',target:BeenDestroyed() and '-' or target:GetHealth()) end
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
    local function angle(a)
        if a and a.GetCurrentAngle then return a:GetCurrentAngle() end
        return '-'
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
        local gun=u:GetWeapon(1)
        local source=key=='url0401' and 'opening' or key=='xsl0401' and 'walk' or '-'
        local animation=key=='url0401' and gun.UnpackAnimator or u.Animator
        mark('clock',serial,source,clock(animation))
        if key=='url0401' then
            local pitch=gun.PitchRotators or {}
            mark('barrels',serial,gun.currentbarrel or '-',angle(gun.Rotator),gun.pitchdif or '-',angle(pitch[1]),angle(pitch[2]),angle(pitch[3]),angle(pitch[4]),angle(pitch[5]),angle(pitch[6]))
        elseif key=='xsl0401' then
            local arm=u:GetWeapon(3)
            mark('claws',serial,angle(arm.ClawTopRotator),angle(arm.ClawBottomRotator))
        elseif key=='xel0209' then
            mark('antenna',serial,angle(u.Rotator))
        end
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
