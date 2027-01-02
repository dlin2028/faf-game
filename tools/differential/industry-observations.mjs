import assert from 'node:assert/strict'
import { clearanceFields } from './factory-clearance.mjs'
import { checkIndustryPlan } from './industry.mjs'
import { clearanceTrace } from './clearance-trace.mjs'
import { hqFields,hqTrace,hqWatch,hqOutcome } from './hq-observations.mjs'
import { eggFields, eggProbes, inspectEgg, activateEgg } from './egg-observations.mjs'

export const industryFields={
  ...hqFields,hid:'entity serial',
  ...eggFields,
  ...clearanceFields,
  spawn:'entity id army x y z',grant:'mass energy',frame:'size',
  census:'entity id fraction building paused focus parent',
  order:'entity site operation target canBuild',skip:'entity site operation target canBuild',
  pose:'entity x y z qw qx qy qz',work:'entity rate progress building upgrading',
  clock:'entity status seconds duration phase rate',point:'entity slot x y z i j k',
  mobile:'entity layer x y z factory army owner building cargo',
  socket:'entity slot selector x y z',
  bank:'mass energy massIncome energyIncome massUsage energyUsage',
}
export const industryProbes=['bank','work','pose','clock','point','socket',...Object.keys(clearanceFields),...eggProbes,...Object.keys(hqFields)]
const flag=s=>s==='true'||s==='false'
const numeric=v=>assert(v.every(k=>k.trim()!=='' && Number.isFinite(+k)),'invalid industry measurement')
const validId=s=>/^\d+$/.test(s)

function mobileOutcome(job,entity,frames,orders,history,socketMisses) {
  const [{target,helper,role}]=job.sites
  const linked=history.filter(h=>frames[h.tick].get(h.factory)?.id===helper &&
    h.army==='1' && h.owner===entity)
  const first=linked[0],last=linked.at(-1)
  const holder=first?frames[first.tick].get(first.factory).parent:null
  const stable=!!first && linked.length===history.length &&
    validId(holder) && ![entity,first.factory].includes(holder) &&
    linked.every(h=>h.factory===first.factory && frames[h.tick].get(h.factory).parent===holder)
  const products=[]
  for(const h of linked){
    const frame=frames[h.tick],factory=frame.get(h.factory)
    for(const p of frame.values()){
      if(p.id!==target)continue
      products.push({...p,paused:factory.paused,working:p.building &&
        (factory.focus===p.entity || h.building===p.entity || p.parent===entity)})
    }
  }
  const started=products.find(p=>p.tick>12 && p.working && p.fraction>0 && p.fraction<1)
  const path=started?products.filter(p=>p.entity===started.entity):[]
  const partial=path.filter(p=>p.working && p.fraction>0 && p.fraction<1)
  const growing=partial.some(p=>p.fraction>started.fraction)
  const done=path.find(p=>p.fraction===1 && !p.building)
  const end=path.at(-1)
  const complete=!!done && end.tick===job.cap-2 && end.fraction===1 && !end.building
  const attached=path.find(p=>p.parent===entity)
  const detached=path.find(p=>p.tick>attached?.tick && (p.parent===p.entity || p.parent==='-1'))
  const stored=complete && job.storage && last.cargo===end.entity
  const released=complete && !stored && !!detached && (end.parent===end.entity || end.parent==='-1')
  const accepted=orders.every(o=>!o.skipped) && orders.some(o=>o.op==='factory' && o.canBuild)
  const finished=stable && accepted && growing && (stored || released)
  const held=partial.filter(p=>p.tick>=31 && p.tick<=45 && p.paused)
  const resumed=held.length===15 && held.every(p=>p.fraction===held[0].fraction) &&
    partial.some(p=>p.tick>45 && !p.paused && p.fraction>held[0].fraction)
  const start=history.find(h=>h.tick===9)
  const moved=role==='pause' && history.some(h=>h.tick>9 && +h.x>+start.x+1)
  return {stable,accepted,finished,stored,released,moved,layer:history[0].layer,
    factory:first?.factory??null,holder,product:started?.entity??null,seen:path[0]?.tick??null,
    attached:attached?.tick??null,detached:detached?.tick??null,first:started?.tick??null,
    complete:done?.tick??null,heldSamples:held.length,interrupted:role==='pause' && resumed,
    socketMisses}
}

function outcome(site,entity,frames,orders,linked) {
  const pause=orders.find(o=>o.op==='pause')?.tick??30
  const resume=orders.find(o=>o.op==='resume')?.tick??45
  const {target,mechanic,role}=site
  const owner=t=>frames[t].get(entity)
  const final=frames.length-1
  const products=[]
  for(let t=13;t<=final;t++)for(const p of frames[t].values()){
    if(p.id===target)products.push(p)
  }
  const active=products.filter(p=>p.fraction>0 && p.fraction<1 && p.building &&
    (owner(p.tick)?.focus===p.entity || p.parent===entity))
  const retry=role==='retry',held=role==='held',steady=role==='steady'
  const first=active.find(p=>!retry || p.tick<=45)
  const resumed=active.find(p=>p.tick>(retry?76:resume))
  const last=retry?resumed:first
  const grows=!!last && active.some(p=>p.entity===last.entity && p.tick>last.tick && p.fraction>last.fraction)
  const end=last && frames[final].get(last.entity)
  const complete=last && products.find(p=>p.entity===last.entity && p.fraction===1 && !p.building)
  const released=mechanic==='factory' ? !!owner(final) && (end?.parent===end?.entity || end?.parent==='-1') : !owner(final)
  const issued=orders.every(o=>!o.skipped&&(!linked||o.op!=='factory'||o.canBuild))
  const finished=issued && !held && grows && !!complete && end?.fraction===1 && !end.building && released
  let heldSamples=0
  const through=held?final:resume
  if(first && !steady)for(let t=pause+1;t<=through;t++){
    const p=frames[t].get(first.entity)
    if(linked&&(owner(t)?.focus!==first.entity||p?.parent!==entity))continue
    if(owner(t)?.paused && p?.building && p.fraction===frames[pause+1].get(first.entity)?.fraction &&
        p.fraction>0 && p.fraction<1)heldSamples++
  }
  const paused=heldSamples===through-pause
  const cleared=retry && !!first && [75,76].every(t=>owner(t)?.focus==='-1' && !frames[t].has(first.entity))
  const interrupted=issued && paused && (held || (!!resumed && (retry?
    cleared && first.entity!==resumed.entity && grows :
    first.entity===resumed.entity && active.some(p=>p.tick>resume && p.entity===first.entity &&
      p.fraction>frames[resume].get(first.entity).fraction))))
  const result=!issued?'skipped':finished?'complete':held && interrupted?'held':
    !products.length?orders[0].canBuild?'no-product':'blocked':!active.length?'unlinked':'incomplete'
  return {entity,orders,result,finished,interrupted,heldSamples,cleared,
    products:[...new Set(products.map(p=>p.entity))],first:first?.entity??null,firstWork:first?.tick??null,
    resumed:steady||held?null:resumed?.tick??null,last:last?.entity??null,complete:complete?.tick??null}
}

function validate(job,rows) {
  const hq=job.hq&&hqTrace(job,rows)
  if(hq)rows=hq.common
  const clearance=job.clearance&&clearanceTrace(job,rows)
  if(clearance)rows=clearance.common
  const owners=new Map(),frames=[],sources=[],orders=job.sites.map(()=>[])
  const clocks={},samples=[]
  const history=[],socketMisses=[]
  let i=0
  const peek=()=>rows[i]?.marker.split('|',1)[0]
  function take(t,key,...prefix) {
    const row=rows[i++]
    assert.equal(row?.tick,String(t),'missing '+key+' at '+t)
    const [stage,...v]=row.marker.split('|')
    assert.equal(stage,key)
    assert.equal(v.length,key==='end'?0:industryFields[key].split(' ').length,key)
    assert.deepEqual(v.slice(0,prefix.length),prefix.map(String),key+' at '+t)
    return v.slice(prefix.length)
  }
  for(const {source,x,y=job.y} of job.sites) {
    const [entity,...rest]=take(5,'spawn')
    assert(validId(entity)&&!owners.has(entity))
    assert.deepEqual(rest,[source,'1',String(x),String(y),String(job.z)])
    owners.set(entity,source)
    sources.push(entity)
  }
  for(let t=5;t<=job.cap-2;t++){
    if(t===5||t%20===0)take(t,'grant',1000,t===5?1000000:0)
    const frame=frames[t]=new Map(),prior=frames[t-1]
    let changed=false
    while(peek()==='census'){
      const [entity,id,f,b,p,focus,parent]=take(t,'census')
      assert(validId(entity)&&!frame.has(entity)&&Object.hasOwn(job.slots,id))
      if(!owners.has(entity))owners.set(entity,id)
      assert.equal(owners.get(entity),id)
      assert(f.length && +f>=0 && +f<=1 && flag(b) && flag(p))
      assert([focus,parent].every(k=>k==='-1'||validId(k)))
      const previous=prior?.get(entity)
      const building=b==='true'
      if(previous?.building!==building || previous.parent!==parent)changed=true
      frame.set(entity,{entity,id,tick:t,fraction:+f,building,paused:p==='true',focus,parent})
      if(hq){
        const [serial]=take(t,'hid',entity)
        assert(validId(serial)&&+serial>0)
        frame.get(entity).serial=serial
      }
    }
    take(t,'frame',frame.size)
    if(t===5)assert(sources.every(s=>frame.has(s)),'missing source')
    if(job.mobile){
      const [layer,x,y,z,factory,army,owner,building,cargo]=take(t,'mobile',sources[0])
      numeric([x,y,z])
      assert([factory,army,owner,building,cargo].every(k=>k==='-1'||validId(k)))
      history.push({tick:t,layer,x,y,z,factory,army,owner,building,cargo})
    }
    if(job.probe && (job.mobile || job.clearance || hq || changed || prior?.size!==frame.size || t===5 || t>=11&&t<=90 || t%10===0 || t===job.cap-2)){
      if(!job.mobile)numeric(take(t,'bank'))
      const positions=new Map()
      samples.push(t)
      for(const [entity,{id}] of frame){
        if(!job.clearance)numeric(take(t,'pose',entity))
        const [rate,progress,building,upgrading]=take(t,'work',entity)
        numeric([rate,progress])
        assert(flag(building)&&flag(upgrading))
        const [status,...v]=take(t,'clock',entity)
        assert(['ready','absent','unavailable'].includes(status))
        numeric(v)
        if(status!=='ready')assert(v.every(s=>s==='-1'))
        const clock=clocks[entity]??={id,ready:0,absent:0,unavailable:[]}
        if(status==='unavailable')clock.unavailable.push(t)
        else clock[status]++
        if(job.clearance)continue
        for(let s=0;s<job.slots[id];s++){
          const xyz=take(t,'point',entity,s)
          numeric(xyz)
          if(job.mobile && entity===sources[0])positions.set(s,xyz.slice(0,3))
        }
        if(hq)hqWatch(t,entity,job.sites[sources.indexOf(entity)],take)
      }
      if(job.mobile)for(const {slot,name} of job.sockets){
        const named=take(t,'socket',sources[0],slot,name)
        numeric(named)
        if(named.some((x,j)=>x!==positions.get(slot)?.[j]))socketMisses.push({tick:t,slot})
      }
    }
    for(const [tick,site,op] of job.orders){
      if(tick!==t)continue
      const n=site-1,skipped=peek()==='skip'
      const actor=job.mobile&&op!=='move'?history.at(-1).factory:sources[n]
      const [canBuild]=take(t,skipped?'skip':'order',skipped?-1:actor,site,op,job.sites[n].target)
      assert(flag(canBuild) && (!skipped || canBuild==='false'))
      orders[n].push({tick,op,skipped,canBuild:canBuild==='true'})
    }
  }
  take(job.cap-1,'end')
  assert.equal(i,rows.length)
  const sites=job.sites.map((s,n)=>job.mobile?
    mobileOutcome(job,sources[n],frames,orders[n],history,socketMisses):outcome(s,sources[n],frames,orders[n],!!(s.rally||job.clearance)))
  return {owners,clocks,samples:samples.length,clearance:clearance?.summary,hq:hq?.summary,
    sites:hq?sites.map(s=>hqOutcome(s,frames)):sites}
}

// Align each site's common markers independently so a missing product at X 52
// cannot turn a separate, identical production history at X 100 into a failure.
function localRows(job,rows) {
  if(job.mobile)return [rows.filter(r=>!industryProbes.includes(r.marker.split('|',1)[0]))]
  const sites=job.sites.map(()=>[])
  const ids=new Map()
  for(const row of rows){
    const [stage,e,id]=row.marker.split('|')
    const index=stage==='order'||stage==='skip'?Number(id)-1:
      stage==='census'||stage==='spawn'?job.sites.findIndex(s=>s.source===id || s.target===id):
      job.hq&&stage==='hid'?ids.get(e):-1
    if(job.hq&&stage==='census')ids.set(e,index)
    sites[index]?.push(row)
  }
  return sites
}

export function inspectIndustry(job,left,right,difference){
  if(job.field==='syrtis'||job.field==='yard'||job.clearance||job.batch?.startsWith('support-725-'))checkIndustryPlan(job)
  if(job.egg)return inspectEgg(job,left,right,industryFields)
  const ref=validate(job,left)
  let candidate,invalid=null
  try {candidate=validate(job,right)}
  catch(e) {
    if(e.code!=='ERR_ASSERTION')throw e
    invalid=e.message.slice(0,160)
  }
  const a=localRows(job,left),b=localRows(job,right)
  const sites=job.sites.map((s,n)=>{
    const counts={rows:Math.max(a[n].length,b[n].length),different:0,first:null}
    for(let j=0;j<counts.rows;j++){
      const x=a[n][j],y=b[n][j]
      if(x && y && x.tick===y.tick && x.marker===y.marker)continue
      counts.different++
      counts.first??=difference(job,(x??y).marker.split('|',1)[0],j,x,y)
    }
    return {...s,reference:ref.sites[n],candidate:candidate?.sites[n]??null,counts}
  })
  const detail=r=>r?{clocks:r.clocks,samples:r.samples,...(job.clearance?{clearance:r.clearance}:{}),...(job.hq?{hq:r.hq}:{})}:null
  return {owners:ref.owners,summary:{sites,reference:detail(ref),candidate:detail(candidate),invalid},
    input(entity,tick){
      const key=ref.owners.get(entity)??candidate?.owners.get(entity)
      const i=job.mobile?0:job.sites.findIndex(s=>s.source===key || s.target===key)
      return {field:job.field,...job.sites[i],order:job.orders.findLast(([t,n])=>t<tick&&n===i+1)??null}
    }}
}

function cleared(r){
  return r.attached!==null&&r.move!==null&&r.detached!==null&&r.unblocked!==null&&
    r.attached<=r.move&&r.move<=r.detached&&r.unblocked>=r.detached&&
    r.releaseReads.includes(r.detached)&&r.clearanceReads.length>0&&(r.east||r.south)
}

function scopeCounts(events,stages){
  const total={rows:0,different:0,first:null}
  for(const name of stages){
    const v=events.byStage[name]
    if(!v)continue
    total.rows+=v.rows
    total.different+=v.different
    if(v.first&&(!total.first||v.first.row<total.first.row))total.first=v.first
  }
  return total.rows?total:null
}

export function activateIndustry(job,events,add){
  if(job.egg)return activateEgg(job,events,add,scopeCounts)
  for(const s of events.industry.sites){
    const {source,target,mechanic,role,reference:r,counts}=s
    if((job.clearance||job.hq)&&!job.probe)continue
    const rollout=events.industry.reference.clearance
    const completed=r.finished&&(role!=='pause'||r.interrupted)
    if(job.clearance){
      const release=completed&&cleared(rollout)
      const scoped=stages=>scopeCounts(events,stages)
      add(source,mechanic,'release',role+' to '+target,release?
        scoped(['census','join','moveoff','release','block','read']):null)
      const arrived=!job.clearance.arrival||rollout.arrival?.stable>=10
      add(target,'movement','motion',role+(job.clearance.yard?' south':' east')+' after release',release&&arrived?
        scoped(['order','release','motion','goal','sample']):null)
    }else add(source,mechanic,'census',role+' to '+target,
      (job.field==='syrtis'?completed:r.finished)?counts:null)
    if(role!=='steady')add(source,'interruption','census',role+' on '+target,r.interrupted?counts:null)
    if(job.mobile){
      add(s.helper,'factory','census',source+' to '+target,r.finished?counts:null)
      if(role==='pause'){
        add(s.helper,'interruption','census','paused '+target,r.interrupted?counts:null)
        add(source,'movement','mobile','east while producing '+target,r.moved?events.byStage.mobile:null)
      }
    }
  }
  if(job.probe)for(const [key,counts] of Object.entries(events.points)){
    const [id,slot]=key.split('/')
    add(id,'attachment','point','sampled numeric slot '+slot,counts)
  }
}
