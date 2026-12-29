import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { table } from './cases.mjs'

const read = name=>table(new URL('../../spec/'+name+'.tsv',import.meta.url))
const roster = read('reference/fixtures/T306/capabilities')
const models = read('reference/fixtures/T306/support')
const paths = Map.groupBy(read('v2/attachments/controls'),p=>p.key)
const large = new Set(['COMMAND','SUBCOMMANDER','EXPERIMENTAL','NUKE','STRATEGIC','EXTERNALFACTORY'])

function defer(actor,model,unit) {
  if (actor.variant!=='base') return 'variant '+actor.variant
  if (actor.layer!=='Land') return actor.layer==='?' ? 'unobserved layer' : 'layer '+actor.layer
  if (!['TECH1','TECH2','TECH3'].includes(actor.tech)) return 'tech '+actor.tech
  if (actor.shield!=='-') return 'shield'
  const reserved=actor.categories.split(',').find(k=>large.has(k))
  if (reserved) return 'category '+reserved
  if (unit.blocked.length) return unit.blocked.join(', ')
  if (!paths.has(model.modelKey)) return 'no measured path'
}

function priority(cause) {
  const roles=[...cause.roles.split(','),...cause.operations]
  if (roles.some(r=>/damage-effects|destruction|destroyed|death/.test(r))) return 0
  if (cause.read) return 1
  return 2
}

function route(model,slot) {
  const points=paths.get(model.modelKey)
  const slots=[]
  let i=slot
  do {
    const p=points[i]
    assert(p && +p.slot===i && Number.isInteger(+p.parent) && +p.parent<i && +p.parent>=-1)
    slots.push(i)
    i=+p.parent
  } while(i>=0)
  assert.equal(slots.at(-1),0)
  const selector=points[slot].selector
  return {route:slots.reverse(),...(selector==='-' ? {} : {selector})}
}

export function planInjury(audit,pin,seed,{offset=0,batches}={}) {
  assert.match(pin,/^[0-9a-f]{64}$/)
  assert(Number.isInteger(seed) && seed>0 && seed<=0xffffffff,'invalid roster seed')
  assert(Number.isSafeInteger(offset) && offset>=0,'invalid group offset')
  assert(batches===undefined || Number.isSafeInteger(batches) && batches>0,'invalid batch count')
  assert.equal(roster.length,675)
  assert.equal(audit.units.length,roster.length)
  const causes=new Map(audit.causes.map(c=>[c.group,c]))
  assert.equal(causes.size,audit.causes.length)
  let state=seed
  const draw=()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state
  }
  const decisions=audit.units.map((u,index)=>{
    const actor=roster[index], model=models[index], id=u.id
    assert.equal(id,actor.id)
    assert.equal(id,model.id)
    const reason=defer(actor,model,u)
    if (reason) return {index,id,state:'deferred',reason}
    assert.equal(u.model,model.model)
    assert.equal(u.scale,model.scaleBits)
    assert.equal(new Set(u.structuralGroups).size,u.structuralGroups.length)
    const gaps=u.structuralGroups.map(key=>{
      const c=causes.get(key)
      assert(c && c.model===u.model && c.scale===u.scale,key)
      assert(Number.isInteger(c.slot) && c.slot>=0 && c.slot<paths.get(model.modelKey).length,key)
      return {slot:c.slot,key,priority:priority(c)}
    }).sort((a,b)=>a.priority-b.priority || a.slot-b.slot)
    const gap=gaps[0]
    return {index,id,state:'eligible',priority:gap?.priority ?? 3,ancestor:gap?.key ?? null,
      tie:draw(),actor:{id,...route(model,gap?.slot ?? 0)}}
  })
  const queue=decisions.filter(d=>d.state==='eligible')
    .sort((a,b)=>a.priority-b.priority || a.tie-b.tie || a.index-b.index)
  const groups=Math.ceil(queue.length/8)
  assert(offset<groups,'group offset outside roster')
  const cases=[]
  for(let group=0;group<groups;group++){
    const part=queue.slice(8*group,8*group+8)
    const inputs={kind:'injury',field:'flat',actors:part.map(p=>p.actor),
      start:14+draw()%12,span:32+draw()%16,stride:2+draw()%4,cap:240}
    const key='injury-'+seed+'-'+group+'-'+sha256(JSON.stringify(inputs)).slice(0,12)
    for(const d of part) Object.assign(d,{group,key})
    if (group<offset || group-offset>=(batches ?? groups)) continue
    for(const d of part) d.state='scheduled'
    for(const probe of [false,true]) cases.push({id:key+(probe?'-p':'-a'),...inputs,probe})
  }
  const scheduled=queue.filter(d=>d.state==='scheduled').length
  return {cases,selection:{pin,seed,groups,offset,batches:cases.length/2,scheduled,
    remaining:queue.length-scheduled,deferred:decisions.length-queue.length,decisions}}
}
