import assert from 'node:assert/strict'
import { engineerRoster } from './service.mjs'

export const serviceFields={
  spawn:'entity id army x y z',damage:'entity health',space:'massRemoved mass',
  actor:'entity lane id buildRate',
  order:'entity lane target',skip:'entity lane',clear:'entity lane',
  site:'entity lane army health',
  eco:'mass energy massIncome energyIncome massUse energyUse',
  work:'entity lane focus repairing reclaiming capturing progress health targetProgress army',
  pose:'entity x y z w qx qy qz',point:'entity slot x y z forwardX forwardY forwardZ',
}
export const serviceProbes=['eco','work','pose','point']
const operations=['repair','reclaim','capture']

export function describeService(job,rows) {
  const contexts=new Map(),rates=new Map()
  return i=>{
    if(!rows[i]) return
    const values=rows[i].marker.split('|')
    const [stage,entity,lane,focus,repair,reclaim,capture,progress]=values
    if(stage==='actor')rates.set(entity,+values[4])
    if(!serviceProbes.includes(stage)) return
    if(stage==='eco') return {input:{army:1}}
    if(stage==='work') contexts.set(entity,{lane:+lane,focus,repair,reclaim,capture,progress})
    const slot=stage==='point' ? +lane : undefined
    if(job.engineer){
      if(stage==='pose')contexts.get(entity).body=values.slice(2).map(Number)
      const input={...contexts.get(entity),actor:job.actor,rate:rates.get(entity)??job.rate,
        power:job.powered?'two-generators':'grid',start:job.start,clear:job.clear,resume:job.resume}
      return {entity,input,...job.chains.find(c=>c.slot===slot)}
    }
    return {entity,slot,selector:slot===job.route.at(-1)?job.selector:undefined,input:contexts.get(entity)}
  }
}

// Validate the original trial. Candidate differences are compared in order
// by the existing marker comparator, including omissions and changed entities.
export function validateService(job,rows) {
  return readService(job,rows).owners
}

function readService(job,rows) {
  const {actor,target,start,clear,resume,cap,probe,route}=job
  let index=0
  const owners=new Map(),units=[],sites=[],active=[false,false,false]
  const numeric=values=>assert(values.every(x=>x.trim() && Number.isFinite(+x)))
  const take=(t,stage,...expected)=>{
    const row=rows[index++]
    assert.equal(row?.tick,String(t),'missing '+stage+' at '+t)
    const [key,...args]=row.marker.split('|')
    assert.equal(key,stage)
    assert.equal(args.length,serviceFields[key]?.split(' ').length??0,row.marker)
    assert.deepEqual(args.slice(0,expected.length),expected.map(String))
    return args.slice(expected.length)
  }
  function spawn(id,army,x,i) {
    const [entity,...p]=take(5,'spawn')
    assert.match(entity,/^\d+$/)
    assert(!owners.has(entity))
    owners.set(entity,id)
    assert.deepEqual(p,[id,String(army),String(x),'16',String(96+(job.spacing??20)*(i-1))])
    return entity
  }
  const rates=[]
  function observeRates(t) {
    if(job.observeRate)for(const [i,entity] of units.entries()){
      const [id,rate]=take(t,'actor',entity,i+1)
      assert.equal(id,actor)
      numeric([rate])
      rates.push({t,entity,id,rate:+rate})
    }
  }
  for(let i=0;i<3;i++) units.push(spawn(actor,1,96,i))
  for(let i=0;i<3;i++) sites.push(spawn(target,i===2?2:1,100,i))
  if(job.powered)for(const i of [1,2])spawn('urb1301',1,48,i)
  observeRates(5)
  take(5,'damage',sites[0],300)
  const space=take(5,'space')
  numeric(space)
  assert(+space[0]>0 && +space[1]>=0)
  const samples=[[],[],[]]
  const reissued=[],outcomes=[],power=[]
  let spent=false,paid=false,initialIncome
  for(let t=5;t<cap-1;t++) {
    if(t===start||t===resume||t===clear)observeRates(t)
    if(t===start || t===resume) {
      if(t===resume) active.fill(false)
      for(let i=0;i<3;i++){
        const skip=job.engineer&&t===resume&&rows[index]?.marker.startsWith('skip|')
        if(skip)take(t,'skip',units[i],i+1)
        else take(t,'order',units[i],i+1,sites[i])
        if(t===resume)reissued.push(!skip)
      }
    }
    if(t===clear) {
      if(probe&&!job.engineer) assert(active.every(Boolean),'order never started before clear')
      for(let i=0;i<3;i++) take(t,'clear',units[i],i+1)
    }
    if([5,start+10,cap-2,resume-1].includes(t)) {
      for(let i=0;i<3;i++){
        const [id,lane,army,hp]=take(t,'site')
        assert.equal(+lane,i+1)
        numeric([id,army,hp])
        if(t===5) assert.deepEqual([id,+army,+hp],[sites[i],i===2?2:1,i===0?300:600])
        if(t===cap-2&&job.engineer){
          const complete=i===0?id===sites[0]&&army==='1'&&hp==='600':
            i===1?id==='-1'&&army==='-1'&&hp==='-1':
            +id>=0&&(!owners.has(id)||id===sites[2])&&army==='1'&&hp==='600'
          outcomes.push({id,army:+army,hp:+hp,complete})
          if(complete&&i===2)owners.set(id,target)
        }else if(t===cap-2) {
          if(i===0) assert.deepEqual([id,army,hp],[sites[0],'1','600'])
          if(i===1) assert.deepEqual([id,army,hp],['-1','-1','-1'])
          if(i===2) {
            assert(+id>=0 && !units.includes(id) && !sites.slice(0,2).includes(id))
            assert.equal(army,'1')
            assert.equal(hp,'600')
            owners.set(id,target)
          }
        }
      }
    }
    if(!probe) continue
    const eco=take(t,'eco')
    numeric(eco)
    if(job.engineer&&[5,start,clear,resume,cap-2].includes(t)){
      power.push({tick:t,stored:eco[1],income:eco[3],usage:eco[5]})
    }
    if(t===start)initialIncome=+eco[2]
    if((!job.engineer||t>start)&&+eco[4]>0 && +eco[5]>0) spent=true
    for(let i=0;i<3;i++){
      const [focus,...w]=take(t,'work',units[i],i+1)
      const flags=w.slice(0,3),[progress,hp,original,army]=w.slice(3).map(Number)
      numeric([focus,...w.slice(3)])
      assert(flags.every((f,j)=>f==='false'||(f==='true'&&(job.engineer||i===j))))
      const actions=flags.map(f=>f==='true')
      const working=flags[i]==='true'
      if(!job.engineer&&focus!=='-1'){
        assert.equal(focus,sites[i])
        assert(working)
        active[i]=true
      }
      if(!job.engineer&&(t<start || (t>=clear && t<=resume) || t===cap-2)) {
        assert(!working && focus==='-1' && progress===0)
      }
      if(i===1 && working && hp===-1 && progress>0 && +eco[2]>(job.engineer?initialIncome:1)) paid=true
      if(hp<0) assert.deepEqual([hp,original,army],[-1,-1,-1])
      else if(!job.engineer)assert.equal(army,i===2?2:1)
      samples[i].push({t,working,hp,progress,focus,actions})
      numeric(take(t,'pose',units[i]))
      for(const slot of route) numeric(take(t,'point',units[i],slot))
    }
  }
  take(cap-1,'end')
  assert.equal(index,rows.length)
  if(job.engineer){
    const lanes=outcomes.map((outcome,i)=>{
      const facts={entity:units[i],target:sites[i],operation:operations[i],
        reissued:reissued[i],outcome}
      if(probe)Object.assign(facts,activity(samples[i],facts,start,clear,resume))
      return facts
    })
    const extra=otherWork(samples,units,sites,start,clear,resume,reissued)
    return {owners,facts:{lanes,spent,paid,rates,extra,power}}
  }
  if(probe) {
    assert(active.every(Boolean) && spent && paid,'missing work, cost or reclaim income')
    const [repair,reclaim,capture]=samples
    assert(repair.some(x=>x.working && x.progress>0.5 && x.hp>300 && x.hp<600))
    assert(reclaim.some(x=>x.working && x.hp>0 && x.hp<600))
    assert(capture.some(x=>x.working && x.progress>0.9))
    assert.deepEqual(samples.map(v=>v.at(-1).hp),[600,-1,-1])
    if(clear!==undefined){
      for(const lane of samples){
        const gap=lane.filter(r=>r.t>=clear && r.t<=resume)
        assert.equal(new Set(gap.map(r=>r.hp)).size,1)
        assert(gap[0].hp>0)
      }
      assert(repair[clear-5].hp>300 && reclaim[clear-5].hp<600)
      assert(capture.some(r=>r.t<clear && r.progress>0))
      assert.equal(capture.find(r=>r.t>resume && r.working).progress,0)
    }
  }
  return {owners}
}

function otherWork(samples,units,sites,start,clear,resume,reissued){
  const intervals=[]
  for(const [i,series] of samples.entries())for(const [j,operation] of operations.entries()){
    let span
    for(const [n,r] of series.entries()){
      if(!r.actions[j]||r.focus==='-1')continue
      const k=sites.indexOf(r.focus)
      const continuing=span?.last===r.t-1&&span.focus===r.focus
      let reason
      if(r.t<start)reason='pre-order'
      else if(r.t>=clear&&r.t<resume)reason='gap'
      else if(r.t>=resume&&!reissued[i])reason='skipped'
      else if(continuing)reason=span.reason==='gap'?'pre-reissue':span.reason
      else if(k!==i||j!==i)reason='other-site'
      else continue
      const hp=samples[k]?.[n].hp??null
      if(span?.last!==r.t-1||span.reason!==reason||span.focus!==r.focus){
        span={entity:units[i],operation,focus:r.focus,reason,first:r.t,initialHP:hp}
        intervals.push(span)
      }
      span.last=r.t
      span.finalHP=hp
    }
  }
  return intervals.sort((a,b)=>a.first-b.first)
}

function activity(samples,{target,operation,reissued,outcome},start,clear,resume){
  const onTarget=r=>r.working&&r.focus===target
  function release(t){
    const n=t-samples[0].t
    if(!onTarget(samples[n])||!onTarget(samples[n-1]))return t
    return samples.find(r=>r.t>t&&!onTarget(r))?.t??Infinity
  }
  const first=release(start),second=reissued?release(resume):Infinity
  const continuing=first!==start
  const focused=r=>onTarget(r)&&(clear===undefined||r.t<clear?r.t>first:r.t>second)
  const active=samples.filter(focused)
  function changed(r,i){
    const prior=samples[i-1]
    if(!prior||r.hp<0||prior.hp<0)return false
    if(operation==='repair')return r.hp>prior.hp
    if(operation==='reclaim')return r.hp<prior.hp
    return onTarget(prior)&&r.progress>0&&r.progress>prior.progress
  }
  const progress=samples.filter((r,i)=>focused(r)&&changed(r,i))
  const facts={continuing,firstFocus:active[0]?.t??null,lastFocus:active.at(-1)?.t??null,
    firstProgress:progress[0]?.t??null,lastProgress:progress.at(-1)?.t??null,progressTicks:progress.length}
  if(clear!==undefined){
    const gap=samples.filter(r=>r.t>=clear&&r.t<resume)
    const stopped=gap.every(r=>!r.actions.some(Boolean)&&r.focus==='-1'&&r.hp===gap[0].hp&&r.hp>0)
    const residual=gap.filter(r=>!r.actions.some(Boolean)&&r.focus==='-1'&&r.progress!==0)
    const idle=stopped&&!residual.length
    const restart=progress.find(r=>r.t>resume)?.t??null
    const before=progress.some(r=>r.t<clear)
    const atClear=samples.some((r,i)=>r.t===clear&&focused(samples[i-1])&&changed(r,i))
    const stoppedAndResumed=stopped&&reissued&&restart!==null&&before&&active.some(r=>r.t===clear-1)
    const interrupted=idle&&stoppedAndResumed
    const last=samples.at(-1)
    const stalled=reissued&&!outcome.complete&&restart===null&&focused(last)
    Object.assign(facts,{before,atClear,stopped,unfocusedTicks:residual.length,
      idle,restart,stoppedAndResumed,interrupted,stalled,finalProgress:last.progress})
  }
  return facts
}

export function inspectEngineers(job,left,right){
  const a=readService(job,left),b=readService(job,right)
  return {owners:a.owners,summary:{reference:a.facts,candidate:b.facts}}
}

export function activateEngineers(job,events,add){
  const {reference,candidate}=events.engineer
  for(const [i,lane] of reference.lanes.entries()){
    const other=candidate.lanes[i]
    const observed=l=>l.outcome.complete&&(!job.probe||l.progressTicks>0)
    const counts=events.sites['site/'+(i+1)]
    const work=events.sites['work/'+(i+1)]
    const op=lane.operation
    if(!job.probe){
      add(job.actor,'outcome','site',op+' completed on site '+(i+1),observed(lane)||observed(other)||counts.different?counts:null)
      continue
    }
    const score=(name,scope,a,b)=>{
      const different=Math.max(Number(a!==b),work.different+counts.different)
      const result=a||b||different?{rows:work.rows+counts.rows,different}:null
      add(job.actor,name,'work',scope,result)
    }
    score(op,op+' focused work and completed site',observed(lane),observed(other))
    if(job.clear)score('interruption',op+' clear and restart',lane.interrupted,other.interrupted)
    if(lane.stalled||other.stalled)
      score('work',op+' active with no progress after reissue',lane.stalled,other.stalled)
  }
  if(job.probe){
    if(reference.extra.length||candidate.extra.length)
      add(job.actor,'work','work','pre-order, cross-site or gap work',events.byStage.work)
    const supply=r=>r.spent&&r.paid
    add(job.actor,'economy','eco','observed costs and reclaim income',
      supply(reference)||supply(candidate)?events.byStage.eco:null)
    for(const slot of job.route)add(job.actor,'attachment','point','sampled slot '+slot,events.points[job.actor+'/'+slot])
  }
}

export function engineerSummary(trials,pairs){
  const jobs=new Map(trials.filter(t=>t.job.engineer).map(t=>[t.job.id,t]))
  if(!jobs.size)return
  const list=engineerRoster.map(({actor,base,regular,land,rate,route,emissions})=>({
    actor,base,regular,rate,route,emissions,status:land?'untested':'no-land-creation',
    attempts:0,paired:0,missingArm:0,probeEffects:0,live:0,ordered:0,
    completed:[],stoppedAndResumed:[],interrupted:[],automatic:0,stalled:0,powered:0,
    pointReads:0,pointDifferences:0,missingReports:0
  }))
  for(const pair of pairs){
    const a=jobs.get(pair.ordinary),p=jobs.get(pair.probe)
    if(!a&&!p)continue
    const item=list.find(s=>s.actor===(a??p).job.actor)
    item.attempts++
    for(const t of [a,p])if(t)item.missingReports+=t.scheduled.missing.length
    if(p){
      const points=p.events.byStage.point
      item.pointReads+=points.rows
      item.pointDifferences+=points.different
      if(p.events.engineer.reference.extra.length)item.automatic++
      if(p.events.engineer.reference.lanes.some(l=>l.stalled))item.stalled++
      if(p.job.powered)item.powered++
    }
    if(!a||!p){item.missingArm++;continue}
    if(!pair.sameLiveBehavior){item.probeEffects++;continue}
    item.paired++
    if(!a.live||!p.live)continue
    item.live++
    if(!a.events.different&&!p.events.different)item.ordered++
    if(a.events.different||Object.entries(p.events.byStage)
      .some(([stage,s])=>s.different&&stage!=='pose'&&stage!=='point'))continue
    for(const [i,op] of operations.entries()){
      const facts=p.events.engineer
      const work=[facts.reference.lanes[i],facts.candidate.lanes[i]]
      if(!work.every(l=>l.progressTicks&&l.outcome.complete))continue
      if(!a.events.engineer.reference.lanes[i].outcome.complete||!a.events.engineer.candidate.lanes[i].outcome.complete)continue
      if(!item.completed.includes(op))item.completed.push(op)
      for(const key of ['stoppedAndResumed','interrupted'])
        if(work.every(l=>l[key])&&!item[key].includes(op))item[key].push(op)
    }
  }
  for(const item of list)if(item.attempts){
    item.status=item.paired!==item.attempts?'pair-unverified':item.live!==item.paired?'live-difference':
      item.ordered!==item.live?'marker-difference':item.completed.length===3?'matched-work':'incomplete-work'
  }
  const completed=list.reduce((n,r)=>n+r.completed.length,0)
  const stoppedAndResumed=list.reduce((n,r)=>n+r.stoppedAndResumed.length,0)
  const interrupted=list.reduce((n,r)=>n+r.interrupted.length,0)
  return {eligible:list.length,attempted:list.filter(r=>r.attempts).length,completed,stoppedAndResumed,interrupted,actors:list}
}
