import assert from 'node:assert/strict'
import { incomingCase, incomingFields, incomingPaths } from './incoming.mjs'

const sizes=Object.fromEntries(Object.entries(incomingFields).map(([k,v])=>[k,v?v.split(' ').length:0]))
const counter=()=>({rows:0,different:0,first:null})
const strings=v=>v.map(String)
const same=(a,b)=>a?.length===3&&a.every((v,i)=>Number.isFinite(+v)&&v===b[i])

export function matchesIncoming(paths,points,absent,goal){
  return paths.ordinals.filter(slot=>same(slot<0?absent:points.get(slot),goal))
}

export function inspectIncoming(job,rows){
  const {rider,release,probe,funded,sustained}=job
  const options=incomingCase(job.id)
  assert.equal(job.cap,380)
  for(const [k,v]of Object.entries(options))assert.equal(job[k],v)
  const paths=incomingPaths(rider,job.support)
  const owners=new Map(),context=[],frames=new Map()
  const groups=Object.fromEntries(['cargo','victim','aim','projectile','laser','damage','upgrade'].map(k=>[k,counter()]))
  const summary={rider,release,groups,attached:null,seat:null,detached:null,available:null,stock:[],supply:[],
    frames:0,points:0,targets:0,unique:0,ambiguous:0,unresolved:0,other:0,first:[],launches:[],births:0,
    requests:[],hits:[],damage:[],health:[],firstChange:{},byStage:{},poseFieldsOnly:true}
  const loadTick=job.pickup?25:10
  const commands=[['load',loadTick],['upgrade',12],['unload',200],['release',release]]
    .sort((a,b)=>a[1]-b[1])
  let tick=0,at=0,frame,planes=0,riders=0
  function take(stage,group){
    const r=rows[at]
    assert(r&&+r.tick>=tick&&+r.tick<=379,'event '+at+' '+stage+' on '+job.id)
    const [tag,...p]=r.marker.split('|')
    assert.equal(tag,stage,job.id+' '+at)
    assert.equal(p.length,sizes[stage],r.marker)
    tick=+r.tick
    groups[group].rows++
    context[at++]={stage,group,tick,entity:p[0],frame,slot:stage==='point'?+p[2]:undefined}
    return p
  }
  function exact(when,stage,group,p){
    assert.deepEqual(take(stage,group),strings(p),stage+' on '+job.id)
    assert.equal(tick,when)
  }
  exact(5,'bank','upgrade',[2,30000,3000000])
  const create=(key,army,x,y,z,layer)=>{
    const [id,...p]=take('spawn','cargo')
    assert(tick===5&&/^\d+$/.test(id)&&!owners.has(id)&&+p.at(-1)>0)
    assert.deepEqual(p.slice(0,-1),strings([key,army,x,y,z,layer]))
    owners.set(id,key)
    return id
  }
  const plane=create('ura0104',1,274,45.890625,170,'Air')
  const carried=create(rider,1,274,36.90625,174,'Land')
  const enemy=create('url0001',2,...(job.pickup?[290,36.9375,174]:[322,36.9765625,170]),'Land')
  if(probe)for(const m of paths.mounts){
    const [id,index,label,n]=take('bind','aim')
    assert.deepEqual([id,index,label],[enemy,String(m.index),m.label])
    assert(m.route.every(slot=>slot<+n))
  }
  function snapshot(){
    const [id,n,phase,...clock]=take('frame','victim')
    assert.equal(id,carried)
    assert.equal(+n,++summary.frames)
    frame={tick,n,phase,clock,points:new Map(),gun:new Map(),targets:[]}
    context.at(-1).frame=frame
    frames.set(n,frame)
    function pose(actor,route,group,points){
      const [who,serial,...body]=take('body',group)
      assert.deepEqual([tick,who,serial],[frame.tick,actor,n])
      for(const slot of route){
        const [owner,index,key,...v]=take('point',group)
        assert.deepEqual([tick,owner,index,+key],[frame.tick,actor,n,slot])
        points.set(slot,v.slice(0,3))
        summary.points++
      }
      return body
    }
    if(rows[at]?.marker.startsWith('body|'+carried+'|')){
      frame.body=pose(carried,paths.route,'victim',frame.points)
      const [who,serial,...p]=take('absent','victim')
      assert.deepEqual([tick,who,serial],[frame.tick,carried,n])
      frame.absent=p
    }else assert(summary.health.some(r=>r.id===carried&&r.alive==='false'))
    frame.source=pose(enemy,paths.shooter,'aim',frame.gun)
    for(const {index}of paths.mounts){
      const [owner,seq,mount,recipient,x,y,z,h,v]=take('target',index===6?'laser':'aim')
      assert.deepEqual([tick,owner,seq,+mount],[frame.tick,enemy,n,index])
      const goal=[x,y,z]
      const slots=recipient===carried?matchesIncoming(paths,frame.points,frame.absent,goal):[]
      const reading={index,recipient,goal,slots,aim:[h,v]}
      frame.targets.push(reading)
      if(recipient===carried){
        summary.targets++
        if(!slots.length)summary.unresolved++
        else if(slots.length>1)summary.ambiguous++
        else summary.unique++
        if(!summary.first.some(t=>t.index===index))summary.first.push({tick,n,phase,clock,...reading})
      }else if(recipient!=='-1')summary.other++
    }
    if(rows[at]?.marker.startsWith('beam|')){
      const [actor,seq,...data]=take('beam','laser')
      assert.deepEqual([actor,seq,tick],[enemy,n,frame.tick])
      frame.beam=data
    }
  }
  while(at<rows.length){
    const [stage,id]=rows[at].marker.split('|')
    if(stage==='frame'){
      assert(probe)
      snapshot()
      if(frame.phase.startsWith('assigned-')){
        assert(job.assign&&['assigned-2','assigned-6'].includes(frame.phase))
        const index=+frame.phase.slice(-1)
        const current=frame.targets.find(t=>t.index===index)
        assert(current)
        ;(summary.assignments??=[]).push({tick,n:frame.n,clock:frame.clock,...current})
      }
      continue
    }
    if(stage==='balance'){
      assert(funded)
      const [army,key,mass,energy]=take(stage,'upgrade')
      assert.equal(army,'2')
      summary.stock.push({tick,key,mass,energy})
    }else if(stage==='supply'){
      assert(sustained)
      const [army,before,after,progress,active]=take(stage,'upgrade')
      assert.equal(army,'2')
      assert.equal(tick,13+summary.supply.length)
      summary.supply.push({tick,before,after,progress,active})
    }else if(stage==='health'){
      const [,alive,hp]=take(stage,'damage')
      assert(owners.has(id)&&+hp>=0)
      summary.health.push({id,tick,alive,hp})
      if(id===plane)planes++
      if(id===carried)riders++
    }else if(stage==='load'){
      exact(loadTick,stage,'cargo',[carried,plane])
      assert.deepEqual(commands.shift(),[stage,tick])
    }else if(stage==='upgrade'){
      exact(12,stage,'upgrade',[enemy,10000,'MicrowaveLaserGenerator'])
      assert.deepEqual(commands.shift(),[stage,tick])
    }else if(stage==='active'){
      const [,has,progress]=take(stage,'upgrade')
      assert(id===enemy&&['true','false'].includes(has)&&Number.isFinite(+progress))
      if(has==='true')summary.available??=tick
    }else if(stage==='attach'||stage==='detach'){
      const [receiver,seat]=take(stage,'cargo')
      assert.equal(receiver,carried)
      if(stage==='attach'){
        assert(tick>=loadTick&&tick<200&&summary.attached===null)
        summary.attached=tick
        summary.seat=seat
      }else{
        assert(summary.detached===null&&summary.attached!==null)
        assert(tick>=(job.pickup?summary.attached:200))
        assert.equal(seat,summary.seat)
        summary.detached=tick
      }
    }else if(stage==='unload'){
      const lost=job.pickup&&summary.health.some(t=>t.id===plane&&t.alive==='false')
      if(job.pickup&&summary.detached!==null)assert(lost)
      exact(200,stage,'cargo',[plane,lost?-1:1,322,36.9140625,186])
      assert.deepEqual(commands.shift(),[stage,tick])
    }else if(stage==='release'){
      exact(release,stage,'aim',[enemy,2])
      assert.deepEqual(commands.shift(),[stage,tick])
    }else if(stage==='command'){
      assert(job.attack&&!summary.direct)
      exact(job.attack,stage,'aim',[enemy,carried])
      summary.direct=tick
    }else if(stage==='final'){
      exact(379,stage,'cargo',[carried,plane,summary.health.some(t=>t.id===plane&&t.alive==='false')?-1:0,summary.available!==null])
    }else if(stage==='end'){
      exact(379,stage,'cargo',[])
      assert.equal(at,rows.length)
    }else{
      assert(probe)
      const group=stage==='create'?'projectile':stage==='damage'?'damage':'laser'
      const [,n,...p]=take(stage,group)
      assert.deepEqual([tick,n,id],[frame.tick,frame.n,stage==='damage'?carried:enemy])
      const [gun,beam]=frame.targets
      if(stage==='create'){
        const [mount,seq,kind,selector,...xyz]=p
        const def=paths.mounts[0]
        assert.deepEqual([+mount,+seq,kind,selector,xyz],[2,summary.launches.length+1,'string',def.selector,frame.gun.get(def.route.at(-1))])
        const launched={tick,n,clock:frame.clock,...gun,xyz}
        summary.launches.push(launched)
        if(rows[at].marker.startsWith('birth|')){
          const [own,object,...v]=take('birth',group)
          assert.equal(own,enemy)
          launched.birth={object,xyz:v.slice(0,3),rotation:v.slice(3,7),velocity:v.slice(7,10),goal:v.slice(10)}
          summary.births++
        }else exact(tick,'empty',group,[enemy,seq])
      }else if(stage==='request'){
        summary.requests.push({tick,n,phase:p[0],count:p[1],selector:p[3],clock:frame.clock,...beam})
      }else if(stage==='hit'){
        summary.hits.push({tick,n,kind:p[1],victim:p[2],...beam})
      }else if(stage==='damage'){
        summary.damage.push({tick,n,instigator:p[0],amount:p[1],type:p[2],hp:p[3]})
      }else assert.fail(stage)
    }
  }
  assert(!commands.length&&planes&&riders&&summary.attached!==null&&summary.detached!==null)
  assert.equal(rows.at(-2).marker.split('|')[0],'final')
  assert.equal(rows.at(-1).marker,'end')
  assert.equal(summary.direct,job.attack)
  assert.equal(summary.supply.length,sustained?28:0)
  assert.deepEqual(summary.stock.map(t=>[t.tick,t.key]),funded?[[10,'before'],[10,'after'],[12,'task'],[200,'drop']]:[])
  if(probe){
    const ticks=[...frames.values()].filter(t=>t.phase==='tick').map(t=>t.tick)
    const start=job.pickup?6:40
    const boarding=job.support?Array.from({length:116-start},(_,i)=>i+start):[]
    assert.deepEqual(ticks,[...boarding,200,...Array.from({length:159},(_,i)=>i+220)])
  }
  return {owners,summary,describe(i){
    const info=context[i]
    if(!info)return
    const {entity,slot,frame:f}=info
    return {entity,id:owners.get(entity),slot,input:{field:job.field,rider,release,
      phase:f?.phase,clock:f?.clock,frame:f?.n,targets:f?.targets,body:f?.body,source:f?.source}}
  },difference(i,delta){
    const c=context[i]
    const group=groups[c?.group??'cargo']
    group.different++
    group.first??=delta
    summary.firstChange[delta.stage]??=delta
    summary.byStage[delta.stage]=(summary.byStage[delta.stage]??0)+1
    if(delta.stage!=='point'||!['x','y','z','fx','fy','fz'].includes(delta.field))summary.poseFieldsOnly=false
  }}
}

export function activateIncoming(job,events,add){
  const {groups:g,launches,hits,damage,available,first}=events.incoming
  add('ura0104','transport','attach','observed seating',g.cargo)
  add('ura0104','release','detach','unload location, seat and cargo transition',g.cargo)
  add(job.rider,'rider','point','carried and released target path',g.victim)
  if(first.some(t=>t.index===2))add('url0001','targeting','target','main gun acquisition during landing test',g.aim)
  if(launches.some(t=>t.birth))add('url0001','weapons','birth','RightRipper launch and birth',g.projectile)
  if(available!==null)add('url0001','enhancement','active','installed microwave generator',g.upgrade)
  if(hits.length)add('url0001','weapons','hit','microwave activation and impact',g.laser)
  if(damage.length)add(job.rider,'damage','damage','incoming damage during release exercise',g.damage)
}
