import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { riderCases, riderDamage, riderFields } from './rider-damage.mjs'

const legs=[0,2,3,4,5,7,8,9,10,11,12,13,14]
const all=Array.from({length:18},(_,i)=>i)
const health=[3600,3168,2304,1404,540]

export function inspectRider(job,rows,candidate) {
  const {plan,script}=riderDamage(riderCases[+job.probe])
  assert.deepEqual(job,{...plan,digest:sha256(script)})
  const owners=new Map(),seen=new Map(),trace=[]
  const selected=[],affected=new Set(),damage={rows:0,different:0,first:null}
  let serial=0,draws=0,groups=0,effects=0,tick=0
  let current=null,requested=null,frame=null
  let poseFieldsOnly=rows.length===candidate.length
  const once=(key,value)=>{
    assert(!seen.has(key),key)
    seen.set(key,value)
  }
  for(const [i,row]of rows.entries()){
    const [kind,...p]=row.marker.split('|')
    const [key,value,a,b,c,d,e]=p
    const t=+row.tick
    assert(Number.isSafeInteger(t) && t>=tick && t<=job.cap)
    tick=t
    assert(Object.hasOwn(riderFields,kind) && kind!=='gone')
    assert.equal(p.length,riderFields[kind]?riderFields[kind].split(' ').length:0,kind)
    const other=candidate[i]
    if(other?.tick!==row.tick || other.marker!==row.marker){
      const v=other?.marker.split('|')
      if(other?.tick!==row.tick || kind!=='point' || v.length!==p.length+1 ||
        v[0]!==kind || v[1]!==key || v[2]!==value)poseFieldsOnly=false
    }
    if(frame)assert.equal(kind,frame.clock?'point':'clock')
    if(requested)assert.equal(kind,'pose')
    if(kind==='spawn'){
      assert.equal(t,5)
      assert.equal(+key,owners.size+1)
      assert.equal(value,+key%3===1?job.carrier:job.rider)
      owners.set(key,value)
    }else if(['attach','detach','beam'].includes(kind)){
      once(kind+key,{t,owner:value,seat:a})
      trace[i]={entity:key}
    }else if(kind==='unit'){
      once(key+'@'+t,p)
      trace[i]={entity:key}
    }else if(kind==='hit'){
      const offset=t-(+key%3===2?24:276)
      assert(offset>=0&&offset<4)
      assert.equal(c,'false')
      assert.equal(+b,health[offset])
      assert.equal(+a,health[offset]-health[offset+1])
      once('hit'+key+'@'+t,+a)
    }else if(kind==='group'){
      assert(!current)
      assert.equal(+key,++groups)
      assert.equal(owners.get(value),job.rider)
      assert(+a===draws&&+b===effects)
      current={number:+key,rider:value,draws:[],start:effects,tick}
    }else if(kind==='draw'){
      assert.equal(+key,++draws)
      assert.equal(+value,current?.number??0)
      if(current){
        assert(+a===1 && +b===(current.draws.length===0?2:18) && +c>=1 && +c<=+b)
        current.draws.push(+c)
      }
    }else if(kind==='effect'){
      assert(current && +value===current.number && a===current.rider && t===current.tick)
      assert.equal(+key,++effects)
      assert.equal(current.draws.length,2)
      assert.equal(+b,current.draws[1]-1)
      assert.equal(+e,serial+1)
      assert.equal(+d,draws)
      requested={tick,event:effects,group:+value,rider:a,slot:+b,draw:draws}
      trace[i]={entity:a}
    }else if(kind==='close'){
      assert(current && current.number===+key && effects>current.start)
      assert.equal(+value,draws)
      assert.equal(+a,effects)
      current=null
    }else if(kind==='pose'){
      assert.equal(+key,++serial)
      assert.equal(owners.get(a),job.rider)
      assert.equal(value==='effect',!!requested)
      if(requested)assert.equal(requested.rider,a)
      frame={tick,entity:a,route:requested?all:legs,request:requested,index:0}
      requested=null
      trace[i]={entity:a}
    }else if(kind==='clock'){
      assert(frame && +key===serial && t===frame.tick)
      frame.clock=p.slice(1)
      trace[i]={entity:frame.entity}
    }else if(kind==='point'){
      assert(frame?.clock && +key===serial && t===frame.tick)
      assert.equal(+value,frame.route[frame.index++])
      const used=frame.request?.slot===+value
      trace[i]={entity:frame.entity,input:{serial,clock:frame.clock,emitter:used?frame.request.event:null}}
      if(used){
        selected.push({...frame.request,serial,row:i+1})
        affected.add(i)
        damage.rows++
      }
      if(frame.index===frame.route.length)frame=null
    }else if(kind==='end')assert.equal(t,319)
  }
  assert(!frame && !requested && !current)
  assert.equal(rows.at(-1).marker,'end')
  assert.equal(owners.size,9)
  for(const [id,type]of owners){
    if(type!==job.rider)continue
    const carrier=String(+id-(+id%3===2?1:2))
    const attach=seen.get('attach'+id),detach=seen.get('detach'+id)
    assert(attach.t<135 && attach.owner===carrier)
    assert.deepEqual(detach,{t:203,owner:carrier,seat:attach.seat})
    for(const t of [135,160])assert.deepEqual(seen.get(id+'@'+t).slice(1,5),[carrier,carrier,'true','true'])
    assert.deepEqual(seen.get(id+'@245').slice(2,5),[id,'false','false'])
    assert.equal(seen.get(id+'@275')[5],'true')
    const start=+id%3===2?24:276
    for(let k=0;k<4;k++){
      const tag=id+'@'+(start+k)
      assert.equal(seen.get('hit'+tag),health[k]-health[k+1])
      assert.equal(+seen.get(tag)[10],health[k+1])
    }
  }
  assert.deepEqual([draws,groups,effects,serial,selected.length],job.probe?[150,18,22,603,22]:[0,0,0,0,0])
  const difference=(i,delta)=>{
    if(!affected.has(i))return
    damage.different++
    damage.first??=delta
  }
  return {owners,describe:i=>trace[i],difference,summary:{draws,groups,effects,serial,selected,damage,poseFieldsOnly}}
}

export function activateRiders(job,events,add) {
  add(job.rider,'rider','attach','transport seat callback')
  add(job.rider,'rider','detach','ordinary ground release')
  add(job.carrier,'release','unload','unload order and occupied seats')
  add(job.rider,'damage','hit','hull damage with shield disabled')
  if(!job.probe)return
  add(job.rider,'damage','draw','damage sequence including draws outside emitter creation')
  add(job.rider,'damage','effect','ordered emitter requests and numeric selectors')
  const facts=events.riderDamage
  if(facts.poseFieldsOnly)add(job.rider,'damage','point','world position and direction at emitter requests',facts.damage)
}
