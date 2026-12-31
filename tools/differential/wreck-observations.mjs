import assert from 'node:assert/strict'
import { describeInjury, injuryFields, injuryProbes, validateInjury } from './injury-observations.mjs'

const extra = {
  factory:'entity method overkill',returned:'entity method prop',
  copy:'entity prop world',copied:'entity prop accepted',debris:'entity prop type slot',
  'wreck-body':'entity target phase count x y z w qx qy qz',
  'wreck-point':'entity target phase slot x y z forwardX forwardY forwardZ',
  unavailable:'entity phase slot',
}
export const wreckFields={...injuryFields,...extra}
export const wreckProbes=[...injuryProbes,...Object.keys(extra)]
const extraRow=row=>Object.hasOwn(extra,row.marker.split('|',1)[0])

export function transfers(job,rows,owners) {
  // The injury hook runs inside the outer factory call, before prop creation.
  const trace=rows.filter(r=>extraRow(r)||/^stage\|\d+\|CreateWreckage$/.test(r.marker))
  if(!job.probe) {
    assert.equal(trace.length,0)
    return []
  }
  const used=new Set(),byOwner=new Map()
  for(const r of trace) {
    const [stage,entity,...values]=r.marker.split('|')
    assert(owners.has(entity),'Unknown wreck owner')
    assert.equal(values.length+1,wreckFields[stage].split(' ').length,r.marker)
    if(!byOwner.has(entity))byOwner.set(entity,[])
    byOwner.get(entity).push({tick:+r.tick,stage,values})
  }
  return [...owners].map(([entity,id])=>{
    const events=byOwner.get(entity)
    assert(events?.length,'Missing wreck '+id)
    const {route}=job.actors.find(a=>a.id===id)
    const tick=events[0].tick
    let cursor=0
    const take=(time,stage,...prefix)=>{
      const row=events[cursor++]
      assert.equal(row?.tick,time,'Wrong time for '+id+' '+stage)
      assert.equal(row.stage,stage)
      assert.deepEqual(row.values.slice(0,prefix.length),prefix.map(String))
      return row.values.slice(prefix.length)
    }
    const sample=(time,subject,when)=>{
      const [count,...pose]=take(time,'wreck-body',subject,when)
      const valid=v=>v!==''&&Number.isFinite(+v)
      assert.equal(+count,route.length)
      assert(pose.every(valid))
      for(const slot of route)assert(take(time,'wreck-point',subject,when,slot).every(valid))
    }
    const [overkill]=take(tick,'factory','CreateWreckage')
    assert(+overkill>0 && +overkill<=1)
    take(tick,'stage','CreateWreckage')
    take(tick,'factory','CreateWreckageProp',overkill)
    const [prop,world]=take(tick,'copy')
    assert(/^\d+$/.test(prop)&&!owners.has(prop)&&!used.has(prop))
    used.add(prop)
    assert.equal(world,'true')
    sample(tick,entity,'before')
    sample(tick,prop,'before')
    const [accepted]=take(tick,'copied',prop)
    assert(['true','false'].includes(accepted))
    sample(tick,entity,'after')
    sample(tick,prop,'after')
    const emitters=[]
    while(events[cursor]?.stage==='debris'){
      const [slot]=take(tick,'debris',prop,'number')
      assert(route.includes(+slot))
      emitters.push(+slot)
      sample(tick,prop,'emission')
    }
    take(tick,'returned','CreateWreckageProp',prop)
    take(tick,'returned','CreateWreckage',prop)
    sample(tick+1,prop,'follow1')
    sample(tick+2,prop,'follow2')
    assert.equal(cursor,events.length)
    return {entity,id,tick,prop,accepted:accepted==='true',emitters}
  })
}

export function inspectWreck(job,left,right) {
  const standard=rows=>rows.filter(r=>!extraRow(r))
  const core=standard(left)
  const owners=validateInjury(job,core)
  const actors=validateInjury(job,standard(right))
  const reference=transfers(job,left,owners)
  const candidate=transfers(job,right,actors)
  if(job.probe) {
    assert(reference.every(row=>row.accepted))
    assert.deepEqual(reference.map(r=>r.emitters),[[1,1],[0],[],[]])
  }
  const base=describeInjury(job,left)
  const describe=i=>{
    const row=left[i]??right[i]
    if(!extraRow(row))return base(i)
    const [stage,entity,target,phase,slot]=row.marker.split('|')
    const transfer=reference.find(r=>r.entity===entity)
    const role=target===entity?'unit':target===transfer?.prop?'prop':undefined
    const input={transfer:transfer?.tick,role,phase:role?phase:undefined}
    return {entity,input,...(stage==='wreck-point'||stage==='debris'?{slot:+slot}:{})}
  }
  return {owners,describe,summary:{reference,candidate}}
}
