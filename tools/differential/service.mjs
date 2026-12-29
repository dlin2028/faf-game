import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const spec=path=>table(new URL('../../spec/'+path+'.tsv',import.meta.url))
const orders=['Repair','Reclaim','Capture'].map(k=>'RULEUCC_'+k)
const actors=spec('reference/fixtures/T306/capabilities').filter(r=>orders.every(k=>r.commands.split(',').includes(k)))
const flags=new Map(spec('reference/fixtures/T306/flags').map(r=>[r.id,r]))
const controls=Map.groupBy(spec('v2/attachments/controls'),r=>r.key)
const bindings=Map.groupBy(spec('v2/attachments/bindings'),r=>r.id)

function routeFor(actor){
  const model=controls.get(actor.base)
  const requests=bindings.get(actor.id)??[]
  const paths=requests.filter(r=>r.status==='hit'&&/^build-(emission|AimBone|PitchBone|YawBone)$/.test(r.operation))
  const emit=paths.filter(r=>r.operation==='build-emission')
  const route=[],chains=[]
  for(const request of [...emit,...paths.filter(r=>r.operation!=='build-emission')]){
    const path=[]
    for(let n=+request.slot;n!==-1;){
      const slot=model.find(r=>+r.slot===n)
      assert(slot&&!path.includes(n),actor.id+' invalid service path at '+n)
      path.unshift(n)
      n=+slot.parent
    }
    assert.equal(path[0],0)
    for(const n of path)if(!route.includes(n)){
      const point=model.find(r=>+r.slot===n)
      route.push(n)
      chains.push({slot:n,selector:point.selector,path:path.slice(0,path.indexOf(n)+1)})
    }
  }
  if(!route.length){
    route.push(0)
    chains.push({slot:0,selector:model.find(p=>p.slot==='0').selector,path:[0]})
  }
  return {route,chains,emissions:emit.map(r=>+r.slot)}
}

export const engineerRoster=actors.map(u=>{
  const f=flags.get(u.id)
  const regular=/^(ual|uel|url|xsl)(0105|0208|0309)$/.test(u.id)
  const land=f.T06Layer5==='Land'&&f.T06Layer9==='Land'&&u.layer==='Land'
  return {actor:u.id,regular,land,rate:+u.buildRate,base:u.base,...(land?routeFor(u):{})}
})

function engineerPair(actor,interrupt){
  const {rate}=engineerRoster.find(r=>r.actor===actor)
  return [false,true].map(probe=>({
    id:'service-416-'+actor.replaceAll('_','-')+'-'+(interrupt?'resume':'finish')+'-'+(probe?'p':'a'),
    kind:'service',field:'flat',actor,engineer:true,probe,start:12,
    ...(interrupt?{pauseAfter:actor==='uel0309'||rate<=10?14:rate===13?11:rate<=20?8:6,idleTicks:34}:{})
  }))
}
const engineerPilot=[...engineerPair('ual0105',true),...engineerPair('uel0208',true),
  ...engineerPair('xsl0309',true),...engineerPair('url0309',false)]
const engineers=engineerRoster.filter(r=>r.regular).flatMap(r=>
  [false,true].flatMap(interrupt=>engineerPair(r.actor,interrupt)))
const later=actor=>engineerPair(actor,true).map(j=>({...j,id:j.id.replace('-resume-','-clear20-'),pauseAfter:8}))
const commanders=engineerRoster.filter(r=>r.land&&(
  /0001$/.test(r.actor)&&r.actor!=='uel0001'||/0301$/.test(r.actor)||r.actor==='ual0301_engineer'))
const presets=engineerRoster.filter(r=>r.land&&r.actor.includes('_')&&r.actor!=='ual0301_engineer')
const stalled=['ual0301_rambo','ual0301_shieldcombat','uel0301_bubbleshield','uel0301_rambo']
export const engineerFamilies={engineerPilot,engineers,
  engineerTiming:later('xsl0309'),
  engineerVariantsPilot:['uel0001','url0301','ual0301_engineer','xel0209','xrb0304'].flatMap(id=>engineerPair(id,true)),
  engineerCommanders:commanders.flatMap(r=>r.rate===10?engineerPair(r.actor,true):later(r.actor)),
  engineerPresetsA:presets.slice(0,12).flatMap(r=>later(r.actor)),
  engineerPresetsB:presets.slice(12).flatMap(r=>later(r.actor)),
  engineerTurrets:['xrb0104','xrb0204'].flatMap(later),
  engineerIsolated:['xrb0104','xrb0204','xrb0304'].flatMap(id=>engineerPair(id,false)
    .map(j=>({...j,id:j.id.replace('-finish-','-isolated-'),start:6,isolated:true}))),
  engineerPower:stalled.flatMap(later).map(j=>({...j,id:j.id.replace('-clear20-','-power-'),powered:true})),
  engineerEarly:['url0301_engineer','xsl0301_engineer','xsl0301_missile'].flatMap(id=>engineerPair(id,true)),
  engineerRest:engineers.filter(j=>!engineerPilot.some(p=>p.id===j.id))}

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

export function service({actor='url0105',start=12,pauseAfter,idleTicks,probe=false,field='flat',cap=400,
  engineer=false,isolated=false,powered=false}={}) {
  assert.equal(typeof engineer,'boolean')
  const variant=engineer?engineerRoster.find(r=>r.actor===actor&&r.route):null
  assert(engineer?variant:Object.hasOwn(serviceRoutes,actor))
  assert.equal(field,'flat')
  assert.equal(typeof probe,'boolean')
  assert(Number.isSafeInteger(start) && start>5)
  assert(Number.isSafeInteger(cap) && cap<=900)
  const plan={kind:'service',field,actor,target:'ueb1101',probe,start,cap,
    ...(engineer?{engineer,rate:variant.rate,route:variant.route,chains:variant.chains,emissions:variant.emissions}:serviceRoutes[actor])}
  if(variant&&!variant.regular)plan.observeRate=true
  assert.equal(typeof isolated,'boolean')
  if(isolated){
    assert(engineer&&/^xrb0[123]04$/.test(actor)&&start===6&&pauseAfter===undefined)
    plan.spacing=36
  }
  assert.equal(typeof powered,'boolean')
  if(powered){
    assert(engineer&&stalled.includes(actor)&&start===12&&pauseAfter===8&&idleTicks===34)
    plan.powered=true
  }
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

function scenario({actor,target,probe,cap,start,clear,resume,route,observeRate,spacing=20,powered}) {
  const z=(96-2*spacing)+'+'+spacing+'*i'
  const support=powered?`
    place('urb1301',1,48,96)
    place('urb1301',1,48,116)`:''
  const rate=indent=>observeRate?`
${indent}for i,u in ipairs(units) do mark('actor',identity(u),i,u:GetUnitId(),u:GetBuildRate()) end`:''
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
        local u=site[${z}]
        mark('site',identity(u),i,u and u:GetArmy() or -1,u and u:GetHealth() or -1)
    end
end${probe?observer(route):''}
local function run()
    WaitTicks(5)
    local owner=GetArmyBrain(1)
    local units={}
    local targets={}
    for i=1,3 do units[i]=place('${actor}',1,96,${z}) end
    for i=1,3 do targets[i]=place('${target}',i==3 and 2 or 1,100,${z}) end${support}${rate('    ')}
    targets[1]:SetHealth(units[1],300)
    mark('damage',identity(targets[1]),targets[1]:GetHealth())
    local take=math.min(150,owner:GetEconomyStored('MASS'))
    owner:TakeResource('MASS',take)
    mark('space',take,owner:GetEconomyStored('MASS'))
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==${start} then${rate('            ')}
            orders(units,targets)${clear===undefined?'':`
        elseif t==${clear} then${rate('            ')}
            for i,u in ipairs(units) do
                mark('clear',identity(u),i)
                IssueClearCommands({u})
            end
        elseif t==${resume} then${rate('            ')}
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
