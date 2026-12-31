// T611 independently authored observer over the T610 measurement pattern.
export function activeEffects(controls,probe,baseSchedule){
 const lab=baseSchedule(controls,probe)
 const top=lab.slice(0,lab.indexOf('    local actors={'))
 const obs=probe?lab.slice(lab.indexOf('    local parents={'),lab.indexOf('    for i,a in ipairs(actors) do'))
    .replace(/^        (xsl0401|ual0205)=.*\n/gm,'')
    .replace('local names={','local names={URL0401=0,URL0402=0,')
    .replace('    local function watch(u',trace+'    local function watch(u')
    .replace('            chain(u,parents[key],s)','            motion(u,emitters)\n            chain(u,parents[key],s)')
    .replace("ok,t or '-'","ok,ok and t or '-'"):''
 if(!top.includes('local active=true')||probe&&!obs.includes('motion(u,emitters)'))throw new Error('Unexpected T610 script')
 return top+obs+`
    local function place(key,army,x,z)
        local u=CreateUnit(key,army,x,16,z,0,0,0,1,'Land')
        u:SetFireState('1')
        mark('spawn',u:GetEntityId(),u:GetUnitId(),u:GetArmy(),u:GetHealth(),u:GetBoneCount(),u:GetCurrentLayer())
        return u
    end
    local gun=place('url0401',1,42,44)
    local target=place('ueb1301',2,212,82)
    local scout=place('uel0105',1,200,82)
    local engineer=place('url0309',1,112,65)
    engineer:SetBuildRate(10000)
    mark('rate',engineer:GetEntityId(),engineer:GetBuildRate())
    local b=GetArmyBrain(1)
    local plant,full=nil,nil${probe?'\n    hook(gun)':''}
    local function sample(u,amount)
        if not u then return end
        if u:BeenDestroyed() then mark('gone') return end
        local id=u:GetEntityId()
        if amount and not u.Dead then
            mark('hit',id,source:GetEntityId(),amount,u:GetHealth())
            Damage(source,u:GetPosition(),u,amount,'Normal')
        end
        local x,y,z=u:GetPositionXYZ()
        mark('unit',id,x,y,z,u:GetHealth(),u:GetCurrentLayer(),u:GetFractionComplete(),u:IsUnitState('UnSelectable'),not not u.Dead)${probe?'\n        poll(u)':''}
    end
    local artillery={[18]=2040,[20]=4080,[76]=4250,[102]=4080}
    local spider={[1]=5400,[9]=10800,[27]=11250,[45]=10800}
    while GetGameTick()<179 do
        local t=GetGameTick()
        if t==8 then
            gun:SetFireState('2')
            IssueAttack({gun},target)
            mark('attack',gun:GetEntityId(),target:GetEntityId())
        end
        if t==10 then
            IssueBuildMobile({engineer},{112,16,80},'url0402',{})
            mark('build',engineer:GetEntityId(),'url0402',112,16,80)
        end
        if t>=10 then
            b:GiveResource('Mass',100000)
            b:GiveResource('Energy',1000000)
            if not plant then
                for _,u in b:GetListOfUnits(categories.EXPERIMENTAL,false,true) do
                    if u:GetUnitId()=='url0402' then
                        plant=u
                        plant:SetFireState('1')
                        mark('found',u:GetEntityId(),u:GetUnitId(),u:GetArmy(),u:GetHealth(),u:GetBoneCount(),u:GetCurrentLayer())${probe?'\n                        hook(u)':''}
                    end
                end
            end
            if plant and not full and plant:GetFractionComplete()>=1 then
                full=t
                mark('complete',plant:GetEntityId(),plant:GetHealth())
            end
        end
        sample(gun,artillery[t])
        sample(plant,full and spider[t-full])
        if t==100 or t==178 then
            mark('target',target:BeenDestroyed() and '-' or target:GetHealth())
        end
        WaitTicks(1)
    end
    active=false
    mark('end')
end
`+lab.slice(lab.indexOf('function OnStart()'))
}
const trace=`    local function state(a)
        if not a then return '-','-','-','-' end
        local ok,t,d,f,r=pcall(function() return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate() end)
        if not ok then return 'absent','-','-','-' end
        return t,d,f,r
    end
    local function angle(a)
        if a and a.GetCurrentAngle then return a:GetCurrentAngle() end
        return '-'
    end
    local function motion(u,serial)
        local id=u:GetEntityId()
        local gun=u:GetUnitId()=='url0401'
        local w=u:GetWeaponCount()>0 and u:GetWeapon(1)
        local animation=gun and w and w.UnpackAnimator or u.AnimationManipulator
        mark('phase',serial,id,state(animation))
        if gun and w then
            local rot=w.PitchRotators or {}
            mark('barrels',serial,id,w.currentbarrel or '-',angle(w.Rotator),angle(rot[1]),angle(rot[2]),angle(rot[3]),angle(rot[6]))
        end
        for i=1,u:GetWeaponCount() do
            local weapon=u:GetWeapon(i)
            local aim=weapon.AimControl or weapon.AimControlRight
            if aim and aim.GetHeadingPitch then
                local h,p=aim:GetHeadingPitch()
                mark('aim',serial,id,i,tostring(weapon.WeaponAimIsEnabled),h,p)
            end
        end
    end
    local function poll(u)
        local id=u:GetEntityId()
        local x,y,z=u:GetPositionXYZ()
        local q=u:GetOrientation()
        mark('poll',id,x,y,z,q[4],q[1],q[2],q[3])
        motion(u,0)
        local route=u:GetUnitId()=='url0401' and {0,1,2,4,5,6,7,8,11,12,13,17,18,19,23,28,30,34} or {0,30,31,32,34,33}
        for _,index in ipairs(route) do
            local a,b,c=u:GetPositionXYZ(index)
            local i,j,k=u:GetBoneDirection(index)
            mark('socket',id,index,a,b,c,i,j,k)
        end
    end
`
