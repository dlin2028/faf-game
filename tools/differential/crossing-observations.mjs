import assert from 'node:assert/strict'

export const crossingFields = {
  spawn:'entity id x y z', clear:'entity', move:'entity x y z', replace:'entity x y z', stop:'entity',
  body:'entity x y z w qx qy qz moving layer terrain surface', clock:'entity seconds rate duration',
  bounds:'entity minX minY minZ maxX maxY maxZ', point:'entity slot x y z forwardX forwardY forwardZ',
  contact:'entity callback selector x y z', change:'entity callback current previous',
}
export const crossingProbes = ['body','clock','bounds','point','contact','change']
const callbacks = {
  contact:['OnAnimCollision','OnAnimTerrainCollision','OnNotAnimTerrainCollision'],
  change:['OnMotionHorzEventChange','OnLayerChange','OnTerrainTypeChange'],
}
const finite = values => values.every(v=>v.trim().length && Number.isFinite(+v))
const numbers = values => assert(finite(values),'nonfinite crossing sample')
const stageOf = row => row.marker.split('|',1)[0]

// Require all scheduled reads from the reference. Contact and change
// callbacks can interleave at any point after their owner has spawned.
function validate(job,rows) {
  const owners=new Map()
  let i=0
  function take(t,stage,...expected) {
    while (i<rows.length && Object.hasOwn(callbacks,stageOf(rows[i]))) {
      const {marker,tick}=rows[i++]
      const [kind,entity,name,...args]=marker.split('|')
      assert(job.probe && owners.has(entity) && +tick>=5 && callbacks[kind].includes(name))
      assert.equal(args.length,kind==='contact'?4:2)
      assert(args.every(Boolean))
      if(kind==='contact') numbers(args.slice(1))
    }
    const row=rows[i++]
    assert.equal(row?.tick,String(t),'missing '+stage+' at '+t)
    const [kind,...args]=row.marker.split('|')
    assert.equal(kind,stage)
    assert.equal(args.length,crossingFields[stage]?.split(' ').length ?? 0,row.marker)
    assert.deepEqual(args.slice(0,expected.length),expected.map(String))
    return args.slice(expected.length)
  }
  for (const {id,x,z} of job.actors) {
    const [entity,...args]=take(5,'spawn')
    assert.match(entity,/^\d+$/)
    assert(!owners.has(entity))
    assert.deepEqual(args,[id,String(x),'16',String(z)])
    owners.set(entity,id)
  }
  const ids=[...owners.keys()]
  for (let t=5;t<job.cap-1;t++) {
    if(job.probe) for(const [j,u] of job.actors.entries()) {
      const id=ids[j]
      const body=take(t,'body',id)
      assert(['false','true'].includes(body[7]) && body[8])
      numbers([...body.slice(0,7),...body.slice(9)])
      const clock=take(t,'clock',id)
      if(clock[0]==='-') assert.deepEqual(clock,['-','-','-'])
      else numbers(clock)
      numbers(take(t,'bounds',id))
      for(const slot of u.route) numbers(take(t,'point',id,slot))
    }
    for (const [j,u] of job.actors.entries()) for(const [tick,op,x,z] of u.orders) {
      if(t!==tick)continue
      take(t,'clear',ids[j])
      if(op==='stop')take(t,op,ids[j])
      else {
        const height=z>=144 ? 12 : 16+(job.field==='slope'?Math.max(0,Math.min(48,x-48,208-x))/8:0)
        take(t,op,ids[j],x,height,z)
      }
    }
  }
  take(job.cap-1,'end')
  assert.equal(i,rows.length)
  return owners
}

function trajectory(job,actor,rows,layerCallbacks=[]) {
  if(!job.probe || rows?.length!==job.cap-6)return null
  const samples=[]
  for(const [i,{tick,marker}] of rows.entries()) {
    const [, ,...args]=marker.split('|')
    if(+tick!==i+5 || args.length!==11 || !finite([...args.slice(0,7),...args.slice(9)]) ||
      !['true','false'].includes(args[7]) || !args[8])return null
    const [x,y,z,w,qx,qy,qz,,,terrain,surface]=args.map(Number)
    // Horizontal projection of world forward. Both signs of a quaternion
    // give the same heading, but still compare unequal as raw observations.
    const fx=2*(qx*qz+w*qy), fz=1-2*(qx*qx+qy*qy)
    samples.push({t:+tick,x,y,z,fx,fz,terrain,surface,moving:args[7]==='true',layer:args[8]})
  }
  const [move,replace,stop]=actor.orders
  const sample=t=>samples[t-5]
  function progress([t,,x,z],until,turn) {
    const start=sample(t)
    const distance=p=>(x-p.x)**2+(z-p.z)**2
    return samples.find(p=>p.t>t && p.t<=until && p.moving && distance(p)<distance(start) &&
      (!turn || start.fx*p.fz!==p.fx*start.fz || start.fx*p.fx+start.fz*p.fz<0))?.t ?? null
  }
  const motion=progress(move,replace[0],false)
  const turn=progress(replace,stop[0],true)
  const last=samples.at(-1), atStop=sample(stop[0])
  const tailStart=samples.findLastIndex(p=>p.moving ||
    p.x!==last.x || p.y!==last.y || p.z!==last.z)+1
  const settled=samples.length-tailStart>=2 ? samples[tailStart].t : null
  const interrupted=atStop.moving && !!(motion || turn)
  const firstMoving=samples.find(p=>p.t>move[0] && p.t<=replace[0] && p.moving)?.t ?? null
  const result={firstMoving,motion,turn,movingAtStop:atStop.moving,settled,
    stop:interrupted && settled ? 'stopped' : atStop.moving ? 'unconfirmed' :
      motion || turn ? 'stationary-before-stop' : 'inactive'}
  const start=sample(move[0])
  const outbound=samples.filter(p=>p.t>move[0] && p.t<=replace[0])
  if(actor.role!=='terrain') {
    const slope=job.field==='slope'
    const crossed=motion && start.x<48 && outbound.find(p=>p.x>48 &&
      (slope ? p.terrain>start.terrain : p.terrain===start.terrain))
    result.boundary=crossed ? slope ? 'climb' : 'level' : motion ? 'approach' : 'no-progress'
    result.crossed=crossed?.t ?? null
  } else {
    const dry=p=>p.terrain>=p.surface && p.layer==='Land'
    const wet=p=>p.terrain<p.surface && p.layer==='Water'
    const crossed=motion && dry(start) && outbound.find(wet)
    result.furthestZ=Math.max(...outbound.map(p=>p.z))
    const blocked=motion && !sample(replace[0]).moving && outbound.every(dry)
    result.boundary=crossed ? 'water' : blocked ? 'stopped-on-land' : motion ? 'approach' : 'no-progress'
    result.crossed=crossed?.t ?? null
    const returning=progress(replace,stop[0],false)
    result.returned=crossed && wet(sample(replace[0])) && returning ?
      samples.find(p=>p.t>=returning && dry(p))?.t ?? null : null
    result.layerChanges=samples.flatMap((p,i)=>i && p.layer!==samples[i-1].layer ?
      [{tick:p.t,current:p.layer,previous:samples[i-1].layer}] : [])
    const submerged=p=>p.terrain<p.surface
    result.depthChanges=samples.flatMap((p,i)=>i && submerged(p)!==submerged(samples[i-1]) ?
      [{tick:p.t,wet:submerged(p)}] : [])
    result.layerCallbacks=layerCallbacks.map(({tick,marker})=>{
      const [,,,current,previous]=marker.split('|')
      return {tick:+tick,current,previous}
    })
  }
  return result
}

// Score each actor against the same tick and read. An additional callback
// must fail the ordered comparison but cannot invalidate all later slots.
function index(rows) {
  const groups=new Map()
  for (const [i,row] of rows.entries()) {
    const [stage,entity,detail,name]=row.marker.split('|')
    if(!entity)continue
    const key = stage==='point' ? 'point/'+detail : stage==='contact' ? 'contact/'+detail+'/'+name :
      stage==='change' ? 'change/'+detail : stage
    if(!groups.has(entity))groups.set(entity,new Map())
    const actor=groups.get(entity)
    if(!actor.has(key))actor.set(key,[])
    actor.get(key).push({...row,i})
  }
  return groups
}

export function inspectCrossings(job,left,right,difference) {
  const owners=validate(job,left)
  const reference=index(left), candidate=index(right)
  const points={}, crossings=[],alignedStages=Object.create(null)
  for(const entity of new Set([...owners.keys(),...candidate.keys()])) {
    const id=owners.get(entity)
    const actor=job.actors.find(a=>a.id===id)
    const a=reference.get(entity) ?? new Map(), b=candidate.get(entity) ?? new Map()
    const events=Object.create(null)
    const firstBySlot=new Map()
    for(const key of new Set([...a.keys(),...b.keys()])) {
      const base=a.get(key) ?? [], actual=b.get(key) ?? []
      const stage=key.split('/')[0]
      const stats={rows:0,reference:base.length,candidate:actual.length,missing:0,extra:0,changed:0,different:0,first:null}
      const point=key.startsWith('point/')
      const slot=point ? +key.slice(6) : null
      if(point && id)points[id+'/'+slot]=stats
      else events[stage==='change'||stage==='contact'?key.slice(stage.length+1):key]=stats
      if(key==='clock')stats.observed=base.filter(r=>!r.marker.endsWith('|-|-|-')).length
      if(key==='clock' && job.subject==='travel')
        stats.candidateObserved=actual.filter(r=>!r.marker.endsWith('|-|-|-')).length
      let i=0,j=0
      while(i<base.length || j<actual.length) {
        const x=+(base[i]?.tick ?? Infinity), y=+(actual[j]?.tick ?? Infinity)
        const r=x<=y ? base[i++] : null, c=y<=x ? actual[j++] : null
        stats.rows++
        if(r?.marker===c?.marker)continue
        stats.different++
        stats[!r?'extra':!c?'missing':'changed']++
        if(stats.first)continue
        const row=r ?? c
        const tick=+row.tick
        const delta={...difference(job,stageOf(row),row.i,r,c),entity,id,
          input:{field:job.field,order:actor?.orders.findLast(o=>o[0]<tick) ?? null}}
        if(stage==='contact')delta.selector=row.marker.split('|')[3]
        if(point) {
          delta.slot=slot
          delta.input.body=a.get('body')?.[tick-5]?.marker
          delta.input.clock=a.get('clock')?.[tick-5]?.marker
          firstBySlot.set(slot,delta)
        }
        stats.first=delta
      }
      const total=alignedStages[stage] ??= {}
      for(const k of ['rows','reference','candidate','missing','extra','changed','different'])
        total[k]=(total[k]??0)+stats[k]
    }
    if(!actor)continue
    const paths=actor.slots.map(({slot,name,chain})=>{
      const first=chain.map(s=>firstBySlot.get(s)).filter(Boolean).sort((a,b)=>a.tick-b.tick)[0]
      return {slot,name,first:first ? {tick:first.tick,slot:first.slot,field:first.field} : null}
    })
    crossings.push({entity,id,events,paths,
      reference:trajectory(job,actor,a.get('body'),a.get('change/OnLayerChange')),
      candidate:trajectory(job,actor,b.get('body'),b.get('change/OnLayerChange'))})
  }
  return {owners,crossings,points,alignedStages}
}

// Count observed outcomes for each side independently of marker alignment.
// An order alone cannot satisfy an observation, nor can a bounds or slot
// sample establish contact with the terrain.
export function travelSummary(trials) {
  const probes=trials.filter(t=>t.job.subject==='travel' && t.job.probe)
  if(!probes.length)return
  const actors=probes.flatMap(t=>t.events.crossings)
  function count(side) {
    const bodies=actors.map(a=>a[side]).filter(Boolean)
    const tally=predicate=>bodies.filter(predicate).length
    const events=Object.create(null)
    let contactActors=0, clockActors=0, clockSamples=0
    for(const a of actors) {
      let contacts=0
      for(const [key,stats] of Object.entries(a.events)) {
        const name=key.split('/')[0]
        if(callbacks.change.includes(name) || callbacks.contact.includes(name)) {
          events[name]=(events[name]??0)+stats[side]
          if(callbacks.contact.includes(name))contacts+=stats[side]
        }
      }
      const clocks=side==='reference'?a.events.clock.observed:a.events.clock.candidateObserved
      clockSamples+=clocks
      if(clocks)clockActors++
      if(contacts)contactActors++
    }
    const boundaries=Object.fromEntries(Object.entries(Object.groupBy(bodies,b=>b.boundary))
      .map(([k,v])=>[k,v.length]))
    return {observed:bodies.length,unobserved:actors.length-bodies.length,
      progressed:tally(b=>b.motion),turned:tally(b=>b.turn),movingAtStop:tally(b=>b.movingAtStop),
      stopped:tally(b=>b.stop==='stopped'),stationaryBeforeStop:tally(b=>b.stop==='stationary-before-stop'),
      unconfirmedStop:tally(b=>b.stop==='unconfirmed'),inactive:tally(b=>b.stop==='inactive'),
      boundaries,returned:tally(b=>b.returned),clockActors,clockSamples,contactActors,events}
  }
  return {probes:probes.length,actors:actors.length,unique:new Set(actors.map(a=>a.id)).size,
    reference:count('reference'),candidate:count('candidate')}
}

export function activateCrossings(job,events,add) {
  for(const a of events.crossings) {
    const actor=job.actors.find(u=>u.id===a.id)
    for(const key of ['clear','move','replace','stop'])
      add(a.id,'command',key,'issued command',a.events[key])
    if(!job.probe)continue
    const ref=a.reference, candidate=a.candidate
    const body=a.events.body
    function action(mechanic,scope,predicate) {
      const observed=predicate(ref) || (candidate && predicate(candidate))
      add(a.id,mechanic,'body',scope,observed ? body : null)
    }
    action('movement','motion toward first target',r=>r.motion)
    action('movement','turn toward replacement',r=>r.turn)
    action('movement','interrupted stop',r=>r.stop==='stopped')
    action('terrain',actor.role==='terrain' ? 'entered water' : job.field==='slope' ? 'climb' : 'level traversal',r=>r.crossed)
    if(actor.role==='terrain')action('terrain','returned to dry land',r=>r.returned)
    add(a.id,'pose','body','owner and terrain timeline',body)
    add(a.id,'collision','bounds','world extents',a.events.bounds)
    const clock=a.events.clock
    add(a.id,'animation','clock','owner Animator',clock.observed || clock.different ? clock : null)
    for(const name of callbacks.change)
      add(a.id,name==='OnLayerChange'?'terrain':'transition','change',name,a.events[name] ?? null)
    for(const slot of actor.route)
      add(a.id,'attachment','point','sampled slot '+slot,events.points[a.id+'/'+slot] ?? null)
    const contacts=new Set(actor.role==='foot'?actor.slots.filter(s=>s.watch!==false).map(s=>'OnAnimCollision/'+s.name):[])
    for(const key of Object.keys(a.events))if(callbacks.contact.includes(key.split('/')[0]))contacts.add(key)
    for(const key of contacts)add(a.id,'collision','contact',key,a.events[key] ?? null)
  }
}
