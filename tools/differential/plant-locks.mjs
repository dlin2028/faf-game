import assert from 'node:assert/strict'

export function lockPlan(points){
  const targets=[0,10,3,2,5,8,27,29,26,28,33,31]
  assert.deepEqual(points.filter(r=>r.roles.split(',').includes('target')).map(r=>+r.slot),
    targets.toSorted((a,b)=>a-b))
  const controls=[...targets,1].map(slot=>{
    const {parent,selector}=points[slot]
    assert.deepEqual([+points[slot].slot,+parent],[slot,slot===10?1:slot===0?-1:0])
    return {slot,parent:+parent,name:selector}
  })
  const formation=[100.5,102.5].flatMap(z=>Array.from({length:9},(_,i)=>[104.5+2*i,16,z]))
  return {cap:700,targets,controls,formation,enemy:'uel0201',weapon:1,labelWeapon:'MainGun',group:265,scaleBits:'3d947ae1'}
}

export function orders(p){
  return `
                for _,pos in ipairs({${p.formation.map(xyz=>'{'+xyz+'}').join(',')}}) do
                    local u=CreateUnit('${p.enemy}',2,pos[1],pos[2],pos[3],0,0,0,1,'Land')
                    mark('shooter',u:GetEntityId(),u:GetUnitId(),pos[1],pos[2],pos[3])${p.probe?`
                    bind(u,actor)`:''}
                    mark('attack',u:GetEntityId(),id)
                    IssueAttack({u},actor)
                end
            end${p.probe?`
            if departed then poll(actor) end`:''}`
}

export function lockProbe(p){
  return `
local weapons={}
local serial=0
local function snapshot(u,source,weapon,n)
    local id=u:GetEntityId()
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('snapshot',id,source,weapon,n,x,y,z,q[4],q[1],q[2],q[3])
    local ok,t,r,d,f=pcall(function()
        local a=u.AnimationManipulator
        if a and (not a.BeenDestroyed or not a:BeenDestroyed()) then
            return a:GetAnimationTime(),a:GetRate(),a:GetAnimationDuration(),a:GetAnimationFraction()
        end
    end)
    if ok and t and r and d and f then
        mark('clock',id,t,r,d,f)
    else
        mark('clock',id,'-','-','-','-')
    end
    for _,slot in ipairs({${p.controls.map(r=>r.slot)}}) do
        local i,j,k=u:GetPositionXYZ(slot)
        local dx,dy,dz=u:GetBoneDirection(slot)
        mark('point',id,slot,i,j,k,dx,dy,dz)
    end
end
local function lock(row,n)
    local gun=row.gun
    local victim=gun and gun:GetCurrentTarget()
    local ok,v=pcall(function() return gun:GetCurrentTargetPos() end)
    mark('lock',row.id,${p.weapon},n,victim and victim:GetEntityId() or -1,
        ok and v and v[1] or '-',ok and v and v[2] or '-',ok and v and v[3] or '-')
end
local function poll(actor)
    snapshot(actor,0,0,0)
    for _,row in ipairs(weapons) do lock(row,0) end
end
local function bind(u,actor)
    local id=u:GetEntityId()
    local gun=u:GetWeaponCount()>=${p.weapon} and u:GetWeapon(${p.weapon})
    local create=gun and gun.CreateProjectileForWeapon
    local row={id=id,gun=gun}
    table.insert(weapons,row)
    mark('bind',id,${p.weapon},gun and gun:GetBlueprint().Label or '-',not not create)
    if not create then return end
    gun.CreateProjectileForWeapon=function(self,selector,...)
        if GetGameTick()>=${p.cap-1} then return create(self,selector,unpack(arg)) end
        serial=serial+1
        local n=serial
        snapshot(actor,id,${p.weapon},n)
        lock(row,n)
        local function done(...)
            local shot=arg[1]
            if shot and not shot:BeenDestroyed() then
                local x,y,z=shot:GetPositionXYZ()
                local q=shot:GetOrientation()
                local i,j,k=shot:GetVelocity()
                local ok,v=pcall(function() return shot:GetCurrentTargetPosition() end)
                mark('birth',id,${p.weapon},n,shot:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],i,j,k,
                    ok and v and v[1] or '-',ok and v and v[2] or '-',ok and v and v[3] or '-')
            else
                mark('empty',id,${p.weapon},n)
            end
            return unpack(arg)
        end
        return done(create(self,selector,unpack(arg)))
    end
end`
}
