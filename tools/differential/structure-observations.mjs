import assert from 'node:assert/strict'
import { table } from './tables.mjs'

export const structureFields={
  place:'unit army x y z qx qy qz w',spawn:'entity unit layer health',
  hooks:'attached bone beam',layout:'entity count floatation',
  dispatch:'entity serial unit operation army effect',endpoint:'entity serial role unit kind selector slot',
  pose:'entity serial role x y z w qx qy qz',point:'entity slot serial role x y z forwardX forwardY forwardZ',
  missing:'entity slot serial role',named:'entity serial role x y z'
}
export const structureProbes=Object.keys(structureFields).filter(s=>s!=='place'&&s!=='spawn')
const requests=table(new URL('../../spec/reference/fixtures/T457/consumers.tsv',import.meta.url))
const operations=['CreateAttachedEmitter','CreateEmitterAtBone','AttachBeamEntityToEntity']
const beam=operations[2]
const numeric=xs=>assert(xs.every(v=>v.trim()&&Number.isFinite(Math.fround(+v))))
const boolean=x=>{assert(['true','false'].includes(x));return x==='true'}
const roles=r=>r.operation===beam?['source','destination']:['source']
const scope=(r,role)=>[r.id,r.selectorKind,role].join('/')
const groups=Map.groupBy(requests.flatMap(r=>roles(r).map(role=>({...r,role}))),r=>scope(r,r.role))

function inspect(job,rows){
  const owners=new Map(),actors=new Map(),context=[],calls=[]
  // A callback can precede the spawn result. Bind it to the entity
  // actually returned by CreateUnit, never the placement index.
  for(const r of rows)if(r.marker.startsWith('spawn|')){
    const [,entity,id]=r.marker.split('|')
    const actor=job.actors.find(a=>a.id===id)
    assert(actor&&!actors.has(id)&&!owners.has(entity))
    assert.match(entity,/^\d+$/)
    actors.set(id,{...actor,entity})
    owners.set(entity,id)
  }
  assert.equal(actors.size,job.actors.length)
  let i=0
  function take(t,stage,prefix=[],info={}){
    const row=rows[i]
    assert.equal(row?.tick,String(t),'missing '+stage+' at '+t)
    const [key,...data]=row.marker.split('|')
    assert.equal(key,stage)
    assert.equal(data.length,structureFields[key].split(' ').length)
    assert.deepEqual(data.slice(0,prefix.length),prefix.map(String))
    context[i++]={entity:data[0],...info}
    return data.slice(prefix.length)
  }
  function sample(t,actor,input,slots){
    const {entity,labels}=actor
    const {serial,role}=input
    input.body=take(t,'pose',[entity,serial,role],{input})
    numeric(input.body)
    let point=null,complete=true
    for(const slot of slots){
      const missing=rows[i]?.marker.startsWith('missing|')
      if(missing)complete=false
      const selector=slot===input.slot?input.selector:labels[slot]
      const values=take(t,missing?'missing':'point',[entity,slot,serial,role],
        {input,slot,selector,path:slot?[0,slot]:[0]})
      numeric(values)
      if(slot===input.slot&&!missing)point=values.slice(0,3)
    }
    return complete?point:null
  }
  function endpoint(call,role){
    const {tick,serial}=call
    const [entity,n,side,id,kind,selector,value]=take(tick,'endpoint')
    const actor=actors.get(id)
    assert(actor&&actor.entity===entity&&n===String(serial)&&side===role)
    assert(['string','number','nil'].includes(kind)&&selector)
    if(kind==='number')numeric([selector])
    const index=kind==='string'?actor.labels.indexOf(selector,1):kind==='number'?+selector:-1
    const slot=Number.isSafeInteger(index)&&index>=0?index:null
    assert.equal(value,String(slot??'-'))
    const path=slot?[0,slot]:[0]
    const input={...call,role,kind,selector,slot}
    const info={input,slot,selector,path}
    Object.assign(context[i-1],info)
    const xyz=sample(tick,actor,input,path)
    let linked=!!xyz
    if(kind==='string'){
      const named=take(tick,'named',[entity,serial,role],info)
      if(!named.every(v=>v==='-'))numeric(named)
      linked=linked&&named.every((v,j)=>Object.is(+v,+xyz[j]))
    }
    return {id,kind,selector,slot,linked}
  }
  const hooks=job.probe?take(5,'hooks').map(boolean):[]
  const counts=Object.fromEntries([...groups.keys()].map(k=>[k,{calls:0,ordered:0,linked:0}]))
  const additional=[]
  function dispatch(creating){
    while(rows[i]?.marker.startsWith('dispatch|')){
      const tick=+rows[i].tick,serial=calls.length+1
      const [entity,n,id,operation,army,effect]=take(tick,'dispatch')
      assert(tick>=5&&tick<job.cap-1)
      assert(n===String(serial)&&owners.get(entity)===id&&hooks[operations.indexOf(operation)])
      const call={tick,serial,id,operation,army,effect,creating}
      context[i-1].input=call
      const expected=requests[serial-1]
      const observed={}
      for(const role of roles(call)){
        const e=endpoint(call,role)
        if(role==='source')assert.equal(e.id,id)
        // Inventory what ran independently of its expected ordinal. A
        // missing root call must not be filled by the next named light.
        const selectorKind={string:'name',number:'slot'}[e.kind]
        const key=scope({id,selectorKind},role)
        if(groups.get(key)?.[0].operation!==operation){
          additional.push({...call,role,endpoint:e})
          continue
        }
        observed[role]=key
        const group=counts[key]
        group.calls++
        if(!expected||!roles(expected).includes(role))continue
        const matched=tick===5&&creating===id&&id===expected.id&&operation===expected.operation&&
          army==='1'&&effect===expected.effect&&e.id===id&&e.kind===(expected.selectorKind==='slot'?'number':'string')&&
          e.selector===expected[role]&&e.slot===+expected[role+'Slot']
        if(matched){
          group.ordered++
          if(e.linked)group.linked++
        }
      }
      calls.push(observed)
    }
  }
  const layout={}
  function poll(t,actor,role){
    sample(t,actor,{serial:0,role},actor.labels.keys())
  }
  for(const {id,x} of job.actors){
    const actor=actors.get(id),{entity}=actor
    take(5,'place',[id,1,x,16,80,0,0,0,1],{entity})
    dispatch(id)
    const [hp]=take(5,'spawn',[entity,id,'Land'])
    numeric([hp])
    assert(+hp>0)
    if(job.probe){
      const [count,floatation]=take(5,'layout',[entity])
      assert.match(count,/^\d+$/)
      layout[id]={count:+count,floatation:boolean(floatation)}
      poll(5,actor,'return')
    }
  }
  if(job.probe)for(const t of job.polls){
    dispatch(null)
    for(const {id} of job.actors)poll(t,actors.get(id),'poll')
  }
  dispatch(null)
  assert.equal(i,rows.length-1)
  const facts=job.probe?{hooks,layout,dispatches:calls.length,counts}:null
  if(additional.length)facts.additional=additional
  return {owners,describe:i=>context[i],facts,calls}
}

export function inspectStructure(job,left,right){
  const a=inspect(job,left)
  let candidate
  try {
    candidate=inspect(job,right).facts
  } catch(error) {
    if(!(error instanceof assert.AssertionError))throw error
    // Keep the ordered difference even for an incomplete candidate callback.
    candidate=null
  }
  const consumers={},seen=new Set()
  if(job.probe)for(const [key,expected] of groups){
    consumers[key]={expected:expected.length,rows:a.facts.counts[key].calls,different:0,first:null}
  }
  function difference(i,delta){
    const {serial,role}=a.describe(i)?.input??{}
    if(!serial)return
    // The operation and effect belong to both beam endpoints. A frame
    // observation belongs only to the endpoint on which it was read.
    for(const [side,group] of Object.entries(a.calls[serial-1])){
      if(role&&role!==side)continue
      const key=serial+'/'+side
      if(seen.has(key))continue
      seen.add(key)
      const c=consumers[group]
      c.different++
      c.first??=delta
    }
  }
  return {owners:a.owners,describe:a.describe,difference,summary:{reference:a.facts,candidate,consumers}}
}

const linked=(facts,key)=>facts?.counts[key].linked===groups.get(key).length
export function activateStructure(job,events,add){
  const {reference,candidate,consumers}=events.structure
  for(const [key,[r]] of groups){
    const c=consumers[key]
    const complete=linked(reference,key)&&linked(candidate,key)
    add(r.id,'attachment','dispatch',[r.operation,r.selectorKind,r.role].join(' '),
      c.different||complete?c:null)
  }
}

export function structureSummary(trials,pairs){
  const group=trials.filter(t=>t.job.kind==='structure')
  if(!group.length)return
  const probe=group.find(t=>t.job.probe)
  const pair=pairs.find(p=>p.probe===probe?.job.id)
  const reads=group.flatMap(t=>[t.reads.reference,t.reads.candidate])
  const models=group[0].job.actors.map(({id,model})=>({id,
    loaded:reads.length===4&&reads.every(rows=>rows.some(r=>r.path===model&&+r.reads>0)),
    actions:[...new Set(reads.flat().filter(r=>r.path.startsWith('/units/'+id+'/')&&
      r.path.endsWith('.sca')&&+r.reads>0).map(r=>r.path))]}))
  const {reference,candidate,consumers}=probe?.events.structure??{}
  const active=facts=>facts?.dispatches===requests.length&&[...groups.keys()].every(k=>linked(facts,k))
  const neutral=!!pair?.sameLiveBehavior
  return {neutral,models,consumers,
    active:neutral&&models.every(m=>m.loaded)&&active(reference)&&active(candidate),
    live:neutral&&group.every(t=>t.live),ordered:neutral&&group.every(t=>!t.events.different)}
}
