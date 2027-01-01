import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { patrol } from './patrol.mjs'

const hooks={
  callback:'entity method target draws',motion:'entity next previous',
  query:'entity type selector x y z draws',random:'serial low high result'
}
const probe={
  ...hooks,cost:'entity target rate time energy mass factor',
  state:'entity focus guard vx vy vz',clock:'entity channel status seconds duration fraction rate',
  pose:'entity x y z qw qx qy qz',point:'entity slot x y z fx fy fz',endpoint:'entity endpoint x y z'
}
export const patrolFields={
  ...probe,spawn:'entity unit army layer x y z qw qx qy qz',withdraw:'entity amount before after',
  selection:'entity count',rock:'entity path x y z health mass energy left',
  travel:'entity x y z moving count command',work:'entity reclaiming target progress',
  stone:'entity health left',gone:'entity',
  supply:'entity mass ratio income usage energy energyRatio energyIncome energyUsage',
  queue:'entity index command x y z',order:'entity operation target x y z',end:''
}
export const patrolProbes=Object.keys(probe)
const flag=v=>{
  assert(v==='true'||v==='false')
  return v==='true'
}
const vector=values=>values.map(v=>{
  assert(v.trim()!==''&&Number.isFinite(+v))
  return +v
})

function queueEvidence(job,frames,actor,commands){
  const {order,start,goal}=job
  const crossings=[],turns=[],transitions=[]
  const closest={out:null,home:null}
  const open=job.probe?{declaredPrecedence:1,absent:0,unavailable:0,ready:0,held:0,zeroRate:0}:null
  let last,extreme
  const snapshot=(tick,frame)=>({tick,xyz:frame.xyz,queue:frame.queue,body:frame[actor]??null})
  for(let t=5;t<=job.cap-2;t++){
    const f=frames[t]
    if(open){
      open[f.openStatus]++
      if(f.openClock){
        const [time,duration,fraction,rate]=f.openClock
        if(rate===0){
          open.zeroRate++
          const prev=frames[t-1]?.openClock
          if(prev&&prev[3]===0&&prev[0]===time&&prev[1]===duration&&prev[2]===fraction)open.held++
        }
      }
    }
    if(t<=12)continue
    const state=f.queue.map(item=>item.leg).join(',')
    if(state!==last){
      const rotation=last==='out,home'&&state==='home,out'||last==='home,out'&&state==='out,home'
      const removal=last==='out,home'&&state==='home'||last==='home'&&state===''
      transitions.push({tick:t,queue:f.queue,change:last===undefined?'initial':rotation?'rotation':removal?'removal':'other'})
      last=state
    }
    const [x,,z]=f.xyz
    const west=crossings.length%2===0
    const leg=west?'out':'home'
    for(const key of crossings.length?['out','home']:['out']){
      const destination=key==='out'?goal:start
      const distance=Math.hypot(x-destination[0],z-destination[2])
      if(!closest[key]||distance<closest[key].distance)closest[key]={tick:t,distance,xyz:f.xyz}
    }
    if(!extreme||(west?x>extreme.xyz[0]:x<extreme.xyz[0]))extreme=snapshot(t,f)
    if(west?x<73.5:x>79.5){
      if(crossings.length)turns.push(extreme)
      crossings.push({leg,...snapshot(t,f)})
      extreme=snapshot(t,f)
    }
  }
  const initial=transitions[0].queue.map(item=>item.leg).join(',')
  const accepted=commands.length>0&&initial==='out,home'
  const changes=transitions.slice(1)
  const rotations=changes.filter(x=>x.change==='rotation').length
  const removals=changes.filter(x=>x.change==='removal').length
  const advanced=accepted&&(order==='patrol'?rotations>=2&&rotations===changes.length:removals===2&&changes.length===2)
  return {accepted,transitions,rotations,removals,advanced,closest,crossings,turns,open,
    crossed:crossings[0]?.tick,turn:turns[0]?.tick,returned:crossings[1]?.tick,
    roundTrip:accepted&&crossings.length>=2,renewed:accepted&&crossings.length>=3}
}

function validate(job,rows){
  let i=0,draws=0
  const stage=()=>rows[i]?.marker.split('|',1)[0]
  function take(t,name,...expected){
    const row=rows[i++]
    assert(row&&+row.tick===t,name+' at '+t)
    const [key,...args]=row.marker.split('|')
    assert.equal(key,name)
    assert.equal(args.length,patrolFields[name].split(' ').filter(Boolean).length,name)
    for(const [n,v]of expected.entries())assert.equal(args[n],String(v),name+' at '+t)
    return args.slice(expected.length)
  }
  const [actor,unit,army,layer,...body]=take(5,'spawn')
  assert(/^\d+$/.test(actor))
  assert.deepEqual([unit,army,layer,...vector(body)],[job.actor,'1','Land',...job.start,1,0,0,0])
  const [before,after]=vector(take(5,'withdraw',actor,185))
  assert.equal(before-after,185)
  take(5,'selection',actor,1)
  const [prop,path,...values]=take(5,'rock')
  assert(/^\d+$/.test(prop)&&prop!==actor)
  assert.deepEqual([path,...vector(values)],[job.path,...job.target,150,75,0,1])
  const owners=new Map([[actor,unit],[prop,path]])
  const callbacks=[],queries=[],frames=[],motions=[]
  let costs,endpoint
  if(job.probe)costs=take(5,'cost',actor,prop)
  function calls(){
    while(Object.hasOwn(hooks,stage())){
      assert(job.probe)
      const key=stage(),tick=+rows[i].tick
      const [entity,...args]=take(tick,key)
      if(key==='random'){
        assert.equal(+entity,++draws)
        vector(args.filter(v=>v!=='-'))
        continue
      }
      assert(owners.has(entity))
      if(key==='motion'){
        motions.push({tick,next:args[0],previous:args[1]})
        continue
      }
      assert.equal(+args.at(-1),draws)
      if(key==='callback')callbacks.push({tick,entity,method:args[0],target:args[1],draws})
      else queries.push({tick,entity,type:args[0],selector:args[1],xyz:vector(args.slice(2,-1)),draws})
    }
  }
  function watch(t,frame){
    const [focus,guard,...velocity]=take(t,'state',actor)
    frame.focus=focus
    frame.guard=guard
    frame.velocity=vector(velocity)
    for(const channel of job.queued?['move','work','open']:['move','work']){
      const [status,...clock]=take(t,'clock',actor,channel)
      if(channel==='open')frame.openStatus=status
      if(status==='ready')frame[channel+'Clock']=vector(clock)
      else assert(['absent','unavailable'].includes(status)&&clock.every(v=>v==='-'))
    }
    for(const entity of frame.gone?[actor]:[actor,prop]){
      frame[entity]=vector(take(t,'pose',entity))
      vector(take(t,'point',entity,0))
    }
    const [id,...xyz]=take(t,'endpoint',actor)
    if(+id>=0){
      const position=vector(xyz)
      endpoint??={tick:t,id,xyz:position}
    }else assert(xyz.every(v=>v==='-'))
  }

  const commands=[],targets=[]
  let lastProgress,propAtCap
  let firstMotion,movingFlag,lastMotion,crossed,turn,returned,work,progress,endWork,removed,change
  let orderMass,finalMass,previous,east=0,minimumX=job.start[0],reverse=0
  const commandType={move:'2',patrol:'16',reclaim:'19'}[job.order]
  const requested=job.order==='reclaim'?prop:'-1'
  for(let t=5;t<=job.cap-2;t++){
    calls()
    const [x,y,z,moving,count,command]=take(t,'travel',actor)
    const xyz=vector([x,y,z])
    const queue=[]
    if(job.queued){
      assert(+count<=2&&(t>12||count==='0'))
      for(let n=1;n<=+count;n++){
        const position=vector(take(t,'queue',actor,n,commandType))
        const leg=position[0]===job.goal[0]?'out':'home'
        assert.deepEqual(position,leg==='out'?job.goal:job.start)
        assert(!queue.some(q=>q.leg===leg))
        queue.push({command:commandType,leg,position})
      }
      if(queue.length)assert.equal(command,commandType)
    }
    const [working,target,fraction]=take(t,'work',actor)
    const reclaiming=flag(working),gone=stage()==='gone'
    assert(/^\d+$/.test(count)&&(+count>0?command!=='-1':command==='-1'))
    assert(/^-?\d+$/.test(target)&&Number.isFinite(+fraction))
    if(gone){
      take(t,'gone',prop)
      removed??=t
      propAtCap={gone}
    }else{
      assert(!removed)
      const [hp,left]=vector(take(t,'stone',prop))
      propAtCap={gone,hp,left}
      if(hp<150||left<1)change??=t
    }
    const [mass,ratio,income,usage,energy]=vector(take(t,'supply',actor))
    const frame=frames[t]={xyz,moving:flag(moving),reclaiming,target,gone,command}
    if(job.queued)frame.queue=queue
    if(job.probe)watch(t,frame)
    if(t===12){
      const position=take(t,'order',actor,job.order,requested)
      assert.deepEqual(vector(position),job.order==='reclaim'?job.target:job.goal)
      if(job.queued)assert.deepEqual(vector(take(t,'order',actor,job.order,-1)),job.start)
      assert(ratio>0&&ratio<=0.75&&mass/ratio-mass>=75)
      orderMass={mass,ratio,income,usage,energy}
    }
    if(t>12){
      if(command!==previous?.command)commands.push({tick:t,count:+count,command})
      if(commands.length===1&&+count>0)assert.equal(command,commandType)
      if(frame.moving)movingFlag??=t
      if(xyz[0]!==previous.xyz[0]||xyz[2]!==previous.xyz[2]){
        firstMotion??=t
        lastMotion=t
      }
      if(reclaiming&&+target>=0){
        if(target!==targets.at(-1)?.entity)targets.push({tick:t,entity:target})
        if(target===prop){
          work??=t
          if(+fraction>0)progress??=t
        }
      }
      if(work&&(!reclaiming||+target>=0&&target!==prop))endWork??=t
      if(work&&!endWork&&+fraction>0)lastProgress={tick:t,fraction:+fraction}
      // A patrol may move without the Moving flag. A return must cross back
      // over the rock and sustain eastward travel under the same order.
      minimumX=Math.min(minimumX,xyz[0])
      if(xyz[0]<job.target[0])crossed??=t
      if(!job.queued&&crossed){
        reverse=Math.max(reverse,xyz[0]-minimumX)
        if(xyz[0]>previous.xyz[0]&&command===commandType)east++
        else east=0
        if(east>=2&&xyz[0]>job.target[0]){
          turn??=t
          if(xyz[0]>=(job.start[0]+job.target[0])/2)returned??=t
        }
      }
    }
    previous=frame
    finalMass=mass
  }
  calls()
  take(job.cap-1,'end')
  assert.equal(i,rows.length)
  const gained=finalMass-orderMass.mass
  const stop=lastMotion&&lastMotion<job.cap-2?lastMotion+1:null
  const queued=job.queued?queueEvidence(job,frames,actor,commands):null
  const accepted=queued?queued.accepted:commands[0]?.command===commandType
  const reclaimed=!!(accepted&&job.order!=='move'&&work&&endWork&&removed&&work<=removed&&(progress||change)&&gained>=75)
  const auto=job.order==='patrol'&&reclaimed
  const roundTrip=!!(accepted&&job.order==='patrol'&&turn&&returned)
  const result={order:job.order,actor,prop,orderMass,finalMass,gained,commands,accepted,firstMotion,movingFlag,stop,crossed,turn,returned,minimumX,reverse,
    roundTrip,work,progress,endWork,targets,change,removed,reclaimed,auto,final:previous.xyz}
  if(job.probe)Object.assign(result,{costs,queries,callbacks,motions,draws,endpoint})
  if(queued)Object.assign(result,queued,{lastProgress,propAtCap})
  return {result,owners,frames}
}

export function inspectPatrol(job,left,right){
  const {id,kind,field,order,probe}=job
  const {plan,script}=patrol({id,kind,field,order,probe})
  assert.deepEqual(job,{...plan,digest:sha256(script)})
  const {result:reference,owners,frames}=validate(job,left)
  let candidate=null,invalid=null
  try{candidate=left===right?reference:validate(job,right).result}
  catch(e){
    if(e.code!=='ERR_ASSERTION')throw e
    invalid=e.message.slice(0,160)
  }
  return {owners,summary:{reference,candidate,invalid},describe(index){
    const row=left[index]
    if(!row)return
    const [stage,entity]=row.marker.split('|')
    const frame=frames[+row.tick]
    const input={order,actor:reference.actor,prop:reference.prop,start:job.start,
      goal:order==='reclaim'?job.target:job.goal,position:frame?.xyz,target:frame?.target}
    if(job.queued)Object.assign(input,{queue:frame?.queue,openClock:frame?.openClock})
    if(stage==='point'){
      Object.assign(input,{path:[0],body:frame[entity],moveClock:frame.moveClock,workClock:frame.workClock})
      return {entity,slot:0,input}
    }
    return {entity:stage==='random'?undefined:entity,input}
  }}
}

export function activatePatrol(job,events,add){
  const {reference:r}=events.patrol
  const counts=(...stages)=>{
    const entries=stages.map(s=>events.byStage[s]).filter(Boolean)
    return {rows:entries.reduce((n,x)=>n+x.rows,0),different:entries.reduce((n,x)=>n+x.different,0),
      first:entries.map(x=>x.first).filter(Boolean).sort((a,b)=>a.row-b.row)[0]??null}
  }
  const travel=counts('order','travel','queue')
  if(r.firstMotion)add(job.actor,'movement','travel',job.order+' path around boulder',travel)
  if(job.queued){
    const category=job.order==='patrol'?'patrol':'movement'
    const operation=job.order==='patrol'?'rotate both patrol waypoints':'remove both move waypoints'
    add(job.actor,category,'queue',operation,r.advanced?travel:null)
    add(job.actor,'movement','travel',job.order+' return leg',r.roundTrip?travel:null)
    if(job.order==='patrol')add(job.actor,'patrol','travel','renewed outward leg',r.renewed?travel:null)
  }else if(job.order==='patrol'){
    add(job.actor,'patrol','order','single patrol command',r.accepted?travel:null)
    add(job.actor,'movement','travel','patrol return leg',r.roundTrip?travel:null)
  }
  if(job.order!=='move')add(job.actor,'reclaim','work',job.order+' on identified boulder',
    r.reclaimed?counts('order','selection','rock','work','stone','gone','supply'):null)
  if(job.probe)add(job.actor,'attachment','point','engineer root',events.points[job.actor+'/0'])
}
