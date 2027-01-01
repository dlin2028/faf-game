import assert from 'node:assert/strict'
import { table } from './tables.mjs'
import { presetActor, presetCases, presetFields } from './preset.mjs'

const measurements=table(new URL('../../spec/reference/fixtures/T656/presets.tsv',import.meta.url))
assert.equal(measurements.length,25)
const presets=new Map(measurements.map(t=>[t.id,t]))
assert.equal(presets.size,25)

export function schedulePreset(id){
  const def=presetActor(id)
  const p=presets.get(id)
  if(!p){
    assert.equal(def.id,def.base)
    return {...def,name:'-',assigned:'-',active:[],radius:id==='ual0301'?30:25}
  }
  assert.deepEqual([p.base,p.weapon],[def.base,def.label])
  const names=p.assigned.split(','),slots=p.slots.split(',')
  assert.equal(names.length,slots.length)
  assert.deepEqual(names.toSorted(),def.items.map(t=>t.name).sort())
  for(const [i,name]of names.entries())assert.equal(slots[i],def.items.find(t=>t.name===name).slot)
  const active=names.filter((name,i)=>slots.lastIndexOf(slots[i])===i)
  assert.deepEqual(active,p.active.split(','))
  return {...def,name:p.name,assigned:p.assigned,active,radius:+p.expectedMaxRadius}
}

const widths=Object.fromEntries(Object.entries(presetFields).map(([tag,names])=>
  [tag,names.split(' ').filter(Boolean).length]))
function numbers(parts){
  assert(parts.every(s=>s.trim()&&Number.isFinite(+s)),'invalid preset sample')
  return parts.map(Number)
}
function truth(word){
  assert(word==='true'||word==='false')
  return word==='true'
}
function optional(parts){
  return parts.map(s=>s==='-'?null:numbers([s])[0])
}

export function inspectPreset(job,rows){
  const input=presetCases.find(c=>c.id===job.id)
  assert(input && job.cap===180)
  for(const [k,v]of Object.entries(input))assert.equal(job[k],v)
  const def=schedulePreset(job.unit)
  const {unit,probe}=job
  const owners=new Map(),context=new Map(),samples=new Map()
  const groups=Object.fromEntries(['enhancement','movement','targeting','weapons'].map(k=>
    [k,{rows:0,different:0,first:null}]))
  const summary={unit,groups,start:null,installed:null,active:null,firstWalk:null,firstClock:null,
    firstSight:null,firstSelect:null,firstShot:null,firstMovingShot:null,firstClose:null,firstStop:null,
    reached:null,radius:null,shots:0,long:0,births:0,failed:0,walkTicks:0,clockTicks:0}
  const coverage=new Map()
  let at=0,entity,target,current,launch=null
  const take=(tick,kind,...mechanics)=>{
    const index=at++,row=rows[index]
    assert(row&&+row.tick===tick,'missing '+kind+' on '+unit+' tick '+tick)
    const [tag,...parts]=row.marker.split('|')
    assert.equal(tag,kind,unit+' '+tick+' '+index+' expects '+kind+' saw '+tag)
    assert.equal(parts.length,widths[tag],kind)
    for(const op of mechanics)groups[op].rows++
    coverage.set(index,mechanics)
    context.set(index,{tick,launch,current,slot:tag==='path'?+parts[3]:undefined})
    return parts
  }
  function arrival(tick,role,type){
    const [r,id,name,layer]=take(tick,'create')
    assert.deepEqual([r,name,layer],[role,type,'Land'])
    assert(/^\d+$/.test(id)&&!owners.has(id))
    owners.set(id,type)
    return id
  }
  entity=arrival(5,'actor',unit)
  arrival(5,'spotter','uel0103')
  if(probe){
    assert.deepEqual(take(5,'assigned','enhancement'),[entity,def.name,def.name==='-'?'-':def.base,def.assigned])
    const [id,index,label,bones,bound]=take(5,'bind','weapons')
    assert.deepEqual([id,index,label,bound],[entity,'1',def.label,'true'])
    assert(+bones>def.route.at(-1))
  }
  function equipped(tick,phase,n){
    const held=[]
    for(const {name}of def.items){
      const [id,when,shot,item,status]=take(tick,'equipped','enhancement')
      assert.deepEqual([id,when,+shot,item],[entity,phase,n,name])
      if(truth(status))held.push(item)
    }
    const active=held.length===def.active.length&&held.every(t=>def.active.includes(t))
    if(active&&def.items.length)summary.installed??=tick
    if(phase==='launch'||tick===10)summary.active=(summary.active??true)&&active
    return held
  }
  function pose(tick,phase,n){
    const tickSample=phase==='tick'
    const op=tickSample?'movement':'weapons'
    const sample={tick,phase,shot:n,path:[]}
    current=sample
    const data=(kind,...ops)=>{
      const [id,when,num,...parts]=take(tick,kind,...ops)
      assert.deepEqual([id,when,+num],[entity,phase,n])
      return parts
    }
    sample.body=numbers(data('body',op))
    sample.control=optional(data('control',op,...(tickSample?['enhancement']:[])))
    const [time,duration,fraction,rate,,,,,radius]=sample.control
    if(time!==null){
      assert(duration>0&&fraction!==null&&rate!==null)
      if(tickSample){
        summary.firstClock??=tick
        summary.clockTicks++
      }
    }
    if(tickSample){
      const [x,,z]=sample.body
      const prior=samples.get(tick-1)
      samples.set(tick,sample)
      summary.start??=[x,z]
      if(tick===10)summary.radius=radius
      if(tick>=60&&prior){
        const [a,,b]=prior.body
        if(a!==x||b!==z){
          summary.firstWalk??=tick
          summary.walkTicks++
        }
        if(time!==null&&prior.control[0]!==null&&time!==prior.control[0]) summary.advanced=true
        if(x>339)summary.reached??=tick
        if(summary.reached&&time===null&&a===x&&b===z)summary.firstStop??=tick
      }
    }
    for(const slot of def.route){
      const [s,...v]=data('path',op)
      assert.equal(+s,slot)
      sample.path.push([+s,...numbers(v)])
    }
    return sample
  }
  function shot(tick){
    const n=++summary.shots
    launch={shot:n,tick}
    const [id,num,selected,kind,selector,...xyz]=take(tick,'launch','targeting','weapons')
    assert.deepEqual([id,+num,kind,selector],[entity,n,typeof def.selector,String(def.selector)])
    launch.selected=selected
    launch.xyz=numbers(xyz)
    launch.held=equipped(tick,'launch',n)
    launch.before=pose(tick,'before',n)
    assert.deepEqual(launch.before.path.at(-1).slice(1,4),launch.xyz)
    if(rows[at]?.marker.startsWith('birth|')){
      const [key,serial,projectile,...birth]=take(tick,'birth','weapons')
      assert.deepEqual([key,+serial],[entity,n])
      assert(/^\d+$/.test(projectile))
      launch.birth=numbers(birth)
      if(target&&selected===target){
        summary.births++
        summary.firstShot??=tick
        if(tick<60)summary.long++
        else summary.firstClose??=tick
        if(launch.before.control[0]!==null&&launch.before.body.slice(-3).some(v=>v!==0))
          summary.firstMovingShot??=tick
      }
    }else{
      assert.deepEqual(take(tick,'failed','weapons'),[entity,String(n)])
      summary.failed++
    }
    launch.after=pose(tick,'after',n)
    current=null
    launch=null
  }
  const shots=tick=>{
    while(probe&&rows[at]?.marker.startsWith('launch|')&&+rows[at].tick===tick)shot(tick)
  }
  for(let tick=5;tick<179;tick++){
    shots(tick)
    if(tick===10||tick===60){
      assert.deepEqual(take(tick,'order'),[tick===10?'free':'move',entity])
    }
    if(tick===20)target=arrival(tick,'target','xel0305')
    if(!probe)continue
    shots(tick)
    if(tick<=10)equipped(tick,'tick',0)
    const body=pose(tick,'tick',0)
    const [key,alive,id,seen,radar,selection,...where]=take(tick,'target','targeting')
    assert.equal(key,entity)
    const visible=truth(seen)
    body.target={id,visible,radar:truth(radar),selection,body:optional(where)}
    if(truth(alive)){
      assert.equal(id,target)
      assert(body.target.body.every(x=>x!==null))
      if(visible)summary.firstSight??=tick
      if(visible&&selection===target)summary.firstSelect??=tick
    }else assert(id==='-1'&&!visible&&body.target.body.every(x=>x===null))
    current=null
    shots(tick)
  }
  summary.finish=take(179,'finish').map(truth)
  take(179,'end')
  assert.equal(rows.length,at)
  if(probe){
    const ok=summary.finish[0]&&summary.finish[2]
    summary.exercised={
      enhancement:ok&&def.items.length>0&&summary.installed!==null&&summary.active&&summary.radius===def.radius,
      movement:ok&&summary.walkTicks>1&&!!summary.advanced,
      targeting:ok&&summary.firstSelect!==null,
      weapons:ok&&summary.births>0&&summary.shots===summary.births
    }
  }
  return {owners,summary,describe(i){
    const ctx=context.get(i)
    if(!ctx)return
    const {tick,launch:shot,current:pose,slot}=ctx
    return {entity,id:unit,slot,input:{field:job.field,target,tick,move:60,assigned:def.assigned,
      expectedRadius:def.radius,selector:def.selector,route:def.route,shot,pose:pose??samples.get(tick)}}
  },difference(i,delta){
    for(const op of coverage.get(i)??[]){
      const group=groups[op]
      group.different++
      group.first??=delta
    }
  }}
}

export function activatePreset(job,events,add){
  const {groups,exercised}=events.preset
  const apply=(op,stage,scope)=>add(job.unit,op,stage,scope,exercised[op]?groups[op]:null)
  if(presets.has(job.unit))apply('enhancement','equipped','assigned items, surviving slots and main range at startup')
  apply('movement','body','ordinary eastward move and advancing walk clock')
  apply('targeting','target','visible automatic main weapon selection with spotter')
  apply('weapons','birth','main weapon, moving carrier path and real projectile creation')
}
