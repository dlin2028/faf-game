import assert from 'node:assert/strict'
import { isLift, liftCounts } from './lift.mjs'
import { table } from './tables.mjs'

const spec=p=>table(new URL('../../spec/'+p+'.tsv',import.meta.url))
const transports=new Map(spec('reference/fixtures/T306/transport').map(r=>[r.id,r]))
// Only pre-existing single-rider observations inform the plan. DEL0204 was unobserved.
const priorSeats = {
  uel0303:'Attachpoint_Lrg_01',ual0303:'Attachpoint_Lrg_01',
  xsl0101:'Right_Attachpoint05',xsl0104:'Right_Attachpoint05',url0303:'Attachpoint_Lrg_01'
}
const actions=spec('v2/attachments/actions')
const staticLand = new Map(spec('reference/fixtures/T544/plan').map(r => [r.id,r]))
const numbers = values => values.split(',').map(Number)
const requests={
  ...Object.fromEntries([...staticLand].map(([unit,r]) => [unit,numbers(r.endpoints)])),
  uel0303:[14],xsl0101:[8],xsl0104:[18],del0204:[12,17],ual0303:[11],
  url0303:[16,17,18,19,20,21,22,23],url0106:[4],xal0305:[14],xsl0304:[12,13],
  xsl0305:[2,3],xrl0305:[11,12,13,14,15,16,17,18],xrl0302:[6,7,8,9,10]
}
const second=['xsl0101','xsl0104','del0204','ual0303']

function pair(unit,prelude,seed=422){
  return [false,true].map(probe=>({
    id:'cargo-'+seed+'-'+unit+'-'+prelude+'-'+(probe?'p':'a'),
    kind:'sink',water:true,subject:'drop',unit,field:'flat',seed,prelude,probe
  }))
}
const alternateRiders=(prefix,unit)=>Object.fromEntries(
  Array.from({length:9},(_,n)=>[prefix+n,pair(unit,n)]))
const staticPair=n=>pair('url0306',n,424)
const folds=Array.from({length:17},(_,i)=>pair('ual0303',i,437))
function carriers(carrier,losses){
  return losses.flatMap(n=>pair('ual0303',n,444).map(p=>({
    ...p,carrier,id:'carrier-444-'+carrier+'-'+n+'-'+(p.probe?'p':'a')
  })))
}
function carrierSelections(){
  const plans=[['ura0104','url0106',0],['ura0104','url0303',1],['uea0104','xsl0101',0]]
  return plans.flatMap(([carrier,unit,n])=>pair(unit,n,584).map(p=>({
    ...p,carrier,id:'carrier-584-'+carrier+'-'+unit+'-'+n+'-'+(p.probe?'p':'a')
  })))
}
const losses=folds.map((_,i)=>i)
function liftJobs(seed) {
  return carriers('ura0104',liftCounts(seed)).map(row=>({
    ...row,seed,id:row.id.replace('carrier-444-','lift-'+seed+'-')
  }))
}
export const cargoFamilies={
  carrierLift:liftJobs(604),
  liftTimers:liftJobs(607),
  carrierSelection:carrierSelections(),
  carrierPilot:[...carriers('ura0104',[9,6]),...carriers('uea0104',[0,1])],
  carrierReverse:carriers('uea0104',losses.slice(2)),
  carrierLand:carriers('ura0104',losses.filter(n=>n!==6&&n!==9)),
  foldPilot:folds.slice(0,2).flat(),foldTimers:folds.slice(2).flat(),
  staticPilot:[...staticPair(0),...staticPair(1)],
  staticScouts:Array.from({length:11},(_,i)=>staticPair(2+i)).flat(),
  cargoPilot:[...pair('uel0303',0),...pair('uel0303',1)],
  cargoSeraphim:[2,3].flatMap(n=>pair('xsl0104',n)),
  ...Object.fromEntries([4,5,6,7,8].map(n=>['cargoSeraphim'+n,pair('xsl0104',n)])),
  ...alternateRiders('cargoLight','url0106'),
  ...alternateRiders('cargoHeavy','xal0305'),
  ...alternateRiders('cargoWalker','xsl0304'),
  ...Object.fromEntries([...staticLand.keys()].flatMap(unit =>
    Object.entries(alternateRiders('cargo'+unit.toUpperCase(),unit)))),
  ...alternateRiders('cargoXSL0305','xsl0305'),
  ...alternateRiders('cargoXRL0305','xrl0305'),
  ...alternateRiders('cargoXRL0302','xrl0302'),
  ...Object.fromEntries(Array.from({length:7},(_,i)=>['cargoXSL0101'+(i+2),pair('xsl0101',i+2)])),
  cargoCybranThree:pair('url0303',3),
  cargoCybran:[...pair('url0303',0),...pair('url0303',1)],
  cargoLand:second.flatMap(unit=>pair(unit,0)),
  cargoLandScout:second.filter(unit=>unit!=='del0204').flatMap(unit=>pair(unit,1)),
  ...Object.fromEntries(Array.from({length:7},(_,i)=>['cargoScout'+(i+2),pair('uel0303',i+2)]))
}

export function cargoPlan({unit,seed,probe,field,prelude,subject,id},parents){
  const staticRider=seed===424,held=seed===437
  assert(field==='flat'&&subject==='drop')
  if(held)assert.equal(unit,'ual0303')
  else assert(staticRider?unit==='url0306':seed===422&&Object.hasOwn(requests,unit))
  assert.equal(typeof probe,'boolean')
  assert(Number.isSafeInteger(prelude)&&prelude>=0&&prelude<=(held?16:staticRider?12:8))
  assert.equal(id,pair(unit,prelude,seed)[+probe].id)
  const carrier=staticRider?'ura0107':'ura0104'
  const size=+transports.get(unit).transportClass
  assert([1,2,3].includes(size)&&+transports.get(carrier)[['small','medium','large'][size-1]]>0)
  const slots=new Set()
  const targets=held?[13,14]:staticRider?parents.keys():requests[unit]
  for(const target of targets){
    for(let n=target;n!==-1;n=parents[n]){
      assert(Number.isInteger(parents[n])&&parents[n]<n)
      slots.add(n)
    }
  }
  const route=[...slots].sort((a,b)=>a-b)
  assert.equal(route[0],0)
  if(held)assert.deepEqual(route,[0,4,5,9,10,13,14])
  const clips=actions.filter(r=>r.id===unit&&/AnimationDeath|TransportAnimation/.test(r.roles))
    .map(({group,clip,frames,secondsBits,roles})=>({
      group:+group,clip,frames:+frames,secondsBits,role:roles.includes('TransportAnimation')?'fold':'death'
    }))
  const land=staticLand.get(unit)
  if(land){
    assert.deepEqual(parents,numbers(land.refParents))
    assert.deepEqual(route,numbers(land.route))
    assert.equal(size,+land.class)
    assert.equal(clips.length,0)
  }else if(staticRider){
    assert.deepEqual(parents,[-1,0,1,1,1,2,3,4,0,0,0,1])
    assert.equal(clips.length,0)
    assert.equal(size,2)
  }else if(unit==='xrl0302'){
    assert.deepEqual(clips.map(c=>[c.role,c.group]),[['fold',335]])
    assert.equal(size,1)
  }else assert(clips.some(c=>c.role==='death'))
  return {kind:'sink',water:true,carried:true,subject,unit,seed,field,probe,prelude,parents,
    ...(land?{staticModel:land.model,watchedSlots:numbers(land.differentSlots)}:{}),
    ...(staticRider?{staticModel:'/units/url0306/url0306_lod0.scm'}:{}),
    carrier,size,priorSeat:priorSeats[unit]??null,route,clips,cap:500,at:250,x:112,z:204,heading:0}
}

export function carrierPlan(options,parents) {
  const {carrier,prelude,probe}=options
  assert(['ura0104','uea0104'].includes(carrier))
  if(isLift(options.seed)){
    assert.deepEqual(options,liftJobs(options.seed).find(r=>r.id===options.id))
    const base=carrierPlan(carriers(carrier,[prelude])[+probe],parents)
    return {...base,seed:options.seed,at:136}
  }
  const selection=options.seed===584
  const expected=selection?carrierSelections().find(r=>r.id===options.id):carriers(carrier,[prelude])[+probe]
  assert.deepEqual(options,expected)
  const {unit}=expected
  const base=cargoPlan(pair(unit,prelude,selection?422:437)[+probe],parents(unit))
  const carrierParents=parents(carrier)
  assert.equal(carrierParents.length,carrier==='ura0104'?59:76)
  assert(+transports.get(carrier).large>0)
  return {...base,carrier,carrierParents,seed:options.seed,priorSeat:carrier==='ura0104'?base.priorSeat:null}
}

export function cargoHooks({probe,prelude,route,carrierParents,carrier}){
  let hooks=`
    local function checkCargo()
        local member=false
        for _,r in ipairs(plane:GetCargo()) do
            if r:GetEntityId()==id then member=true end
        end
        local parent=unit:GetParent()
        mark('carry',id,parent and parent:GetEntityId() or -1,unit:IsUnitState('Attached'),
            unit:GetCurrentLayer(),member,unit:GetHealth(),unit:GetFractionComplete())
    end`+(probe?`
    local function timing(clock)
        if clock then
            local ok,t,r,d=pcall(function()
                return clock:GetAnimationTime(),clock:GetRate(),clock:GetAnimationDuration()
            end)
            if ok and t and r and d then return t,r,d end
        end
        return '-','-','-'
    end
    local function watch()
        local a,b,c=unit:GetPositionXYZ()
        local q=unit:GetOrientation()
        local parent=unit:GetParent()
        local seconds,rate,duration=timing(unit.DeathAnimManip)
        local fold,speed,length=timing(unit.TransAnimation)
        mark('rider',id,parent and parent:GetEntityId() or -1,unit:IsUnitState('Attached'),
            unit:GetCurrentLayer(),a,b,c,q[4],q[1],q[2],q[3],seconds,rate,duration,fold,speed,length)
        for _,s in ipairs({${route.join(',')}}) do
            local x,y,z=unit:GetPositionXYZ(s)
            local dx,dy,dz=unit:GetBoneDirection(s)
            mark('control',id,s,x,y,z,dx,dy,dz)
        end
    end`:'')
  if(probe&&carrierParents)hooks+=`
    local function observeFlight(serial)
        local a,b,c=timing(plane.${carrier==='ura0104'?'OpenAnim':'LandingAnimManip'})
        local d,e,f=timing(${carrier==='ura0104'?'plane.AnimManip':'nil'})
        mark('flight',plane:GetEntityId(),serial,a,b,c,d,e,f)
    end`
  const site=prelude>8?'80+16*(n>8 and n-8 or n),16,n>8 and 80 or 64':'80+16*n,16,64'
  let before=(prelude?`
        if t==6 then
            for n=1,${prelude} do
                local scout=CreateUnit('uel0101',1,${site},0,0,0,1,'Land')
                scout:SetFireState('1')
                local actor,layer=scout:GetEntityId(),scout:GetCurrentLayer()
                local x,y,z=scout:GetPositionXYZ()
                scout:Kill()
                mark('prelude',actor,'uel0101',layer,x,y,z)
            end
        end`:'')+(probe?'\n        if not unit:BeenDestroyed() then watch() end':'')
  if(probe&&carrierParents)before+='\n        if not plane:BeenDestroyed() then observeFlight(0) end'
  return {hooks,before,check:'\n            checkCargo()'}
}
