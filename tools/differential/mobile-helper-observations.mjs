import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const fixture=name=>table(new URL('../../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const read=name=>fixture('T609/'+name)
const join=(...fields)=>fields.join('|')

// Compare the signed native words. A forward vector is not a quaternion.
function word(value){
  if(value==='-')return value
  if(!value.trim()||!Number.isFinite(+value))return 'invalid'
  const bytes=Buffer.allocUnsafe(4)
  bytes.writeFloatBE(+value)
  return bytes.toString('hex')
}
function encode(marker){
  const [stage,entity,...values]=marker.split('|')
  if(stage==='pose')return join(stage,entity,...values.map(word))
  if(['clock','point','named'].includes(stage))
    return join(stage,entity,values[0],...values.slice(1).map(word))
  return marker
}

function ranges(rows,key){
  const index=new Map()
  for(const r of rows){
    const tag=key(r)
    if(!index.has(tag))index.set(tag,[])
    const byTick=index.get(tag)
    for(let t=+(r.from??r.start);t<=+(r.through??r.end);t++){
      assert(!byTick[t],'overlapping T609 observations '+tag)
      byTick[t]=r
    }
  }
  return index
}

let screened
function measurements(){
  const controls=Map.groupBy(read('controls'),r=>r.entity)
  const builders=ranges(read('builder'),()=>0).get(0)
  const links=ranges(read('links'),r=>r.role+r.index)
  const poses=ranges(read('poses'),r=>r.entity)
  const points=ranges(read('points'),r=>join(r.entity,r.slot))
  const arms=new Map(read('arms').map(r=>[join(r.tick,r.entity),r]))
  const products=fixture('T605/observed').filter(r=>r.group==='7')
  const native=Map.groupBy(read('native'),r=>r.id)
  return {controls,builders,links,poses,points,arms,products,native}
}

// The ordinary work reader owns the original four lanes. This reader
// checks the appended frames and the measured owner poses within each lane.
export function helperReader(job,owners){
  const data=screened??=measurements()
  const {controls,builders,links,poses,points,arms}=data
  const actors=new Map()
  const facts={first:null,actors:[],frames:0,points:0,named:0}
  function reject(tick,expected,actual){
    facts.first??={tick,expected,actual}
  }
  function frame(t,base,extra){
    facts.frames++
    const observed=[],expected=[]
    function pose(entity){
      const body=poses.get(entity)[t].bodyXYZ_WXYZ
      const arm=arms.get(join(t,entity))
      expected.push(join('pose',entity,...body.split(' ')),arm?
        join('clock',entity,arm.paused,arm.heading,arm.pitch,...arm.others.split('/')):
        join('clock',entity,false,...Array(8).fill('-')))
      for(const {slot} of controls.get(entity)){
        const p=points.get(join(entity,slot))[t]
        const words=p.observedXYZ_forward.split(' ')
        expected.push(join('point',entity,slot,...words))
        facts.points++
        if(p.nameAlso!=='-'){
          expected.push(join('named',entity,p.nameAlso,...words))
          facts.named++
        }
      }
    }
    for(const {marker} of base){
      const [stage,id,slot,...v]=marker.split('|')
      if(id!=='4'&&id!=='5')continue
      if(stage==='work'&&t>=16&&t<(id==='4'?30:38)){
        const target=id==='4'?'10':'11',others=id==='4'?'7:uea0003':'-'
        if(v[1]!=='true'||v[2]!==target||v.at(-1)!==others)reject(t,'focused work on '+target,marker)
      }
      if(stage==='pose'||stage==='clock'||stage==='point'&&points.has(join(id,slot)))
        observed.push(encode(marker))
    }
    if(job.probe){pose('4');pose('5')}
    const b=builders[t]
    expected.push(join('helpers',b.pods,b.uef,b.cybran,b.bots,b.next,b.slot,b.returning))
    for(const key of ['pod1','anchor1','bot1','bot2','bot3']){
      if(key==='anchor1'&&b.pods==='0')continue
      const {start,end,owner,role,index,status,...live}=links.get(key)[t]
      const prefix=join('link',owner,role,index,status)
      if(status!=='live'){expected.push(prefix);continue}
      expected.push(join(prefix,...Object.values(live)))
      const {entity,unit}=live
      if(role!=='pod'){
        if(!actors.has(entity))actors.set(entity,{entity,id:unit,role,first:t,rows:0})
        const actor=actors.get(entity)
        actor.last=t
        actor.rows++
      }
      if(job.probe)pose(entity)
    }
    for(const {marker} of extra){
      const [stage,,,,status,entity,id]=marker.split('|')
      if(stage==='link'&&status==='live'&&controls.get(entity)?.[0].id===id)owners.set(entity,id)
      observed.push(encode(marker))
    }
    const at=expected.findIndex((v,i)=>v!==observed[i])
    if(at!==-1)reject(t,expected[at],observed[at]??null)
    else if(expected.length!==observed.length)reject(t,null,observed[expected.length])
  }
  function finish(lanes){
    for(const [i,s] of lanes.entries()){
      const r=data.products[i]
      if(s.entity!==r.actorEntity||s.productEntity!==r.productEntity||s.status!==r.status||
        s.firstSight!==+r.firstSeen||s.firstPositive!==+r.firstPositive||s.completion!==+r.completion||
        s.attributed!==+r.attributed||s.growth!==+r.growth||s.sharedTicks!==+r.sharedTicks)
        reject(s.firstSight,'T605 product '+r.productEntity,s.status)
    }
    if(!facts.first)facts.actors=[...actors.values()]
    return facts
  }
  return {frame,finish}
}

export function mobileWitness(job,facts,entries,lifetime){
  if(!facts.helpers||facts.helpers.first||facts.helpers.frames!==354||facts.helpers.actors.length!==4||
    facts.supports.some(s=>s.lost))return null
  const native=[]
  const spans=(screened??=measurements()).native.get(job.id)
  if(spans?.length!==9||new Set(spans.map(r=>r.entity)).size!==9)return null
  for(const r of spans){
    const span=lifetime(entries,r.entity,job.cap)
    if(!span.continuous||span.first!==+r.first||span.last!==+r.last||span.rows!==+r.count)return null
    native.push({entity:r.entity,...span})
  }
  return {actors:facts.helpers.actors,native}
}
