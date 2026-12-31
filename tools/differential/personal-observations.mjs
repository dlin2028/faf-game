import assert from 'node:assert/strict'

const health='entity when hull hullMax installed on up shield shieldMax'
export const personalFields={
  spawn:'entity unit army x y z',order:'entity operation item',health,vital:health,
  hit:'entity source damage type x y z',event:'entity callback item',
  work:'entity progress mass energy massUsage energyUsage',pose:'entity x y z w qx qy qz',
  anchor:'entity binding state x y z w qx qy qz',point:'entity slot x y z forwardX forwardY forwardZ'
}
export const personalProbes=['vital','work','event','pose','anchor','point']
const flag=x=>{assert(x==='true'||x==='false');return x==='true'}
const number=x=>{assert(x?.length&&Number.isFinite(+x));return +x}

function healthSample([when,hull,hullMax,installed,on,up,shield,shieldMax]) {
  return {when,hull:number(hull),hullMax:number(hullMax),installed:flag(installed),
    on:flag(on),up:flag(up),shield:number(shield),shieldMax:number(shieldMax)}
}

export function damageBranch(job,before,after) {
  if(!before||!after||before.hullMax!==job.health||after.hullMax!==job.health)return 'unknown'
  const live=s=>s.installed&&s.on&&s.up&&s.shieldMax===job.maximum
  const bare=s=>!s.installed&&!s.on&&!s.up&&s.shield===-1&&s.shieldMax===-1
  if(live(before)&&live(after)&&before.hull===after.hull&&before.shield-after.shield===job.damage)
    return 'shield'
  if(bare(before)&&bare(after)&&before.hull-after.hull===job.damage)return 'hull'
  return 'other'
}

function collect(job,rows) {
  const owners=new Map(),frames=new Map()
  const summary={callbacks:[],hits:[],installed:null,removed:null,cancelled:null,resumed:null,
    partial:null,poses:0,points:0,anchor:{absent:0,unavailable:0,position:0,pose:0}}
  const events=rows.filter(r=>r.marker.startsWith('event|'))
  const ordered=rows.filter(r=>!r.marker.startsWith('event|'))
  let k=0
  function take(tick,stage,...keys) {
    const r=ordered[k++]
    const [name,...args]=r.marker.split('|')
    assert.equal(+r.tick,tick)
    assert.equal(name,stage)
    assert.equal(args.length,personalFields[stage]?.split(' ').length??0,stage)
    assert.deepEqual(args.slice(0,keys.length),keys.map(String))
    return args.slice(keys.length)
  }
  for(const [key,x,z] of job.spawns) {
    const id=ordered[k].marker.split('|')[1]
    assert.match(id,/^\d+$/)
    assert(!owners.has(id))
    take(5,'spawn',id,key,1,x,16,z)
    owners.set(id,key)
  }
  const actor=owners.keys().next().value
  for(const e of events) {
    const [,owner,name,item,...rest]=e.marker.split('|')
    assert(job.probe&&owner===actor&&!rest.length)
    assert(['OnWorkBegin','OnWorkFail','CreateEnhancement'].includes(name))
    summary.callbacks.push([+e.tick,name,item])
  }
  for(let t=5;t<job.cap-1;t++){
    if(job.probe){
      const vital=healthSample(take(t,'vital',actor))
      assert.equal(vital.when,'watch')
      const [progress,mass,energy,massUsage,energyUsage]=take(t,'work',actor).map(number)
      const body=take(t,'pose',actor).map(number)
      const [state,...raw]=take(t,'anchor',actor,-1)
      assert(Object.hasOwn(summary.anchor,state))
      summary.anchor[state]++
      const anchor=raw.map(number)
      const frame={vital,progress,mass,energy,massUsage,energyUsage,body,state,anchor}
      frames.set(t,frame)
      summary.poses++
      for(const slot of job.slots){
        take(t,'point',actor,slot).forEach(number)
        summary.points++
      }
      if(job.enabled){
        if(t>15&&t<=100&&progress>0&&progress<1)summary.partial??=t
        if(summary.partial&&t>100&&t<=130&&progress===0&&!vital.installed)summary.cancelled??=t
        if(summary.cancelled&&t>130&&progress>0&&progress<1)summary.resumed??=t
        if(vital.installed&&vital.on&&vital.up&&vital.shieldMax===job.maximum)summary.installed??=t
        if(summary.installed&&t>job.orders.at(-1)[0]&&!vital.installed&&vital.shield===-1)summary.removed??=t
      }
    }
    for(const [tick,op,item] of job.orders)if(t===tick)take(t,'order',actor,op,item??'-')
    if(job.hits.includes(t)) {
      const before=healthSample(take(t,'health',actor))
      const source=ordered[k].marker.split('|')[2]
      assert.match(source,/^\d+$/)
      assert(!owners.has(source))
      take(t,'hit',actor,source,job.damage,'Normal',99,16,96)
      const after=healthSample(take(t,'health',actor))
      assert.equal(before.when,'before')
      assert.equal(after.when,'after')
      summary.hits.push({tick:t,source,before,after,branch:damageBranch(job,before,after)})
    }else if(job.hits.includes(t-1)){
      const next=healthSample(take(t,'health',actor))
      assert.equal(next.when,'next')
      summary.hits.at(-1).next=next
    }
  }
  take(job.cap-1,'end')
  assert.equal(k,ordered.length)
  return {owners,frames,summary}
}

export function inspectPersonal(job,left,right) {
  const a=collect(job,left),b=collect(job,right)
  const describe=i=>{
    const {tick,marker}=left[i]??right[i]
    const [stage,entity,slot]=marker.split('|')
    const input={order:job.orders.findLast(([t])=>t<=+tick)??null,
      before:a.summary.hits.find(h=>h.tick===+tick)?.before,
      reference:a.frames.get(+tick),candidate:b.frames.get(+tick)}
    return stage==='point'||stage==='anchor'?{entity,slot:+slot,input}:{entity,input}
  }
  return {owners:a.owners,describe,summary:{reference:a.summary,candidate:b.summary}}
}

export function activatePersonal(job,events,add) {
  const {reference,candidate}=events.personal
  const sides=[reference,candidate]
  const protectedHit=s=>s.hits[0].branch==='shield'
  const exposedHit=s=>s.hits[1].branch==='hull'
  if(sides.every(s=>s.hits.every(h=>h.branch==='shield'||h.branch==='hull')))
    add(job.actor,'damage','health','two actor hits with immediate and next-tick health')
  if(!job.probe)return
  for(const slot of job.slots)
    add(job.actor,'attachment','point','personal shield path '+slot,events.points[job.actor+'/'+slot])
  if(!job.enabled)return
  if(sides.every(s=>s.partial&&s.cancelled&&s.resumed))
    add(job.actor,'interruption','work','partial Shield cancelled then restarted')
  if(sides.every(s=>s.installed&&s.removed&&protectedHit(s)&&exposedHit(s)))
    add(job.actor,'enhancement','vital','Shield applied, absorbed damage and removed')
}
