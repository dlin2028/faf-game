import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { airTargets } from './air-targets.mjs'
import { familyCases, generate } from './cases.mjs'

const tally=(rows,key)=>Object.fromEntries(Object.entries(Object.groupBy(rows,key)).map(([k,v])=>[k,v.length]))
const earliest=rows=>rows.filter(Boolean).sort((a,b)=>a.tick-b.tick)[0]??null
const shotDifference=q=>[q.events.first,q.poses?.first,q.points?.first].filter(Boolean).sort((a,b)=>a.row-b.row)[0]

function diagnose(t) {
  const {events,streams}=t
  const tail=earliest(Object.values(streams).map(s=>s.tail.first))
  const firstInput=earliest(['spawn','cross'].map(k=>events.byStage[k]?.first))
  const firstShot=events.shots.map(shotDifference).find(Boolean)??null
  return {case:t.job.id,probe:t.job.probe,first:t.first,entry:streams.entries.live.first,
    firstMarker:events.first,firstInput,firstShot,tail,missing:t.scheduled.missing,
    native:t.native,outcomes:t.outcomes}
}

function pairStatus(ordinary,probe,pair) {
  if(!ordinary && !probe)return 'untested'
  if(!ordinary || !probe || !pair)return 'incomplete-pair'
  if(!pair.sameLiveBehavior)return 'observer-effect'
  for(const {job,events} of [ordinary,probe]) {
    for(const [key,n] of [['spawn',1+2*job.actors.length],['cross',job.actors.length]]) {
      const stage=events.byStage[key]
      if(stage?.different)return 'changed-input'
      if(stage?.rows!==n)return 'missing-input'
    }
  }
  return 'paired'
}

function aim(shot,actor) {
  if(shot.input.target==='-1' || shot.targetFrame?.length!==7)return 'missing-target'
  if(shot.input.target!==actor.target)return 'other-target'
  return shot.targetLayer==='Air'?'intended-air':'other-layer'
}

function score(shot,actor,selector) {
  const {route}=selector
  if(shot.events.rows!==4)return 'incomplete-call'
  if(shot.events.different!==0)return 'different'
  if(!selector.aliases.length)return 'undeclared-selector'
  if(!route.length || shot.slot!==route.at(-1) || !(shot.slot<actor.count))return 'unknown-slot'
  if(!shot.muzzle || !shot.atSlot)return 'unresolved'
  if(!shot.muzzle.every((v,i)=>v===shot.atSlot[i]))return 'muzzle-slot-disagreement'
  const {poses,points,path}=shot
  if(poses?.rows!==2)return 'missing-pose'
  if(poses.different!==0)return 'different-pose'
  if(path?.length!==route.length || path.some((slot,i)=>slot!==route[i]))return 'unknown-path'
  if(points?.rows!==2*path.length || points.missing!==0)return 'missing-point'
  if(points.different!==0)return 'different-path'
  if(!shot.projectile || shot.birth?.length!==10)return 'no-birth'
  const target=aim(shot,actor)
  return target==='intended-air'?'witnessed':target
}

function measurement(probe,actor,mount,pair,selected) {
  const {events}=probe
  const shots=events.shots.filter(s=>s.id===actor.id && s.input.weapon===mount.index)
  const binding=[actor.events.runtime,mount.binding]
  const disputedBinding=binding.some(row=>row?.rows!==1 || row.different!==0)
  const blocked=pair.status!=='paired'?pair.status:mount.index>actor.runtime?'unbound':
    !mount.bound?'unsupported-binding':disputedBinding?'disputed-binding':null
  const selectors=mount.selectors.map(s=>{
    const {kind,selector,route,aliases}=s
    const calls=shots.filter(q=>q.input.kind===kind && q.selector===selector)
    const outcomes=calls.map(q=>blocked??score(q,actor,s))
    const results=tally(outcomes,r=>r)
    const exceptions=[]
    for(const [i,result] of outcomes.entries()) {
      if(result==='witnessed')continue
      const {tick,serial,input,targetLayer,projectile}=calls[i]
      exceptions.push({tick,serial,result,target:input.target,expected:input.expected,targetLayer,projectile})
    }
    const first=calls.map(shotDifference).find(Boolean)??null
    return {kind,selector,route,aliases,calls:calls.length,births:s.births,
      creditedBirths:selected?results.witnessed??0:0,results,exceptions,first}
  })
  const creditedBirths=selectors.reduce((n,s)=>n+s.creditedBirths,0)
  const status=blocked??(!shots.length?'no-call':!selected?'secondary':creditedBirths?'witnessed':'uncredited')
  return {probe:probe.job.id,label:mount.label,bound:mount.bound,status,calls:shots.length,births:mount.births,
    noShots:mount.noShots,targets:tally(shots,s=>aim(s,actor)),creditedBirths,selectors}
}

function totals(trials) {
  const count=test=>trials.filter(test).length
  return {jobs:trials.length,live:count(t=>t.live),ordered:count(t=>!t.events.different),
    tails:count(t=>t.tails),strict:count(t=>t.strict),
    missing:trials.reduce((n,t)=>n+t.scheduled.missing.length,0)}
}

function verified(reports,cases) {
  const plans=cases.map(c=>generate(c).job)
  const expected=new Map(plans.map(j=>[j.id,j]))
  const jobs=new Map(),links=new Map()
  for(const report of reports) {
    for(const trial of report.trials) {
      const {id,kind,air}=trial.job
      if(!expected.has(id) && !(kind==='fire' && air))continue
      assert.deepEqual(trial.job,expected.get(id),'unrecognized air recipe '+id)
      assert(!jobs.has(id),'duplicate air trial '+id)
      jobs.set(id,trial)
    }
    for(const link of report.pairs) {
      if(!expected.has(link.probe) || !link.ordinary)continue
      assert(!links.has(link.probe),'duplicate pair '+link.probe)
      links.set(link.probe,link)
    }
  }
  const trials=[...jobs.values()]
  assert(trials.length,'no air trials')
  const {candidate,overlay}=trials[0]
  assert(trials.every(t=>t.candidate===candidate && t.overlay===overlay),'mixed providers')

  return {plans,jobs,links,candidate,overlay,trials}
}

export function airTargetReport(reports,seed=390) {
  const {decisions,cases}=airTargets(seed)
  const {plans,jobs,links,candidate,overlay,trials}=verified(reports,cases)
  const mounts=decisions.map(d=>({...d,status:d.reason==='selected'?'untested':'deferred'}))
  const selected=mounts.filter(m=>m.reason==='selected')
  const pairs=[],secondary=[]
  for(let i=0;i<plans.length;i+=2) {
    const [clean,observed]=plans.slice(i,i+2)
    const ordinary=jobs.get(clean.id),probe=jobs.get(observed.id),link=links.get(observed.id)
    if(link)assert.equal(link.ordinary,clean.id,'wrong ordinary partner')
    const status=pairStatus(ordinary,probe,link)
    const pair={ordinary:clean.id,probe:observed.id,status,
      live:ordinary && probe?ordinary.live && probe.live:null,strict:ordinary && probe?ordinary.strict && probe.strict:null,
      confirmedDivergence:status==='paired' && !!link?.confirmedDivergence}
    if(status==='observer-effect')Object.assign(pair,{reference:link.reference,candidate:link.candidate})
    pairs.push(pair)
    for(const {id} of observed.actors) {
      const planned=selected.filter(d=>d.id===id)
      for(const m of planned)m.status=probe?'missing-mount':status
      if(!probe)continue
      const actor=probe.events.fire.find(a=>a.id===id)
      if(!actor)continue
      for(const m of actor.mounts) {
        const decision=planned.find(d=>d.index===m.index)
        if(!decision && !m.calls)continue
        const result=measurement(probe,actor,m,pair,!!decision)
        if(decision)Object.assign(decision,result)
        else secondary.push({id,index:m.index,key:id+'/'+m.index,...result})
      }
    }
  }
  const selectors=selected.flatMap(m=>m.selectors??[])
  const sum=(rows,key)=>rows.reduce((n,r)=>n+(r[key]??0),0)
  const targetCounts=Object.fromEntries(['intended-air','other-target','missing-target','other-layer']
    .map(target=>[target,sum(selected.map(m=>m.targets??{}),target)]))
  const summary={declarations:mounts.length,reasons:tally(mounts,m=>m.reason),selected:selected.length,
    actors:new Set(selected.map(m=>m.id)).size,status:tally(selected,m=>m.status),
    ordinary:totals(trials.filter(t=>!t.job.probe)),probe:totals(trials.filter(t=>t.job.probe)),
    pairs:tally(pairs,p=>p.status),confirmed:pairs.filter(p=>p.confirmedDivergence).map(p=>p.ordinary),
    calls:sum(selected,'calls'),targets:targetCounts,births:sum(selected,'births'),creditedBirths:sum(selected,'creditedBirths'),
    creditedMounts:selected.filter(m=>m.creditedBirths).length,creditedSelectors:selectors.filter(s=>s.creditedBirths).length,
    secondaryCalls:sum(secondary,'calls'),secondaryBirths:sum(secondary,'births')}
  const firstTick=d=>earliest([d.first,d.firstMarker,d.tail])?.tick??Infinity
  const failures=trials.filter(t=>!t.strict).map(diagnose).sort((a,b)=>firstTick(a)-firstTick(b))
  return {candidate,overlay,seed,summary,pairs,mounts,secondary,failures}
}

// Separate repeat jobs from the roster. An installed enhancement or a
// successful move must be demonstrated in both ordinary and probe data.
export function airControlReport(reports,family) {
  assert(['airUpgrade','airReturn'].includes(family),'unknown control family')
  const {plans,jobs,links,candidate,overlay,trials}=verified(reports,familyCases(family))
  assert.equal(jobs.size,4,'expected both control pairs')
  const arms=[]
  for(let i=0;i<plans.length;i+=2) {
    const a=jobs.get(plans[i].id),b=jobs.get(plans[i+1].id)
    const link=links.get(b.job.id)
    assert.equal(link?.ordinary,a.job.id,'wrong control partner')
    const status=pairStatus(a,b,link)
    const upgrade=family==='airUpgrade',channels=upgrade?[2]:[4,5]
    const markers=upgrade?['task','fund','upgrade']:['return']
    const verified=[a,b].every(t=>{
      const actor=t.events.fire[0]
      if(markers.some(k=>t.events.byStage[k]?.different!==0))return false
      if(!upgrade)return actor.revisit===t.job.revisit
      const at=tick=>actor.upgrades.find(r=>r.tick===tick)?.installed
      return at(15)===false && at(t.job.start-1)===(t.job.nanite==='issue')
    })
    const actor=b.events.fire[0],trigger=upgrade?b.job.start:101
    const shots=b.events.shots.filter(s=>s.tick>=trigger && channels.includes(s.input.weapon))
    const results=shots.map(s=>{
      const m=actor.mounts.find(m=>m.index===s.input.weapon)
      const selector=m?.selectors.find(v=>v.kind===s.input.kind && v.selector===s.input.selector)
      const valid=m?.bound && [actor.events.runtime,m.binding].every(r=>r?.rows===1 && r.different===0)
      const result=status!=='paired'?status:!verified?'unverified-control':
        !valid || !selector?'disputed-binding':score(s,actor,selector)
      return {tick:s.tick,weapon:s.input.weapon,slot:s.slot,serial:s.serial,result}
    })
    arms.push({arm:b.job.nanite??b.job.revisit,status,verified,upgrades:actor.upgrades,
      calls:results.length,witnessed:results.filter(s=>s.result==='witnessed').length,results,
      live:a.live&&b.live,ordered:!a.events.different&&!b.events.different,
      first:a.first??b.first,firstMarker:a.events.first??b.events.first})
  }
  return {candidate,overlay,family,summary:totals(trials),arms}
}

if(import.meta.main) {
  const {values,positionals}=parseArgs({allowPositionals:true,options:{seed:{type:'string',default:'390'},controls:{type:'string'}}})
  const reports=positionals.map(p=>JSON.parse(readFileSync(p,'utf8')))
  const report=values.controls ? airControlReport(reports,values.controls) : airTargetReport(reports,+values.seed)
  console.log(JSON.stringify(report,null,2))
}
