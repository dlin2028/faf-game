import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { table } from './cases.mjs'
import { fire, fireActor } from './fire.mjs'

const input = p=>table(new URL('../../spec/reference/fixtures/T338/'+p+'.tsv',import.meta.url))
const roster = input('actors')
const catalog = Map.groupBy(input('decisions'),r=>r.id)
const clear = new Set(['single','pilot','isolated','paired'])

function firingPaths(unit,screen,actions) {
  const {model,mounts}=fireActor(unit.id)
  assert.equal(unit.model,model)
  const selected=screen.mounts.split(',').map(Number)
  const changes=new Set(unit.structuralGroups)
  return selected.flatMap(index=>{
    const mount=mounts.find(m=>m.index===index)
    assert(mount && 10>=mount.min && 10<=mount.max,unit.id+' mount '+index)
    return mount.muzzles.map(({rack,muzzle,selector,route})=>{
      // Identify the first unequal ancestor only on this particular
      // muzzle path. A model read does not establish a shot.
      const ancestor=route.map(s=>model+'@'+unit.scale+'#'+s).find(k=>changes.has(k)) ?? null
      const moving=[]
      for(const a of actions) {
        const slot=route.find(i=>a.groups.some(g=>g.slot===i))
        if(slot!==undefined) moving.push({group:a.group,slot,clip:a.path})
      }
      return {index,rack,muzzle,selector,route,ancestor,moving}
    })
  })
}

function assignments(units,actions,draw) {
  assert.equal(units.length,675)
  assert.equal(roster.length,units.length)
  const byActor=Map.groupBy(actions,r=>r.id)
  const decisions=units.map((u,i)=>{
    const a=roster[i]
    assert.equal(a.id,u.id)
    const mounts=catalog.get(a.id) ?? []
    assert.equal(mounts.length,u.weaponCount)
    const decision={index:i,id:a.id,screen:a.decision,reason:a.reason,mounts:mounts.map(m=>({
      index:+m.index0+1,decision:m.decision,reason:m.reason,tap:m.tap,selector:m.selector,prior:m.prior
    }))}
    if (!clear.has(a.decision)) return {...decision,state:'deferred'}
    if (u.blocked.length) return {...decision,state:'blocked',reason:u.blocked.join(', ')}
    const paths=firingPaths(u,a,byActor.get(a.id)??[])
    if (!paths.some(r=>r.route.length)) return {...decision,state:'blocked',reason:'no measured muzzle route'}
    const priority=paths.some(p=>p.ancestor)?0:paths.some(p=>p.moving.length)?1:2
    return {...decision,state:'eligible',paths,priority,tie:draw()}
  })
  return decisions
}

function formation(actors,draw) {
  const pick=items=>items[draw()%items.length]
  const cells=actors.map(({id},i)=>{
    const [x,z]=actors.length===1 ? [92,88] : [44+56*(i%4),i<4?72:120]
    const [dx,dz]=pick([[6,8],[8,6],[-6,8],[-8,6],[6,-8],[8,-6],[-6,-8],[-8,-6]])
    const heading=pick([0,45,90,180,270,315])
    return {id,x,z,dx,dz,heading}
  })
  return {kind:'fire',field:'flat',actors:cells,start:15+draw()%15,cap:200}
}

function pair(key,inputs) {
  fire(inputs) // Validate range, placement and isolation before writing either file.
  return [false,true].map(probe=>({id:key+(probe?'-p':'-a'),...inputs,probe}))
}

export function planFire(audit,pin,seed,{offset=0,batches}={}) {
  assert.match(pin,/^[0-9a-f]{64}$/)
  assert(Number.isInteger(seed) && seed>0 && seed<=0xffffffff,'invalid firing seed')
  assert(Number.isSafeInteger(offset) && offset>=0,'invalid group offset')
  assert(batches===undefined || Number.isSafeInteger(batches) && batches>0,'invalid batch count')
  let state=seed
  const draw=()=>state=(Math.imul(state,1664525)+1013904223)>>>0
  const decisions=assignments(audit.units,audit.actions,draw)
  const queue=decisions.filter(r=>r.state==='eligible')
    .sort((a,b)=>a.priority-b.priority || a.tie-b.tie || a.index-b.index)
  const groups=[]
  const short=[]
  for (const actor of queue) {
    if (['paired','isolated'].includes(actor.screen)) groups.push([actor])
    else short.push(actor)
  }
  for(let i=0;i<short.length;i+=8) groups.push(short.slice(i,i+8))
  const order=new Map(queue.map((r,i)=>[r.id,i]))
  groups.sort((a,b)=>order.get(a[0].id)-order.get(b[0].id))
  assert(offset<groups.length,'group offset outside roster')
  const cases=[]
  for (const [group,members] of groups.entries()) {
    const inputs=formation(members,draw)
    const key='fire-'+seed+'-'+group+'-'+sha256(JSON.stringify(inputs)).slice(0,12)
    for(const d of members)Object.assign(d,{group,key})
    if (group<offset || group-offset>=(batches??groups.length)) continue
    for(const d of members)d.state='scheduled'
    cases.push(...pair(key,inputs))
  }
  const scheduled=queue.filter(r=>r.state==='scheduled').length
  return {cases,selection:{pin,seed,groups:groups.length,offset,batches:cases.length/2,scheduled,
    remaining:queue.length-scheduled,blocked:decisions.filter(r=>r.state==='blocked').length,
    deferred:decisions.filter(r=>r.state==='deferred').length,decisions}}
}

// Keep the arrival clock, actor heading and relative displacement intact.
// Relocate the actor to the central cell, with no competing targets.
export function reduceFire(trial,id) {
  const {job}=trial
  assert.equal(job.kind,'fire')
  const actor=job.actors.find(a=>a.id===id)
  assert(actor,'actor absent from firing case')
  const {dx,dz,heading}=actor
  const inputs={kind:'fire',field:job.field,start:job.start,health:job.health,cap:job.cap,
    actors:[{id,x:92,z:88,dx,dz,heading}]}
  return pair('fire-one-'+id+'-'+sha256(JSON.stringify(inputs)).slice(0,12),inputs)
}
