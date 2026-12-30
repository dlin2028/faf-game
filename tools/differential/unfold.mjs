import assert from 'node:assert/strict'
import { fireActor } from './fire.mjs'
import { table } from './tables.mjs'

const input=probe=>({id:'unfold465-'+(probe?'p':'a'),kind:'unfoldFire',unit:'xea0306',field:'flat',probe,yaw:0})
export const unfoldCases=[false,true].map(input)
const read=name=>table(new URL('../../spec/v2/attachments/'+name+'.tsv',import.meta.url))

// This transport has two single exits and four banks of six interchangeable exits.
export function unfoldWeapons(unit) {
  const actor=fireActor(unit)
  const weapons=actor.mounts.filter(m=>m.muzzles.length)
  assert.deepEqual(weapons.map(m=>m.index),[1,2,3,4,5,6])
  assert.deepEqual(weapons.map(m=>m.muzzles.length),[1,1,6,6,6,6])
  return weapons.map(({index,muzzles,label})=>{
    const path=muzzles[0].route
    const branch=muzzles.length===1?path:path.slice(0,-1)
    for(const m of muzzles)assert.deepEqual(m.route.slice(0,branch.length),branch)
    return {index,label,branch,muzzles}
  })
}

export function unfoldFire(options) {
  const {kind,unit,field,probe,yaw}=options
  assert.equal(typeof probe,'boolean')
  assert.deepEqual(options,input(probe))
  const {model,count,scaleBits}=read('roster').find(r=>r.id===unit)
  const {clip,group,frames,secondsBits}=read('actions').find(r=>r.id===unit&&r.group==='300')
  const banks=unfoldWeapons(unit)
  assert.deepEqual([fireActor(unit).model,+count,scaleBits,+frames,secondsBits],[model,120,'3d4ccccd',41,'3faaaaab'])
  const plan={kind,unit,field,probe,yaw,model,scaleBits,count:+count,clip,group:+group,frames:+frames,
    secondsBits,weapons:banks.map(b=>b.index),air:'uea0304',ground:'ueb1301',spawn:5,cap:100}
  return {plan,script:trial(plan,banks)}
}

// Retain the final CRLF of each authored Lua fragment in its recording identity.
function watch(banks,cap) {
  const routes=banks.map(b=>'{'+b.branch.join(',')+'}').join(',')
  return `local count=0
local function timing(a)
    if not a then return '-','-','-' end
    return a:GetAnimationTime(),a:GetRate(),a:GetAnimationDuration()
end
local branches={${routes}}
local function sample(u,stage,n,i)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    local a,b,c=timing(u.UnfoldAnim)
    local d,e,f=timing(u.LandingAnimManip)
    local gun=u:GetWeapon(i)
    local h,p='-','-'
    if gun and gun.AimControl then h,p=gun.AimControl:GetHeadingPitch() end
    log('pose',stage,n,i,x,y,z,q[4],q[1],q[2],q[3],a,b,c,d,e,f,h,p)
    for _,k in ipairs(branches[i]) do
        local px,py,pz=u:GetPositionXYZ(k)
        local dx,dy,dz=u:GetBoneDirection(k)
        log('point',stage,n,i,k,px,py,pz,dx,dy,dz)
    end
end
local function watch(u,i)
    local g=u:GetWeapon(i)
    local make=g and g.CreateProjectileForWeapon
    log('bind',i,u:GetEntityId(),u:GetWeaponCount(),u:GetBoneCount(),make and true or false)
    if not make then return end
    g.CreateProjectileForWeapon=function(self,selector,...)
        if GetGameTick()>=${cap-2} then return make(self,selector,unpack(arg)) end
        count=count+1
        local n=count
        local t=self:GetCurrentTarget()
        local x,y,z=u:GetPositionXYZ(selector)
        log('launch',n,i,selector,x,y,z)
        if t and not t:BeenDestroyed() then
            local a,b,c=t:GetPositionXYZ()
            local q=t:GetOrientation()
            log('aim',n,t:GetEntityId(),t:GetCurrentLayer(),a,b,c,q[4],q[1],q[2],q[3])
        end
        sample(u,'before',n,i)
        local function done(...)
            local p=arg[1]
            if p and not p:BeenDestroyed() then
                local a,b,c=p:GetPositionXYZ()
                local q=p:GetOrientation()
                local x,y,z=p:GetVelocity()
                local goal=p:GetCurrentTargetPosition()
                log('birth',n,p:GetEntityId(),a,b,c,q[4],q[1],q[2],q[3],x,y,z,goal and goal[1] or '-',goal and goal[2] or '-',goal and goal[3] or '-')
            else
                log('empty',n)
            end
            return unpack(arg)
        end
        return done(make(self,selector,unpack(arg)))
    end
end\r
`
}

function trial({unit,air,ground,spawn,cap,probe},banks) {
  return `local lab=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    lab.InitializeArmies()
end
local function log(kind,...)
    local msg='DIFF|'..GetGameTick()..'|'..kind
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        msg=msg..'|'..tostring(v)
    end
    LOG(msg)
end
${probe?watch(banks,cap):''}
local function exercise()
    WaitTicks(${spawn})
    local u=CreateUnit('${unit}',1,112,30,80,0,0,0,1,'Air')
    local g=CreateUnit('${ground}',2,112,16,96,0,0,0,1,'Land')
    local l=CreateUnit('${air}',2,130,32,80,0,0,0,1,'Air')
    local r=CreateUnit('${air}',2,94,32,80,0,0,0,1,'Air')
    g:SetFireState('1')
    l:SetFireState('1')
    r:SetFireState('1')
    log('placed',u:GetEntityId(),g:GetEntityId(),l:GetEntityId(),r:GetEntityId())
    ${probe?'for i=1,6 do watch(u,i) end':''}
    u:SetFireState('2')
    log('free',u:GetEntityId())
    while GetGameTick()<=${cap-3} do
        local now=GetGameTick()
        if now==${spawn} or now==12 or now==20 or now==40 or now==70 or now==${cap-3} then
            local x,y,z=u:GetPositionXYZ()
            log('status',x,y,z,g:BeenDestroyed() and -1 or g:GetHealth(),l:BeenDestroyed() and -1 or l:GetHealth(),r:BeenDestroyed() and -1 or r:GetHealth())
        end
        ${probe?'if now<=24 or now==40 then for i=1,6 do sample(u,\'step\',0,i) end end':''}
        WaitTicks(1)
    end
    log('end')
end
function OnStart()
    for team=1,2 do
        local a=GetArmyBrain(team):GetListOfUnits(categories.COMMAND,false,true)[1]
        a:SetFireState('1')
    end
    ForkThread(exercise)
end\r
`
}
