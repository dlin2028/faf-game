import assert from 'node:assert/strict'
import { table } from './tables.mjs'

export const economyFields={
  spawn:'entity unit x y z',balance:'when kind stored ratio income usage requested',
  adjust:'kind total grant taken',status:'entity layer complete',
  pose:'entity x y z w qx qy qz',clock:'entity state time length fraction rate',
  point:'entity slot x y z forwardX forwardY forwardZ',named:'entity slot selector x y z'
}
export const economyProbes=['pose','clock','point','named']
const resources=['ENERGY','MASS']

function collect(job,rows) {
  const owners=new Map(),frames=new Map()
  const summary={ticks:0,complete:0,bodies:0,points:0,named:0,unbound:0,clocks:{},steps:[]}
  let i=0
  function take(tick,stage,...args) {
    const row=rows[i++]
    assert.equal(+row?.tick,tick,stage+' at '+tick)
    const cells=row.marker.split('|')
    assert.equal(cells.length,(economyFields[stage]?.split(' ').length??0)+1,stage)
    assert.equal(cells[0],stage)
    for (const [n,key] of args.entries()) {
      if(typeof key==='number') {
        assert(cells[n+1].length)
        assert.equal(+cells[n+1],key)
      } else assert.equal(cells[n+1],key)
    }
    const rest=cells.slice(args.length+1)
    for(const v of rest)assert(v.length&&Number.isFinite(+v),row.marker)
    return rest.map(Number)
  }
  for (const {id,x} of job.sites) {
    const entity=rows[i].marker.split('|')[1]
    assert.match(entity,/^\d+$/)
    assert(!owners.has(entity))
    take(5,'spawn',entity,id,x,16,104)
    owners.set(entity,id)
  }
  const read=(t,when)=>resources.map(kind=>{
    const [stored,ratio,income,usage,requested]=take(t,'balance',when,kind)
    return {stored,ratio,income,usage,requested}
  })
  let step,consumed=null
  for(let t=5;t<job.cap-1;t++) {
    summary.ticks++
    const before=read(t,'before')
    if(step?.tick===t-1)step.next=before
    const change=job.changes.find(([tick])=>tick===t)
    if(change) {
      const taken=resources.map((kind,j)=>take(t,'adjust',kind,before[j].stored,change[j+1])[0])
      step={tick:t,before,taken,grants:change.slice(1),after:read(t,'after')}
      summary.steps.push(step)
    }
    const frame={before,consumed,step:step?.tick??null,clocks:{}}
    frames.set(t,frame)
    consumed=(change?step.after:before).map(r=>r.ratio)
    for(const [entity,id] of owners) {
      const [fraction]=take(t,'status',entity,'Land')
      if(fraction===1)summary.complete++
      if(!job.probe)continue
      const {count,named}=job.sites.find(r=>r.id===id)
      take(t,'pose',entity)
      summary.bodies++
      const state=rows[i].marker.split('|')[2]
      assert(['active','absent','unavailable'].includes(state))
      const [time,length,phase,rate]=take(t,'clock',entity,state)
      const clock=summary.clocks[id]??={active:0,absent:0,unavailable:0}
      clock[state]++
      if(state==='active') {
        frame.clocks[id]={time,length,phase,rate}
        clock.first??={tick:t,...frame.clocks[id]}
        clock.last={tick:t,...frame.clocks[id]}
      }
      const points=[]
      for(let slot=0;slot<count;slot++) {
        points.push(take(t,'point',entity,slot))
        summary.points++
      }
      for(const {slot,selector} of named) {
        const xyz=take(t,'named',entity,slot,selector)
        if(xyz.some((v,j)=>v!==points[slot][j]))summary.unbound++
        summary.named++
      }
    }
  }
  take(job.cap-1,'end')
  assert.equal(i,rows.length)
  const initial=frames.get(5).before,online=frames.get(6).before
  summary.energyPerSecond=(online[0].income-initial[0].income)*10
  summary.capacityGain=online.map(({stored,ratio},j)=>ratio&&initial[j].ratio?
    Math.round(stored/ratio)-Math.round(initial[j].stored/initial[j].ratio):null)
  return {owners,frames,summary}
}

export function inspectEconomy(job,left,right) {
  const a=collect(job,left),b=collect(job,right)
  const controls=Map.groupBy(table(new URL('../../spec/v2/attachments/controls.tsv',import.meta.url)),r=>r.key)
  function describe(i) {
    const {marker,tick}=left[i]??right[i]
    const [stage,key,n,selector]=marker.split('|')
    const entity=a.owners.has(key)?key:undefined
    const id=a.owners.get(entity)
    const frame=a.frames.get(+tick)
    const out={entity,input:{step:frame?.step,balances:frame?.before,
      consumed:frame?.consumed,clock:frame?.clocks[id]}}
    if(stage!=='point'&&stage!=='named')return out
    out.slot=+n
    if(stage==='named')out.selector=selector
    out.path=[]
    const path=controls.get(id)
    for(let slot=+n;slot>=0;slot=+path[slot].parent) {
      assert(+path[slot].parent<slot)
      out.path.unshift(slot)
    }
    return out
  }
  return {owners:a.owners,describe,summary:{reference:a.summary,candidate:b.summary}}
}

export function activateEconomy(job,events,add) {
  const {reference:a,candidate:b}=events.economy
  for(const [i,site] of job.sites.entries()) {
    const j=i===2?1:0
    if([a,b].every(s=>s.complete===s.ticks*3 &&
      (i===0?s.energyPerSecond:s.capacityGain[j])===site.value &&
      s.steps.every(r=>r.taken[j]===r.before[j].stored&&r.after[j].ratio===0)&&
      s.steps.some(r=>r.next[j].ratio>0&&r.next[j].ratio<1)&&s.steps.some(r=>r.next[j].ratio===1)))
      add(site.id,'economy','balance',site.field+' during withdrawals and grants')
    if(job.probe)for(let slot=0;slot<site.count;slot++)
      add(site.id,'attachment','point','storage cycle slot '+slot,events.points[site.id+'/'+slot])
  }
}
