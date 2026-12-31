import assert from 'node:assert/strict'
import { isDeepStrictEqual as same } from 'node:util'
import { familyCases, generate, table } from './cases.mjs'
import { inspectFire } from './fire-observations.mjs'
import { mobileWitness } from './mobile-helper-observations.mjs'

// These witnesses are scoped to the T446, T480 and T609 scripts. A
// helper's presence alone does not establish an operation on that helper.
const fixture=name=>table(new URL('../../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
let credit,legs,queues,deployments

function lifetime(entries,entity,cap){
  const key=Number(entity).toString(16).padStart(8,'0')
  const ticks=[]
  for(const line of entries){
    const [beat,lane,id]=line.split(' ')
    if(+beat>cap)break
    if(lane==='e'&&id===key)ticks.push(+beat)
  }
  return {first:ticks[0]??null,last:ticks.at(-1)??null,rows:ticks.length,
    continuous:ticks.every((t,i)=>t===ticks[0]+i)}
}

function beacon(job,s,rows,entries){
  credit??=new Map(fixture('T446/probe-credit').map(r=>[r.case,r]))
  legs??=Map.groupBy(fixture('T446/outcomes'),r=>r.case)
  queues??=Map.groupBy(['pilot','fleet'].flatMap(f=>fixture('T446/'+f+'/queue')),r=>r.id)
  const key=job.id.slice(0,-2),measured=credit.get(key),trips=legs.get(key)
  const {beaconEntity:entity,beaconType:id,secondRider:rider}=measured
  const native=lifetime(entries,entity,job.cap)
  if(!s.loaded||s.target!==entity||s.beacon!==id||s.second!==rider||
    !['load','origin','destination','request','clear'].every(k=>s.orders[k]==='issued')||
    s.queue!==101||s.ordered!==141||s.waiting!==141||s.lastWaiting!==+measured.lastWaiting||
    s.emptyQueue!==951||native.first!==101||native.last!==950||!native.continuous)return null

  const callbacks=[]
  for(const [i,leg] of trips.entries()){
    const trip=i?s.two:s.one
    if(trip?.id!==leg.rider||trip.boarding!==+leg.boarding||trip.released!==+leg.released||
      trip.landed!==+leg.landed||trip.seat!==leg.callback||
      job.routes.find(r=>r.selector===trip.seat)?.chain.join('/')!==leg.path)return null
    for(const [stage,t] of [['attach',leg.attached],['detach',leg.released]])
      callbacks.push({t:+t,id:leg.rider,stage,seat:leg.callback})
  }
  if(!same(s.callbacks,callbacks))return null

  // The route reader validates one frame per tick and resolves the actual
  // occupied seat. Check every queue, membership and wait interval, including
  // the explicit zero-count census after clear. A choice of -1 is ambiguous.
  const spans=Map.groupBy(queues.get(job.id),r=>r.type+'/'+r.entity)
  let last=100
  for(const {tick,marker} of rows){
    const [stage,who,...v]=marker.split('|')
    if(stage==='beacon'){
      if(+tick!==++last||who!==entity||!same(v,[id,'112','16','84']))return null
    }
    const expected=spans.get(stage+'/'+who)
    if(expected){
      const fields=v.slice(stage==='choice'?0:3).join('/')
      if(!expected.some(r=>+tick>=+r.firstTick&&+tick<=+r.lastTick&&r.fields===fields))return null
    }
  }
  if(last!==951)return null
  return {id,entity,native,last,rider,pickup:s.two.boarding,seat:s.two.seat,path:trips[1].path}
}

function replacement(job,actor,rows,entries){
  deployments??=new Map(fixture('T478/reference/T480-handoff').map(r=>[r.case,r]))
  const expected=deployments.get(job.id)
  const {entity,target,handoff:h}=actor
  const native=lifetime(entries,entity,job.cap)
  const source=lifetime(entries,h.source,job.cap)
  // The entry's marker stores requested XYZ/WXYZ and directly read HP.
  // The unique successor lookup is part of the pinned T480 script.
  if(h.source!==expected.entryID||entity!==expected.successorID||target!==expected.target||
    rows[1].marker.split('|').at(-1)!==expected.entryHP||h.hp!==expected.hp||+h.position[1]!==12||
    h.layer!==expected.layer||h.orderLayer!==expected.orderLayer||source.rows||
    native.first!==+expected.firstLive||native.last!==+expected.lastLive||!native.continuous||
    !actor.health.some(r=>r.tick>job.ground.order&&r.hp!==null&&r.hp<actor.initialHealth))return null
  return {id:job.entry,entity:h.source,source,successor:entity,native,order:job.ground.order,target}
}

export function helperEvidence(job,events,left,right){
  if(job.kind==='mobileBuilders'&&job.helpers)return {
    reference:mobileWitness(job,events.mobileBuilders.reference,left.entries,lifetime),
    candidate:mobileWitness(job,events.mobileBuilders.candidate,right.entries,lifetime)
  }
  const route=job.kind==='ferry'&&job.route
  if(!route&&!(job.kind==='fire'&&job.entry==='xrb2308'))return
  const families=route?['ferryRoute','ferryRoutes']:['coastalDeploy']
  const input=families.flatMap(familyCases).find(c=>c.id===job.id)
  if(!input||!same(generate(input).job,job))return
  if(route)return {
    reference:beacon(job,events.ferry.reference,left.markers,left.entries),
    candidate:beacon(job,events.ferry.candidate,right.markers,right.entries)
  }
  const reference=replacement(job,events.fire[0],left.markers,left.entries)
  let candidate=null
  try{
    const [actor]=inspectFire(job,right.markers).fire
    candidate=replacement(job,actor,right.markers,right.entries)
  }catch(error){
    // Keep the ordered comparison's first difference on malformed input.
    if(!(error instanceof assert.AssertionError))throw error
  }
  return {reference,candidate}
}

export function activateHelper({job,events,live},add){
  const pair=events.helper
  if(!live||events.different!==0||!pair?.reference||!same(pair.reference,pair.candidate))return
  if(job.helpers){
    for(const {id,role,rows} of pair.reference.actors){
      const bot=role==='bot'
      add(id,bot?'build-bot':'pod-anchor','link',bot?'guard, focus, return and removal':'pod anchor during flight and return',
        {rows,different:0})
    }
    return
  }
  const {id}=pair.reference
  if(job.route)add(id,'beacon','beacon','unique ferry request, pickup and removal after clear')
  else add(id,'replacement','handoff','Water entry replaced by a unique submerged XRB2309')
}
