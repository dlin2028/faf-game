import assert from 'node:assert/strict'
import { activatePodDamage, inspectPodDamage, podDamageFields, podDamageProbes } from './pod-damage.mjs'

export const podFields={
  ...podDamageFields,
  spawn:'entity id army x y z',site:'entity health count first',damage:'entity health',
  issue:'entity item',equipped:'entity item active',repair:'entity target',clear:'entity',
  frame:'entity health count mass energy massUse energyUse',
  unit:'entity id parent focus repairing building progress rate health attached layer',
  pose:'entity x y z w qx qy qz',point:'entity slot x y z forwardX forwardY forwardZ',
  hit:'entity source type amount health',absent:'entity',gone:'entity',killed:'entity',
  attach:'entity owner socket',detach:'entity owner socket',end:''
}
export const podProbes=[...podDamageProbes,'frame','unit','pose','point','attach','detach','killed']
const numeric=v=>assert(v.every(x=>x!==''&&Number.isFinite(+x)))
const flag=s=>{assert(s==='true'||s==='false');return s==='true'}
const equalPoint=(a,b)=>a.every((v,i)=>Object.is(+v,+b[i]))

function inspect(job,rows){
  const {owner,child,worker,target,probe,cap,start,clear,resume,paths}=job
  const owners=new Map(),callbacks=[],sites=[],series=new Map(),contexts=new Map()
  const spawns={}
  let i=0
  function take(t,stage,...expected){
    const row=rows[i++]
    assert.equal(row?.tick,String(t),'missing '+stage+' at '+t)
    const [kind,...values]=row.marker.split('|')
    assert.equal(kind,stage,'expected '+stage+' at '+t)
    assert.equal(values.length,podFields[kind]?podFields[kind].split(' ').length:0)
    assert.deepEqual(values.slice(0,expected.length),expected.map(String))
    return values.slice(expected.length)
  }
  function listen(){
    while(probe&&/^(attach|detach)\|/.test(rows[i]?.marker)){
      const t=+rows[i].tick,stage=rows[i].marker.split('|')[0]
      const [entity,parent,selector]=take(t,stage)
      callbacks.push({t,stage,entity,parent,selector})
    }
  }
  for(const [id,x,z] of job.spawns){
    const [entity,...coords]=take(5,'spawn')
    assert.deepEqual(coords,[id,'1',String(x),'16',String(z)])
    assert(/^\d+$/.test(entity)&&!owners.has(entity))
    owners.set(entity,id)
    spawns[id]=entity
  }
  const station=spawns[owner],builder=spawns[worker],site=spawns[target]
  function unit(t,id,known){
    const [entity,key,parent,focus,repair,build,progress,rate,hp,attached,layer]=take(t,'unit')
    assert.equal(id,key)
    if(known)assert.equal(entity,known)
    if(owners.has(entity))assert.equal(owners.get(entity),id)
    owners.set(entity,id)
    numeric([entity,parent,focus,progress,rate,hp])
    const state={entity,parent,focus,repairing:flag(repair),building:flag(build),
      progress:+progress,rate:+rate,hp:+hp,attached:flag(attached),layer}
    contexts.set(i-1,{entity,input:state})
    const body=take(t,'pose',entity)
    numeric(body)
    contexts.set(i-1,{entity,input:state})
    const points=new Map()
    for(const {slot,path,selector} of paths[id].chain){
      const p=take(t,'point',entity,slot)
      numeric(p)
      points.set(slot,p.slice(0,3))
      contexts.set(i-1,{entity,slot,path,selector,input:{...state,body,owner:station,target:site}})
    }
    return {...state,points,body:body.slice(0,3)}
  }
  let previous,firstFull=null
  const losses=[job.hit,job.again,job.third].filter(Boolean).map(hit=>({hit,entity:null,killed:null,gone:null,replacedBy:null}))
  let loss=null
  const equipped=[]
  for(let t=5;t<cap-1;t++){
    listen()
    if(t===job.issue)take(t,'issue',station,job.item)
    if(losses.some(r=>r.hit===t)){
      if (loss) assert(loss.gone&&loss.gone<t,'Prior handle still present')
      loss=losses.find(r=>r.hit===t)
      if(rows[i]?.marker.startsWith('absent|'))take(t,'absent',station)
      else{
        const [entity,source,type,amount,hp]=take(t,'hit')
        assert.equal(type,'Normal')
        numeric([entity,source,amount,hp])
        assert.equal(+amount,job.damage)
        Object.assign(loss,{entity,source,hp:+hp})
      }
    }
    if(loss?.entity){
      if(probe&&rows[i].tick===String(t)&&rows[i].marker.startsWith('killed|')){
        take(t,'killed',loss.entity)
        loss.killed=t
      }
      listen()
      if(rows[i].tick===String(t)&&rows[i].marker.startsWith('gone|')){
        take(t,'gone',loss.entity)
        loss.gone=t
      }
    }
    if(t===start)take(t,'damage',site,2150)
    if(t===start||t===resume)take(t,'repair',builder,site)
    if(t===clear)take(t,'clear',builder)
    listen()
    if([5,start-1,start,clear,resume-1,cap-2].includes(t)){
      const [hp,n,first]=take(t,'site',site)
      numeric([hp,n,first])
      if(t===5)assert.equal(+hp,2500)
      sites.push({t,hp:+hp,count:+n,first})
      if(job.item)equipped.push({t,active:flag(take(t,'equipped',station,job.item)[0])})
    }
    if(!probe)continue
    const [hp,n,...eco]=take(t,'frame',site)
    numeric([hp,n,...eco])
    assert(Number.isSafeInteger(+n)&&+n>=0)
    const pad=unit(t,owner,station)
    const actor=worker===owner?pad:unit(t,worker,builder)
    if(+hp===2500&&t>start)firstFull??=t
    const active=[]
    for(let j=0;j<+n;j++){
      const pod=unit(t,child)
      const life=1+losses.filter(r=>r.gone&&t>r.gone&&pod.entity===r.entity).length
      const key=pod.entity+'/'+life
      if(!series.has(key))series.set(key,{entity:pod.entity,life,samples:[]})
      const {samples}=series.get(key)
      assert(!samples.length||samples.at(-1).t<t)
      const socket=paths[owner].sockets.find(s=>equalPoint(pad.points.get(s),pod.body))
      const root=paths[owner].sockets.find(s=>equalPoint(pad.points.get(s),pod.points.get(0)))
      const attached=pod.parent===station&&pod.attached
      const repairing=pod.focus===site&&pod.repairing
      const sample={t,attached,socket,root,focus:pod.focus,repairing,gain:repairing&&+hp>previous,
        shared:[actor,pad].some(u=>u.repairing&&u.focus===site),layer:pod.layer,parent:pod.parent}
      if(repairing)active.push(sample)
      samples.push(sample)
    }
    if(active.length>1)for(const s of active)s.shared=true
    previous=+hp
  }
  listen()
  take(cap-1,'end')
  assert.equal(i,rows.length)
  const children=Array.from(series.values(),({entity,life,samples:s})=>{
    const held=s.filter(r=>r.attached)
    const visits=[]
    for(const r of held){
      if(visits.at(-1)?.last!==r.t-1)visits.push({first:r.t,slot:null,body:null,root:null})
      const v=visits.at(-1)
      v.last=r.t
      if(r.socket!==undefined){v.slot??=r.socket;v.body??=r.t}
      if(r.root!==undefined)v.root??=r.t
    }
    const left=s.find(r=>r.t>held[0]?.t&&!r.attached)
    const continuous=s.at(-1).t-s[0].t+1===s.length
    const returned=continuous&&held.find(r=>r.t>left?.t)
    const progress=s.filter(r=>r.gain)
    const gap=s.filter(r=>r.t>=clear&&r.t<resume)
    const before=progress.some(r=>r.t<clear),postGain=progress.find(r=>r.t>resume)?.t??null
    const after=continuous&&s.find(r=>r.t>progress.at(-1)?.t&&r.attached)
    const stopped=gap.length===resume-clear&&gap.every(r=>!r.repairing&&r.focus!==site)
    const idleGains=gap.filter(r=>r.gain&&!r.shared)
    return {entity,life,first:s[0].t,last:s.at(-1).t,observations:s.length,visits,
      joined:held[0]?.t??null,left:left?.t??null,returned:returned?.t??null,afterWork:after?.t??null,
      sockets:[...new Set(held.map(r=>r.socket).filter(v=>v!==undefined))],
      exactTicks:held.filter(r=>r.socket!==undefined).length,attachedTicks:held.length,
      firstFocus:s.find(r=>r.repairing)?.t??null,firstGain:progress[0]?.t??null,
      lastGain:progress.at(-1)?.t??null,gainTicks:progress.length,sharedTicks:progress.filter(r=>r.shared).length,
      gapGainTicks:gap.filter(r=>r.gain).length,soleGapGains:idleGains.length,
      stopped,postGain,interrupted:continuous&&before&&stopped&&postGain!==null}
  })
  if(job.again) {
    for (const r of losses) {
      const next=children.find(c=>c.first>r.gone)
      if(r.gone&&next)r.replacedBy={entity:next.entity,life:next.life,first:next.first}
    }
  } else if(loss?.gone&&series.has(loss.entity+'/1')){
    const original=children.find(c=>c.entity===loss.entity&&c.life===1)
    const next=children.find(c=>c.first>loss.gone&&c.first>original.last+1&&c.joined!==null)
    if(original.joined!==null&&original.last<=loss.gone&&next){
      loss.replacedBy={entity:next.entity,life:next.life,first:next.first}
    }
  }
  const facts={station,builder,site,children,callbacks,sites,equipped,loss,firstFull,complete:sites.at(-1).hp===2500,
    directPodOrders:false}
  if(job.again)facts.losses=losses
  return {owners,contexts,facts}
}

export function inspectPods(job,left,right){
  if(job.amounts)return inspectPodDamage(job,left,right,inspect)
  const a=inspect(job,left),b=inspect(job,right)
  return {owners:a.owners,describe:i=>a.contexts.get(i),summary:{reference:a.facts,candidate:b.facts}}
}

export function activatePods(job,events,add){
  if(job.amounts)activatePodDamage(job,events,add)
  const {reference,candidate}=events.pods
  const match=(stage,a,b)=>{
    const counts=events.byStage[stage]
    if(!counts||!a&&!b&&!counts.different)return null
    return {...counts,different:Math.max(counts.different,Number(a!==b))}
  }
  add(job.target,'outcome','site','full health at final census',match('site',reference.complete,candidate.complete))
  if(job.item)add(job.owner,'enhancement','equipped',job.item,
    match('equipped',reference.equipped.some(r=>r.active),candidate.equipped.some(r=>r.active)))
  if(!job.probe)return
  function score(kind,scope,test){
    const qualifies=s=>s.children.some(c=>c.joined!==null&&test(c,s))
    add(job.child,kind,'unit',scope,match('unit',qualifies(reference),qualifies(candidate)))
  }
  score('attachment','attached to observed owner',()=>true)
  score('repair','pod focus and repair during target health increase',(c,s)=>c.gainTicks>0&&s.complete)
  score('interruption','pod stopped and resumed repair',c=>c.interrupted)
  if(job.worker!==job.owner)score('work','pod repair continued while helper was cleared',c=>c.gapGainTicks>0)
  score('attachment','same pod returned after repair',c=>c.left!==null&&c.afterWork!==null)
  if(job.hit)score('replacement','new lifetime attached after destruction',(c,s)=>
    s.loss.replacedBy?.entity===c.entity&&s.loss.replacedBy.life===c.life)
  for(const [id,p] of Object.entries(job.paths))for(const {slot} of p.chain)
    add(id,'attachment','point','sampled slot '+slot,events.points[id+'/'+slot]??null)
}
