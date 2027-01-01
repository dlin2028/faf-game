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

function readOperations(bytes,units) {
  assert(Buffer.isBuffer(bytes),'missing operations table')
  const [header,...lines]=bytes.toString('utf8').replace(/\r?\n$/,'').split(/\r?\n/)
  assert.equal(header,'id\tmatched\tdifferent\tblocked\tuntested')
  assert.equal(lines.length,units.length)
  const beforePatrol=!lines.some(line=>/[\t,]patrol(?:[\t,]|$)/.test(line))
  return lines.map((line,i)=>{
    const cells=line.split('\t')
    assert.equal(cells.length,5)
    const [id,...states]=cells
    assert.equal(id,units[i].id,'operation identity')
    const lists=states.map(v=>v==='-'?[]:v.split(','))
    if(beforePatrol && units[i].mechanics.includes('patrol'))lists[3].push('patrol')
    assert.deepEqual(lists.flat().sort(),[...units[i].mechanics].sort(),'operation partition for '+id)
    const [matched,different,blocked,untested]=lists
    return {matched,different,blocked,untested}
  })
}

function uncovered(actor,model,u,prior) {
  if(prior.matched.length||prior.different.length)return 'observed operation'
  if(actor.variant!=='base')return 'variant '+actor.variant
  if(actor.layers!=='Land')return 'layers '+actor.layers
  if(prior.blocked.length||u.blocked.length||!Number.isSafeInteger(+model.count)||+model.count<1)
    return 'blocked or unresolved'
  if(actor.categories.split(',').includes('INVULNERABLE'))return 'invulnerable'
  if(!['damage','destruction'].every(k=>prior.untested.includes(k)))return 'no injury pair'
}

function groupActors(queue,separate) {
  const classes=separate?Map.groupBy(queue,d=>d.priority).values():[queue]
  const parts=[]
  for(const group of classes)for(let i=0;i<group.length;i+=8)parts.push(group.slice(i,i+8))
  return parts
}

export function planInjury(audit,pin,seed,{offset=0,batches,operations,bounded=false,only,except}={}) {
  const reduced=only!==undefined || except!==undefined
  if(reduced)assert(operations && batches===1 && (only===undefined || except===undefined),
    'select one actor and one injury group')
  assert(typeof bounded==='boolean' && (!bounded || operations),'invalid injury observer limit')
  assert.match(pin,/^[0-9a-f]{64}$/)
  assert(Number.isInteger(seed) && seed>0 && seed<=0xffffffff,'invalid roster seed')
  assert(Number.isSafeInteger(offset) && offset>=0,'invalid group offset')
  assert(batches===undefined || Number.isSafeInteger(batches) && batches>0,'invalid batch count')
  assert.equal(roster.length,675)
  assert.equal(audit.units.length,roster.length)
  const prior=operations===undefined?null:readOperations(operations,audit.units)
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
    const reason=prior?uncovered(actor,model,u,prior[index]):defer(actor,model,u)
    if (reason) return {index,id,state:'deferred',reason}
    assert.equal(u.model,model.model)
    assert.equal(u.scale,model.scaleBits)
    if(prior){
      const categories=actor.categories.split(',')
      const high=categories.some(k=>k==='STRATEGIC'||k==='VOLATILE')
      const priority=high?2:categories.includes('CIVILIAN')?0:1
      return {index,id,state:'eligible',priority,tie:draw(),actor:{id,route:[0]}}
    }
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
  const parts=groupActors(queue,prior)
  const groups=parts.length
  if(prior&&batches!==undefined)assert(offset+batches<=groups,'window exceeds injury groups')
  assert(offset<groups,'group offset outside roster')
  const cases=[]
  for(let group=0;group<groups;group++){
    const part=parts[group]
    const inputs={kind:'injury',field:'flat',actors:part.map(p=>p.actor),
      start:14+draw()%12,span:32+draw()%16,stride:2+draw()%4,cap:240,...(bounded?{bounded}:{})}
    let selected=part
    if(reduced && group===offset){
      assert(part.some(d=>d.id===(only??except)),'actor outside injury group')
      selected=part.filter(d=>only!==undefined ? d.id===only : d.id!==except)
      assert(selected.length,'empty injury group')
      inputs.actors=selected.map(d=>({...d.actor,cell:part.indexOf(d)}))
    }
    const key=(prior?'land-gap-':'injury-')+seed+'-'+group+'-'+sha256(JSON.stringify(inputs)).slice(0,12)
    for(const d of selected) Object.assign(d,{group,key})
    if (group<offset || group-offset>=(batches ?? groups)) continue
    for(const [i,d] of selected.entries()) Object.assign(d,{state:'scheduled',actor:inputs.actors[i]})
    for(const probe of [false,true]) cases.push({id:key+(probe?'-p':'-a'),...inputs,probe})
  }
  const scheduled=queue.filter(d=>d.state==='scheduled').length
  return {cases,selection:{pin,seed,groups,offset,batches:cases.length/2,scheduled,
    remaining:queue.length-scheduled,deferred:decisions.length-queue.length,
    ...(prior?{operationsSHA256:sha256(operations)}:{}),decisions}}
}
