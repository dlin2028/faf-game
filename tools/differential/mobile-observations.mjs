import assert from 'node:assert/strict'
import { mobileBuilder, mobileRoster } from './mobile-builders.mjs'
import { helperReader } from './mobile-helper-observations.mjs'
import { sha256 } from '../files.mjs'

export const mobileFields={
  spawn:'entity id army x y z rate layer',
  build:'entity lane product x y z rate allowed placement issued',
  bank:'mass energy massIncome energyIncome massUsage energyUsage',
  support:'entity health',
  work:'entity lane rate building focus count productEntity product army x y z fraction beingBuilt health others',
  pose:'entity x y z w qx qy qz',
  clock:'entity paused heading pitch heading2 pitch2 seconds duration fraction rate',
  point:'entity slot x y z forwardX forwardY forwardZ',
  helpers:'pods uef cybran bots next slot returning',
  link:'owner role index status entity unit army layer parent attached ownerField spawned focus guard paused queue command',
  named:'entity selector x y z forwardX forwardY forwardZ'
}
export const mobileProbes=['pose','clock','point','named']
const entity=v=>/^(0|[1-9]\d*)$/.test(v)&&+v<=0xffffffff
const numeric=values=>assert(values.every(v=>v.trim()&&Number.isFinite(+v)),values.join('|'))
const flag=v=>{
  assert(v==='true'||v==='false',v)
  return v==='true'
}
const missing=['-1','-','-1','-','-','-','-','-','-','-']

function work(t,lane,s,v,prev) {
  const [rate,building,focus,count,id,key,army,x,y,z,f,b,h,others]=v
  numeric([rate])
  const active=flag(building)
  assert(focus==='-1'||entity(focus))
  assert(entity(count))
  if(t===9)s.rate9=+rate
  if(t===5)assert.equal(s.rate5,+rate)
  if(count!=='1') {
    assert.deepEqual(v.slice(4),missing)
    if(+count>1)s.invalid??='ambiguous'
    else if(s.firstSight)s.invalid??='lost'
    return
  }
  assert(entity(id)&&entity(army)&&key===lane.product)
  numeric([x,y,z,f,h])
  assert(+f>=0&&+f<=1)
  const beingBuilt=flag(b)
  s.firstSight??=t
  if(+f>0)s.firstPositive??=t
  s.productEntity??=id
  if(!s.issued)s.invalid??='unordered'
  if(id!==s.productEntity)s.invalid??='replaced'
  if(army!=='1')s.invalid??='wrong-army'
  s.center??=[+x,+y,+z]
  if(!lane.site.every((value,i)=>+v[7+i]===value+(i===1?0:0.5)))s.invalid??='wrong-site'
  if(+h<=0)s.invalid??='lost'
  if(others!=='-') {
    for(const item of others.split(',')) {
      assert.match(item,/^\d+:[a-z0-9_]+$/)
      assert.notEqual(item.split(':')[0],s.entity)
    }
    s.sharedTicks++
    s.firstShared??={tick:t,others}
  }
  const focused=active&&beingBuilt&&focus===id
  if(prev&&prev.id===id) {
    if(+f<prev.fraction)s.invalid??='regressed'
    if(+f>prev.fraction) {
      s.growth++
      if(focused&&prev.focused&&others==='-'&&!prev.shared) {
        s.firstProgress??=t
        s.attributed++
      }
    }
  }
  if(+f===1&&!beingBuilt&&+h>0)s.completion??=t
  else if(s.completion)s.invalid??='completion-lost'
  s.fraction=+f
  return {id,fraction:+f,focused,shared:others!=='-'}
}

function controls(s,v,previous) {
  const clock=s.clock
  if(flag(v[0]))clock.paused++
  for(const [key,values] of [['arm',v.slice(1,3)],['alternate',v.slice(3,5)],['opening',v.slice(5)]]) {
    const bucket=clock[key]
    if(values.every(x=>x==='-'))bucket.absent++
    else if(values.every(x=>x==='error'))bucket.errors++
    else {
      numeric(values)
      bucket.samples++
      if(key!=='opening')continue
      const [seconds,duration,fraction,rate]=values.map(Number)
      if(duration<=0) {
        assert.equal(fraction,0)
        bucket.inactive++
        return
      }
      assert(seconds>=0&&seconds<=duration&&fraction>=0&&fraction<=1)
      if(previous!==undefined) {
        if(seconds<previous)clock.reverse++
        else if(seconds>previous)clock.advance++
        else {
          clock.hold++
          if(rate!==0)clock.holdWithRate++
        }
      }
      return seconds
    }
  }
}

const readings=()=>({samples:0,absent:0,errors:0})
function collect(job,rows) {
  let i=0
  function take(t,stage,...prefix) {
    const row=rows[i++]
    assert.equal(row?.tick,String(t),stage+' tick '+t)
    const [actual,...v]=row.marker.split('|')
    assert.equal(actual,stage)
    assert.equal(v.length,mobileFields[stage].split(' ').length,row.marker)
    for(const [j,p] of prefix.entries())assert.equal(v[j],String(p),row.marker)
    return v.slice(prefix.length)
  }
  const owners=new Map(),lastWork=[],lastTime=[]
  const helpers=job.helpers&&helperReader(job,owners)
  function spawn(input) {
    const [id,key,army,x,y,z,rate,layer]=take(5,'spawn')
    assert(entity(id)&&!owners.has(id))
    owners.set(id,key)
    numeric([x,y,z,rate])
    assert.deepEqual([key,army,+x,+y,+z,layer],[input.id,'1',...input.spawn,'Land'])
    return {entity:id,rate5:+rate}
  }
  const supports=job.supports.map(spawn)
  const lanes=job.lanes.map(l=>({
    ...spawn(l),id:l.id,lane:l.lane,product:l.product,firstSight:null,firstPositive:null,
    firstProgress:null,completion:null,attributed:0,growth:0,sharedTicks:0,
    ...(job.probe?{missing:{},clock:{paused:0,arm:readings(),alternate:readings(),
      opening:{...readings(),inactive:0},advance:0,reverse:0,hold:0,holdWithRate:0}}:{})
  }))
  for(let t=5;t<job.cap-1;t++) {
    const start=i
    if(t===job.build)for(const [j,l] of job.lanes.entries()) {
      const s=lanes[j]
      const [rate,allowed,placement,issued]=take(t,'build',s.entity,l.lane,l.product,...l.site)
      numeric([rate])
      s.orderRate=+rate
      s.allowed=flag(allowed)
      s.placement=flag(placement)
      s.issued=flag(issued)
      assert.equal(s.issued,s.allowed&&s.placement)
    }
    numeric(take(t,'bank'))
    for(const support of supports) {
      const health=take(t,'support',support.entity)
      numeric(health)
      if(+health[0]<=0)support.lost??=t
    }
    for(const [j,l] of job.lanes.entries()) {
      const s=lanes[j]
      const sample=take(t,'work',s.entity,l.lane)
      const current=work(t,l,s,sample,lastWork[j])
      if(current) {
        if(owners.has(current.id))assert.equal(owners.get(current.id),l.product)
        owners.set(current.id,l.product)
      }
      lastWork[j]=current
      if(!job.probe)continue
      numeric(take(t,'pose',s.entity))
      lastTime[j]=controls(s,take(t,'clock',s.entity),lastTime[j])
      for(const {slot} of l.route) {
        const values=take(t,'point',s.entity,slot)
        if(values.every(v=>v==='-'))s.missing[slot]=(s.missing[slot]??0)+1
        else numeric(values)
      }
    }
    if(helpers){
      const end=i
      while(rows[i]?.tick===String(t))i++
      helpers.frame(t,rows.slice(start,end),rows.slice(end,i))
    }
  }
  assert.deepEqual([rows[i]?.tick,rows[i]?.marker,i+1],[String(job.cap-1),'end',rows.length])
  for(const s of lanes) {
    s.productive=!!(s.issued&&!s.invalid&&s.attributed)
    s.completed=!!(s.productive&&s.completion&&!s.sharedTicks)
    s.status=s.invalid??(!s.allowed?'ineligible':!s.placement?'placement-rejected':
      !s.firstSight?'unobserved':s.sharedTicks?'shared':!s.growth?'stalled':
      !s.attributed?'unattributed':s.completed?'complete':'progress')
  }
  return {owners,facts:{supports,lanes,...(helpers?{helpers:helpers.finish(lanes)}:{})}}
}

// Locate the previous same-stage reading without retaining the full log in report.json.
export function mobileContext(job,rows,i) {
  const row=rows[i]
  if(!row)return {}
  const [stage,entity,slot,index,status,linked,unit]=row.marker.split('|')
  if(stage==='bank'||stage==='end')return {entity:undefined}
  if(stage==='helpers')return {entity:undefined,input:{group:job.group}}
  if(stage==='link')return {entity:status==='live'?linked:undefined,id:unit,input:{owner:entity,role:slot,index}}
  const lane=job.lanes.find((l,j)=>rows[job.supports.length+j]?.marker.startsWith('spawn|'+entity+'|'))
  const request=stage==='point'?lane?.route.find(p=>p.slot===+slot):null
  const prefix=stage+'|'+entity+'|'+(stage==='point'?slot+'|':'')
  let previous=null
  for(let k=i-1;k>=0;k--) {
    if(rows[k].marker.startsWith(prefix)) {previous=rows[k];break}
  }
  const context={entity,previous}
  if(job.helpers&&!lane&&(stage==='point'||stage==='named')){
    const n=stage==='named'?1:+slot
    return {...context,slot:n,path:n?[0,n]:[0],selector:stage==='named'?slot:undefined,
      input:{group:job.group,order:job.build}}
  }
  if(!lane)return context
  context.lane=lane.lane
  context.id=lane.id
  context.input={group:job.group,order:job.build,site:lane.site,product:lane.product,spawn:lane.spawn}
  if(request) {
    context.slot=request.slot
    context.selector=request.selector
    context.path=[]
    for(let p=request;p;p=lane.route.find(x=>x.slot===p.parent))context.path.unshift(p.slot)
    const clock=rows[i-1-lane.route.indexOf(request)]
    if(clock?.marker.startsWith('clock|'+entity+'|'))context.input.clock=clock.marker
  }
  return context
}

export function inspectMobile(job,left,right) {
  const {id,kind,field,group,probe}=job
  const {plan,script}=mobileBuilder({id,kind,field,group,probe,...(job.helpers?{helpers:true}:{})})
  assert.deepEqual(job,{...plan,digest:sha256(script)})
  const {owners,facts:reference}=collect(job,left)
  const {facts:candidate}=collect(job,right)
  // One spawn, one order marker and one work sample per tick from 5 up to the end marker.
  const samples=job.cap-1-5
  const builders=Object.fromEntries(reference.lanes.map(l=>[l.id,{rows:samples+2,different:0,first:null}]))
  function describe(i) {
    if(left[i]?.marker!==right[i]?.marker)return mobileContext(job,left[i]?left:right,i)
    const [stage,entity]=left[i].marker.split('|',2)
    if(stage==='point'&&left[i].marker.endsWith('|-'))return {entity,missing:true}
    return {entity:stage==='bank'?undefined:entity}
  }
  function difference(i,delta) {
    delta.previousCandidate=mobileContext(job,right,i).previous
    if(!delta.lane||mobileProbes.includes(delta.stage))return
    const count=builders[delta.id]
    count.different++
    count.first??=delta
  }
  return {owners,describe,difference,summary:{reference,candidate,builders}}
}

export function activateMobile(job,events,add) {
  if(job.helpers)return
  const {reference:a,candidate:b,builders}=events.mobileBuilders
  for(const [i,l] of job.lanes.entries()) {
    const ref=a.lanes[i],other=b.lanes[i],counts=builders[l.id]
    if(!job.probe) {
      const measured=ref.productive&&other.productive
      add(l.id,'construction','work','focused construction of '+l.product,
        measured||counts.different&&(ref.productive||other.productive)?counts:null)
    } else for(const {slot} of l.route) {
      const count=events.points[l.id+'/'+slot]
      add(l.id,'attachment','point','sampled mobile builder slot '+slot,count??null)
    }
  }
}

export function mobileSummary(trials,pairs) {
  const jobs=new Map(trials.filter(t=>t.job.kind==='mobileBuilders'&&!t.job.helpers).map(t=>[t.job.id,t]))
  if(!jobs.size)return
  const {lanes,prior,excluded}=mobileRoster()
  const actors=lanes.map(({id,group,lane,product})=>({id,group,lane,product,status:'untested'}))
  for(const pair of pairs) {
    const a=jobs.get(pair.ordinary),p=jobs.get(pair.probe)
    if(!a&&!p)continue
    for(const [i,l] of (a??p).job.lanes.entries()) {
      const item=actors.find(r=>r.id===l.id)
      if(!a||!p){item.status='missing-arm';continue}
      if(!pair.sameLiveBehavior){item.status='probe-effect';continue}
      const facts=[a,p].flatMap(t=>[t.events.mobileBuilders.reference.lanes[i],t.events.mobileBuilders.candidate.lanes[i]])
      item.live=a.live&&p.live
      item.ordered=!a.events.different&&!p.events.different
      item.productive=facts.every(f=>f.productive)
      item.completed=facts.every(f=>f.completed)
      item.status=!item.live?'live-difference':a.events.mobileBuilders.builders[l.id].different?'work-difference':
        !item.productive?facts[0].status:item.completed?'matched-complete':'matched-progress'
    }
  }
  return {eligible:actors.length,attempted:actors.filter(r=>r.status!=='untested').length,
    matchedProgress:actors.filter(r=>r.status.startsWith('matched-')).length,
    matchedComplete:actors.filter(r=>r.status==='matched-complete').length,
    prior:prior.map(({id,prior})=>({id,prior})),excluded:excluded.map(r=>r.id),actors}
}
