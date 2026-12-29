import assert from 'node:assert/strict'

export const aimFields={
  spawn:'entity unit army x y z layer health',health:'entity health dead gone',blocked:'unit',attack:'entity target',
  bind:'entity label count start impact damage',pose:'entity phase serial x y z w qx qy qz',
  point:'entity slot phase serial x y z forwardX forwardY forwardZ',missing:'entity slot phase serial',
  start:'entity serial type selector target enabled',exit:'entity serial x y z',
  beam:'entity serial phase beam enabled x y z w qx qy qz',impact:'entity serial kind target',
  damage:'entity serial source amount',birth:'entity serial projectile x y z w qx qy qz vx vy vz',
  absent:'entity serial'
}
export const aimProbes=['bind','pose','point','missing','start','exit','beam','impact','damage','birth','absent']
const bool=v=>assert(v==='true'||v==='false')
const numbers=xs=>assert(xs.every(v=>v.trim()&&Number.isFinite(+v)))
function optional(xs){
  if(xs.every(v=>v==='-'))return null
  numbers(xs)
  return xs
}
const same=(a,b)=>!!a&&!!b&&a.every((v,i)=>v===b[i])

function inspect(job,rows){
  let i=0,healthTick=5,attack=false,bind=null,periodic=0,loss=null
  const calls=[],contexts=[],impacts=[],damage=[]
  const tick=()=>+rows[i]?.tick
  const peek=()=>rows[i]?.marker.split('|')[0]
  const read=(stage,t,expected,context)=>{
    const row=rows[i]
    assert.equal(+row.tick,t)
    const [kind,...values]=row.marker.split('|')
    assert.equal(kind,stage)
    assert.equal(values.length,aimFields[kind].split(' ').length)
    assert.deepEqual(values.slice(0,expected.length),expected.map(String))
    contexts[i++]={entity:values[0],...context}
    return values.slice(expected.length)
  }
  function spawn(key,army,x,z){
    const [id,unit,owner,a,y,c,layer,hp]=read('spawn',5,[])
    assert.deepEqual([unit,+owner,+a,+y,+c],[key,army,x,16,z])
    assert(/^\d+$/.test(id)&&+hp>0)
    return {id,layer,hp}
  }
  const victim=spawn(job.enemy,2,job.tx,job.tz)
  const absent=peek()==='blocked'
  if(absent){
    assert(job.order)
    read('blocked',5,[job.unit])
  }
  const shooter=absent?null:spawn(job.unit,1,job.x,job.z)
  const id=shooter?.id
  if(job.probe&&shooter){
    const [label,count,start,impact,hurt]=read('bind',5,[id])
    assert(/^\d+$/.test(count))
    for(const x of [start,impact,hurt])bool(x)
    bind={label,count:+count,start:start==='true',impact:impact==='true',damage:hurt==='true'}
  }
  const bound=bind?.label===job.label&&bind.count===job.count&&bind.start
  const path=job.route,slot=path.at(-1)
  function sample(phase,serial,t){
    const input={phase,serial,weapon:job.label}
    input.body=read('pose',t,[id,phase,serial],{input})
    numbers(input.body)
    let position=null
    for(const [k,n]of path.entries()){
      const stage=peek()==='missing'?'missing':'point'
      const v=read(stage,t,[id,n,phase,serial],{input,slot:n,path:path.slice(0,k+1)})
      assert.equal(stage==='missing',n>=bind.count)
      numbers(v)
      if(n===slot&&v.length)position=v.slice(0,3)
    }
    return position
  }
  function beam(phase,n,t){
    const [entity,active,...pose]=read('beam',t,[id,n,phase],{slot,path,input:{phase,serial:n}})
    assert(/^-?\d+$/.test(entity))
    if(active!=='-')bool(active)
    return {active,entity,xyz:optional(pose.slice(0,3)),wxyz:optional(pose.slice(3))}
  }
  while(i<rows.length-1){
    const stage=peek(),t=tick()
    if(stage==='health'){
      const [value,dead,gone]=read(stage,healthTick++,[victim.id])
      bool(dead)
      bool(gone)
      if(gone==='true')assert.equal(value,'-')
      else{
        numbers([value])
        if(+value<+victim.hp)loss??=t
      }
    }else if(stage==='attack'){
      assert(job.order&&!attack&&id)
      read(stage,job.order,[id,victim.id])
      attack=true
    }else{
      assert(job.probe&&id)
      const n=calls.length
      if(stage==='pose'){
        assert.equal(t,5+periodic++)
        sample('sample',0,t)
        if(!job.order)beam('sample',n,t)
      }else if(stage==='start'){
        assert(bind.start)
        const serial=n+1,input={serial,weapon:job.label}
        const [type,selector,target,active]=read(stage,t,[id,serial],{slot,path,input})
        if(active!=='-')bool(active)
        Object.assign(input,{type,selector,target})
        const position=sample('start',serial,t)
        const exit=optional(read('exit',t,[id,serial],{slot,path,input}))
        const request=bound&&type==='string'&&selector===job.selector
        const call={serial,tick:t,selector,target,request,linked:same(position,exit),exit}
        calls.push(call)
        if(job.order){
          if(peek()==='absent')read('absent',t,[id,serial],{slot,path,input})
          else{
            const [projectile,...pose]=read('birth',t,[id,serial],{slot,path,input})
            assert(/^\d+$/.test(projectile))
            numbers(pose)
            Object.assign(call,{projectile,birth:pose,coincident:same(exit,pose.slice(0,3))})
          }
        }else{
          call.beam=beam('start',serial,t)
          call.enabled=active==='true'&&call.beam.active==='true'
          call.coincident=same(exit,call.beam.xyz)
        }
      }else if(stage==='impact'){
        assert(bind.impact)
        const [serial,kind,target]=read(stage,t,[id],{slot,path})
        numbers([serial,target])
        impacts.push({tick:t,serial:+serial,kind,target})
      }else{
        assert.equal(stage,'damage')
        assert(bind.damage)
        const [serial,source,amount]=read(stage,t,[victim.id])
        numbers([serial,source,amount])
        damage.push({tick:t,serial:+serial,source,amount})
      }
    }
  }
  assert.equal(healthTick,job.cap-1)
  const live=calls.filter(c=>c.request&&(job.order?!!c.projectile:c.enabled))
  const direct=impacts.filter(r=>r.kind==='Unit'&&r.target===victim.id&&live.some(c=>c.serial===r.serial))
  return {owners:new Map([[victim.id,job.enemy],...(id?[[id,job.unit]]:[])]),describe:i=>contexts[i],
    facts:{shooter,victim,attack,bind,periodic,loss,calls,impacts,damage,live:live.length,
      linked:live.filter(c=>c.linked).length,coincident:live.filter(c=>c.coincident).length,
      target:live.filter(c=>c.target===victim.id).length,direct:direct.length,
      attributed:damage.filter(r=>r.source===id&&+r.amount>0).length}}
}

export function inspectAim(job,left,right){
  const a=inspect(job,left),b=inspect(job,right)
  return {owners:a.owners,describe:a.describe,summary:{reference:a.facts,candidate:b.facts}}
}

export function activateAim(job,events,add){
  const {reference:a,candidate:b}=events.aim
  if(a.loss||b.loss)add(job.enemy,'damage','health','observed target health loss')
  if(!job.probe)return
  const stage=job.order?'birth':'beam'
  add(job.unit,'weapons',stage,job.label+' active '+stage,a.live||b.live?events.byStage[stage]:null)
  add(job.unit,'targeting','start','actual shooter target',a.target||b.target?events.byStage.start:null)
  add(job.unit,'attachment','exit','named muzzle read at request',a.linked||b.linked?events.byStage.exit:null)
  add(job.unit,'attachment','point','sampled parent path')
  if(!job.order)add(job.unit,'weapons','impact','beam collision on controlled target',a.direct||b.direct?events.byStage.impact:null)
}

export function aimSummary(trials,pairs){
  const indexed=new Map(trials.filter(t=>t.job.kind==='aim').map(t=>[t.job.id,t]))
  if(!indexed.size)return
  const result=[]
  for(const pair of pairs){
    const a=indexed.get(pair.ordinary),b=indexed.get(pair.probe)
    if(!a&&!b)continue
    const {job}=a??b
    const arms=[a,b].filter(Boolean)
    const runs=arms.flatMap(t=>[t.reads.reference,t.reads.candidate])
    const modelReads=runs.map(rows=>rows.some(r=>r.path===job.model&&+r.reads>0))
    const neutral=!!pair.sameLiveBehavior
    const evidence=b?Object.values(b.events.aim):[]
    const active=neutral&&modelReads.length===4&&modelReads.every(Boolean)&&
      evidence.length===2&&evidence.every(side=>side.live>0&&(!job.order||side.attack))
    result.push({unit:job.unit,ordinary:pair.ordinary,probe:pair.probe,neutral,modelReads,
      active,linked:active&&evidence.every(side=>side.linked===side.live),
      coincident:active&&evidence.every(side=>side.coincident===side.live),
      activeOnTarget:active&&evidence.every(side=>(job.order?side.target:side.direct)>0),
      actorDamage:active&&evidence.every(side=>side.attributed>0),
      live:neutral&&arms.every(t=>t.live),ordered:neutral&&arms.every(t=>!t.events.different)})
  }
  return result
}
