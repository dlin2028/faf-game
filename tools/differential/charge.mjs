import assert from 'node:assert/strict'
import { table } from './tables.mjs'
import { fireActor } from './fire.mjs'

const input=probe=>({id:'charge-454-uab2204-'+(probe?'p':'a'),kind:'charge',unit:'uab2204',field:'flat',probe})
export const chargeCases=[false,true].map(input)
const read=name=>table(new URL('../../spec/v2/attachments/'+name+'.tsv',import.meta.url))

export function charge(options){
  const {unit,probe,kind,field}=options
  assert.equal(typeof probe,'boolean')
  assert.deepEqual(options,input(probe))
  const {model,scaleBits,count}=read('roster').find(r=>r.id===unit)
  const {group,clip,frames,secondsBits}=read('actions').find(r=>r.id===unit&&r.roles==='AnimationPermOpen')
  const actor=fireActor(unit)
  const {index,label,muzzles}=actor.mounts[0]
  assert.deepEqual([actor.model,index,label,+group,+frames,secondsBits],[model,1,'AAFizz',58,66,'400aaaab'])
  const controls=read('controls').filter(r=>r.key===unit)
  assert.equal(controls.length,+count)
  const paths={},selectors={},slots=new Set()
  for(const s of [16,17,18]){
    const path=[]
    for(let n=s;n>=0;n=+controls[n].parent){
      assert(+controls[n].slot===n&&+controls[n].parent<n)
      path.unshift(n)
      slots.add(n)
    }
    selectors[s]=controls[s].selector
    paths[s]=path
  }
  assert.deepEqual(selectors,{16:'Turret_Right_Muzzle',17:'WepFocus',18:'Turret_Left_Muzzle'})
  assert.deepEqual(muzzles,[{rack:1,muzzle:1,selector:selectors[17],route:paths[17]}])
  const route=[...slots].sort((a,b)=>a-b)
  const plan={kind,unit,field,probe,model,scaleBits,count:+count,clip,group:+group,frames:+frames,secondsBits,
    label,selectors,paths,route,enemy:'uea0304',order:7,cap:160}
  return {plan,script:scenario(plan)}
}

// The charge callback can retain the emitter function across population.
const emitter=cap=>`local emit=_G.CreateAttachedEmitter
local onEmit
if emit then
    _G.CreateAttachedEmitter=function(...)
        if onEmit and GetGameTick()<${cap-1} then onEmit(unpack(arg)) end
        return emit(unpack(arg))
    end
end
`

const observer=({route,cap})=>`
local function watch(u)
    local id,count=u:GetEntityId(),u:GetBoneCount()
    local gun=u:GetWeaponCount()>0 and u:GetWeapon(1)
    local create=gun and gun.CreateProjectileAtMuzzle
    local ok,label=pcall(function() return gun:GetBlueprint().Label end)
    mark('bind',id,count,ok and label or '-',not not emit,not not create)
    local function snapshot(stage,n,selector)
        local a=u.PermOpenAnimManipulator or u.Animator
        local source=u.PermOpenAnimManipulator and 'permanent' or a and 'animator' or '-'
        local t,d,f,r,h,p
        if a then t,d,f,r=a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate() end
        if gun and gun.AimControl then h,p=gun.AimControl:GetHeadingPitch() end
        mark('clock',id,stage,n,source,t or '-',d or '-',f or '-',r or '-',h or '-',p or '-')
        local x,y,z=u:GetPositionXYZ()
        local q=u:GetOrientation()
        local i,j,k=u:GetVelocity()
        mark('pose',id,stage,n,x,y,z,q[4],q[1],q[2],q[3],i,j,k)
        for _,s in ipairs({${route}}) do
            if s<count then
                local a,b,c=u:GetPositionXYZ(s)
                local i,j,k=u:GetBoneDirection(s)
                mark('point',id,s,stage,n,a,b,c,i,j,k)
            else mark('missing',id,s,stage,n) end
        end
        if stage~='poll' then
            if type(selector)=='string' and u:IsValidBone(selector) then
                local a,b,c=u:GetPositionXYZ(selector)
                mark('named',id,stage,n,a,b,c)
            else mark('named',id,stage,n,'-','-','-') end
        end
    end
    local effects,shots=0,0
    onEmit=function(owner,selector,army,effect)
        if owner==u then
            effects=effects+1
            mark('emit',id,effects,type(selector),tostring(selector),army,tostring(effect))
            snapshot('emit',effects,selector)
        end
    end
    if create then
        gun.CreateProjectileAtMuzzle=function(self,selector,...)
            if GetGameTick()>=${cap-1} then return create(self,selector,unpack(arg)) end
            shots=shots+1
            local n=shots
            local victim=self:GetCurrentTarget()
            local ok,v=pcall(function() return self:GetCurrentTargetPos() end)
            mark('launch',id,n,type(selector),tostring(selector),victim and victim:GetEntityId() or -1,
                ok and v and v[1] or '-',ok and v and v[2] or '-',ok and v and v[3] or '-')
            snapshot('launch',n,selector)
            local function result(...)
                local shot=arg[1]
                if shot and not shot:BeenDestroyed() then
                    local x,y,z=shot:GetPositionXYZ()
                    local q=shot:GetOrientation()
                    local i,j,k=shot:GetVelocity()
                    local ok,v=pcall(function() return shot:GetCurrentTargetPosition() end)
                    mark('birth',id,n,shot:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],i,j,k,
                        ok and v and v[1] or '-',ok and v and v[2] or '-',ok and v and v[3] or '-')
                else mark('absent',id,n) end
                return unpack(arg)
            end
            return result(create(self,selector,unpack(arg)))
        end
    end
    return snapshot
end
`

function scenario(plan){
  const {probe,unit,enemy,order,cap}=plan
  return `${probe?emitter(cap):''}local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local fields={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(fields,tostring(v))
    end
    LOG(table.concat(fields,'|'))
end
${probe?observer(plan):''}local function place(key,army,x,y,z,layer)
    local u=CreateUnit(key,army,x,y,z,0,0,0,1,layer)
    u:SetFireState('1')
    mark('spawn',u:GetEntityId(),u:GetUnitId(),army,x,y,z,u:GetCurrentLayer(),u:GetHealth())
    return u
end
local function run()
    WaitTicks(5)
    local u=place('${unit}',1,112,16,80,'Land')
    local v=place('${enemy}',2,120,32,94,'Air')
    local target=v:GetEntityId()${probe?'\n    local snapshot=watch(u)':''}
    while GetGameTick()<${cap-1} do
        if GetGameTick()==${order} then
            u:SetFireState('2')
            local y=GetSurfaceHeight(104,94)
            mark('order',u:GetEntityId(),target,104,y,94)
            IssueMove({v},{104,y,94})
        end
        if v:BeenDestroyed() then mark('health',target,'-',true,true)
        else mark('health',target,v:GetHealth(),not not v.Dead,false) end${probe?"\n        snapshot('poll',0)":''}
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for army=1,2 do
        GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
}
