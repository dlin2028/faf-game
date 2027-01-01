import assert from 'node:assert/strict'
import { strikeFields, strikeReader } from './strike-observations.mjs'
import { switchTick, sniper } from './long-range.mjs'
import { scoutReader } from './scout.mjs'
import { runtimeMounts } from './fire.mjs'

export const fireFields={
  ...strikeFields,
  switch:'entity enabled',stance:'entity bit',ammo:'serial blueprint',
  scout:'entity action',gate:'entity index enabled',sight:'entity bit cloak stealth vision radar moving attacking',
  spawn:'entity id army x y z w qx qy qz fire health',
  health:'entity target health dead gone',
  handoff:'source entity id owner x y z layer health','weapon-layer':'serial entity layer',
  runtime:'entity count',bind:'entity index count bound',unbound:'entity index',
  automatic:'entity target',layer:'entity actual',attack:'entity target','aim-pos':'serial x y z',victim:'serial target count',
  launch:'serial entity index kind selector argc target',
  fund:'entity mass energy',task:'entity order item',upgrade:'entity installed work',
  'return':'target order x y z',cross:'target x y z','air-aim':'serial target layer x y z w qx qy qz',
  muzzle:'serial x y z',unresolved:'serial',
  pose:'entity phase serial x y z w qx qy qz',
  point:'entity phase serial slot x y z forwardX forwardY forwardZ',
  missing:'entity phase serial slot',
  birth:'serial projectile x y z w qx qy qz vx vy vz','no-shot':'serial'
}
export const fireProbes=Object.keys(fireFields).filter(k=>!['spawn','handoff','health','cross','return','fund','task','upgrade','attack','automatic','layer','scout','switch'].includes(k))
const finite=values=>assert(values.every(v=>v.trim() && Number.isFinite(+v)),'nonfinite fire sample')
const integer=v=>assert.match(v,/^\d+$/)
const bool=v=>assert(['true','false'].includes(v))
const counts=probe=>Object.fromEntries(['calls','births','noShots','intended','other','unknown','unresolved']
  .map(k=>[k,probe?0:null]))

function mountsOf(actor,probe) {
  return actor.mounts.map(({index,label,muzzles})=>{
    const selectors=[]
    for(const [selector,entries] of Map.groupBy(muzzles,m=>m.selector)) {
      const aliases=entries.map(({rack,muzzle})=>({rack,muzzle}))
      selectors.push({kind:typeof selector,selector,route:entries[0].route,aliases,...counts(probe),events:{}})
    }
    return {index,label,bound:null,selectors,...counts(probe)}
  })
}

// Validate the reference's event grammar independently of its shot counts.
// A candidate may have different counts or missing rows. Retain those
// discrepancies in the ordered comparison, including the first bad field.
export function inspectFire(job,rows) {
  const {probe,cap,start,actors}=job
  const fire=[],shots=[],owners=new Map(),byEntity=new Map()
  const context=[],groups=[]
  let i=0
  function take(t,stage,...expected) {
    const row=rows[i++]
    assert.equal(row?.tick,String(t),'missing '+stage+' at '+t)
    const [kind,...data]=row.marker.split('|')
    assert.equal(kind,stage)
    assert.equal(data.length,fireFields[stage]?.split(' ').length??0,row.marker)
    assert.deepEqual(data.slice(0,expected.length),expected.map(String))
    return data.slice(expected.length)
  }
  function observe(info,...counters) {
    context[i-1]=info
    groups[i-1]=counters
    for(const group of counters)group.rows++
  }
  function group(obj,key) {
    return obj[key]??={rows:0,different:0,first:null}
  }
  const strike=job.strike&&probe?strikeReader(job,fire,{take,observe,group,integer,finite,bool}):null
  function spawn(t,id,army,x,z,heading,state) {
    const [entity,unit,owner,...values]=take(t,'spawn')
    integer(entity)
    assert(!owners.has(entity),'duplicate entity')
    owners.set(entity,id)
    assert.deepEqual([unit,owner],[id,String(army)])
    finite(values)
    const hp=+values.pop(), angle=heading*Math.PI/360
    const air=(job.air&&army===2)||(job.strike&&id===actors[0].id)
    const afloat=job.coastal ? id!==job.power : job.strike?.water && army===2
    const elevation=air?25:job.submerged&&army===1&&afloat?8:afloat?12:16
    assert.deepEqual(values.map(Number),[x,elevation,z,Math.fround(Math.cos(angle)),0,Math.fround(Math.sin(angle)),0,state])
    assert(hp>0)
    return {entity,hp}
  }
  const setup=job.entry?6:5
  const sea=layer=>{
    assert(['Water','Sub','Seabed'].includes(layer),'invalid deployment layer')
    return layer
  }
  spawn(5,job.power,1,24,124,0,1)
  for (const {id,x,z} of job.support??[])spawn(5,id,1,x,z,0,1)
  for(const [index,actor] of actors.entries()) {
    const {id,x,z,heading}=actor
    let {entity}=spawn(5,job.entry??id,1,x,z,heading,job.ground?1:2)
    if(job.coastal)take(5,'layer',entity,job.submerged?'Sub':'Water')
    let handoff
    if(job.entry){
      const [next,key,owner,px,py,pz,layer,hp]=take(setup,'handoff',entity)
      integer(next)
      finite([px,py,pz,hp])
      assert(!owners.has(next)&&+hp>0,'invalid replacement')
      assert.deepEqual([key,owner,+px,+pz],[id,'1',x,z])
      handoff={source:entity,tick:setup,layer:sea(layer),position:[px,py,pz],hp}
      owners.set(next,id)
      entity=next
    }
    const a={index,id,entity,health:[],damaged:false,samples:probe?0:null,
      mounts:mountsOf(actor,probe),...counts(probe),events:{}}
    if(handoff)a.handoff=handoff
    byEntity.set(entity,a)
    fire.push(a)
    if(probe && runtimeMounts(job.id)) {
      const [count]=take(setup,'runtime',entity)
      integer(count)
      assert(+count<=rows.length-i,'invalid runtime count')
      a.runtime=+count
      a.unbound=[]
      observe({entity,input:{declared:a.mounts.length}},group(a.events,'runtime'))
      for(let j=a.mounts.length+1;j<=a.runtime;j++)
        a.mounts.push({index:j,label:'-',declared:false,selectors:[],...counts(true)})
    }
    if(probe) for(const m of a.mounts) {
      if(a.runtime!==undefined && m.index>a.runtime) {
        take(setup,'unbound',entity,m.index)
        m.bound=false
        a.unbound.push(m.index)
        observe({entity,input:{weapon:m.index}},group(m,'binding'))
        continue
      }
      strike?.rack(a,m)
      const [count,bound]=take(setup,'bind',entity,m.index)
      integer(count)
      bool(bound)
      assert(+count>0 && (a.count===undefined || a.count===+count))
      a.count=+count
      m.bound=bound==='true'
      observe({entity,input:{weapon:m.index}},group(m,'binding'))
    }
  }
  function pose(t,a,phase,shot,route=actors[a.index].route) {
    const {entity}=a
    const serial=shot?.serial??0
    const info={entity,input:{...shot?.input,phase,serial}}
    finite(take(t,'pose',entity,phase,serial))
    if(shot?.poses) observe(info,shot.poses)
    else observe(info)
    if(!shot)a.samples++
    for(const slot of route) {
      // With no runtime weapons there is no bind row carrying bone count.
      const available=a.count===undefined ? !rows[i]?.marker.startsWith('missing|') : slot<a.count
      const data=take(t,available?'point':'missing',entity,phase,serial,slot)
      finite(data)
      if(phase==='target'&&available&&shot.aimPosition&&job.ground.slots.includes(slot)&&
          shot.aimPosition.every((v,k)=>Object.is(+v,+data[k])))shot.aimSlots.push(slot)
      const point={...info,slot,selector:slot===shot?.slot?shot.selector:undefined}
      if(shot?.path?.includes(slot)) {
        if(!available)shot.points.missing++
        observe(point,shot.points)
      } else observe(point)
      if(shot && phase==='before' && slot===shot.slot)
        shot.atSlot=available?data.slice(0,3):null
    }
  }
  function launch(t) {
    assert(probe && t>=start && fire.every(a=>a.target),'premature shot')
    const serial=shots.length+1
    const [entity,index,kind,value,argc,target]=take(t,'launch',serial)
    const a=byEntity.get(entity)
    const m=a?.mounts.find(m=>String(m.index)===index)
    assert(m?.bound,'unbound fire owner or mount')
    assert(['string','number','nil'].includes(kind) && value.length)
    if(kind==='number')finite([value])
    integer(argc)
    if(target!=='-1')integer(target)
    const selector=kind==='number'?+value:value
    let s=m.selectors.find(r=>r.kind===kind && r.selector===selector)
    if(!s) {
      s={kind,selector,route:[],aliases:[],...counts(true),events:{}}
      m.selectors.push(s)
    }
    const input={serial,weapon:m.index,kind,selector,argc:+argc,target,expected:a.target}
    const slot=s.route.at(-1)
    const shot={tick:t,serial,id:a.id,entity,input,selector,slot}
    shots.push(shot)
    const info={entity,input,selector,slot}
    const count=key=>{for(const item of [a,m,s])item[key]++}
    count('calls')
    const aim=target==='-1'?'unknown':target===a.target?'intended':'other'
    count(aim)
    const stage=key=>group(s.events,key)
    const sequence=group(shot,'events')
    observe(info,sequence,stage('launch'),...(aim==='unknown'?[]:[stage('target')]))
    if(job.entry){
      const [layer]=take(t,'weapon-layer',serial,entity)
      shot.sourceLayer=sea(layer)
      observe(info,sequence,stage('weapon-layer'))
    }
    strike?.link(t,shot)
    if(job.ground) {
      assert(t>=job.ground.order,'launch before ground attack')
      const pos=take(t,'aim-pos',serial)
      shot.aimPosition=pos.every(v=>v==='-')?null:pos
      if(shot.aimPosition)finite(pos)
      observe(info,sequence,stage('aim-pos'))
      const [victim,bones]=take(t,'victim',serial)
      integer(bones)
      observe(info,sequence,stage('victim'))
      if(victim==='-1')assert.equal(bones,'0')
      else {
        assert(victim===target&&victim===a.target&&+bones>0)
        const sample={entity:victim,count:+bones}
        shot.aimSlots=[]
        pose(t,sample,'target',{serial,input,poses:group(shot,'targetPose'),
          aimPosition:shot.aimPosition,aimSlots:shot.aimSlots},job.ground.route)
      }
    }
    if(job.air) {
      const [entityId,layer,...frame]=take(t,'air-aim',serial)
      shot.path=[...s.route]
      shot.poses={rows:0,different:0,first:null}
      shot.points={rows:0,different:0,first:null,missing:0}
      shot.targetLayer=layer
      if(layer==='-') {
        assert(entityId==='-1' && frame.every(v=>v==='-'))
        shot.targetFrame=null
      } else {
        assert(entityId===target && target!=='-1')
        finite(frame)
        shot.targetFrame=frame
      }
      observe(info,sequence,stage('air-aim'))
    }
    if(rows[i]?.marker.startsWith('muzzle|')) {
      shot.muzzle=take(t,'muzzle',serial)
      finite(shot.muzzle)
      observe(info,sequence,stage('muzzle'))
    } else {
      take(t,'unresolved',serial)
      count('unresolved')
      observe(info,sequence,stage('unresolved'))
    }
    pose(t,a,'before',shot)
    if(rows[i]?.marker.startsWith('birth|')) {
      const [projectile,...birth]=take(t,'birth',serial)
      integer(projectile)
      assert(!owners.has(projectile))
      finite(birth)
      shot.projectile=projectile
      shot.birth=birth
      count('births')
      observe({...info,projectile},sequence,stage('birth'))
      if(job.precision) {
        const [blueprint]=take(t,'ammo',serial)
        assert.match(blueprint,/^[a-z0-9_./-]+$/i)
        assert.notEqual(blueprint,'-','empty projectile identity')
        shot.blueprint=blueprint
        observe({...info,projectile},sequence,stage('ammo'))
      }
    } else {
      take(t,'no-shot',serial)
      count('noShots')
      observe(info,sequence,stage('no-shot'))
    }
    pose(t,a,'after',shot)
  }
  const scout=job.cloak&&scoutReader(job,fire[0],{take,observe,group,bool,finite})
  function launches(t) {
    while(rows[i]?.tick===String(t)){
      const stage=rows[i].marker.split('|',1)[0]
      if(stage==='launch')launch(t)
      else if(scout&&stage==='gate')scout.gate(t)
      else if(strike&&stage==='release')strike.release(t)
      else if(strike&&stage==='closed')strike.close(t)
      else break
    }
  }
  if(job.nanite) {
    const a=fire[0]
    take(5,'fund',a.entity,2000,50000)
    a.upgrades=[]
  }
  for(let t=setup;t<cap-1;t++) {
    launches(t)
    if(job.precision&&t===switchTick(job.precision))take(t,'switch',fire[0].entity,true)
    scout?.order(t)
    if(scout)launches(t)
    if(job.nanite) {
      const a=fire[0]
      if(t===20) take(t,'task',a.entity,job.nanite,'NaniteMissileSystem')
      if(job.work.includes(t)) {
        const [active,progress]=take(t,'upgrade',a.entity)
        bool(active)
        finite([progress])
        a.upgrades.push({tick:t,installed:active==='true',progress})
        observe({entity:a.entity,input:{order:job.nanite}},group(a.events,'upgrade'))
      }
    }
    if(t===start)for(const a of fire) {
      const {x,z,dx,dz}=actors[a.index]
      const {entity,hp}=spawn(t,job.enemy,2,x+dx,z+dz,0,1)
      a.target=entity
      a.initialHealth=hp
      if(job.coastal||job.strike?.water)take(t,'layer',entity,job.air?'Air':'Water')
      if(job.air) take(t,'cross',entity,x-dx,25,z+dz)
    }
    if(t===job.ground?.order){
      if(job.entry)fire[0].handoff.orderLayer=sea(take(t,'layer',fire[0].entity)[0])
      take(t,job.strike?.auto?'automatic':'attack',fire[0].entity,fire[0].target)
    }
    if(scout) {
      launches(t)
      scout.sample(t)
    }
    if(probe&&sniper(job.precision)){
      const a=fire[0]
      const [value]=take(t,'stance',a.entity)
      bool(value)
      ;(a.stance??=[]).push({tick:t,sniper:value==='true'})
      observe({entity:a.entity,input:{mode:job.precision}},group(a.events,'stance'))
    }
    const check=job.health.includes(t)
    for(const a of fire) {
      if(check) {
        const [value,dead,gone]=take(t,'health',a.entity,a.target)
        bool(dead)
        bool(gone)
        if(gone==='true')assert(value==='-' && dead==='true')
        else {
          finite([value])
          assert(!a.health.at(-1)?.gone,'target reappeared')
        }
        const hp=value==='-'?null:+value
        a.health.push({tick:t,hp,dead:dead==='true',gone:gone==='true'})
        if(hp!==null && hp<a.initialHealth)a.damaged=true
        observe({entity:a.entity,input:{target:a.target,initialHealth:a.initialHealth}},group(a.events,'health'))
      }
      const lost=strike&&rows[i]?.marker.startsWith('lost|')
      strike?.motion(a,t,lost)
      if(probe && !lost && (t===setup || t===start-1 || check || job.revisit && t>=90 && t<=132))pose(t,a,'sample')
      if(job.revisit && t===100) {
        const {x,z,dx,dz}=actors[a.index]
        a.revisit=a.health.at(-1).dead?'lost':job.revisit
        take(t,'return',a.target,a.revisit,x+dx,25,z+dz)
      }
    }
    launches(t)
  }
  take(cap-1,'end')
  assert.equal(i,rows.length)
  return {owners,fire,shots,strike:strike?.finish(shots),describe:i=>context[i],difference(i,delta) {
    for(const g of groups[i]??[]) {
      g.different++
      g.first??=delta
    }
  }}
}

// Keep the measured coordinate and every coincident declared slot. Two
// coincident points do not justify assigning the shot to either selector.
export function groundEvidence(job,fire,rows) {
  const summarize=({shots,strike})=>{
    const launched=shots.filter(s=>s.targetPose)
    const selected=launched.filter(s=>s.aimPosition)
    const matches=selected.map(s=>s.aimSlots)
    return {...(strike?{strike}:{}),requests:shots.length,births:shots.filter(s=>s.projectile).length,
      onTarget:launched.length,position:selected.length,
      distinct:matches.filter(v=>v.length===1).length,
      ambiguous:matches.filter(v=>v.length>1).length,
      offSlots:matches.filter(v=>!v.length).length,
      slots:Object.fromEntries(job.ground.slots.map(n=>[n,matches.filter(v=>v.length===1&&v[0]===n).length]))}
  }
  const reference=summarize(fire)
  let candidate
  try {
    candidate=summarize(inspectFire(job,rows))
  } catch(error) {
    // The raw ordered comparison below still reports the first bad row.
    if(!(error instanceof assert.AssertionError))throw error
    candidate=null
  }
  return {reference,candidate}
}
