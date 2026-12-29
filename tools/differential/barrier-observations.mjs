import assert from 'node:assert/strict'

const pose='entity x y z qw qx qy qz'
const placement='entity id army x y z'
export const barrierFields={
  spawn:placement,blocked:placement,grant:'energy',move:'entity x y z',
  toggle:'entity enabled',hold:'entity',bank:'energy income demand usage',
  status:'entity hull charge active enabled consumed',gone:'entity',
  slots:'entity count',pose,point:'entity slot x y z i j k',dome:pose,
  unavailable:'entity reason',hook:'entity side bound',impact:'entity side source amount',
  weapons:'entity count',mount:'entity index bound',launch:'entity serial weapon selector target',
  birth:'entity serial projectile x y z qw qx qy qz vx vy vz','no-shot':'entity serial',
}
export const barrierProbes=['slots','pose','point','dome','unavailable','hook','impact','weapons','mount','launch','birth','no-shot']
const numeric=v=>assert(v.every(x=>x.trim() && Number.isFinite(+x)),'invalid barrier measurement')
const flag=v=>v==='true'||v==='false'
const integer=v=>/^\d+$/.test(v)
const sampled=(s,p)=>[5,30,59,60,179,180,181,398].includes(s.t) ||
  s.hull!==p?.hull || s.charge!==p?.charge || s.on!==p?.on
const active=s=>!!(s?.on && s.charge>0)

function reader(rows) {
  let i=0
  const peek=()=>rows[i]
  function take(t,stage,...prefix){
    const r=rows[i++]
    assert(r && r.t===t && r.stage===stage,'expected '+stage+' at '+t)
    assert.deepEqual(r.v.slice(0,prefix.length),prefix.map(String),stage+' at '+t)
    return r.v.slice(prefix.length)
  }
  return {take,peek}
}

function inspectProbes(job,rows,lanes){
  const {peek,take}=reader(rows)
  let serial=0
  const laneByEntity=new Map()
  for(const l of lanes) {
    if(l.actor)laneByEntity.set(l.actor,l)
    if(l.entity)laneByEntity.set(l.entity,l)
    l.expected=l.samples.filter((s,i)=>sampled(s,l.samples[i-1]))
  }
  function route(t,entity,slots){
    numeric(take(t,'pose',entity))
    for(const slot of slots)numeric(take(t,'point',entity,slot))
  }
  while(peek()){
    const {t,stage,v:[id]}=peek()
    const l=laneByEntity.get(id)
    assert(l,'unknown probe actor '+id)
    if(id===l.actor){
      if(stage==='weapons'){
        const [count]=take(60,'weapons',id)
        assert(integer(count) && l.mounts===undefined)
        l.mounts=[]
        for(let i=1;i<=+count;i++){
          const [bound]=take(60,'mount',id,i)
          assert(flag(bound))
          if(bound==='true')l.mounts.push(i)
        }
        continue
      }
      const [index,selector,target]=take(t,'launch',id,++serial)
      assert(l.mounts?.includes(+index) && selector && (integer(target)||target==='-1'))
      const shot={t,index:+index,selector,target,entity:null}
      route(t,id,job.weapon.route)
      if(peek()?.stage==='birth'){
        const [p,...state]=take(t,'birth',id,serial)
        assert(integer(p))
        numeric(state)
        shot.entity=p
      }else take(t,'no-shot',id,serial)
      l.shots.push(shot)
    }else if(stage==='slots'){
      const [n]=take(5,'slots',id)
      assert(!l.slots && integer(n) && +n<=65536)
      l.slots=Array.from({length:+n},(_,i)=>i)
    }else if(stage==='hook'||stage==='impact'){
      const [side,value,amount]=take(t,stage,id)
      assert(['hull','shield'].includes(side))
      if(stage==='hook'){
        assert(flag(value))
        l.hooks.push({t,side,bound:value==='true'})
      }else{
        numeric([value,amount])
        assert(l.hooks.some(h=>h.side===side && h.bound))
        l.impacts.push({t,side,source:value,amount:+amount})
      }
    }else{
      assert(l.slots && l.expected[l.poses]?.t===t,'unexpected barrier pose at '+t)
      route(t,id,l.slots)
      if(peek()?.stage==='unavailable'){
        const [reason]=take(t,'unavailable',id)
        assert(['absent','unreadable'].includes(reason))
        l.unavailable[reason]++
      }else numeric(take(t,'dome',id))
      l.poses++
    }
  }
  for(const l of lanes){
    if(l.entity)assert(l.slots && l.poses===l.expected.length,'missing defender samples')
    if(l.actor)assert(l.mounts,'missing runtime weapons')
  }
}

function facts(l,job){
  const {samples:s,shots,entity,actor,gone}=l
  const first=pred=>s.find(pred)?.t??null
  const charged=first(v=>v.t<30 && active(v))
  const powered=first(v=>v.t>=30 && v.t<60 && v.bit && active(v))
  const disabled=first(v=>v.t>=30 && v.t<60 && !v.bit && !v.on)
  const delivered=shots.filter(q=>q.entity && q.target===entity)
  const lost=s.find((v,i)=>v.t>=60 && v.hull<s[i-1].hull)
  const drop=(v,i)=>v.t>=60 && active(s[i-1]) && v.charge>=0 && v.charge<s[i-1].charge
  const chargeLoss=first(drop)
  const hit=side=>first((v,i)=>drop(v,i) && v.hull===s[i-1].hull &&
    l.impacts.some(h=>h.side===side && h.source===actor && h.amount>0 && v.t>=h.t && v.t<=h.t+1 &&
      (side==='shield' || s[i-1].charge-v.charge===h.amount) && delivered.some(q=>q.t<=h.t)))
  const intercepted=hit('shield'),absorbed=hit('hull')
  const depleted=first((v,i)=>drop(v,i) && v.charge===0)
  const rising=first((v,i)=>chargeLoss!==null && v.t>chargeLoss && active(v) && v.charge>s[i-1].charge)
  const stable=(v,i)=>active(v) && active(s[i+1]) && active(s[i+2])
  const restored=first((v,i)=>disabled!==null && v.t>=180 && v.bit && stable(v,i))
  const reactivated=first((v,i)=>depleted!==null && v.t>depleted && stable(v,i))
  const transition=job.enabled?powered!==null:charged!==null&&disabled!==null
  const result=!entity?'blocked':s.every(v=>v.charge===-1)?'absent':!transition?'inactive':
    !actor?'no-attacker':gone?'lost':!job.enabled && restored===null?'incomplete-return':'observed'
  return {entity,actor,result,transition,charged,powered,disabled,restored,gone,
    chargeLoss,hullLoss:lost?.t??null,hullActive:lost?.on??null,hullBit:lost?.bit??null,
    intercepted,absorbed,depleted,rising,reactivated,
    final:s.at(-1)??null,...(job.probe?{count:l.slots?.length??null,poses:l.poses,unavailable:l.unavailable,
      hooks:l.hooks,impacts:l.impacts,shots,targetedBirths:delivered.length}: {})}
}

function observed(job,rows){
  const probes=[],common=[],owners=new Map()
  for(const {tick,marker} of rows){
    const [stage,...v]=marker.split('|')
    if(stage!=='end')assert(Object.hasOwn(barrierFields,stage),stage)
    assert.equal(v.length,stage==='end'?0:barrierFields[stage].split(' ').length,stage)
    const probe=barrierProbes.includes(stage)
    assert(!probe || job.probe,'unexpected probe')
    const sink=probe?probes:common
    sink.push({t:+tick,stage,v})
  }
  const {take,peek}=reader(common)
  function place(t,id,army,x,y,z){
    const absent=peek()?.stage==='blocked'
    const [entity,...tail]=take(t,absent?'blocked':'spawn')
    assert.deepEqual(tail,[id,army,x,y,z].map(String))
    if(absent){
      assert.equal(entity,'-1')
      return null
    }
    assert(integer(entity)&&!owners.has(entity))
    owners.set(entity,id)
    return entity
  }
  take(5,'grant',1000000)
  const lanes=job.lanes.map(({id,x,from})=>({id,x,from,entity:place(5,id,2,x,job.y,job.z),
    actor:null,gone:null,samples:[],poses:0,unavailable:{absent:0,unreadable:0},hooks:[],impacts:[],shots:[]}))
  for(let t=5;t<=job.cap-2;t++){
    if(t===60)place(t,'urb3101',1,128,16,112)
    for(const l of lanes){
      const {entity}=l
      const alive=entity && l.gone===null
      if(alive && peek()?.stage!=='gone'){
        if(t===30||t===180)take(t,'toggle',entity,t===180 || job.enabled)
        if(t===58 && job.layer==='Air')take(t,'move',entity,l.x,25,116)
      }
      if(t===60)l.actor=place(t,job.actor,1,l.from,job.layer==='Water'?12:16,job.z)
      if(t===job.hold && l.actor)take(t,'hold',l.actor)
      if(!alive)continue
      if(peek()?.stage==='gone'){
        take(t,'gone',entity)
        l.gone=t
        continue
      }
      const [hp,shield,on,bit,fraction]=take(t,'status',entity)
      numeric([hp,shield,fraction])
      assert(flag(on)&&flag(bit))
      l.samples.push({t,hull:+hp,charge:+shield,on:on==='true',bit:bit==='true',fraction:+fraction})
    }
    numeric(take(t,'bank'))
  }
  take(job.cap-1,'end')
  assert(!peek(),'unexpected final marker')
  if(job.probe)inspectProbes(job,probes,lanes)
  return {owners,lanes:lanes.map(l=>facts(l,job))}
}

function histories(rows,result){
  const entities=new Map()
  for(const [i,l] of result.lanes.entries()){
    if(l.entity)entities.set(l.entity,i)
    if(l.actor)entities.set(l.actor,i)
  }
  const groups=result.lanes.map(()=>({common:[],evidence:[]}))
  for(const row of rows){
    const [stage,id]=row.marker.split('|')
    if(['bank','grant','end','blocked'].includes(stage))continue
    const group=groups[entities.get(id)]
    if(!group)continue
    if(!barrierProbes.includes(stage))group.common.push(row)
    if(!barrierProbes.includes(stage)||['impact','launch','birth','no-shot'].includes(stage))group.evidence.push(row)
  }
  return groups
}

export function inspectBarrier(job,left,right,difference){
  const reference=observed(job,left)
  let candidate,invalid=null
  try { candidate=observed(job,right) }
  catch(e) {
    if(e.code!=='ERR_ASSERTION')throw e
    invalid=e.message.slice(0,160)
  }
  const a=histories(left,reference),b=histories(right,candidate??reference)
  const lanes=job.lanes.map(({id},i)=>{
    function compare(group){
      const x=a[i][group],y=b[i][group]
      const result={rows:Math.max(x.length,y.length),different:0,first:null}
      for(let j=0;j<result.rows;j++){
        if(x[j]&&y[j]&&x[j].tick===y[j].tick&&x[j].marker===y[j].marker)continue
        result.different++
        result.first??=difference(job,(x[j]??y[j]).marker.split('|',1)[0],j,x[j],y[j])
      }
      return result
    }
    return {id,reference:reference.lanes[i],candidate:candidate?.lanes[i]??null,
      common:compare('common'),evidence:compare('evidence')}
  })
  return {owners:reference.owners,summary:{lanes,invalid},input(entity,tick){
    const i=lanes.findIndex(l=>entity && [l.reference.entity,l.reference.actor].includes(entity))
    const lane=job.lanes[i]
    return {batch:job.batch,receiver:lane?.id,x:lane?.x,actor:job.actor,
      bit:tick<30?null:tick>=180||job.enabled,hold:job.hold}
  }}
}

export function activateBarrier(job,events,add){
  for(const {id,reference:r,common,evidence} of events.barrier.lanes){
    add(id,'shields','status',job.enabled?'charged before fire':'active then disabled',r.transition?common:null)
    if(!job.enabled)add(id,'shields','status','sustained return after restore',r.restored?common:null)
    if(r.depleted)add(id,'shields','status','return after depletion',r.reactivated?common:null)
    add(id,'damage','status','received hull or shield damage',r.chargeLoss||r.hullLoss?common:null)
    if(job.probe){
      if(job.enabled)add(id,'shields','impact',r.absorbed?'charge loss at unit damage callback':
        'selected shot and intercepted damage',r.intercepted||r.absorbed?evidence:null)
      add(job.actor,'weapons','birth','targeted projectile at '+id,r.targetedBirths?evidence:null)
    }
  }
  for(const [key,counts] of Object.entries(events.points)){
    const [id,slot]=key.split('/')
    add(id,'attachment','point','sampled slot '+slot,counts)
  }
}
