import assert from 'node:assert/strict'

const calls={
  random:'serial first second value',query:'entity type selector x y z',callback:'entity method other draws',
  finish:'entity fraction x y z',birth:'entity child unit army x y z qw qx qy qz',
  beam:'entity slot endpoint anchor army x y z draws'
}
const watches={
  slider:'entity status',bot:'entity index unit army owner guard focus parent',
  helper:'entity count active returning endpoint x y z'
}
export const eggFields={
  discarded:'entity',
  subject:'entity unit army fraction building working focus parent spawned dead x y z',
  request:'entity target product allowed valid x y z',cancel:'entity focus',...calls,...watches
}
export const eggProbes=[...Object.keys(calls),...Object.keys(watches)]

const flag=v=>{
  assert(v==='true'||v==='false')
  return v==='true'
}
const vector=values=>values.map(v=>{
  assert(v.trim()!==''&&Number.isFinite(+v))
  return +v
})
const site=[708.5,36.9609375,500.5]

function validate(job,rows,fields){
  const [{source,target,product,role}]=job.sites
  const retry=role==='retry'
  const owners=new Map(),subjects=[],requests=[],callbacks=[],births=[],finishes=[]
  let i=0,draws=0,beams=0,queries=0,maxBots=0,cancel,retained,stopped
  const stage=()=>rows[i]?.marker.split('|',1)[0]
  function take(t,key,...prefix){
    const row=rows[i++]
    assert(row&&+row.tick===t,key+' at '+t)
    const [kind,...v]=row.marker.split('|')
    assert.equal(kind,key)
    assert.equal(v.length,key==='end'?0:fields[key].split(' ').length,key)
    for(const [n,value]of prefix.entries())assert.equal(v[n],String(value),key+' at '+t)
    return v.slice(prefix.length)
  }
  const [actor,...spawn]=take(5,'spawn')
  assert(/^\d+$/.test(actor))
  assert.deepEqual(spawn,[source,'1','701','36.9609375','500'])
  function observeCalls(){
    while(Object.hasOwn(calls,stage())){
      assert(job.probe)
      const key=stage(),tick=+rows[i].tick
      const [id,...args]=take(tick,key)
      if(key==='random'){
        assert.equal(+id,++draws)
        vector(args.filter(x=>x!=='-'))
      }else if(key==='callback'){
        const [method,other,serial]=args
        assert.equal(+serial,draws)
        callbacks.push({tick,entity:id,method,other,draws})
      }else if(key==='finish'){
        finishes.push({tick,entity:id,fraction:+args[0],xyz:vector(args.slice(1))})
      }else if(key==='birth'){
        assert.deepEqual(args.slice(1,3),[product,'1'])
        births.push({tick,entity:id,child:args[0],pose:vector(args.slice(3))})
      }else if(key==='beam'){
        assert.equal(+args.at(-1),draws)
        vector(args.slice(4,-1))
        beams++
      }else{
        assert(['string','number'].includes(args[0]))
        vector(args.slice(2))
        queries++
      }
    }
  }
  function pose(t,id,slots){
    vector(take(t,'pose',id))
    for(const s of slots)vector(take(t,'point',id,s))
  }
  function helpers(t){
    let n=0
    while(stage()==='bot'){
      const [id,index,key,army,owner]=take(t,'bot')
      assert(+index>0&&key==='ura0001o'&&army==='1'&&owner===actor)
      if(owners.has(id))assert.equal(owners.get(id),key)
      owners.set(id,key)
      pose(t,id,[0,1])
      n++
    }
    const [active,returning,endpoint,...xyz]=take(t,'helper',actor,n)
    flag(returning)
    vector([active,endpoint])
    if(+endpoint>=0)vector(xyz)
    else assert(xyz.every(v=>v==='-'))
    maxBots=Math.max(maxBots,n)
  }
  function watch(t,s){
    const {entity,key}=s
    pose(t,entity,key===source?[0,42]:key===target?[0,1,2,3]:[0])
    const [status,...clock]=take(t,'clock',entity)
    if(status==='ready'){
      const [time,duration]=vector(clock)
      if(time===s.time&&duration===s.duration)s.held++
      s.time=time
      s.duration=duration
      s.animated??=t
    }else{
      assert(['absent','unavailable'].includes(status)&&clock.every(v=>v==='-'))
      s.time=null
    }
    if(key===target){
      const [slider]=take(t,'slider',entity)
      assert(['present','absent','gone'].includes(slider))
      if(slider==='present')s.slider??=t
    }
  }
  for(let t=5;t<=job.cap-2;t++){
    observeCalls()
    if(t===5||t%20===0)take(t,'grant',1000,t===5?1000000:0)
    const [count]=take(t,'frame')
    assert(/^\d+$/.test(count)&&+count>=Math.max(1,subjects.length))
    for(let n=0;n<+count;n++){
      let s=subjects[n]
      if(stage()==='discarded'){
        assert(n>0&&s)
        take(t,'discarded',s.entity)
        s.removed??=t
        continue
      }
      const [entity,key,army,f,building,working,focus,parent,spawned,dead,...coords]=take(t,'subject')
      const xyz=vector(coords),fraction=+f
      assert(army==='1'&&f!==''&&fraction>=0&&fraction<=1)
      if(!s){
        assert(/^\d+$/.test(entity)&&!owners.has(entity))
        assert(n===0?key===source&&entity===actor:t>80&&(key===target||key===product))
        owners.set(entity,key)
        s={entity,key,army,first:t,start:xyz,held:0}
        subjects.push(s)
      }
      assert(s.entity===entity&&s.key===key&&!s.removed)
      const active=flag(building),live=!flag(dead)
      s.working=flag(working)
      if(n===0)assert(live&&fraction===1&&!active)
      if(key===product&&t===s.first)assert(live&&fraction===1&&!active)
      if(key===target){
        if(s.first===t)assert.deepEqual(xyz,site)
        const owner=subjects[0]
        const focused=owner.focus===entity&&owner.working
        if(focused&&active&&fraction>0&&fraction<1){
          s.partial??=t
          if(t>s.partial&&fraction>s.fraction){
            s.growth??=t
            if(retry&&t>140)s.resumed??=t
          }
        }
        if(live&&fraction===1&&!active){
          s.complete??=t
          s.completedAt??=xyz
        }
        if(+spawned>=0){
          assert(!s.child||s.child===spawned)
          s.child=spawned
        }
      }
      Object.assign(s,{last:t,xyz,fraction,focus,parent,live,active})
      if(job.probe)watch(t,s)
    }
    if(job.probe)helpers(t)
    const builder=subjects[0]
    if(t===80||retry&&t===140){
      const [allowed,valid,...coords]=take(t,'request',actor,target,product)
      assert.deepEqual(vector(coords),site)
      requests.push({tick:t,allowed:flag(allowed),valid:flag(valid)})
    }
    if(retry&&t===120){
      take(t,'cancel',actor,builder.focus)
      const seed=subjects.find(s=>s.entity===builder.focus&&s.key===target&&s.partial&&!s.complete)
      if(seed)cancel={entity:seed.entity,fraction:seed.fraction}
    }
    if(cancel&&t>120&&t<=140){
      const prior=subjects.find(s=>s.entity===cancel.entity)
      if(prior.removed||!builder.working||builder.focus!==cancel.entity)stopped??=t
      if(t===140&&!prior.removed)retained={entity:prior.entity,fraction:prior.fraction}
    }
  }
  observeCalls()
  take(job.cap-1,'end')
  assert.equal(i,rows.length)

  const eggs=subjects.filter(s=>s.key===target)
  const outputs=subjects.filter(s=>s.key===product)
  const completed=eggs.filter(s=>s.complete)
  const [seed]=completed,[output]=outputs
  const interrupted=!!(cancel&&stopped)
  const rejoined=!!(interrupted&&seed?.resumed&&seed.entity===retained?.entity&&retained.fraction>0)
  const restarted=!!(interrupted&&seed?.resumed&&seed.first>140&&seed.entity!==cancel.entity)
  const accepted=requests[0].allowed&&requests[0].valid&&(!retry||
    requests[1].allowed&&(rejoined||requests[1].valid&&restarted))
  const produced=!!(seed?.growth&&output&&seed.child===output.entity&&output.first===seed.complete&&
    output.live&&!output.active&&output.fraction===1&&!output.removed&&output.last===job.cap-2)
  if(produced){
    assert.deepEqual(seed.completedAt,site)
    assert.deepEqual(output.start,seed.completedAt)
    if(job.probe){
      const finish=finishes.find(v=>v.entity===seed.entity)
      const birth=births.find(v=>v.entity===seed.entity)
      assert(finish&&birth&&finish.fraction===1&&birth.child===output.entity)
      assert.equal(finish.tick,birth.tick)
      assert.deepEqual(finish.xyz,seed.completedAt)
      assert.deepEqual(birth.pose.slice(0,3),finish.xyz)
    }
  }
  const duplicate=completed.length>1||outputs.length>1||births.length>1
  const finished=accepted&&produced&&!duplicate
  const outcome=duplicate?'duplicate':finished?(rejoined?'rejoined':restarted?'restarted':'produced'):
    retry&&!seed?.resumed&&retained?'retained':!accepted?'blocked':'incomplete'
  const detail={subjects,requests,accepted,finished,outcome,interrupted,cancel,stopped,retained}
  if(job.probe)Object.assign(detail,{callbacks,finishes,births,draws,beams,queries,maxBots})
  return {owners,detail}
}

export function inspectEgg(job,left,right,fields){
  const {owners,detail:reference}=validate(job,left,fields)
  let candidate=null,invalid=null
  try{candidate=left===right?reference:validate(job,right,fields).detail}
  catch(e){
    if(e.code!=='ERR_ASSERTION')throw e
    invalid=e.message.slice(0,160)
  }
  return {owners,summary:{reference,candidate,invalid},input(entity,tick,stage,slot){
    const input={field:job.field,...job.sites[0],site,order:job.orders.findLast(([t])=>t<tick)??null}
    if(stage==='point')input.path=+slot===0?[0]:[0,+slot]
    return input
  }}
}

export function activateEgg(job,events,add,counts){
  const [{source,target,product,role}]=job.sites
  const {reference:r}=events.industry
  const work=counts(events,['spawn','frame','subject','discarded','request','cancel','finish','birth'])
  const scope=target+' to '+product+' ('+r.outcome+')'
  add(target,'factory','subject','one-shot production '+scope,r.finished?work:null)
  add(source,'construction','subject','mobile build '+scope,r.finished?work:null)
  if(role==='retry')add(source,'interruption','cancel','partial work on '+target,r.interrupted?work:null)
  if(!job.probe)return
  for(const [key,observations]of Object.entries(events.points)){
    const [id,slot]=key.split('/')
    add(id,'attachment','point','watched slot '+slot,observations)
  }
}
