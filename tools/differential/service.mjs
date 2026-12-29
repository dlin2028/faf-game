import assert from 'node:assert/strict'

export const serviceRoutes={
  url0105:{selector:'Buildpoint_Center',route:[0,3]},
  uel0105:{selector:'Turret_Muzzle',route:[0,3,4,5,12]},
  xsl0105:{selector:'Turret_Muzzle',route:[0,1,2,4]},
}

export const serviceCases=[false,true].flatMap(interrupt=>[false,true].map(probe=>({
  id:'service-'+(interrupt?'resume-':'finish-')+(probe?'p':'a'),
  kind:'service',field:'flat',actor:'url0105',probe,start:12,
  ...(interrupt ? {pauseAfter:14,idleTicks:34} : {}),
})))

export function service({actor='url0105',start=12,pauseAfter,idleTicks,probe=false,field='flat',cap=400}={}) {
  assert(Object.hasOwn(serviceRoutes,actor))
  assert.equal(field,'flat')
  assert.equal(typeof probe,'boolean')
  assert(Number.isSafeInteger(start) && start>5)
  assert(Number.isSafeInteger(cap) && cap<=900)
  const plan={kind:'service',field,actor,target:'ueb1101',probe,start,cap,...serviceRoutes[actor]}
  if(pauseAfter!==undefined || idleTicks!==undefined){
    assert(Number.isSafeInteger(pauseAfter) && pauseAfter>1)
    assert(Number.isSafeInteger(idleTicks) && idleTicks>2)
    plan.clear=start+pauseAfter
    plan.resume=plan.clear+idleTicks
  }
  assert((plan.resume??start)+250<=cap)
  return {plan,script:scenario(plan)}
}

function observer(route) {
  return `
local function watch(brain,units,targets)
    mark('eco',brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'),
        brain:GetEconomyIncome('MASS'),brain:GetEconomyIncome('ENERGY'),
        brain:GetEconomyUsage('MASS'),brain:GetEconomyUsage('ENERGY'))
    for i,u in ipairs(units) do
        local id=u:GetEntityId()
        local work=targets[i]
        local hp=-1
        local progress=-1
        local army=-1
        if not work:BeenDestroyed() then
            hp=work:GetHealth()
            progress=work:GetWorkProgress()
            army=work:GetArmy()
        end
        mark('work',id,i,identity(u:GetFocusUnit()),u:IsUnitState('Repairing'),
            u:IsUnitState('Reclaiming'),u:IsUnitState('Capturing'),u:GetWorkProgress(),hp,progress,army)
        local x,y,z=u:GetPositionXYZ()
        local q=u:GetOrientation()
        mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
        for _,s in ipairs({${route.join(',')}}) do
            local a,b,c=u:GetPositionXYZ(s)
            local dx,dy,dz=u:GetBoneDirection(s)
            mark('point',id,s,a,b,c,dx,dy,dz)
        end
    end
end`
}

function scenario({actor,target,probe,cap,start,clear,resume,route}) {
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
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
local function identity(u)
    return u and u:GetEntityId() or -1
end
local function place(key,army,x,z)
    local u=CreateUnit(key,army,x,16,z,0,0,0,1,'Land')
    u:SetFireState('1')
    mark('spawn',identity(u),key,army,x,16,z)
    return u
end
local function orders(units,targets)
    local jobs={IssueRepair,IssueReclaim,IssueCapture}
    for i,u in ipairs(units) do
        local o=targets[i]
        if o:BeenDestroyed() then
            mark('skip',identity(u),i)
        else
            mark('order',identity(u),i,identity(o))
            jobs[i]({u},o)
        end
    end
end
local function census()
    local site={}
    for army=1,2 do
        local brain=GetArmyBrain(army)
        for _,u in ipairs(brain:GetListOfUnits(categories.ALLUNITS,false,true)) do
            if not u:BeenDestroyed() and u:GetUnitId()=='${target}' then
                local x,y,z=u:GetPositionXYZ()
                if x==100 then site[z]=u end
            end
        end
    end
    for i=1,3 do
        local u=site[56+20*i]
        mark('site',identity(u),i,u and u:GetArmy() or -1,u and u:GetHealth() or -1)
    end
end${probe?observer(route):''}
local function run()
    WaitTicks(5)
    local owner=GetArmyBrain(1)
    local units={}
    local targets={}
    for i=1,3 do units[i]=place('${actor}',1,96,56+20*i) end
    for i=1,3 do targets[i]=place('${target}',i==3 and 2 or 1,100,56+20*i) end
    targets[1]:SetHealth(units[1],300)
    mark('damage',identity(targets[1]),targets[1]:GetHealth())
    local take=math.min(150,owner:GetEconomyStored('MASS'))
    owner:TakeResource('MASS',take)
    mark('space',take,owner:GetEconomyStored('MASS'))
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==${start} then
            orders(units,targets)${clear===undefined?'':`
        elseif t==${clear} then
            for i,u in ipairs(units) do
                mark('clear',identity(u),i)
                IssueClearCommands({u})
            end
        elseif t==${resume} then
            orders(units,targets)`}
        end
        if t==5 or t==${start+10} or t==${cap-2}${clear===undefined?'':` or t==${resume-1}`} then census() end${probe?'\n        watch(owner,units,targets)':''}
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for army=1,2 do
        local u=GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]
        u:SetFireState('1')
    end
    ForkThread(run)
end
`
}
