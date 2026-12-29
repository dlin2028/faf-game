import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { familyCases, generate } from './cases.mjs'

function outcome(powered,disabled,side){
  if(!powered || !disabled)return 'untested'
  const on=powered[side],off=disabled[side]
  if(!on || !off)return 'invalid'
  if([on.result,off.result].includes('blocked'))return 'blocked'
  if([on.result,off.result].includes('lost'))return 'lost'
  if(!on.transition || !off.transition)return 'inactive'
  if(!(on.intercepted || on.absorbed))return 'no-interception'
  if(!off.hullLoss || off.hullActive || !off.targetedBirths)return 'no-disabled-hit'
  return off.restored?'witnessed':'no-return'
}

function measurements(r){
  if(!r)return null
  const {result,transition,chargeLoss,hullLoss,intercepted,absorbed,depleted,rising,reactivated,restored,targetedBirths}=r
  return {result,transition,chargeLoss,hullLoss,hullActive:r.hullActive,hullBit:r.hullBit,
    intercepted,absorbed,depleted,rising,reactivated,restored,targetedBirths}
}

// Native entries use hexadecimal entity IDs. Join within one job only.
function firstDifference(trial){
  const {job,first,streams,events}=trial
  const entry=streams.entries.live.first
  const result={case:job.id,first,entry,states:streams.state.live.rows,entries:streams.entries.live.rows,
    checks:streams.checks.live.rows,firstMarker:events.first}
  const birth=events.byStage.birth?.first
  if(!job.probe || !entry?.entity || !birth || birth.tick!==entry.tick)return result
  const entity=String(parseInt(entry.entity,16))
  const read=line=>line?.split('|')
  const a=read(birth.reference),b=read(birth.candidate)
  if(![a,b].every(s=>s?.[0]==='birth' && s[3]===entity && s.length===14))return result
  const lane=events.barrier.lanes.find(l=>l.reference.actor===a[1])
  const shot=lane?.reference.shots.find(q=>q.t===birth.tick && q.entity===entity)
  if(shot && shot.target===lane.reference.entity)result.projectile={entity,shooter:job.actor,
    actor:a[1],receiver:lane.id,target:shot.target,weapon:shot.index,selector:shot.selector,
    reference:a.slice(4),candidate:b.slice(4)}
  return result
}

export function barrierReport(reports){
  const plans=[...familyCases('barrier'),...familyCases('barrierSeaRecovery')].map(o=>generate(o).job)
  const expected=new Map(plans.map(j=>[j.id,j]))
  const jobs=new Map(),pairs=new Map()
  for(const report of reports){
    for(const trial of report.trials){
      if(trial.job.kind!=='barrier')continue
      const {id}=trial.job
      assert.deepEqual(trial.job,expected.get(id),'unrecognized barrier recipe '+id)
      assert(!jobs.has(id),'repeated measurement '+id)
      jobs.set(id,trial)
    }
    for(const pair of report.pairs){
      if(!expected.has(pair.probe)||!pair.ordinary)continue
      assert(!pairs.has(pair.probe))
      pairs.set(pair.probe,pair)
    }
  }
  assert(jobs.size,'no barrier trials')
  const trials=[...jobs.values()]
  const {candidate,overlay}=trials[0]
  assert(trials.every(t=>t.candidate===candidate&&t.overlay===overlay),'mixed providers')
  const summarise=extra=>windowSummary(plans.filter(j=>!!j.recovery===extra),
    trials.filter(t=>!!t.job.recovery===extra),jobs,pairs)
  const result={candidate,overlay,...summarise(false)}
  if(trials.some(t=>t.job.recovery))result.seaRecovery=summarise(true)
  return result
}

function windowSummary(plans,trials,jobs,pairs){
  const lanes=[]
  for(const plan of plans.filter(j=>j.enabled && j.probe)){
    const family=plans.filter(j=>j.batch===plan.batch)
    for(const {id} of plan.lanes){
      const arm=enabled=>{
        const key=probe=>family.find(j=>j.enabled===enabled && j.probe===probe).id
        const probe=jobs.get(key(true)),ordinary=jobs.get(key(false))
        if(!probe&&!ordinary)return {status:'untested'}
        const pair=pairs.get(key(true))
        if(!probe || !ordinary || pair?.ordinary!==key(false))return {status:'incomplete-pair'}
        if(!pair.sameLiveBehavior)return {status:'observer-effect'}
        if([probe,ordinary].some(t=>t.scheduled.missing.length))return {status:'missing-reports'}
        const read=t=>t.events.barrier.lanes.find(l=>l.id===id)
        const lane=read(probe)
        return {status:'paired',live:probe.live&&ordinary.live,
          markers:!probe.events.different&&!ordinary.events.different,
          commonDifferences:read(ordinary).common.different+lane.common.different,
          reference:measurements(lane.reference),candidate:measurements(lane.candidate)}
      }
      const on=arm(true),off=arm(false)
      const status=[on,off].find(a=>a.status!=='paired')?.status
      const classify=side=>status??outcome(on,off,side)
      lanes.push({id,batch:plan.batch,on,off,reference:classify('reference'),candidate:classify('candidate')})
    }
  }
  const tally=side=>Object.fromEntries(Object.entries(Object.groupBy(lanes,l=>l[side])).map(([k,v])=>[k,v.length]))
  const count=test=>trials.filter(test).length
  return {summary:{plannedIds:lanes.length,reference:tally('reference'),candidate:tally('candidate'),
    jobs:trials.length,live:count(t=>t.live),ordered:count(t=>!t.events.different),strict:count(t=>t.strict),
    missing:trials.reduce((n,t)=>n+t.scheduled.missing.length,0),
    confirmed:trials.map(t=>pairs.get(t.job.id)).filter(p=>p?.confirmedDivergence).map(p=>p.ordinary)},
    failures:trials.filter(t=>t.first).map(firstDifference).sort((a,b)=>a.first.tick-b.first.tick),lanes}
}

if(import.meta.main){
  const reports=process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8')))
  console.log(JSON.stringify(barrierReport(reports),null,2))
}
