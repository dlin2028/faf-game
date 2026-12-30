import assert from 'node:assert/strict'
import { fireActor } from './fire.mjs'
import { table } from './tables.mjs'

const input=(yaw,probe)=>({id:(yaw?'turn463':'rear463')+(probe?'-p':'-a'),
  kind:'rearTurret',unit:'ura0104',field:'flat',probe,yaw})
export const rearTurretCases=[0,0.6].flatMap(yaw=>[false,true].map(probe=>input(yaw,probe)))
const read=name=>table(new URL('../../spec/v2/attachments/'+name+'.tsv',import.meta.url))

export function rearTurret(options) {
  const {yaw,probe,kind,unit,field}=options
  assert((yaw===0||yaw===0.6)&&typeof probe==='boolean')
  assert.deepEqual(options,input(yaw,probe))
  const {model,scaleBits,count}=read('roster').find(r=>r.id===unit)
  const {group,clip,frames,secondsBits}=read('actions').find(r=>r.id===unit&&r.roles==='AnimationOpen')
  const actor=fireActor(unit)
  const {index,label,muzzles}=actor.mounts[1]
  assert.deepEqual([actor.model,index,label,+group,+frames,secondsBits],[model,2,'AAAutocannon',192,61,'40000000'])
  assert.deepEqual(muzzles,[{rack:1,muzzle:1,selector:'Back_Up_Turret_Muzzle',route:[0,5,17,25,57]}])
  const {selector,route}=muzzles[0]
  const plan={kind,unit,field,probe,yaw,model,scaleBits,count:+count,clip,group:+group,frames:+frames,secondsBits,
    weapon:index,label,selector,route,rider:'ual0303',enemy:'uea0107',load:10,move:100,cap:160}
  return {plan,script:trial(plan)}
}

// The authored snippets each end with CRLF. Keep those boundaries in the replay pins.
function watch({route,weapon,cap}) {
  return `local count=0
local function timing(a)
    if not a then return '-','-','-' end
    return a:GetAnimationTime(),a:GetRate(),a:GetAnimationDuration()
end
local function sample(u,stage,n)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    local a,b,c=timing(u.OpenAnim)
    local d,e,f=timing(u.AnimManip)
    local gun=u:GetWeapon(${weapon})
    local heading,pitch='-','-'
    if gun and gun.AimControl then heading,pitch=gun.AimControl:GetHeadingPitch() end
    log('pose',stage,n,x,y,z,q[4],q[1],q[2],q[3],a,b,c,d,e,f,heading,pitch)
    for _,k in ipairs({${route.join(',')}}) do
        local px,py,pz=u:GetPositionXYZ(k)
        local dx,dy,dz=u:GetBoneDirection(k)
        log('point',stage,n,k,px,py,pz,dx,dy,dz)
    end
end
local function watch(u)
    local g=u:GetWeapon(${weapon})
    local make=g and g.CreateProjectileForWeapon
    log('bind',u:GetEntityId(),u:GetWeaponCount(),u:GetBoneCount(),make and true or false)
    if not make then return end
    g.CreateProjectileForWeapon=function(self,selector,...)
        if GetGameTick()>=${cap-2} then return make(self,selector,unpack(arg)) end
        count=count+1
        local n=count
        local t=self:GetCurrentTarget()
        local x,y,z=u:GetPositionXYZ(selector)
        log('launch',n,selector,x,y,z)
        if t and not t:BeenDestroyed() then
            local a,b,c=t:GetPositionXYZ()
            local q=t:GetOrientation()
            log('aim',n,t:GetEntityId(),t:GetCurrentLayer(),a,b,c,q[4],q[1],q[2],q[3])
        end
        sample(u,'before',n)
        local function done(...)
            local p=arg[1]
            if p and not p:BeenDestroyed() then
                local a,b,c=p:GetPositionXYZ()
                local q=p:GetOrientation()
                local i,j,k=p:GetVelocity()
                local goal=p:GetCurrentTargetPosition()
                log('birth',n,p:GetEntityId(),a,b,c,q[4],q[1],q[2],q[3],i,j,k,goal and goal[1] or '-',goal and goal[2] or '-',goal and goal[3] or '-')
            else
                log('empty',n)
            end
            sample(u,'after',n)
            return unpack(arg)
        end
        return done(make(self,selector,unpack(arg)))
    end
end\r
`
}

function trial(plan) {
  const {unit,rider,enemy,load,move,cap,yaw,probe}=plan
  // CreateUnit takes XYZW. Preserve the screened binary32 yaw, including the literal text.
  const orientation=yaw?'0,0.0052359639666974545,0,0.9999862909317017':'0,0,0,1'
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
${probe?watch(plan):''}
local function exercise()
    WaitTicks(5)
    local u=CreateUnit('${unit}',1,112,25,108,${orientation},'Air')
    u:SetFireState('2')
    local r=CreateUnit('${rider}',1,112,16,112,0,0,0,1,'Land')
    r:SetFireState('1')
    local t=CreateUnit('${enemy}',2,112,27,121,0,0,0,1,'Air')
    t:SetFireState('1')
    log('placed',u:GetEntityId(),r:GetEntityId(),t:GetEntityId(),t:GetCurrentLayer(),t:GetHealth())
    ${probe?'watch(u)':''}
    while GetGameTick()<=${cap-3} do
        local now=GetGameTick()
        if now==${load} then
            IssueTransportLoad({r},u)
            log('load',r:GetEntityId(),u:GetEntityId())
        end
        if now==${move} then
            IssueMove({u},{112,12,204})
            log('move',u:GetEntityId(),112,12,204)
        end
        if now==8 or now==15 or now==30 or now==70 or now==99 or now==115 or now==140 or now==157 then
            local seated=false
            for _,passenger in ipairs(u:GetCargo()) do if passenger==r then seated=true end end
            local x,y,z=u:GetPositionXYZ()
            log('status',seated,r:IsUnitState('Attached'),x,y,z,t:BeenDestroyed() and -1 or t:GetHealth(),t:BeenDestroyed() and '-' or t:GetCurrentLayer())
        end
        ${probe?"sample(u,'step',0)":''}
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
