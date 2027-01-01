import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'

function routeTo(parents,slot) {
  const route=[]
  while(slot!==-1){
    assert(Number.isInteger(slot)&&slot>=0&&slot<parents.length&&!route.includes(slot))
    route.unshift(slot)
    slot=parents[slot]
  }
  return route
}

function validateDraw(args,open,draws,models){
  const [index,group,low,high,value]=args
  assert.equal(+index,draws)
  assert.equal(+group,open?.number??0)
  if(!open)return
  const {fixed,parents}=models[open.id]
  const offset=draws-open.start
  const bound=offset===1?2:offset===2?parents.length:fixed
  assert.deepEqual([+low,+high],[1,bound])
  assert(Number.isInteger(+value)&&+value>=1&&+value<=bound)
  if(offset===1)open.variant=+value
  else if(offset===2)open.candidate=+value-1
  else open.index=+value
}

export function inspectDamage(job,rows,candidate,config){
  const {generate,cases,fields,models,actors:schedule,final,perHit,expect}=config
  const {plan,script}=generate(cases[+job.probe])
  assert.deepEqual(job,{...plan,digest:sha256(script)})
  const owners=new Map(),actors=new Map(),calls=[],trace=[],index=new Map()
  const counts=Object.fromEntries(Object.keys(models).map(id=>[id,
    Object.fromEntries(['hit','effect','point','parent'].map(k=>[k,{rows:0,different:0,first:null}]))]))
  const mark=(i,entity,stage,input)=>{
    const id=owners.get(entity)
    trace[i]={entity,input}
    const counter=counts[id][stage]
    counter.rows++
    index.set(i,counter)
  }
  let last=0,draws=0,groups=0,bands=0,inGroup=0,offsets=0,points=0
  let pending,open,frame
  const context={owners,actors}
  let poseFieldsOnly=rows.length===candidate.length
  for(const [i,row]of rows.entries()){
    const [stage,...p]=row.marker.split('|')
    const [key,value,a,b,c,d,e,g]=p,t=+row.tick
    assert(Number.isSafeInteger(t)&&t>=last&&t<=job.cap)
    last=t
    assert(Object.hasOwn(fields,stage)&&stage!=='gone'&&stage!=='missing')
    assert.equal(p.length,fields[stage]?fields[stage].split(' ').length:0,stage)
    const other=candidate[i]
    if(other?.tick!==row.tick||other.marker!==row.marker){
      const v=other?.marker.split('|')
      if(other?.tick!==row.tick||stage!=='point'||v.length!==p.length+1||
         v[0]!==stage||v[1]!==key||v[2]!==value)poseFieldsOnly=false
    }
    if(frame)assert.equal(stage,frame.next)
    if(stage==='spawn'){
      const s=schedule[owners.size]
      const {parents,hp}=models[s.id]
      assert.deepEqual([t,+key,+value,a,+b,+c,+d,+e,+g,p[8]],
        [5,owners.size+1,owners.size+(config.firstEntity??2),s.id,s.x,16,s.z,hp,parents.length,'Land'])
      owners.set(value,a)
      actors.set(value,{...s,hp,hit:0,seen:false})
      trace[i]={entity:value}
    }else if(stage==='hit'){
      const actor=actors.get(key)
      assert(!pending&&!open)
      const {damage}=models[actor.id]
      assert.deepEqual([t,value,+a],[actor.at[actor.hit],'1048576',damage[actor.hit]])
      if(config.regenerates?.(actor.id)&&actor.hit>0)assert(+b>=actor.hp&&Number.isFinite(+b))
      else assert.equal(+b,actor.hp)
      pending={entity:key,tick:t,step:actor.hit++,band:false,groups:0}
      actor.hp=Math.fround(+b- +a)
      mark(i,key,'hit',{step:pending.step,health:+b,amount:+a})
    }else if(stage==='unit'){
      const actor=actors.get(key)
      assert(!open)
      assert.deepEqual([a,+b,c],['Land',1,'false'])
      if(t===final&&config.regenerates?.(actor.id))assert(+value>=actor.hp&&Number.isFinite(+value))
      else assert.equal(+value,actor.hp)
      if(t===final){
        assert(!pending&&!actor.seen)
        actor.seen=true
      }else{
        const {entity,tick,step,band,groups:events}=pending
        assert.deepEqual([t,key],[tick,entity])
        const count=perHit(actor.id,step)
        assert.equal(band,job.probe&&count!==null)
        assert.equal(events,job.probe?count??0:0)
        pending=null
      }
    }else if(stage==='band'){
      const {tick,entity,step}=pending
      assert(!pending.band&&!open)
      assert.deepEqual([t,key,+value,+a,+b],[tick,entity,.75-.25*step,1-.25*step,draws])
      pending.band=true
      bands++
    }else if(stage==='group'){
      assert(pending.band&&!open)
      assert.deepEqual([t,+key,value,+a,+b],[pending.tick,++groups,pending.entity,draws,calls.length])
      open={number:groups,start:draws,entity:value,id:owners.get(value),effects:0}
      pending.groups++
    }else if(stage==='draw'){
      validateDraw(p,open,++draws,models)
      if(open)inGroup++
    }else if(stage==='effect'){
      const {number,start,entity,id,variant,candidate:choice}=open
      const {fixed,parents}=models[id]
      const slot=fixed?0:choice
      assert.deepEqual([t,+key,+value,a,b,c,+d,+g],[pending.tick,calls.length+1,number,entity,id,'number',slot,draws])
      assert.equal(draws,start+2+(fixed?open.effects+1:0))
      const call={serial:+key,ordinal:i+1,entity,id,tick:t,slot,group:number,variant,
        candidate:choice,draw:draws,descriptor:+e,route:routeTo(parents,slot)}
      if(fixed){
        assert(open.index)
        call.offset=open.index
        offsets++
      }
      open.effects++
      calls.push(call)
      mark(i,entity,'effect',call)
      frame={call,next:'body',position:0,controls:config.controls(id)}
    }else if(frame){
      const {call}=frame
      assert.equal(+key,call.serial)
      assert.equal(t,call.tick)
      trace[i]={entity:call.entity,input:call}
      if(stage==='body')frame.next='clock'
      if(stage==='clock'){
        call.source=value
        call.clock=p.slice(2)
        frame.next=frame.controls.shift()??'point'
      }else if(stage!=='point'&&stage!=='body'){
        config.capture(call,stage,p)
        frame.next=frame.controls.shift()??'point'
      }
      if(stage==='point'){
        assert.equal(+value,call.route[frame.position++])
        points++
        const selected=frame.position===call.route.length
        mark(i,call.entity,selected?'point':'parent',{...call,selected})
        if(selected){
          call.row=i+1
          frame=null
        }
      }
    }else if(stage==='close'){
      assert(open.effects>0)
      assert.deepEqual([t,+key,+value,+a],[pending.tick,open.number,draws,calls.length])
      open=null
    }else if(stage==='end')assert.equal(t,job.cap-1)
    else config.observe(context,stage,t,p)
  }
  assert(!pending&&!open&&!frame)
  assert.equal(rows.at(-1).marker,'end')
  assert.equal(owners.size,schedule.length)
  config.finish?.(context,job.probe)
  for(const actor of actors.values())assert(actor.seen&&actor.hit===4)
  assert.deepEqual([draws,inGroup,bands,groups,calls.length,offsets,points],
    job.probe?expect:[0,0,0,0,0,0,0])
  const difference=(i,delta)=>{
    const counter=index.get(i)
    if(!counter)return
    counter.different++
    counter.first??=delta
  }
  return {owners,difference,describe:i=>trace[i],
    summary:{draws,inGroup,bands,groups,calls,points,offsets,poseFieldsOnly,counts}}
}

export function activateDamage(job,events,add){
  const {counts,poseFieldsOnly}=events[job.kind]
  for(const [id,tally]of Object.entries(counts)){
    add(id,'damage','hit','scheduled hull damage',tally.hit)
    if(!job.probe||!poseFieldsOnly)continue
    add(id,'damage','effect','actual emitter requests and selected slots',tally.effect)
    add(id,'damage','point','world position and direction at selected slots',tally.point)
    if(tally.parent.rows)add(id,'damage','parent','contributing slots at emission',tally.parent)
  }
}
