import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { crossings, inputs, script } from './crossings.mjs'

const screen = inputs('eligibility')
const roster = new Map(inputs('roster','v2').map(r=>[r.id,r]))
const watch = inputs('routes').filter(r=>r.role==='foot')
const asset = r => r.model+'@'+r.scaleBits
const controls = Map.groupBy(inputs('controls','v2'),c=>asset(roster.get(c.key)))
const wide = crossings({subject:'watch-wide',field:'slope',probe:false}).plan.actors
const wet = r => ['Hover','AmphibiousFloating'].includes(r.motion)
const list = s => s==='-' ? [] : s.split(',').map(Number)
const next = s => (Math.imul(s,1664525)+1013904223)>>>0
const eligible = new Map(screen.filter(r=>r.decision!=='defer').map(r=>[r.id,r]))

function paths(r) {
  const {id}=r, u=roster.get(id)
  const bones=controls.get(asset(u))
  const foot=list(r.foot)
  const targets=new Set([...foot,...list(r.land),...(wet(r)?list(r.wet):[])])
  if(!targets.size)targets.add(0)
  return [...targets].map(slot=>{
    const chain=[]
    for(let at=slot;at!==-1;at=+bones[at].parent) {
      assert(bones[at]?.slot===String(at) && +bones[at].parent<at,id+' slot '+at)
      chain.unshift(at)
    }
    const name=bones[slot].selector
    if(foot.includes(slot)) {
      const hit=watch.find(q=>q.id===id && +q.slot===slot)
      assert(hit?.selector===name && hit.chain===chain.join('>'),id+' watch '+slot)
    }
    return {name,slot,chain,watch:foot.includes(slot)}
  })
}

function schedule(seed,group,beach) {
  const a=next(seed+group), b=next(a), c=next(b)
  const replace=beach ? 175+(a>>>16)%21 : 140+(a>>>16)%31
  const stop=beach ? 305+(b>>>16)%31 : 215+(b>>>16)%36
  return {replace,stop,sign:c>>>31 ? 1 : -1}
}

function validateSeed(seed) {
  assert(Number.isInteger(seed) && seed>0 && seed<=0xffffffff,'invalid travel seed')
}

export function travel({seed,group,field,lanes,probe}) {
  validateSeed(seed)
  assert(Number.isSafeInteger(group) && group>=0 && group<eligible.size)
  assert.equal(typeof probe,'boolean')
  assert(Array.isArray(lanes) && lanes.length>=1 && lanes.length<=4)
  assert.equal(new Set(lanes.map(a=>a.id)).size,lanes.length)
  const beach=field==='beach'
  const {replace,stop,sign}=schedule(seed,group,beach)
  const actors=lanes.map(({id,lane},i)=>{
    const r=eligible.get(id)
    assert(r && Number.isInteger(lane) && lane>=0 && lane<4)
    assert(lanes.length===1 || lane===i)
    assert.equal(wet(r),beach)
    assert.equal(field,beach?'beach':group%2?'flat':'slope')
    if(group===0) {
      assert.equal(wide[lane].id,id)
      assert(lanes.length===4 || lanes.length===1)
      return wide[lane]
    }
    assert(!wide.some(a=>a.id===id))
    if(r.decision==='separate')assert.equal(lanes.length,1)
    const {model,scaleBits}=roster.get(id), slots=paths(r)
    const route=[...new Set(slots.flatMap(s=>s.chain))]
    const role=beach?'terrain':r.foot==='-'?'dry':'foot'
    const [x,z]=beach?[64+40*lane,128]:[44,40+24*lane]
    const orders=beach ?
      [[12,'move',x,156],[replace,'replace',x+sign*8,120],[stop,'stop']] :
      [[12,'move',112,z],[replace,'replace',68,z+sign*12],[stop,'stop']]
    return {id,model,scaleBits,x,z,role,slots,route,orders}
  })
  const plan={kind:'crossings',subject:'travel',seed,group,field,lanes,probe,cap:beach?365:300,actors}
  return {plan,script:script(plan)}
}

function pair(inputs) {
  const {seed,group}=inputs
  const key='travel-'+seed+'-'+group+'-'+sha256(JSON.stringify(inputs)).slice(0,12)
  return [false,true].map(probe=>({id:key+(probe?'-p':'-a'),...inputs,probe}))
}

export function planTravel(audit,pin,seed,{offset=0,batches}={}) {
  assert.match(pin,/^[0-9a-f]{64}$/)
  validateSeed(seed)
  assert(Number.isSafeInteger(offset) && offset>=0,'invalid group offset')
  assert(batches===undefined || Number.isSafeInteger(batches) && batches>0,'invalid batch count')
  assert.equal(audit.units.length,675)
  assert.equal(eligible.size,87)
  const actions=Map.groupBy(audit.actions,a=>a.id)
  let state=seed
  const decisions=audit.units.map((u,i)=>{
    const {id}=u,r=screen[i]
    assert.equal(r.id,id)
    const row={id,screen:r.decision,reason:r.reason}
    if(!eligible.has(id))return {...row,state:'deferred'}
    assert(!u.blocked.length && u.mechanics.includes('movement'),id+' unavailable')
    assert.equal(u.model+'@'+u.scale,asset(roster.get(id)))
    const walks=(actions.get(id)??[]).filter(a=>r.walkGroups.split(',').includes(a.group))
    const leads=paths(r).map(({slot,chain})=>{
      const first=chain.find(s=>u.structuralGroups.includes(asset(roster.get(id))+'#'+s))
      const moving=walks.flatMap(a=>{
        const at=chain.find(s=>a.groups.some(g=>g.slot===s))
        return at===undefined?[]:[{group:a.group,at}]
      })
      return {slot,first:first??null,moving}
    })
    const priority=r.decision==='watch'?0:leads.some(p=>p.first!==null)?1:leads.some(p=>p.moving.length)?2:3
    state=next(state)
    return {...row,state:'eligible',priority,tie:state,leads}
  })
  const active=decisions.filter(d=>d.state==='eligible')
  const groups=[wide.map(u=>active.find(d=>d.id===u.id))]
  const queue=active.filter(d=>!groups[0].includes(d)).sort((a,b)=>a.priority-b.priority || a.tie-b.tie)
  const open=new Map()
  for(const d of queue) {
    const key=wet(eligible.get(d.id))
    if(d.screen==='separate')groups.push([d])
    else {
      if(!open.has(key)) {
        const group=[]
        groups.push(group)
        open.set(key,group)
      }
      const group=open.get(key)
      group.push(d)
      if(group.length===4)open.delete(key)
    }
  }
  assert(offset<groups.length,'group offset outside travel roster')
  const cases=[]
  for(const [group,members] of groups.entries()) {
    const lanes=members.map(({id},lane)=>({id,lane}))
    const field=wet(eligible.get(members[0].id))?'beach':group%2?'flat':'slope'
    const selected=group>=offset && group-offset<(batches??groups.length)
    const inputs={kind:'crossings',subject:'travel',seed,group,field,lanes}
    const twins=pair(inputs)
    for(const d of members)Object.assign(d,{group,field,state:selected?'scheduled':'eligible'})
    if(selected)cases.push(...twins)
  }
  const scheduled=active.filter(r=>r.state==='scheduled').length
  return {cases,selection:{pin,seed,offset,groups:groups.length,batches:cases.length/2,
    scheduled,remaining:active.length-scheduled,deferred:decisions.length-active.length,decisions}}
}

export function reduceTravel({job},id) {
  const {kind,subject,seed,group,field,lanes}=job
  assert(kind==='crossings' && subject==='travel' && lanes.length>1)
  const inputs={kind,subject,seed,group,field,lanes:lanes.filter(a=>a.id===id)}
  assert.equal(inputs.lanes.length,1,'unknown travel actor')
  const twin=pair(inputs)
  assert.deepEqual(travel(twin[0]).plan.actors[0],job.actors.find(a=>a.id===id))
  return twin
}
