import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const read = path => table(new URL('../../spec/reference/fixtures/'+path+'.tsv',import.meta.url))
const inputs = read('T498/plan')
const items = read('T306/enhancements')
const units = read('T306/capabilities')
const controls = read('../../v2/attachments/controls')

export const sockets = inputs.flatMap(r=>[false,true].map(probe=>({
  id:'sockets-498-'+r.case+'-'+(probe?'p':'a'),kind:'sockets',field:'flat',
  actor:r.id,item:r.item,probe
})))

export function socketCase({id,kind,field,actor,item,probe}) {
  const request = {id,kind,field,actor,item,probe}
  assert.deepEqual(request,sockets.find(r=>r.id===id))
  const row = inputs.find(r=>r.id===actor && r.item===item)
  const unit = units.find(r=>r.id===actor)
  assert.deepEqual([unit.variant,+unit.buildRate],['base',10])
  const undo = item+'Remove'
  for (const [name,from,remove] of [[item,'-',0],[undo,item,1]]) {
    const [v,...rest] = items.filter(r=>r.id===actor && r.name===name)
    assert.deepEqual([v.slot,v.prerequisite,+v.removal,rest.length],[row.slot,from,remove,0])
  }
  const slots = row.slots.split(',').map(Number), focus = row.focus.split(',').map(Number)
  const route = controls.filter(c=>c.key===actor && slots.includes(+c.slot))
  assert.deepEqual(slots,route.map(c=>+c.slot))
  const parents = route.map(c=>+c.parent)
  assert(parents.every((p,i)=>p===-1 || slots.slice(0,i).includes(p)))
  assert(focus.every(s=>slots.includes(s)))
  const tactical = item==='TacticalMissile'
  const move = +row.work+(tactical?220:50)
  assert.deepEqual([row.move,row.turn,row.stop,row.remove,row.cap].map(Number),
    [move,move+40,move+80,move+120,move+160])
  const orders = [[15,'issue',item]]
  if (tactical) orders.push([1440,'tactical'],[move,'clear'])
  orders.push([move,'move',100,16,125],[move+40,'clear'],[move+40,'move',130,16,100],
    [move+80,'clear'],[move+80,'stop'],[move+120,'issue',undo])
  const plan = {...request,cap:+row.cap,seed:9821,slot:row.slot,undo,orders,slots,parents,focus,tactical,
    spawns:[[actor,100,96],['urb1301',48,96],['urb1302',48,72],['urb1302',48,120]]}
  return {plan,script:scenario(plan)}
}

function watchTactical(cap) {
  return `    local gun=actor:GetWeapon(4)
    local count=actor:GetBoneCount()
    local create=gun and gun.CreateProjectileForWeapon
    mark('bind',id,4,count,create and true or false,gun and gun:GetBlueprint().Label or '-')
    local calls=0
    if create then
        gun.CreateProjectileForWeapon=function(self,selector,...)
            if GetGameTick()>=${cap-1} then return create(self,selector,unpack(arg)) end
            calls=calls+1
            local n=calls
            local target=self:GetCurrentTarget()
            local kind=type(selector)
            mark('launch',n,id,4,kind,tostring(selector),table.getn(arg),target and target:GetEntityId() or -1)
            if (kind=='string' and actor:IsValidBone(selector)) or
               (kind=='number' and selector>=0 and selector<count and selector==math.floor(selector)) then
                local x,y,z=actor:GetPositionXYZ(selector)
                mark('muzzle',n,x,y,z)
            else
                mark('unresolved',n)
            end
            for _,slot in ipairs({0,1,7,12,22}) do
                local x,y,z=actor:GetPositionXYZ(slot)
                local i,j,k=actor:GetBoneDirection(slot)
                mark('launchpoint',n,slot,x,y,z,i,j,k)
            end
            local function result(...)
                local p=arg[1]
                if p and not p:BeenDestroyed() then
                    local x,y,z=p:GetPositionXYZ()
                    local q=p:GetOrientation()
                    local i,j,k=p:GetVelocity()
                    mark('birth',n,p:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],i,j,k)
                else
                    mark('no-shot',n)
                end
                return unpack(arg)
            end
            return result(create(self,selector,unpack(arg)))
        end
    end
`
}

function inspect({slots,item,tactical,cap,actor}) {
  return `    local function listen(name)
        local original=actor[name]
        if not original then return end
        actor[name]=function(self,...)
            local key=arg[1]
            if key==nil then key='-' end
            mark('event',id,name,key)
            return original(self,unpack(arg))
        end
    end
    listen('OnWorkBegin')
    listen('OnWorkFail')
    listen('CreateEnhancement')
    listen('ShowBone')
    listen('HideBone')
${tactical?watchTactical(cap):''}    local function sample()
        mark('work',id,actor:GetWorkProgress(),not not actor:HasEnhancement('${item}'))
        local a=actor.Animator
        if a then
            mark('clock',id,a:GetAnimationTime(),a:GetRate(),a:GetAnimationDuration(),a:GetAnimationFraction())
        else
            mark('clock',id,'-','-','-','-')
        end
        local gun=actor:GetWeapon(${actor==='url0001'?2:1})
        local heading,pitch='-','-'
        if gun and gun.AimControl then heading,pitch=gun.AimControl:GetHeadingPitch() end
        mark('aim',id,heading,pitch)
        local x,y,z=actor:GetPositionXYZ()
        local q=actor:GetOrientation()
        mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
        for _,slot in ipairs({${slots.join(',')}}) do
            local px,py,pz=actor:GetPositionXYZ(slot)
            local i,j,k=actor:GetBoneDirection(slot)
            mark('point',id,slot,px,py,pz,i,j,k)
        end
    end
`
}

function command([tick,op,a,b,c],tactical) {
  let call
  if (op==='issue') call = `mark('issue',id,'${a}')
            IssueScript({actor},{TaskName='EnhanceTask',Enhancement='${a}'})`
  if (op==='clear') call = `${tactical&&tick===1620?"actor:SetFireState('1')\n            ":''}mark('clear',id)
            IssueClearCommands({actor})`
  if (op==='stop') call = `mark('stop',id)
            IssueStop({actor})`
  if (op==='move') call = `mark('move',id,${a},${b},${c})
            IssueMove({actor},{${a},${b},${c}})`
  if (op==='tactical') call = `local target=place('urb1301',2,175,96)
            actor:GiveTacticalSiloAmmo(1)
            mark('ammo',id,actor:GetTacticalSiloAmmoCount())
            actor:SetFireState('0')
            IssueTactical({actor},target)
            mark('tactical',id,target:GetEntityId())`
  assert(call)
  return `        if t==${tick} then
            ${call}
        end`
}

function scenario(plan) {
  const {spawns,cap,orders,probe,tactical} = plan
  const spawn = spawns.map(([key,x,z],i)=>`    ${i?'':'local actor='}place('${key}',1,${x},${z})`)
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(stage,...)
    local row={'DIFF',tostring(GetGameTick()),stage}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(row,tostring(v))
    end
    LOG(table.concat(row,'|'))
end
local function place(key,army,x,z)
    local u=CreateUnit(key,army,x,16,z,0,0,0,1,'Land')
    u:SetFireState('1')
    mark('spawn',u:GetEntityId(),u:GetUnitId(),army,x,16,z)
    return u
end
local function run()
    WaitTicks(5)
${spawn.join('\n')}
    local id=actor:GetEntityId()
${probe?inspect(plan):''}    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
${probe?'        sample()\n':''}${orders.map(o=>command(o,tactical)).join('\n')}
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for army=1,2 do
        local commander=GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]
        commander:SetFireState('1')
    end
    ForkThread(run)
end
`
}
