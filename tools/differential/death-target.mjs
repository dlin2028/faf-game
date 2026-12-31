import assert from 'node:assert/strict'
import { fire } from './fire.mjs'
import { waterScript } from './sink.mjs'
import { table } from './tables.mjs'

const trials=[
  {key:'drop468',partner:'ura0104',group:309,kill:250,cap:500},
  {key:'aim468',partner:'dra0202',group:307,kill:30,cap:100,height:34,watch:23},
  {key:'guide468',partner:'xsa0203',group:307,kill:53,cap:100,height:26,watch:45}
]
const unit='xel0305'
const input=({key,partner},probe)=>({
  id:key+(probe?'-p':'-a'),kind:'deathTarget',unit,partner,field:'flat',probe
})
export const deathTargetCases=trials.flatMap(trial=>[input(trial,false),input(trial,true)])
const natural={key:'aim514',partner:'uel0401',group:308,kill:null,cap:200}
export const naturalTargetCases=[false,true].map(probe=>input(natural,probe))
const read=name=>table(new URL('../../spec/v2/attachments/'+name+'.tsv',import.meta.url))
const {model,scaleBits,count}=read('roster').find(r=>r.id===unit)
const points=read('controls').filter(r=>r.key===unit)
const parents=points.map(({slot,parent},i)=>{
  assert.equal(+slot,i)
  assert(+parent>=-1&&+parent<i)
  return +parent
})
const actions=read('actions').filter(r=>r.id===unit)
export function deathAction(group) {
  const action=actions.find(r=>+r.group===group)
  assert(action)
  return action
}
export function deathPath(slot) {
  assert(Number.isInteger(slot)&&slot>=0&&slot<parents.length)
  const path=[]
  for(let i=slot;i>=0;i=parents[i])path.unshift(i)
  return path
}

export function dropPlan(job) {
  return {...job,kind:'sink',water:true,subject:'drop',carried:true,carrier:job.partner,
    at:job.kill,x:112,z:204,prelude:0,parents,route:[0,1,4,7,13]}
}

export function deathTarget(options) {
  const {kind,partner,field,probe}=options
  const trial=[...trials,natural].find(r=>r.partner===partner)
  assert(trial&&typeof probe==='boolean')
  assert.deepEqual(options,input(trial,probe))
  const {group,kill,cap}=trial
  assert.deepEqual([scaleBits,+count,parents.length],['3d810625',14,14])
  assert.deepEqual(points.filter(p=>p.roles.split(',').includes('target')).map(p=>+p.slot),[1,4])
  assert.deepEqual(deathPath(4),[0,1,4])
  const plan={kind,unit,partner,field,probe,model,scaleBits,group,count:+count,cap,spawn:group===308?16:5,kill}
  if(group===308){
    const watch=probe?{
      observer:observer(true,cap),
      bind:'\n        for weapon=1,row.actor:GetWeaponCount() do monitor(row.actor,weapon) end',
      sample:'            if t>=124 then observe(row.enemy) end\n'
    }:undefined
    const {script}=fire({id:'fire-3840-1-e23f61a1cd2b-a',field,start:plan.spawn,cap,
      actors:[{id:partner,x:92,z:88,dx:8,dz:6}]},watch)
    return {plan,script}
  }
  const script=group===309?waterScript(dropPlan(plan)):attack(plan,trial)
  return {plan,script}
}

// A failed call and the following call share a provisional ordinal.
function observer(guide,cap) {
  const weapon=guide?'weapon':'2'
  return `
local shots={}
local function projectile(n,p,stage)
    local a,b,c=p:GetPositionXYZ()
    local q=p:GetOrientation()
    local vx,vy,vz=p:GetVelocity()
    local g=p:GetCurrentTargetPosition()
    mark(stage,n,p:GetEntityId(),a,b,c,q[4],q[1],q[2],q[3],vx,vy,vz,
         g and g[1] or '-',g and g[2] or '-',g and g[3] or '-')
end
local function monitor(u${guide?',weapon':''})
    local w=u:GetWeapon(${weapon})
    local make=w.CreateProjectileForWeapon
    mark('binding',u:GetEntityId(),${weapon},make and true or false)${cap?'\n    if not make then return end':''}
    w.CreateProjectileForWeapon=function(self,muzzle,...)${cap?`\n        if GetGameTick()>=${cap-1} then return make(self,muzzle,unpack(arg)) end`:''}
        local n=table.getn(shots)+1
        local t=self:GetCurrentTarget()
        local x,y,z=u:GetPositionXYZ(muzzle)
        mark('launch',n,${cap?'weapon,':''}muzzle,t and not t:BeenDestroyed() and t:GetEntityId() or '-',x,y,z)
        local function done(...)
            local p=arg[1]
            if p and not p:BeenDestroyed() then
                table.insert(shots,p)
                projectile(n,p,'birth')
            else mark('empty',n) end
            return unpack(arg)
        end
        return done(make(self,muzzle,unpack(arg)))
    end
end
local function observe(v)
    if not v:BeenDestroyed() then
        local x,y,z=v:GetPositionXYZ()
        local q=v:GetOrientation()
        local anim=v.DeathAnimManip${cap?`\n        mark('victim',v:GetHealth(),v.Dead and true or false)`:''}
        mark('target',v:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],
            anim and anim:GetAnimationTime() or '-',anim and anim:GetRate() or '-',anim and anim:GetAnimationDuration() or '-')
        for _,i in ipairs({0,1,4}) do
            local a,b,c=v:GetPositionXYZ(i)
            local dx,dy,dz=v:GetBoneDirection(i)
            mark('control',v:GetEntityId(),i,a,b,c,dx,dy,dz)
        end
    ${cap?"else mark('absent') ":''}end
    for n,p in ipairs(shots) do
        if not p:BeenDestroyed() then projectile(n,p,'flight') end
    end
end
`
}

function attack({partner,probe,spawn,kill,cap},{height,watch}) {
  const guide=partner==='xsa0203'
  const bind=guide?'monitor(shooter,1) monitor(shooter,2)':'monitor(shooter)'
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
${probe?observer(guide):''}
local function place(bp,army,layer,x,y,z)
    local u=CreateUnit(bp,army,x,y,z,0,0,0,1,layer)
    u:SetFireState('1')
    mark('spawn',bp,u:GetEntityId(),u:GetCurrentLayer(),x,y,z)
    return u
end
local function run()
    WaitTicks(${spawn})
    local shooter=place('${partner}',1,'Air',112,${height},42)
    local victim=place('${unit}',2,'Land',116,16,96)
    local escort=place('uel0105',1,'Land',104,16,90)
    local id=victim:GetEntityId()
    local seen=true
    ${probe?bind:''}
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==8 then
            mark('attack',shooter:GetEntityId(),id)
            shooter:SetFireState('2')
            IssueAttack({shooter},victim)
        elseif t==${kill} then
            mark('kill',id,victim:GetHealth())
            victim:Kill()
        end
        if seen and victim:BeenDestroyed() then
            mark('gone',id)
            seen=false
        end
        ${probe?'if t>='+watch+' then observe(victim) end':''}
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for army=1,2 do
        local acu=GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]
        acu:SetFireState('1')
    end
    ForkThread(run)
end
`
}
