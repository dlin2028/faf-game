import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { yardHelpers } from './yard-helpers.mjs'
import { yardFields } from './yard-service-observations.mjs'

const calls=['query','callback','effect','random']
export const helperProbes=[...calls,'pose','clock','move','point']
export const helperFields={
  ...Object.fromEntries([...calls,'pose','point'].map(k=>[k,yardFields[k]])),
  clock:'entity paused heading pitch heading2 pitch2 time duration fraction rate',
  move:'entity time duration fraction rate',
  spawn:'entity index unit army layer x y z rate',
  order:'index request subject target before after status',
  work:'entity focus reclaim repairing reclaiming progress depth command',
  site:'entity health army progress',gone:'entity',
  helpers:'pods total next bone returning',
  vacant:'owner role index status',
  link:'owner role index entity lifetime unit army layer parent attached creator spawner guard paused rate',
  bank:'mass massRatio massIncome massUse energy energyRatio energyIncome energyUse',end:''
}
const bots=['ura0001o','ura0002o','ura0003o']
const childIds=['uea0003',...bots]
const named={Arm_Right_Build:23,Build:40,Muzzle_01:1,Exhaust01:7,Left_Arm_Muzzle:25}
const routes={
  uel0301_engineer:[[0,3,7,14,16,23],[0,3,19]],url0301_combat:[[0,3,12,18,26,28,40]],
  uel0001:[[0,1,5,20],[0,1,5,10,15,25],[0,1,6,21]],
  ueb1201:[[0]],ueb1101:[[0,1,7],[0,2,3],[0,2,4],[0,2,5],[0,2,6]]
}
export function path(unit,slot){
  const route=(routes[unit]??[[0,1]]).find(a=>a.includes(slot))
  return route?.slice(0,route.indexOf(slot)+1)
}
const number=v=>assert(v?.trim()!==''&&Number.isFinite(+v),'required number')
const flags=(...args)=>args.forEach(x=>assert(x==='true'||x==='false'))
const counts=()=>({rows:0,different:0,first:null})
const sample=(a,t)=>{a.first??=t;a.last=t;a.ticks++}

export function helperReader(job,rows,right,difference,fields){
  const {probe}=job
  const owners=new Map(),callbacks=[],effects=[],queries=[]
  let i=0,draws=0
  const stage=()=>rows[i]?.marker.split('|',1)[0]
  function read(t,name,...values){
    const row=rows[i++]
    assert(row&&+row.tick===t,name+' at '+t)
    const [key,...args]=row.marker.split('|')
    assert.equal(key,name)
    assert.equal(args.length,fields[name].split(' ').filter(Boolean).length,name)
    for(const [j,value] of values.entries())assert.equal(args[j],String(value),name+' at '+t)
    return args.slice(values.length)
  }
  const assess=(ctr,index=i-1)=>{
    const a=rows[index],b=right[index]
    ctr.rows++
    if(a.tick!==b?.tick||a.marker!==b?.marker){
      ctr.different++
      ctr.first??=difference(job,a.marker.split('|',1)[0],index,a,b)
    }
  }
  function take(t,name,...values){
    while(calls.includes(stage())){
      assert(probe)
      const {tick}=rows[i],method=stage()
      const [entity,...parts]=read(+tick,method)
      if(method==='random'){
        assert.equal(+entity,++draws)
        parts.filter(p=>p!=='-').forEach(number)
        continue
      }
      assert(owners.has(entity))
      assert.equal(+parts.pop(),draws)
      const call={row:i,tick:+tick,entity,unit:owners.get(entity),draws}
      if(method==='callback')callbacks.push({...call,method:parts[0],other:parts[1]})
      else if(method==='query'){
        parts.slice(2).forEach(number)
        queries.push({...call,type:parts[0],selector:parts[1],xyz:parts.slice(2).map(Number)})
      }else{
        const [method,type,selector,target,anchor,...xyz]=parts
        const slot=type==='number'?+selector:call.unit==='uel0001'&&selector==='AttachSpecial01'?21:
          call.unit==='uel0001'&&selector==='UEL0001'?0:named[selector]
        const unknown=xyz.every(v=>v==='-')
        if(slot<0)assert(unknown)
        if(!unknown)xyz.forEach(number)
        effects.push({...call,method,type,selector,target,anchor,slot,path:path(call.unit,slot),xyz:unknown?null:xyz.map(Number)})
      }
    }
    return read(t,name,...values)
  }
  function pose(t,e,slots){
    if(!probe)return
    take(t,'pose',e).forEach(number)
    const [paused,...clock]=take(t,'clock',e)
    flags(paused)
    for(const v of [...clock,...take(t,'move',e)])if(v!=='-'&&v!=='error')number(v)
    for(const n of slots)take(t,'point',e,n).forEach(number)
  }
  return {owners,take,pose,stage,assess,cursor:()=>i,summary:()=>({draws,effects,queries,callbacks}),end:()=>{
    take(job.cap-1,'end')
    assert.equal(i,rows.length)
  }}
}

export function inspectYardHelpers(job,rows,right,difference){
  const {id,kind,field,probe}=job
  const expected=yardHelpers({id,kind,field,probe})
  assert.deepEqual(job,{...expected.plan,digest:sha256(expected.script)})
  const lives=new Map(),orders=[],sites=[],actors=[]
  const {owners,take,pose,stage,assess,end,summary}=helperReader(job,rows,right,difference,helperFields)
  function work(t,e){
    const [focus,reclaim,fix,clear,value,depth,head]=take(t,'work',e)
    for(const v of [focus,reclaim,value,depth,head])number(v)
    flags(fix,clear)
    assert(+depth>=0&&(+depth===0)===(head==='-1'))
    return {focus,reclaim,repair:fix==='true',reclaiming:clear==='true',value:+value,head:+head}
  }
  for(const [idx,[unit,x,z,slots]]of job.spawns.entries()){
    const [entity,n,key,army,layer,a,y,c,rate]=take(5,'spawn')
    assert.deepEqual([+n,key,army,layer,+a,+c],[idx+1,unit,'1','Land',x,z])
    number(y)
    assert(/^\d+$/.test(entity)&&!owners.has(entity))
    owners.set(entity,key)
    const item={entity,unit,slots,counts:counts()}
    if(idx===0||idx===2){
      assert.equal(+rate,56)
      actors.push(item)
    }else sites.push(item)
  }
  function order(t,lane,op){
    const actor=actors[lane%2],site=sites[lane]
    const [before,after,status]=take(t,'order',lane+1,op,actor.entity,site.entity)
    assert(['issue','absent','army','unexpected','complete','changed','busy','incomplete'].includes(status))
    if(status==='issue'){
      number(before);number(after)
      if(t===80)assert.deepEqual([+before,+after],[2500,2150])
      else assert.equal(before,after)
      if(t===104)assert(+before<2500)
      if(t===180)assert(+before===600&&sites[0].full)
    }
    orders.push({t,lane:lane+1,op,before,after,status})
    assess(site.counts)
  }
  function target(t,site){
    const {entity}=site
    if(stage()==='gone'){
      take(t,'gone',entity)
      site.gone??=t
      site.hp=null
    }else{
      assert(!site.gone)
      const [hp,army,progress]=take(t,'site',entity)
      number(hp);number(progress)
      assert.equal(army,'1')
      const reclaim=site===sites[2]
      if(t<(reclaim?180:80))assert.equal(+hp,reclaim?600:2500)
      if(!reclaim&&t>=80&&+hp===2500)site.full??=t
      site.hp=+hp
    }
    assess(site.counts)
    if(!site.gone)pose(t,entity,site.slots)
  }
  function link(t,owner,role,index){
    if(stage()==='vacant'){
      const [status]=take(t,'vacant',owner,role,index)
      assert(['disposed','absent'].includes(status))
      return
    }
    const [e,serial,key,army,layer,parent,attached,creator,spawner,guard,paused,rate]=take(t,'link',owner,role,index)
    flags(attached,paused)
    assert.equal(army,'1')
    assert(/^\d+$/.test(e))
    if(role==='pod')assert(key==='uea0003'&&creator===owner)
    if(role==='anchor')assert(key==='zxa0003'&&parent===owner)
    if(role==='bot')assert(bots.includes(key)&&spawner===owner)
    if(!lives.has(serial)){
      assert.equal(+serial,lives.size+1)
      assert(!owners.has(e)||owners.get(e)===key)
      owners.set(e,key)
      lives.set(serial,{serial,entity:e,unit:key,owner,role,first:t,last:t-1,
        repair:{ticks:0},reclaim:{ticks:0,zero:0},counts:counts()})
    }
    const life=lives.get(serial)
    assert(life.entity===e&&life.owner===owner&&life.unit===key&&life.last<t)
    if(t!==life.last+1)life.gap=true
    life.last=t
    assess(life.counts)
    const w=work(t,e)
    assess(life.counts)
    pose(t,e,[0,1])
    if(role==='anchor')return e
    const site=sites[role==='bot'?1:0]
    const r=life.repair
    if(t>=80&&w.repair&&w.focus===site.entity&&(!site.gone)){
      sample(r,t)
      if(site.hp>site.previous){
        r.gain??=t
        if(t<100)r.before=true
        if(t>=104&&r.stop)r.resume??=t
      }
    }
    if(t>=100&&t<104&&r.before&&!w.repair&&w.focus!==site.entity)r.stop??=t
    const site3=sites[2]
    if(role==='pod'&&t>=180&&w.reclaiming&&w.reclaim===site3.entity&&w.focus===site3.entity&&!site3.gone){
      const c=life.reclaim
      sample(c,t)
      if(w.value===0)c.zero++
      if(site3.hp<site3.previous)c.decrease??=t
    }
    return e
  }
  for(let t=5;t<job.cap-1;t++){
    if([80,100,104].includes(t))for(const lane of [0,1])order(t,lane,t===100?'Clear':'Repair')
    if(t===180)order(t,2,'Reclaim')
    for(const site of sites)site.previous=site.hp
    for(const [idx,a]of actors.entries()){
      const w=work(t,a.entity)
      assess(a.counts)
      pose(t,a.entity,a.slots)
      target(t,sites[idx])
      if(t>=180&&idx===0&&w.reclaiming&&w.reclaim===sites[2].entity){
        a.reclaimTicks=(a.reclaimTicks??0)+1
        if(w.value===0)a.reclaimZeros=(a.reclaimZeros??0)+1
      }
    }
    target(t,sites[2])
    const [pods,total,next,bone,returning]=take(t,'helpers')
    flags(returning)
    assert((pods==='0'||pods==='1')&&total==='3')
    const pod=link(t,actors[0].entity,'pod',1)
    assert.equal(+pods,Number(!!pod))
    if(pod)link(t,pod,'anchor',1)
    for(let n=1;n<=+total;n++)link(t,actors[1].entity,'bot',n)
    take(t,'bank').forEach(number)
  }
  end()
  const {draws,effects,queries,callbacks}=summary()
  const issued=(t,n)=>orders.some(o=>o.t===t&&o.lane===n&&o.status==='issue')
  const reclaim=sites[2]
  const callback=callbacks.find(c=>c.entity===reclaim.entity&&c.method==='OnReclaimed')
  if(callback)assess(reclaim.counts,callback.row-1)
  const children=[...lives.values()].filter(l=>l.role!=='anchor')
  for(const child of children){
    const n=child.role==='pod'?1:2,r=child.repair,c=child.reclaim
    r.finished=!!(issued(80,n)&&r.gain&&sites[n-1].full>=r.gain&&sites[n-1].hp===2500)
    r.interrupted=!!(r.finished&&r.before&&r.stop&&r.resume&&!child.gap&&issued(100,n)&&issued(104,n))
    c.finished=!!(issued(180,3)&&c.decrease&&callback&&c.decrease<=callback.tick&&callback.tick<=reclaim.gone)
  }
  function describe(index){
    const parts=rows[index]?.marker.split('|')
    if(!parts)return
    const [stage,id,key]=parts
    if(['bank','random','end','helpers'].includes(stage))return {input:{stage}}
    const entity=stage==='link'?parts[4]:stage==='order'?parts[3]:id
    const unit=owners.get(entity)
    const input={unit,lifetime:stage==='link'?parts[5]:undefined}
    if(stage==='point')return {entity,slot:+key,input:{unit,path:path(unit,+key)}}
    if(stage==='effect'){
      const e=effects.find(r=>r.row===index+1)
      return {entity,slot:e?.slot,selector:e?.selector,input:{unit,path:e?.path}}
    }
    return {entity,input}
  }
  return {owners,describe,summary:{actors,sites,children,orders,draws,effects,queries,callbacks}}
}

export function activateYardHelpers(events,add){
  const {actors,sites,children}=events.yardHelpers
  for(const unit of childIds){
    const matches=children.filter(l=>l.unit===unit)
    const lane=unit==='uea0003'?0:1
    const submit=(action,scope,n,passed)=>{
      const life=matches.find(passed)
      const counts=life?[life.counts,actors[lane].counts,sites[n].counts]:[]
      const result=counts.reduce((a,c)=>({
        rows:a.rows+c.rows,different:a.different+c.different,
        first:[a.first,c.first].filter(Boolean).sort((x,y)=>x.row-y.row)[0]??null
      }),{rows:0,different:0,first:null})
      add(unit,action,'work',scope,life?result:null)
    }
    submit('repair','focused helper during allied UEB1201 restoration',lane,l=>l.repair.finished)
    submit('interruption','same helper stopped and resumed repair',lane,l=>l.repair.interrupted)
    if(!lane)submit('reclaim','joint UEB1101 reclaim with falling HP and removal',2,l=>l.reclaim.finished)
  }
  for(const [key,counts]of Object.entries(events.points)){
    const [unit,slot]=key.split('/')
    add(unit,'attachment','point','watched slot '+slot,counts)
  }
}
