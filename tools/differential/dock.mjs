import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const fixture=name=>table(new URL('../../spec/reference/fixtures/T410/'+name+'.tsv',import.meta.url))
const pools=fixture('class-seats')
const providers=[...new Set(pools.map(p=>p.id))]
const riders=fixture('riders')
const eligible=riders.filter(r=>r.setup==='ordinary'||r.setup==='use-empty')
export const dockAircraft=id=>eligible.find(r=>r.id===id)
export const dockBlocked=riders.filter(r=>!eligible.includes(r)).map(({id,traits})=>({id,traits}))
export const dockRegistry={registered:providers.length+riders.length,providerClasses:pools.length,blocked:dockBlocked}
const points=Map.groupBy(['pads','pads-extra','pads-large','aircraft-roots'].flatMap(fixture),r=>r.id)

export function dockPoint(id,slot) {
  const actor=points.get(id)
  const point=actor.find(p=>+p.slot===slot)
  assert(point,`${id} lacks slot ${slot}`)
  const path=[slot]
  let next=point
  while(+next.parent!==-1) {
    const parent=+next.parent
    assert(!path.includes(parent),`${id} cyclic slot ${slot}`)
    next=actor.find(p=>+p.slot===parent)
    assert(next,`${id} lacks parent ${parent}`)
    path.unshift(parent)
  }
  assert.equal(path[0],0)
  return {slot,selector:point.selector,path}
}
export const dockSlot=(id,selector)=>points.get(id).find(p=>p.selector===selector)?.slot

const visits=(unit,rider='uea0102',seed=410)=>[false,true].map(probe=>({
  kind:'dock',field:'beach',id:'dock-'+seed+'-'+unit+(unit==='ueb5202'&&rider==='uea0102'?'':'-'+rider)+'-'+(probe?'p':'a'),
  seed,unit,probe,rider
}))

export const dockFamilies={
  dockPilot:visits('ueb5202'),
  dockVariants:['uea0102','uaa0102'].flatMap(rider=>['uab5202','urs0202'].flatMap(u=>visits(u,rider)))
    .concat(visits('ueb5202','uaa0102')),
  dockProviders:[
    ...visits('urb5202','ura0102'),...visits('xsb5202','xsa0103'),...visits('uel0401','uea0304'),
    ...visits('ueb5202','uea0203'),...visits('uab5202','uaa0101'),...visits('urs0202','uaa0304')
  ]
}

function remainingFamilies() {
  const planned=Object.values(dockFamilies).flat().filter(job=>!job.probe)
  const count=(key,value)=>planned.filter(job=>job[key]===value).length
  const least=(actors,key)=>actors.reduce((a,b)=>count(key,b)<count(key,a)?b:a)
  const dockClasses=[]
  for(const {id, class:size} of pools) {
    const options=eligible.filter(r=>r.class===size).map(r=>r.id)
    if(planned.some(job=>job.unit===id&&options.includes(job.rider)))continue
    const pair=visits(id,least(options,'rider'))
    planned.push(pair[0])
    dockClasses.push(...pair)
  }
  const rest=eligible.filter(r=>!count('rider',r.id)).map(r=>{
    const pair=visits(least(providers,'unit'),r.id)
    planned.push(pair[0])
    return pair
  })
  const split=Math.ceil(rest.length/2)
  return {dockClasses,dockRosterA:rest.slice(0,split).flat(),dockRosterB:rest.slice(split).flat()}
}
Object.assign(dockFamilies,remainingFamilies())

const extended=[],complete=[...dockFamilies.dockPilot,...dockFamilies.dockVariants]
for(const family of ['dockProviders','dockClasses','dockRosterA','dockRosterB']){
  const jobs=dockFamilies[family]
  dockFamilies[family+'Complete']=jobs.filter(j=>j.unit!=='uel0401')
  complete.push(...dockFamilies[family+'Complete'])
  for(const j of jobs)if(j.unit==='uel0401')
    extended.push({...j,id:j.id.slice(0,-2)+'-long'+j.id.slice(-2),long:true})
}
dockFamilies.dockLongPilot=extended.slice(0,2)
dockFamilies.dockLongRest=extended.slice(2)
dockFamilies.dockComplete=complete.concat(extended)
dockFamilies.dockReportRepeat=dockFamilies.dockClassesComplete.filter(j=>j.unit==='ueb5202'&&j.rider==='uea0103')
dockFamilies.dockApproach=['uaa0302','uea0302'].flatMap(rider=>visits('urs0202',rider))
const supplyCases=(jobs,power)=>jobs.map(j=>({...j,id:j.id.replace('-long-','-'+power+'-'),power}))
dockFamilies.dockPower=['grid','generator'].flatMap(power=>supplyCases(dockFamilies.dockLongPilot,power))
dockFamilies.dockFundedRest=supplyCases(dockFamilies.dockLongRest,'generator')

export function dock({field,unit,seed,probe,rider,long=false,power}) {
  assert(field==='beach'&&seed===410&&typeof probe==='boolean')
  assert(typeof long==='boolean'&&(!long||unit==='uel0401'))
  if(power!==undefined)assert(long&&(power==='generator'||power==='grid'&&rider==='uea0304'))
  const aircraft=dockAircraft(rider)
  assert(aircraft,'ineligible staging aircraft '+rider)
  const pool=pools.find(p=>p.id===unit&&p.class===aircraft.class)
  assert(pool,'missing staging pool '+unit)
  const berths=pool.physicalOrder.split(',').map(Number)
  assert.equal(berths[0],+aircraft[unit])
  const padSlots=[...new Set(berths.flatMap(slot=>dockPoint(unit,slot).path))]
  const airSlots=dockPoint(rider,+aircraft.root).path
  const damage=+aircraft.trialDamage
  assert(damage>0&&damage<+aircraft.maxHP)
  const [layer,y,z]=unit==='urs0202'?['Water',12,192]:['Land',16,96]
  const plan={kind:'dock',seed,field,unit,probe,rider,layer,cap:long?900:450,x:128,y,z,berths,
    padSlots,airSlots,damage,load:10}
  if(power)plan.power=power
  const generator=power==='generator'?"\n    spawn('urb1301',48,16,96,'Land')":''
  const bank=power?'\n    local brain=GetArmyBrain(1)':''
  const supply=power?`
        mark('supply',pad:GetEntityId(),brain:GetEconomyStored('ENERGY'),brain:GetEconomyIncome('ENERGY'),
            brain:GetEconomyRequested('ENERGY'),brain:GetEconomyUsage('ENERGY'))`:''
  const empty=aircraft.setup==='use-empty'?"\n            mark('empty',air,table.getn(plane:GetCargo()))":''
  const open=long?'\n    local observing=true':''
  const guard=long?'\n        if not observing then return end':''
  const close=long?'\n    observing=false':''
  const watch=probe?`
    local function sample(actor,slots)
        local id=actor:GetEntityId()
        local x,y,z=actor:GetPositionXYZ()
        local q=actor:GetOrientation()
        mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
        for _,slot in ipairs(slots) do
            local a,b,c=actor:GetPositionXYZ(slot)
            local i,j,k=actor:GetBoneDirection(slot)
            mark('point',id,slot,a,b,c,i,j,k)
        end
    end`:''
  const readings=probe?`
        sample(pad,{${plan.padSlots.join(',')}})
        sample(plane,{${plan.airSlots.join(',')}})`:''
  const script=`local setup=import('/lua/sim/ScenarioUtilities.lua')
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
local function spawn(name,x,y,z,layer)
    local actor=CreateUnit(name,1,x,y,z,0,0,0,1,layer)
    actor:SetFireState('1')
    local a,b,c=actor:GetPositionXYZ()
    mark('spawn',actor:GetEntityId(),name,actor:GetCurrentLayer(),a,b,c)
    return actor
end
local function run()
    WaitTicks(5)
    local pad=spawn('${unit}',${plan.x},${y},${z},'${layer}')
    local plane=spawn('${rider}',${plan.x},${y+14},${z-30},'Air')
    local air=plane:GetEntityId()${generator}${bank}${open}
    pad:AddOnTransportAttachCallback(function(owner,seat,actor)${guard}
        mark('attach',actor:GetEntityId(),owner:GetEntityId(),seat)
    end)
    pad:AddOnTransportDetachCallback(function(owner,seat,actor)${guard}
        mark('detach',actor:GetEntityId(),owner:GetEntityId(),seat)
    end)${watch}
    while true do
        local tick=GetGameTick()
        if tick==9 then
            mark('damage',air,plane:GetHealth(),plane:GetMaxHealth(),${plan.damage})
            Damage(pad,plane:GetPosition(),plane,${plan.damage},'Normal')
        elseif tick==${plan.load} then${empty}
            mark('load',air,pad:GetEntityId())
            IssueTransportLoad({plane},pad)
        end
        mark('service',air,plane:GetHealth(),plane:GetMaxHealth(),plane:GetFuelRatio(),
            plane:IsUnitState('Attached'),plane:IsUnitState('Refueling'),table.getn(pad:GetCargo()),plane:GetCurrentLayer())${supply}${readings}
        if tick==${plan.cap-1} then break end
        WaitTicks(1)
    end${close}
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
  return {plan,script}
}
