import assert from 'node:assert/strict'
import { dockAircraft, dockPoint, dockRegistry, dockSlot } from './dock.mjs'

export const dockFields={
  spawn:'entity id layer x y z',damage:'entity hp maximum amount',empty:'entity cargo',load:'entity pad',
  attach:'entity pad selector',detach:'entity pad selector',
  service:'entity hp maximum fuel attached refueling cargo layer',
  supply:'entity stored income requested usage',
  pose:'entity x y z w qx qy qz',point:'entity slot x y z forwardX forwardY forwardZ'
}
export const dockProbes=['pose','point']
const numbers=values=>assert(values.every(v=>v.trim()&&Number.isFinite(+v)))

function matchSeats(seats,xyz,tick,matches) {
  for(const [slot,point] of seats){
    if(!point.every((value,j)=>value===xyz[j]))continue
    let match=matches.find(m=>m.slot===slot)
    if(!match)matches.push(match={slot,first:tick,samples:0})
    match.last=tick
    match.samples++
  }
}

function inspect(job,rows) {
  const {unit,rider,probe,x,y,z,load,cap,layer}=job
  const actorCount=job.power==='generator'?3:2
  const entities=rows.slice(0,actorCount).map(r=>r.marker.split('|')[1])
  const [pad,air,generator]=entities
  assert(new Set(entities).size===actorCount&&entities.every(e=>/^[1-9]\d*$/.test(e)))
  const owners=new Map([[pad,unit],[air,rider]])
  if(generator)owners.set(generator,'urb1301')
  const aircraft=dockAircraft(rider)
  const inputs={field:job.field,x,y,z,load,damage:job.damage,unit,rider,class:+aircraft.class,berths:job.berths,power:job.power}
  const observations=new Map(),descriptions=[],scheduled=[],visits=[]
  const base={pad,air,visits,gains:[],fuelGains:[],attached:0,refueling:0,matches:[],rootMatches:[]}
  if(job.power)base.supply={condition:job.power,attachment:null,firstGain:null}
  const bodies=new Map(),seats=new Map()
  const paths=new Map([[pad,job.padSlots],[air,job.airSlots]].map(([entity,slots])=>
    [entity,new Map(slots.map(slot=>[slot,dockPoint(owners.get(entity),slot)]))]))
  const callbacks={attach:0,detach:0}
  let hp,priorFuel,berth=null
  for(const [i,row] of rows.entries()) {
    const t=+row.tick
    assert(t>=5&&t<cap)
    const [stage,entity,...v]=row.marker.split('|')
    if(stage==='end'){
      assert.equal(i,rows.length-1)
      continue
    }
    assert(Object.hasOwn(dockFields,stage),stage)
    assert.equal(v.length+1,dockFields[stage].split(' ').length,row.marker)
    assert(owners.has(entity))
    const id=owners.get(entity)
    const info={entity,id,input:{...inputs,seat:berth}}
    const callback=stage==='attach'||stage==='detach'
    let key=t+'/'+stage+'/'+entity
    if(callback){
      assert(entity===air&&v[0]===pad&&t>=load&&v[1])
      const selector=v[1],slot=dockSlot(unit,selector)
      const physical=slot===undefined?null:+slot
      visits.push({stage,tick:t,selector,slot:physical,inPool:job.berths.includes(physical)})
      berth=stage==='attach'?selector:null
      key=stage+'/'+(++callbacks[stage])
      Object.assign(info,{selector,slot:physical,path:paths.get(pad).get(physical)?.path})
    }else{
      if(stage==='spawn'){
        if(entity===generator)assert.deepEqual(v,[id,'Land','48','16','96'])
        else assert.deepEqual(v,[id,entity===pad?layer:'Air',String(x),String(entity===pad?y:y+14),String(entity===pad?z:z-30)])
      }else if(stage==='damage'){
        numbers(v)
        assert.equal(+v[2],job.damage)
        base.before=+v[0]
        base.maximum=+v[1]
        base.expectedMaximum=+aircraft.maxHP
      }else if(stage==='empty'){
        assert.equal(v[0],'0','staging requires an empty transport')
        base.riderCargo=0
      }else if(stage==='supply'){
        assert(job.power)
        numbers(v)
        const [stored,income,requested,usage]=v.map(Number)
        const reading={tick:t,stored,income,requested,usage}
        const last=visits.at(-1)
        if(last?.stage==='attach'&&last.tick===t)base.supply.attachment??=reading
        if(base.gains[0]?.[0]===t)base.supply.firstGain=reading
        base.supply.last=reading
      }else if(stage==='load')assert.equal(v[0],pad)
      else if(stage==='service'){
        numbers(v.slice(0,3))
        assert(+v[1]>0&&+v[2]>=0&&+v[2]<=1)
        assert(v.slice(3,5).every(a=>a==='true'||a==='false'))
        assert(/^[0-9]+$/.test(v[5])&&v[6])
        const docked=berth!==null||v[3]==='true'
        if(v[3]==='true')base.attached++
        if(v[4]==='true')base.refueling++
        if(t===9)base.loss=base.before-Number(v[0])
        if(base.loss>0&&docked&&hp<base.before&&+v[0]>hp&&+v[0]<=+v[1])
          base.gains.push([t,hp,+v[0]])
        if(docked&&+v[2]>priorFuel)base.fuelGains.push([t,priorFuel,+v[2]])
        hp=+v[0]; priorFuel=+v[2]
        base.last={hp,maximum:+v[1],fuel:priorFuel,cargo:+v[5],layer:v[6]}
      }else{
        assert(probe)
        numbers(v)
        if(stage==='pose'){
          bodies.set(entity,v.map(Number))
          if(entity===pad)seats.clear()
          else matchSeats(seats,v,t,base.matches)
        }else {
          const slot=+v[0],anchor=paths.get(entity).get(slot)
          assert(anchor&&bodies.has(entity))
          if(entity===pad&&job.berths.includes(slot))seats.set(slot,v.slice(1,4))
          if(entity===air&&slot===0)matchSeats(seats,v.slice(1,4),t,base.rootMatches)
          Object.assign(info,anchor)
          info.input.body=bodies.get(entity)
          key+='/'+slot
        }
      }
      scheduled.push([t,stage,entity,stage==='point'?v[0]:undefined])
    }
    assert(!observations.has(key),row.marker)
    descriptions[i]=info
    observations.set(key,{i,row,stage,info})
  }
  let index=0
  function expect(t,stage,id,slot){assert.deepEqual(scheduled[index++],[t,stage,id,slot])}
  expect(5,'spawn',pad)
  expect(5,'spawn',air)
  if(generator)expect(5,'spawn',generator)
  for(let t=5;t<cap;t++){
    if(t===9)expect(t,'damage',air)
    if(t===load){
      if(aircraft.setup==='use-empty')expect(t,'empty',air)
      expect(t,'load',air)
    }
    expect(t,'service',air)
    if(job.power)expect(t,'supply',pad)
    if(probe)for(const [id,points] of [[pad,job.padSlots],[air,job.airSlots]]){
      expect(t,'pose',id)
      for(const slot of points)expect(t,'point',id,String(slot))
    }
  }
  assert.equal(index,scheduled.length)
  return {owners,descriptions,observations,base}
}

export function inspectDock(job,left,right,difference){
  const a=inspect(job,left),b=inspect(job,right)
  const points={},stages={}
  for(const key of new Set([...a.observations.keys(),...b.observations.keys()])){
    const l=a.observations.get(key),r=b.observations.get(key)
    const {stage,i,info}=l??r
    const stats=stages[stage]??={rows:0,different:0,referenceOnly:0,candidateOnly:0}
    stats.rows++
    if(!l)stats.candidateOnly++
    if(!r)stats.referenceOnly++
    const point=stage==='point'?points[info.id+'/'+info.slot]??={rows:0,different:0,first:null}:null
    if(point)point.rows++
    if(l&&r&&l.row.tick===r.row.tick&&l.row.marker===r.row.marker)continue
    stats.different++
    if(point){
      point.different++
      point.first??={...difference(job,stage,i,l?.row,r?.row),...info}
    }
  }
  return {owners:a.owners,points,stages,describe:i=>a.descriptions[i]??b.descriptions[i],
    summary:{reference:a.base,candidate:b.base}}
}

export function dockSummary(trials){
  const jobs=trials.filter(t=>t.job.kind==='dock')
  if(!jobs.length)return
  const ordinary=jobs.filter(t=>!t.job.probe),probes=jobs.filter(t=>t.job.probe)
  function count(side){
    const result={attached:0,released:0,damaged:0,repaired:0,fueled:0,
      missingCallbacks:[],unexpectedSeats:[],unexpectedMaximum:[],
      attachedProbes:0,noBodyMatch:[],noRootMatch:[]}
    for(const {job:{id,berths},events} of ordinary){
      const f=events.dock[side]
      const attached=f.visits.some(v=>v.stage==='attach')
      const released=f.visits.some(v=>v.stage==='detach')
      if(attached)result.attached++
      if(released)result.released++
      if(f.loss>0)result.damaged++
      if(f.gains.length)result.repaired++
      if(f.fuelGains.length)result.fueled++
      if(!attached||!released)result.missingCallbacks.push(id)
      if(f.visits.some(v=>v.slot!==berths[0]))result.unexpectedSeats.push(id)
      if(f.maximum!==f.expectedMaximum)result.unexpectedMaximum.push(id)
    }
    for(const {job,events} of probes){
      const f=events.dock[side]
      const seats=f.visits.filter(v=>v.stage==='attach').map(v=>v.slot)
      if(!seats.length)continue
      result.attachedProbes++
      if(!f.matches.some(m=>seats.includes(m.slot)))result.noBodyMatch.push(job.id)
      if(!f.rootMatches.some(m=>seats.includes(m.slot)))result.noRootMatch.push(job.id)
    }
    return result
  }
  const distinct=key=>new Set(ordinary.map(t=>key(t.job))).size
  return {...dockRegistry,ordinary:ordinary.length,probes:probes.length,
    providers:distinct(j=>j.unit),aircraft:distinct(j=>j.rider),
    attemptedClasses:distinct(j=>j.unit+'/'+dockAircraft(j.rider).class),
    reference:count('reference'),candidate:count('candidate')}
}

export function activateDock(job,events,add) {
  const facts=events.dock.reference,stages=events.alignedStages
  const attached=facts.visits.some(v=>v.stage==='attach')
  const released=facts.visits.some(v=>v.stage==='detach')
  const use=(id,mechanic,stage,scope,verified)=>add(id,mechanic,stage,scope,
    verified||stages[stage]?.different ? stages[stage] : null)
  for(const id of [job.unit,job.rider]){
    use(id,'docking','attach','staging pad attachment',attached)
    use(id,'docking','detach','staging pad departure',released)
  }
  for(const [key,mechanic,scope] of [['gains','repair','health'],['fuelGains','docking','fuel']]){
    const a=facts[key],b=events.dock.candidate[key]
    const rows=Math.max(a.length,b.length)
    let different=0
    for(let i=0;i<rows;i++)if(!a[i]||!b[i]||a[i].some((v,j)=>v!==b[i][j]))different++
    add(job.unit,mechanic,'service',scope+' gained while docked',rows?{rows,different}:null)
  }
  if(job.probe)for(const [key,counts] of Object.entries(events.points)){
    const [id,slot]=key.split('/')
    add(id,'attachment','point','staging slot '+slot,counts)
  }
}
