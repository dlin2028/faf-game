import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { yardService } from './yard-service.mjs'

const calls={
  query:'entity type selector x y z draws',callback:'entity method other draws',
  effect:'entity method type selector target anchor x y z draws',random:'serial first second value'
}
const probe={
  ...calls,clock:'entity channel status time duration fraction rate',endpoint:'entity endpoint x y z',
  bot:'entity owner index unit spawnedBy focus',pose:'entity x y z qw qx qy qz',point:'entity slot x y z fx fy fz'
}
export const yardFields={
  ...probe,actor:'entity lane id army rate x y z',target:'entity lane id army health x y z',
  withdraw:'amount before after',work:'entity lane focus reclaim repairActive reclaimActive progress depth command',
  site:'entity lane health left army progress',bank:'mass energy massIncome energyIncome massUse energyUse',
  order:'entity lane action target',skip:'entity lane',end:''
}
export const yardProbes=Object.keys(probe)
const routes={0:[0],1:[0,1],5:[0,5],7:[0,1,7],10:[0,5,10],12:[0,5,10,12],13:[0,5,10,13],15:[0,15],42:[0,42]}
const selectors={Reclaim_Point:15,URL0107:0,Muzzle_01:1,Turret_Muzzle_01:12,Turret_Muzzle_02:13,Exhaust01:7}
const valid=v=>v.trim()!==''&&Number.isFinite(+v)
const vector=v=>assert(v.every(valid))
const count=()=>({rows:0,different:0,first:null})

export function inspectYardService(job,rows,right,difference){
  const {id,kind,field,probe}=job
  const built=yardService({id,kind,field,probe})
  assert.deepEqual(job,{...built.plan,digest:sha256(built.script)})
  const owners=new Map(),members=new Map(),lanes=[],effects=[],callbacks=[],queries=[]
  let i=0,draws=0
  const stage=()=>rows[i]?.marker.split('|',1)[0]
  function take(t,name,...expected){
    const row=rows[i++]
    assert(row&&+row.tick===t,name+' at '+t)
    const [key,...args]=row.marker.split('|')
    assert.equal(key,name)
    assert.equal(args.length,yardFields[name].split(' ').filter(Boolean).length,name)
    for(const [n,v]of expected.entries())assert.equal(args[n],String(v),name+' at '+t)
    return args.slice(expected.length)
  }
  for(const [n,lane]of job.lanes.entries()){
    const {actor,x,z,rate,target,tx,hp,action}=lane
    const [u,a,key,army,r,ux,uy,uz]=take(5,'actor')
    const [v,b,type,owner,health,vx,vy,vz]=take(5,'target')
    assert.deepEqual([+a,key,+army,+r,+ux,+uz],[n+1,actor,1,rate,x,z])
    const repair=action==='Repair'
    assert.deepEqual([+b,type,+owner,+health,+vx,+vz],[n+1,target,repair?1:-1,hp,tx,z])
    vector([uy,vy])
    const row={lane:n+1,u,v,actor,action,start:[x,+uy,z],target:[tx,+vy,z],counts:count(),prop:count()}
    for(const entity of [u,v]){
      assert(/^\d+$/.test(entity)&&!members.has(entity))
      members.set(entity,row)
    }
    owners.set(u,actor)
    if(repair)owners.set(v,target)
    lanes.push(row)
  }
  take(5,'withdraw',320,650,330)
  function account(counts){
    const index=i-1,a=rows[index],b=right[index]
    counts.rows++
    if(a.tick!==b?.tick||a.marker!==b?.marker){
      counts.different++
      counts.first??=difference(job,a.marker.split('|',1)[0],index,a,b)
    }
  }
  function observeCalls(){
    while(Object.hasOwn(calls,stage())){
      assert(probe)
      const name=stage(),tick=+rows[i].tick
      const [entity,...args]=take(tick,name)
      if(name==='random'){
        assert.equal(+entity,++draws)
        vector(args.filter(v=>v!=='-'))
        continue
      }
      const lane=members.get(entity)
      assert(lane)
      assert.equal(+args.at(-1),draws)
      const observation={ordinal:i,tick,entity,lane:lane.lane,draws}
      if(name==='callback')callbacks.push({...observation,method:args[0],other:args[1]})
      if(name==='query'){
        vector(args.slice(2,5))
        queries.push({...observation,type:args[0],selector:args[1],xyz:args.slice(2,5).map(Number)})
      }
      if(name==='effect'){
        const [method,type,selector,target,anchor,...values]=args
        const xyz=values.slice(0,3)
        if(type==='number'&&+selector<0)assert(xyz.length===3&&xyz.every(v=>v==='-'))
        else vector(xyz)
        const slot=type==='number'?+selector:selectors[selector]
        effects.push({...observation,method,type,selector,target,anchor,slot,path:routes[slot],xyz:xyz[0]==='-'?null:xyz.map(Number)})
      }
    }
  }
  function pose(t,entity,slots){
    vector(take(t,'pose',entity))
    for(const slot of slots){
      vector(take(t,'point',entity,slot))
      if(!owners.has(entity))account(members.get(entity).prop)
    }
  }
  function watch(t,lane,gone){
    const {u,v,action}=lane
    pose(t,u,job.lanes[lane.lane-1].slots)
    for(const key of ['open','work','move']){
      const [status,...clock]=take(t,'clock',u,key)
      if(status==='ready')vector(clock)
      else assert(['absent','unavailable'].includes(status)&&clock.every(v=>v==='-'))
    }
    const [endpoint,...xyz]=take(t,'endpoint',u)
    if(+endpoint>=0)vector(xyz)
    else assert(xyz.every(v=>v==='-'))
    if(!gone)pose(t,v,action==='Repair'&&job.cap===320?[0,1,7]:[0])
    while(stage()==='bot'){
      const [entity,owner,index,key,spawnedBy]=take(t,'bot')
      assert.equal(owner,u)
      assert.equal(spawnedBy,u)
      assert(key==='ura0001o'&&+index>0)
      if(members.has(entity))assert.equal(members.get(entity),lane)
      owners.set(entity,key)
      members.set(entity,lane)
      pose(t,entity,[0,1])
    }
  }
  for(let t=5;t<job.cap-1;t++){
    observeCalls()
    for(const lane of lanes){
      const {u,v,lane:n,action}=lane
      const repair=action==='Repair'
      const [focus,target,fixing,clearing,fraction,depth,command]=take(t,'work',u,n)
      account(lane.counts)
      vector([focus,target,fraction,depth,command])
      assert(depth==='0'&&command==='-1'||t>12&&depth==='1'&&command===(repair?'20':'19'))
      assert(['true','false'].includes(fixing)&&['true','false'].includes(clearing))
      const active=depth==='1'&&(repair?fixing==='true'&&focus===v:clearing==='true'&&target===v)
      if(active){
        assert(t>12)
        lane.first??=t
        if(+fraction>0)lane.progress??=t
      }
      const [health,left,army,work]=take(t,'site',v,n)
      account(lane.counts)
      const gone=health==='-'
      if(repair){
        assert(army==='1'&&left==='-')
        vector([health,work])
        const previous=lane.finalHealth??job.lanes[n-1].hp
        if(t<=12)assert.equal(+health,job.lanes[n-1].hp)
        if(lane.first&&+health>+previous)lane.increase??=t
        if(+health===600)lane.completed??=t
      }else if(gone){
        assert.deepEqual([left,army,work],['-','-','-'])
        lane.completed??=t
      }else{
        assert(!lane.completed&&army==='-'&&work==='-')
        vector([health,left])
        if(t<=12)assert.deepEqual([health,left],['150','1'])
      }
      lane.finalHealth=health
      if(probe)watch(t,lane,gone)
    }
    vector(take(t,'bank'))
    if(t===12)for(const lane of lanes){
      if(stage()==='skip'){
        take(t,'skip',lane.u,lane.lane)
        lane.blocked=true
      }else take(t,'order',lane.u,lane.lane,lane.action,lane.v)
      account(lane.counts)
    }
  }
  observeCalls()
  take(job.cap-1,'end')
  assert.equal(i,rows.length)
  for(const l of lanes){
    const worked=l.action==='Repair'?l.increase&&l.finalHealth==='600':l.progress
    l.finished=!!(!l.blocked&&l.first&&worked&&l.completed&&(l.increase??l.progress)<=l.completed)
  }
  return {owners,summary:{lanes,draws,callbacks,queries,effects},describe(index){
    const row=rows[index]
    if(!row)return
    const [key,entity,slot]=row.marker.split('|')
    if(['random','bank','withdraw','end'].includes(key))return {input:{stage:key}}
    const lane=members.get(entity)
    if(!lane)return
    const input={lane:lane.lane,actor:lane.actor,action:lane.action,target:lane.target,other:lane.v}
    if(key==='point')return {entity,slot:+slot,input:{...input,path:routes[slot]}}
    if(key==='effect'){
      const event=effects.find(r=>r.ordinal===index+1)
      return {entity,slot:event?.slot,selector:event?.selector,input:{...input,path:event?.path}}
    }
    return {entity,input}
  }}
}

export function activateYardService(job,events,add){
  for(const lane of events.yardService.lanes){
    const scope=lane.action==='Repair'?'same allied UEB1101 restored to 600 HP':'identified neutral boulder removed'
    add(lane.actor,lane.action.toLowerCase(),'work',scope,lane.finished?lane.counts:null)
  }
  if(job.probe)for(const [key,counts]of Object.entries(events.points)){
    const [id,slot]=key.split('/')
    add(id,'attachment','point','watched slot '+slot,counts)
  }
}
