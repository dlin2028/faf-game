import assert from 'node:assert/strict'
import {sha256} from '../files.mjs'
import {podOrders} from './pod-orders.mjs'
import {helperFields,helperReader,path} from './yard-helper-observations.mjs'

export const podOrderFields={
  ...helperFields,
  spawn:'entity lane index serial unit army layer x y z',
  enhance:'entity item',equipped:'entity active',pods:'lane count',
  order:'lane action subject serial target count attached depth queue eligible status',
  unit:'entity lane role serial unit army layer parent attached owner guard paused rate',
  absent:'lane role',
  activity:'entity focus target repair reclaim capture progress depth queue',
  census:'lane role count',
  site:'entity lane role serial unit army x y z hp progress building captured'
}
const number=v=>assert(v!==''&&Number.isFinite(+v))
const flags=(...list)=>list.forEach(x=>assert(['true','false'].includes(x)))
function queue(depth,list){
  const a=list==='-'?[]:list.split(',')
  assert.equal(String(a.length),depth)
  a.forEach(number)
  return a.map(Number)
}

export function inspectPodOrders(job,rows,right,difference){
  const {id,kind,field,probe}=job
  const expected=podOrders({id,kind,field,probe})
  assert.deepEqual(job,{...expected.plan,digest:sha256(expected.script)})
  const {take,stage,assess,owners,pose,end,summary,cursor}=helperReader(job,rows,right,difference,podOrderFields)
  const serials=new Map(),members=new Map()
  const member=(e,row)=>members.get(e)?.findLast(v=>v.row<=row)
  const lanes=job.lanes.map((d,i)=>({lane:i+1,owner:d.owner,pod:d.pod,ids:[],reclaim:{samples:0,zero:0},capture:{samples:0},counts:{rows:0,different:0,first:null}}))
  function register(lane,e,s,key){
    assert(/^\d+$/.test(e)&&+s>0)
    if(!serials.has(s)){
      serials.set(s,{lane:lane.lane,e,key})
      if(!members.has(e))members.set(e,[])
      members.get(e).push({row:cursor(),serial:s,lane,key})
    }else{
      assert.deepEqual(serials.get(s),{lane:lane.lane,e,key})
      assert.equal(members.get(e).at(-1).serial,s)
    }
    owners.set(e,key)
  }
  for(const l of lanes){
    const d=job.lanes[l.lane-1]
    for(let j=0;j<3;j++){
      const [e,n,k,s,key,army,layer,x,y,z]=take(5,'spawn')
      assert.deepEqual([+n,+k,key,+army,layer,+x,+z],[l.lane,j+1,j?'ueb1101':d.owner,j===2?2:1,'Land',d.x+[0,4,-4][j],d.z])
      number(y)
      assert(!owners.has(e)&&!serials.has(s))
      register(l,e,s,key)
      l.ids.push({e,s})
      assess(l.counts)
    }
  }
  function order(t,l,op){
    const [e,serial,target,count,attached,depth,commands,eligible,status]=take(t,'order',l.lane,op)
    assess(l.counts)
    const original=l.ids[op==='Capture'?2:1]
    assert(['issue','absent','army','association','enhancement','site','busy'].includes(status))
    const before=depth==='-1'?[]:queue(depth,commands)
    if(status==='issue'){
      flags(attached)
      assert.equal(target,original.e)
      assert.equal(count,'1')
      if(op==='Capture'){
        assert(eligible==='true'&&(!before.length||commands==='29'))
        assert.equal(owners.get(e),l.pod)
        assert.equal(member(e,cursor())?.serial,serial)
        assert.equal(member(e,cursor())?.lane,l)
      }else{
        assert.deepEqual({e,s:serial},l.ids[0])
        assert.equal(before.length,0)
      }
    }
    const action=op==='Capture'?l.capture:l.reclaim
    action.order={t,e,serial,target,status,before,attached,eligible}
  }
  function actor(t,l,role,slots,pod){
    if(stage()==='absent'){
      take(t,'absent',l.lane,role)
      assess(l.counts)
      return null
    }
    const [e,n,type,s,key,army,layer,parent,attached,creator,guard,paused,rate]=take(t,'unit')
    assert.deepEqual([+n,type,army],[l.lane,role,'1'])
    flags(attached,paused)
    if(role==='owner'){
      assert.deepEqual({e,s},l.ids[0])
      assert.equal(key,l.owner)
    }else if(role==='pod'){
      assert.equal(key,l.pod)
      assert.equal(creator,l.ids[0].e)
      if(attached==='true')assert.equal(parent,creator)
      l.firstChild??=t
    }else assert.equal(parent,pod.e)
    register(l,e,s,key)
    assess(l.counts)
    const [focus,target,repair,reclaim,capture,progress,depth,commands]=take(t,'activity',e)
    flags(repair,reclaim,capture)
    for(const v of [focus,target,progress])number(v)
    const q=queue(depth,commands)
    assess(l.counts)
    pose(t,e,slots)
    return {e,s,key,focus,target,progress:+progress,reclaim:reclaim==='true',capture:capture==='true',attached:attached==='true',q}
  }
  function sites(t,l,role){
    const [count]=take(t,'census',l.lane,role)
    assess(l.counts)
    const found=[],d=job.lanes[l.lane-1]
    assert(Number.isInteger(+count)&&+count>=0)
    for(let index=0;index<+count;index++){
      const [e,n,type,s,key,army,x,y,z,hp,progress,building,capturing]=take(t,'site')
      assert.deepEqual([+n,type,key,+x,+z],[l.lane,role,'ueb1101',d.x+(role==='friendly'?4:-4),d.z])
      assert(['1','2'].includes(army))
      for(const v of [y,hp,progress])number(v)
      flags(building,capturing)
      register(l,e,s,key)
      assess(l.counts)
      pose(t,e,[0,1,2,3,4,5,6,7])
      found.push({e,s,army,hp:+hp,progress:+progress,complete:building==='false'})
    }
    const original=l.ids[role==='friendly'?1:2]
    const initial=found.find(u=>u.s===original.s&&u.e===original.e)
    if(t===5)assert(initial&&initial.hp===600&&initial.army===(role==='friendly'?'1':'2'))
    return {found,initial}
  }
  for(let t=5;t<job.cap-1;t++){
    if(t===15)take(t,'enhance',lanes[1].ids[0].e,'LeftPod')
    for(const l of lanes){
      const d=job.lanes[l.lane-1]
      if(t===d.reclaim)order(t,l,'Reclaim')
      if(t===d.capture)order(t,l,'Capture')
    }
    const [equipped]=take(t,'equipped',lanes[1].ids[0].e)
    flags(equipped)
    if(equipped==='true')lanes[1].equipped??=t
    for(const l of lanes){
      const d=job.lanes[l.lane-1]
      const owner=actor(t,l,'owner',d.slots)
      const [count]=take(t,'pods',l.lane)
      assess(l.counts)
      const pod=actor(t,l,'pod',[0,1])
      assert.equal(count,pod?'1':'0')
      if(pod)actor(t,l,'anchor',[0,1],pod)
      const friendly=sites(t,l,'friendly')
      const enemy=sites(t,l,'hostile')
      const r=l.reclaim,c=l.capture
      if(pod?.attached)l.firstAttached??=t
      if(r.order?.status==='issue'){
        if(owner?.reclaim&&owner.target===r.order.target)r.ownerStart??=t
        const site=friendly.initial
        if(!friendly.found.length)r.removed??=t
        if(site&&pod?.reclaim&&pod.target===site.e&&pod.focus===site.e){
          r.first??=t
          r.serial??=pod.s
          if(pod.s===r.serial){
            r.last=t
            r.samples++
            if(pod.progress===0)r.zero++
            if(site.hp<l.lastHp)r.decrease??=t
          }
        }else if(pod?.reclaim&&pod.target!==r.order.target&&+pod.target>=0)r.other??={tick:t,target:pod.target}
      }
      l.lastHp=friendly.initial?.hp
      if(c.order?.status==='issue'){
        if(pod?.s===c.order.serial&&pod.e===c.order.e){
          if(pod.q.includes(21))c.queued??=t
          if(pod.capture&&pod.focus===c.order.target&&enemy.initial?.army==='2'){
            c.first??=t
            c.last=t
            c.samples++
            if(pod.progress>0)c.progress??=t
            if(enemy.initial.progress>0)c.targetProgress??=t
          }
          if(c.first&&pod.attached)c.returned??=t
        }
        if(enemy.found.length>1)c.overlap??=t
        if(!enemy.found.length)c.absent??=t
        const result=enemy.found.length===1&&enemy.found[0]
        c.final=result?.army==='1'&&result.complete?{e:result.e,s:result.s,hp:result.hp}:null
        if(c.final)c.transfer??=t
      }
    }
    take(t,'bank').forEach(number)
  }
  end()
  const details=summary()
  for(const l of lanes){
    const r=l.reclaim,c=l.capture
    const callbacks=details.callbacks.filter(b=>member(b.entity,b.row)?.lane===l)
    for(const b of callbacks)assess(l.counts,b.row-1)
    const same=(e,row,identity)=>e===identity.e&&member(e,row)?.serial===identity.s
    r.callback=callbacks.find(b=>b.method==='OnReclaimed'&&same(b.entity,b.row,l.ids[1]))?.tick
    r.finished=!!(r.ownerStart<=r.decrease&&r.decrease<=r.callback&&r.callback<=r.removed)
    const issue=c.order
    const child={e:issue.e,s:issue.serial}
    c.start=callbacks.find(b=>b.method==='OnStartCapture'&&b.tick>=issue.t&&
      same(b.entity,b.row,child)&&same(b.other,b.row,l.ids[2]))?.tick
    c.captured=callbacks.find(b=>b.method==='OnCaptured'&&b.tick>=issue.t&&
      same(b.entity,b.row,l.ids[2])&&same(b.other,b.row,child))?.tick
    c.finished=!!(c.first&&c.start<=c.first&&c.progress<=c.captured&&c.captured<=c.transfer&&c.final)
  }
  function describe(index){
    if(!rows[index])return
    const [stage,first,second,third]=rows[index].marker.split('|')
    if(['bank','random','end'].includes(stage))return {input:{stage}}
    if(['census','pods','absent'].includes(stage))return {input:{lane:+first}}
    const entity=stage==='order'?third:first
    const life=member(entity,index+1),unit=life?.key,input={unit,lane:life?.lane.lane,serial:life?.serial}
    if(stage==='point')return {entity,slot:+second,input:{...input,path:path(unit,+second)}}
    if(stage==='effect'){
      const e=details.effects.find(r=>r.row===index+1)
      return {entity,slot:e?.slot,selector:e?.selector,input:{...input,path:e?.path}}
    }
    return {entity,input}
  }
  return {owners,describe,summary:{...details,lanes}}
}

export function activatePodOrders(events,add){
  for(const l of events.podOrders.lanes){
    add(l.pod,'reclaim','activity','owner-issued UEB1101 reclaim with focused pod and removal',l.reclaim.finished?l.counts:null)
    add(l.pod,'capture','activity','direct pod capture and UEB1101 ownership transfer',l.capture.finished?l.counts:null)
  }
  for(const [key,c]of Object.entries(events.points)){
    const [unit,slot]=key.split('/')
    add(unit,'attachment','point','watched slot '+slot,c)
  }
}
