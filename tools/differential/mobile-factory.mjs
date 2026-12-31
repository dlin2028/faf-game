import assert from 'node:assert/strict'
import { slotCounts } from './industry-plan.mjs'

export function mobileFactory(group,options) {
  const {source,helper,target,batch,layer,field,moving,sockets,ticks}=group
  const {probe}=options
  assert.equal(field,options.field)
  assert.equal(typeof probe,'boolean')
  assert.equal(options.only,undefined)
  assert.equal(options.short,undefined)
  const sites=[{source,helper,target,mechanic:'factory',role:moving?'pause':'steady',x:100}]
  const orders=moving?[[9,1,'move'],[12,1,'factory'],[30,1,'pause'],[45,1,'resume']]:[[12,1,'factory']]
  const water=layer==='Water',air=layer==='Air'
  const plan={kind:'industry',batch,field,probe,sites,layer,orders,mobile:true,sockets,ticks,
    storage:!['uel0401','uas0401'].includes(source),cap:moving?400:250,
    y:water?12:air?25:16,z:water?192:104,slots:slotCounts(sites)}
  return {plan,script:script(plan)}
}

const watch=`
local function watch(u,id,key)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
    mark('work',id,u:GetBuildRate(),u:GetWorkProgress(),u:IsUnitState('Building'),u:IsUnitState('Upgrading'))
    local a=u.PrepareToBuildManipulator
    if a then
        local ok,time,length,phase,rate=pcall(function()
            return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
        end)
        if ok then
            mark('clock',id,'ready',time,length,phase,rate)
        else
            mark('clock',id,'unavailable',-1,-1,-1,-1)
        end
    else
        mark('clock',id,'absent',-1,-1,-1,-1)
    end
    for slot=0,slots[key]-1 do
        local px,py,pz=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',id,slot,px,py,pz,i,j,k)
    end
end
`

function script({sites,slots,y,z,layer,orders,storage,probe,cap,sockets}) {
  const [{source,target,x}]=sites
  const actions={
    move:`IssueMove({parent},{164,${y},${z}})`,
    factory:`IssueBuildFactory({factory},'${target}',1)`,
    pause:'factory:SetPaused(true)',resume:'factory:SetPaused(false)',
  }
  const issue=orders.map(([t,,op])=>`        if t==${t} then
            local actor=${op==='move'?'parent':'factory'}
            if alive(actor) then
                mark('order',entity(actor),1,'${op}','${target}',actor:CanBuild('${target}'))
                ${actions[op]}
            else
                mark('skip',-1,1,'${op}','${target}',false)
            end
        end`).join('\n')
  const store=storage?`
        for _,rider in ipairs(parent:GetCargo()) do
            if alive(rider) and rider:GetUnitId()=='${target}' then cargo=entity(rider) end
        end`:''
  const named=sockets.map(({name,slot})=>`            do
                local x,y,z=parent:GetPositionXYZ('${name}')
                mark('socket',pid,${slot},'${name}',x,y,z)
            end`).join('\n')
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
local slots={${Object.entries(slots).map(([key,n])=>key+'='+n).join(',')}}
local function entity(u)
    return u and u:GetEntityId() or -1
end
local function alive(u)
    return u and not u:BeenDestroyed()
end
${probe?watch:''}
local function run()
    WaitTicks(5)
    local b=GetArmyBrain(1)
    b:GiveStorage('ENERGY',1000000)
    b:GiveResource('ENERGY',1000000)
    local parent=CreateUnit('${source}',1,${x},${y},${z},0,0,0,1,'${layer}')
    parent:SetFireState('1')
    local pid=entity(parent)
    mark('spawn',pid,'${source}',1,${x},${y},${z})
    local child=nil
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==5 or math.mod(t,20)==0 then
            b:GiveResource('MASS',1000)
            mark('grant',1000,t==5 and 1000000 or 0)
        end
        local factory=parent.ExternalFactory
        local linked=alive(factory)
        local cargo=-1${store}
        local live={}
        local seen={}
        local function observe(u)
            if not alive(u) then return end
            local key=u:GetUnitId()
            local id=entity(u)
            if not slots[key] or seen[id] then return end
            seen[id]=true
            if key=='${target}' then child=u end
            table.insert(live,u)
            mark('census',id,key,u:GetFractionComplete(),u:IsBeingBuilt(),u:IsPaused(),
                entity(u:GetFocusUnit()),entity(u:GetParent()))
        end
        observe(parent)
        observe(factory)
        for _,u in ipairs(b:GetListOfUnits(categories.ALLUNITS,false,false)) do
            observe(u)
        end
        observe(child)
        mark('frame',table.getn(live))
        local x,y,z=parent:GetPositionXYZ()
        mark('mobile',pid,parent:GetCurrentLayer(),x,y,z,linked and entity(factory) or -1,
            linked and factory:GetArmy() or -1,linked and entity(factory.Parent) or -1,
            linked and entity(factory.UnitBeingBuilt) or -1,cargo)
${probe?`        for _,u in ipairs(live) do
            watch(u,entity(u),u:GetUnitId())
        end
        if alive(parent) then
${named}
        end
`:''}${issue}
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
