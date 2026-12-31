import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isLift } from './lift.mjs'
import { waterScript } from './sink.mjs'
import { cargoFamilies, cargoPlan, carrierPlan } from './cargo-water.mjs'

function table(file) {
  const rows=readFileSync(new URL('../../spec/'+file+'.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/)
  const keys=rows.shift().split('\t')
  return rows.map(row=>{
    const v=row.split('\t')
    assert.equal(v.length,keys.length,file)
    return Object.fromEntries(keys.map((k,i)=>[k,v[i]]))
  })
}
const roster=new Map(table('v2/attachments/roster').map(r=>[r.id,r]))
const controls=Map.groupBy(table('v2/attachments/controls'),r=>r.key)
const naval=table('reference/fixtures/T306/capabilities').filter(r=>r.naval==='1'&&r.motion!=='RULEUMT_None')
const riders=['drl0204','ual0106','del0204']
const eligible=new Set([...riders,...naval.map(r=>r.id)])
const focus=['ues0201',...riders,'xes0102','xss0201','uas0103','urs0201']
const key=r=>r.model+'@'+r.scaleBits
const sources=new Map([...roster.values()].filter(u=>controls.has(u.id)).map(u=>[key(u),u.id]))

function parents(id) {
  const r=roster.get(id)
  const rows=controls.get(id)??controls.get(sources.get(key(r)))
  assert(rows?.length>0 && rows.length===+r.count,id+' missing control path')
  return rows.map(({slot,parent},i)=>{
    assert(+slot===i && Number.isInteger(+parent) && (i ? +parent>=0 && +parent<i : +parent===-1))
    return +parent
  })
}

function stream(seed,unit) {
  let s=seed
  for(const ch of unit)s=Math.imul(s^ch.charCodeAt(0),16777619)>>>0
  return n=>{
    s=(Math.imul(1664525,s)+1013904223)>>>0
    return Math.floor(s*n/4294967296)
  }
}

function checkSeed(seed) {
  assert(Number.isInteger(seed) && seed>=0 && seed<=0xffffffff,'expected an unsigned 32-bit water seed')
}

const shipZ=[164,156,176,192]
export const scoutLimit=16
const aircraftLimit=8

const airCases=Array.from({length:aircraftLimit+1},(_,prelude)=>[false,true].map(probe=>({
  id:'air-water-407-'+prelude+'-'+(probe?'p':'a'),kind:'sink',subject:'aircraft',
  water:true,unit:'xsa0303',field:'beach',seed:407,probe,prelude
})))
const air421Parents=new Map([
  ['xsa0304',[-1,0,0,0,0,0]],
  ['ura0401',[-1,...Array(12).fill(0),1,2,3,4,5,6,7,8,9,10,11,12,...Array(8).fill(0),19,20,20,21,22,23,24,24]]
])
const air507Parents=new Map([
  ['xea3204',[-1,0,0,0,2,1,3,4]],
  ['xea0002',[-1,0,1,1,1,1,1,1,1,1,2,7,9,10,12,3,4,11]],
  ['daa0206',[-1,0,1,1]],
  ['xsa0402',[-1,0,0,0,0,0,0,0,0,0,0,1]]
])
function variations(unit,first,last,seed=421) {
  return Array.from({length:last-first+1},(_,i)=>i+first).flatMap(prelude=>[false,true].map(probe=>({
    id:'air-water-'+seed+'-'+unit+'-'+prelude+'-'+(probe?'p':'a'),kind:'sink',subject:'aircraft',
    water:true,unit,field:'beach',seed,probe,prelude
  })))
}
export const airWaterFamilies={
  airShellSearch:variations('xea0002',6,scoutLimit,508),
  airShells:variations('xea0002',2,5,508),
  airGuard:variations('xea3204',0,1,508),
  airLosses:[...air507Parents.keys()].flatMap(unit=>variations(unit,0,1,507)),
  trailPilot:variations('ura0302',0,1,437),trailTimers:variations('ura0302',2,16,437),
  airWaterPilot:airCases[0],airWaterScouts:airCases.slice(1).flat(),
  impactPilot:[...air421Parents.keys()].flatMap(unit=>variations(unit,0,1)),
  impactXsa:variations('xsa0304',2,16),
  impactUra:variations('ura0401',2,16)
}

const hoverPairs = counts=>counts.flatMap(prelude=>[false,true].map(probe=>({
  id:'hover-593-ual0205-'+prelude+'-'+(probe?'p':'a'),kind:'sink',subject:'hover',
  water:true,unit:'ual0205',field:'flat',seed:593,probe,prelude
})))

export function water(options) {
  const {unit,seed,probe,field,prelude,subject,id}=options
  if(subject==='hover'||id?.startsWith('hover-593-')){
    assert.deepEqual(options,hoverPairs([0,1,2,3,4]).find(r=>r.id===id))
    const plan={kind:'sink',water:true,subject,unit,seed,field,probe,prelude,parents:parents(unit),
      cap:500,at:10,x:112,z:192,heading:0}
    assert.deepEqual(plan.parents,[-1,0,0,1,1,1,2,2,2,5,8,0,9,9,10,10,10])
    return {plan,script:waterScript(plan)}
  }
  if(subject==='drop'&&(isLift(seed)||(seed===444||seed===584)&&id.startsWith('carrier-'))){
    const plan=carrierPlan(options,parents)
    return {plan,script:waterScript(plan)}
  }
  if(/^cargo-(422|424|437)-/.test(id)){
    const plan=cargoPlan({unit,seed,probe,field,prelude,subject,id},parents(unit))
    return {plan,script:waterScript(plan)}
  }
  if(subject==='aircraft'){
    const legacy=seed===407 && unit==='xsa0303'
    const trail=seed===437 && unit==='ura0302'
    const expected=seed===421?air421Parents.get(unit):(seed===507||seed===508)?air507Parents.get(unit):null
    assert(field==='beach' && (legacy || trail || expected))
    if(!legacy)assert.equal(id,'air-water-'+seed+'-'+unit+'-'+prelude+'-'+(probe?'p':'a'))
    assert(Number.isInteger(prelude)&&prelude>=0&&prelude<=(legacy?aircraftLimit:scoutLimit))
    assert.equal(typeof probe,'boolean')
    const plan={kind:'sink',water:true,subject,unit,seed,field,probe,prelude,parents:parents(unit),
      cap:450,at:5,x:128,y:12.5,z:192,heading:0}
    assert.deepEqual(plan.parents,legacy ? [-1,0,0,0,0,0,0] : trail ? [-1,0,0,0,0] : expected)
    return {plan,script:waterScript(plan)}
  }
  assert(eligible.has(unit),'unsupported water actor')
  checkSeed(seed)
  assert.equal(typeof probe,'boolean')
  const drop=riders.includes(unit),next=stream(seed,unit)
  assert.equal(field,drop?'flat':'beach')
  const heading=next(4)
  const plan={kind:'sink',water:true,subject:drop?'drop':'ship',unit,seed,field,probe,parents:parents(unit),
    cap:drop?430:450,at:drop?222+next(40):10+next(16),x:80+next(97),
    z:drop?204:[156,164,176,192][next(4)],heading:drop?0:heading}
  if(prelude!==undefined) {
    assert(!drop && Number.isInteger(prelude) && prelude>=1 && prelude<=scoutLimit,'invalid scout count before ship kill')
    plan.prelude=prelude
    plan.z=shipZ[(prelude-1)%shipZ.length]
  }
  return {plan,script:waterScript(plan)}
}

function pair(unit,seed,field=riders.includes(unit)?'flat':'beach') {
  return [false,true].map(probe=>({
    id:'water-'+seed+'-'+unit+'-'+(probe?'p':'a'),kind:'sink',water:true,unit,seed,field,probe,
  }))
}

// Replay the original windows independently of any later inventory or ranking.
const windows=table('reference/fixtures/T374/windows')
export const waterFamilies=Object.fromEntries([370,371,373].map(n=>[
  'water'+n,windows.filter(r=>+r.window===n).flatMap(r=>pair(r.unit,3840,r.field)),
]))
function navalLosses(...counts) {
  return counts.flatMap(prelude=>['ues0302','urs0303','urs0201','xss0302'].flatMap(unit=>
    pair(unit,395).map(r=>({
      ...r,prelude,id:'water503-395-'+prelude+'-'+unit+'-'+(r.probe?'p':'a')
    }))))
}

Object.assign(waterFamilies,cargoFamilies,{
  hoverLoss:hoverPairs([0]),
  hoverLossScouts:hoverPairs([1,2,3,4]),
  navalLosses:navalLosses(4,5),
  navalLossesMore:navalLosses(6,7)
})

export function planWater(audit,pin,seed,{offset=0,batches=6}={}) {
  checkSeed(seed)
  assert.equal(audit.units.length,675)
  assert.equal(eligible.size,45)
  assert.equal(new Set(audit.units.map(r=>r.id)).size,roster.size)
  assert(Number.isSafeInteger(offset)&&offset>=0&&offset<eligible.size)
  assert(Number.isSafeInteger(batches)&&batches>0&&batches<=eligible.size)
  const actions=Map.groupBy(audit.actions,r=>r.id)
  const decisions=audit.units.map(u=>{
    const id=u.id
    assert(roster.has(id))
    if(!eligible.has(id))return {id,state:'outside'}
    assert(!u.blocked.length && u.model===roster.get(id).model,id)
    const candidates=(actions.get(id)??[]).filter(t=>/death|sink|fold/i.test(t.path))
    const gaps=candidates.filter(a=>a.differing || a.timing==='missing')
    const rank=focus.indexOf(id)
    // A group witness may belong to a different path. '-' records no read.
    const observed=gaps.filter(a=>a.pathRead && a.pathRead!=='-').map(a=>a.group)
    const priority=rank>=0 ? rank : observed.length ? 8 : gaps.length||u.structuralGroups.length ? 9 : 10
    return {id,state:'eligible',priority,observed,controls:parents(id).length,
      groups:gaps.map(a=>a.group),tie:stream(seed,id)(4294967296)}
  })
  const ranked=decisions.filter(d=>d.state==='eligible')
    .sort((a,b)=>a.priority-b.priority || a.tie-b.tie || (a.id<b.id?-1:1))
  assert.equal(ranked.length,eligible.size)
  ranked.forEach((d,i)=>{d.offset=i})
  const scheduled=ranked.slice(offset,offset+batches)
  const cases=scheduled.flatMap(d=>{
    d.state='scheduled'
    return pair(d.id,seed)
  })
  return {cases,selection:{pin,seed,offset,batches,eligible:eligible.size,scheduled:scheduled.length,decisions}}
}
