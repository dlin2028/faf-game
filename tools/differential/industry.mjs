import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { planIndustry, planMobileFactories, planSupportFactories, planUpgrades, planYards, slotCounts } from './industry-plan.mjs'
import { clearanceCases, arrivalCases, yardCases, clearancePlan, clearanceProbe } from './factory-clearance.mjs'
import { mobileFactory } from './mobile-factory.mjs'
import { eggFamilies, eggProductionCase } from './egg-production.mjs'
import { hqCases,hqPlan,hqLife,hqProbe } from './headquarters.mjs'

const {batches}=planIndustry()
const yards=planYards()
const upgrades=planUpgrades()
const support=planSupportFactories()
const mobile=planMobileFactories()
const pilot=new Set(['flat-1','beach-1','held'])
const pairs=groups=>groups.flatMap(({batch,field})=>[false,true].map(probe=>({
  id:'industry-'+batch+'-'+(probe?'p':'a'),kind:'industry',batch,field,probe,
})))
const paired=pairs(batches)
function isolate({batch,field},only,short){
  return [false,true].map(probe=>({
    id:'industry-'+batch+'-'+only+'-'+(short?'short-':'')+(probe?'p':'a'),
    kind:'industry',batch,field,only,short,probe,
  }))
}
export const industryFamilies={
  hq785:hqCases,
  ...eggFamilies,
  supportProduction:pairs(support),
  supportPilot:pairs(support.filter(t=>t.batch.includes('seraphim'))),
  supportRest:pairs(support.filter(t=>!t.batch.includes('seraphim'))),
  factoryClearance:clearanceCases,
  factoryArrival:arrivalCases,
  yardClearance:yardCases,
  industry:paired,
  industryPilot:paired.filter(o=>pilot.has(o.batch)),
  industryRest:paired.filter(o=>!pilot.has(o.batch)),
  industrySingle:batches[0].routes.flatMap(r=>isolate(batches[0],r.source,true)),
  industryYards:pairs(yards),
  industryUpgrades:pairs(upgrades),
  mobileStill:pairs(mobile.filter(r=>!r.moving)),
  mobileMove:pairs(mobile.filter(r=>r.moving)),
}

export function checkIndustryPlan(job){
  const {id,kind,batch,field,probe,only,short}=job
  const options={id,kind,batch,field,probe}
  if(only!==undefined)Object.assign(options,{only,short})
  const {plan,script}=industry(options)
  assert.deepEqual(job,{id,...plan,digest:sha256(script)},'stale industry feedback')
}

export function reduceIndustry({job},source){
  checkIndustryPlan(job)
  assert(!job.hq,'headquarters share one schedule')
  assert(!job.egg,'egg production already has one site')
  assert(!job.clearance,'clearance already has one site')
  assert(!job.mobile,'mobile factory case already has one site')
  assert(job.sites.some(s=>s.source===source),'select a source in the prior job')
  return isolate(job,source,false)
}

export function industry(options) {
  const {batch,field,probe,only,short}=options
  if(batch==='hq-785'){
    const plan=hqPlan(options,support)
    return {plan,script:script(plan)}
  }
  if(batch?.startsWith('egg-')||options.id?.startsWith('industry-egg-'))return eggProductionCase(options)
  if(batch?.startsWith('clearance-')||options.id?.startsWith('industry-clearance-')){
    const plan=clearancePlan(options)
    return {plan,script:script(plan)}
  }
  const site=mobile.find(g=>g.batch===batch)
  if(site)return mobileFactory(site,{field,probe,only,short})
  const group=[...batches,...yards,...upgrades,...support].find(g=>g.batch===batch)
  assert(group && group.field===field && typeof probe==='boolean','unknown industry plan')
  const {routes,held=false,hqs=0}=group
  const production=support.includes(group)
  if(production){
    const allowed=only===undefined?pairs([group]):isolate(group,only,false)
    assert.deepEqual(options,allowed[+probe])
  }
  let sites=production?routes.map(({ticks,...site})=>site):routes.map(({source,target,mechanic,role},i)=>({
    source,target,mechanic,x:52+48*i,role:role??['steady','pause','pause',held?'held':'retry'][i],
  }))
  if(only!==undefined){
    const i=sites.findIndex(s=>s.source===only)
    assert(i>=0 && typeof short==='boolean' && !(hqs && short),'unknown isolated source')
    sites=sites.filter((_,n)=>n===i || (i>=hqs && n<hqs))
  }else assert.equal(short,undefined)
  const [y,z,layer]=production?[sites[0].y,502,'Land']:field==='flat'?[16,104,'Land']:[12,192,'Water']
  const orders=sites.flatMap(({mechanic,role},i)=>{
    const n=i+1,actions=[[12,n,mechanic]]
    if(production)actions.unshift([10,n,'rally'])
    if(role!=='steady')actions.push([30,n,'pause'])
    if(role==='pause')actions.push([45,n,'resume'])
    if(role==='retry')actions.push([45,n,'clear'],[76,n,mechanic])
    return actions
  }).sort(([a],[b])=>a-b)
  const cap=short?100:200+50*Math.ceil(Math.max(...routes.map(r=>r.ticks))/50)
  const plan={kind:'industry',batch,field,probe,sites,y,z,layer,orders,cap,slots:slotCounts(sites)}
  if(only!==undefined)Object.assign(plan,{only,short})
  return {plan,script:script(plan)}
}

const watch=`
local function watch(u,id,key)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
    mark('work',id,u:GetBuildRate(),u:GetWorkProgress(),u:IsUnitState('Building'),u:IsUnitState('Upgrading'))
    local a=u:IsUnitState('Upgrading') and u.AnimatorUpgradeManip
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

function script({sites,orders,y,z,layer,slots,probe,cap,clearance,hq}) {
  const heights=sites.some(s=>s.y!==undefined)
  const height=heights?'siteY':y
  const verbose=probe&&clearance
  const commands=orders.map(([tick,site,op])=>{
    const {target,rally=clearance?.rally}=sites[site-1]
    const issue={
      rally:rally&&"IssueFactoryRallyPoint({u},{"+rally.join(',')+"})",
      factory:(hq?"if u:CanBuild('"+target+"') then ":"")+"IssueBuildFactory({u},'"+target+"',1)"+(hq?" end":""),
      upgrade:"IssueUpgrade({u},'"+target+"')",
      pause:'u:SetPaused(true)',resume:'u:SetPaused(false)',
      clear:'IssueClearCommands({u})\n                IssueStop({u})\n                u:SetPaused(false)',
    }[op]
    assert(issue)
    return `        if t==${tick} then
            local u=owners[${site}]
            if u:BeenDestroyed() then
                mark('skip',-1,${site},'${op}','${target}',false)
            else
                mark('order',u:GetEntityId(),${site},'${op}','${target}',u:CanBuild('${target}'))
                ${issue}
            end
        end`
  })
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
local slots={${Object.entries(slots).map(([k,n])=>k+'='+n).join(',')}}
local owners={}
local function spawn(key,x${heights?',siteY':''})
    local u=CreateUnit(key,1,x,${height},${z},0,0,0,1,'${layer}')
    u:SetFireState('1')
    table.insert(owners,u)
    mark('spawn',u:GetEntityId(),key,1,x,${height},${z})
end
local function entity(u)
    return u and u:GetEntityId() or -1
end
${hq?hqLife:''}${probe?(clearance?clearanceProbe(clearance):watch):''}${probe&&hq?hqProbe(sites):''}
local function run()
    WaitTicks(5)
    local b=GetArmyBrain(1)
    b:GiveStorage('ENERGY',1000000)
    b:GiveResource('ENERGY',1000000)
${sites.map(s=>"    spawn('"+s.source+"',"+s.x+(heights?','+s.y:'')+")").join('\n')}
${verbose?'    observe(owners[1])\n':probe&&hq?'    shared()\n':''}    local last={}
    local previous=0
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==5 or math.mod(t,20)==0 then
            b:GiveResource('MASS',1000)
            mark('grant',1000,t==5 and 1000000 or 0)
        end
        local now={}
        local live={}
        local changed=false
        for _,u in ipairs(b:GetListOfUnits(categories.ALLUNITS,false,false)) do
            if not u:BeenDestroyed() and slots[u:GetUnitId()] then
                local id=u:GetEntityId()
                local parent=entity(u:GetParent())
                local building=u:IsBeingBuilt()
                now[id]=tostring(building)..'/'..tostring(parent)
                if last[id]~=now[id] then changed=true end
                table.insert(live,u)
                mark('census',id,u:GetUnitId(),u:GetFractionComplete(),building,u:IsPaused(),entity(u:GetFocusUnit()),parent)${hq?"\n                mark('hid',id,serial(u))":''}
            end
        end
        if table.getn(live)~=previous then changed=true end
        previous=table.getn(live)
        last=now
        mark('frame',table.getn(live))
${probe?`        if ${clearance||hq?'true':'changed or t==5 or (t>=11 and t<=90) or math.mod(t,10)==0 or t=='+(cap-2)} then
            mark('bank',b:GetEconomyStored('MASS'),b:GetEconomyStored('ENERGY'),
                b:GetEconomyIncome('MASS'),b:GetEconomyIncome('ENERGY'),
                b:GetEconomyUsage('MASS'),b:GetEconomyUsage('ENERGY'))
            for _,u in ipairs(live) do
                watch(u,u:GetEntityId(),u:GetUnitId())
            end
        end
`:''}${commands.join('\n')}
        WaitTicks(1)
    end
${verbose?'    running=false\n':''}    mark('end')
end
function OnStart()
    for army=1,2 do
        GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
}
