import assert from 'node:assert/strict'
import { isLift } from './lift.mjs'

export const cargoFields={
  carrierbody:'serial x y z w qx qy qz',
  carrierpoint:'serial slot x y z forwardX forwardY forwardZ',
  effect:'serial name slot scale',
  effectbody:'serial x y z w qx qy qz firstTime firstRate firstDuration secondTime secondRate secondDuration',
  effectpoint:'serial slot x y z forwardX forwardY forwardZ',
  flight:'entity serial firstTime firstRate firstDuration secondTime secondRate secondDuration',
  carry:'entity parent attached layer member health complete',
  rider:'entity parent attached layer x y z w qx qy qz seconds rate duration foldTime foldRate foldDuration',
  control:'entity slot x y z forwardX forwardY forwardZ'
}
const liftStages = ['carrierbody','carrierpoint','effect','effectbody','effectpoint']

// The numeric sink selectors pass through the same damage helper as names.
// Only the separate sink probe resolves their chain. A failed name lookup
// here is never a root observation.
function checkLift(job, rows) {
  let next=100, previous=-1
  for(let i=0;i<rows.length;i++){
    const {tick,marker}=rows[i]
    const [stage,serial,...values]=marker.split('|')
    if(!liftStages.includes(stage))continue
    assert(isLift(job.seed) && job.probe && job.carrierParents)
    const take=(key,...args)=>{
      const r=rows[++i]
      assert.equal(r?.tick,tick)
      const cells=r.marker.split('|')
      assert.deepEqual(cells.slice(0,args.length+2),[key,serial,...args.map(String)])
      assert.equal(cells.length,1+cargoFields[key].split(' ').length)
      return cells.slice(2+args.length)
    }
    if(stage==='carrierbody'){
      assert.equal(+tick,next++)
      assert.equal(serial,'0')
      assert.equal(values.length,7)
      numeric(values)
      for(const slot of [0,6,42,1,39])numeric(take('carrierpoint',slot))
    }else{
      assert.equal(stage,'effect')
      assert.equal(values.length,3)
      const [name,slot,scale]=values
      assert(+tick>=job.at && Number.isSafeInteger(+serial) && +serial>previous)
      previous=+serial
      assert(name && +scale>0 && Number.isFinite(+scale))
      const named=!/^\d+$/.test(name)
      assert(named ? Number.isInteger(+slot) && +slot>=0 && +slot<job.carrierParents.length : slot==='-1')
      const body=take('effectbody')
      numeric(body.slice(0,7))
      for(const t of [body.slice(7,10),body.slice(10)])if(!t.every(v=>v==='-'))numeric(t)
      const route=[]
      for(let n=+slot;n>=0;n=job.carrierParents[n])route.unshift(n)
      for(const n of route)numeric(take('effectpoint',n))
    }
  }
  if(isLift(job.seed) && job.probe)assert.equal(next,job.at+1)
}

export const cargoProbes=['rider','control','flight',...liftStages]
const extras=new Set(['carry','prelude',...cargoProbes])
export const ordinaryDropRows=rows=>rows.filter(r=>!extras.has(r.marker.split('|',1)[0]))

const numeric=values=>assert(values.every(x=>x!==''&&Number.isFinite(+x)))
function bool(value){
  assert(value==='false'||value==='true')
  return value==='true'
}
function bits(x){
  const b=Buffer.alloc(4)
  b.writeFloatBE(+x)
  return b.toString('hex')
}

function observeClock(clocks,t,values){
  if(values.every(x=>x==='-'))return
  numeric(values)
  const [seconds,rate,duration]=values
  const key=bits(duration)
  const sample=clocks[key]??={first:t,last:t,ticks:0,rates:[],held:0,firstTime:seconds}
  sample.last=t
  sample.ticks++
  sample.lastTime=seconds
  if(!sample.rates.includes(rate))sample.rates.push(rate)
  if(+seconds===0&&+rate===-1)sample.held++
}

function inspect(job,rows){
  checkLift(job,rows)
  const carry=[],death={},fold={},scouts=new Set()
  let next=5,controls=0,deathReads=0,overlap=0,flightTick=5,flightReads=0
  for(let i=0;i<rows.length;i++){
    const {tick,marker}=rows[i],t=+tick
    const [stage,entity,...v]=marker.split('|')
    if(stage==='prelude'){
      assert.equal(t,6)
      assert(+entity>2&&!scouts.has(entity))
      scouts.add(entity)
      assert.deepEqual(v,['uel0101','Land',String(96+16*((scouts.size-1)%8)),'16',scouts.size>8?'80':'64'])
    }else if(stage==='carry'){
      const [parent,attached,layer,member,health,complete]=v
      assert.equal(v.length,6)
      assert.equal(entity,'2')
      assert.equal(t,[100,job.at][carry.length])
      assert(rows[i+1]?.marker.startsWith(carry.length?'kill|1|':'move|1|'))
      numeric([parent,health,complete])
      carry.push({tick:t,parent,attached:bool(attached),layer,member:bool(member),health,complete})
    }else if(stage==='flight'){
      assert(job.probe&&job.carrierParents)
      assert.equal(entity,'1')
      assert.equal(v.length,7)
      if(v[0]==='0')assert.equal(t,flightTick++)
      else{
        assert.equal(+v[0],++flightReads)
        const pose=rows[i-1]
        assert.equal(pose.tick,tick)
        assert(pose.marker.startsWith('pose|'+v[0]+'|'))
      }
      for(const clock of [v.slice(1,4),v.slice(4)])if(clock.some(x=>x!=='-')){
        numeric(clock)
        assert(+clock[2]>0)
      }
      if(job.carrier==='uea0104')assert.deepEqual(v.slice(4),['-','-','-'])
    }else if(stage==='rider'){
      assert(job.probe)
      assert.equal(entity,'2')
      assert.equal(t,next++)
      assert.equal(v.length,16)
      numeric([v[0],...v.slice(3,10)])
      bool(v[1])
      observeClock(death,t,v.slice(10,13))
      observeClock(fold,t,v.slice(13,16))
      if(v[10]!=='-'&&+v[13]===0&&+v[14]===-1)overlap++
      for(const slot of job.route){
        const point=rows[++i]
        assert.equal(point?.tick,tick,'missing rider control at '+tick)
        const [kind,id,n,...values]=point.marker.split('|')
        assert.deepEqual([kind,id,n],['control','2',String(slot)])
        assert.equal(values.length,6)
        numeric(values)
        controls++
      }
    }else if(stage==='control')assert.fail('orphan rider control')
    else if(stage==='pose'){
      if(job.carrierParents)assert(rows[i+1]?.marker.startsWith('flight|1|'+entity+'|'))
      else if(v.at(-1)!=='-')deathReads++
    }
  }
  if(job.carrierParents&&job.probe)assert(flightTick>job.at)
  assert.equal(scouts.size,job.prelude)
  assert.equal(carry.length,2)
  const event=name=>rows.find(r=>r.marker.startsWith(name+'|'))
  const seat=event('attach')?.marker.split('|')[2]??null
  const kill=event('kill').marker.split('|')
  const detached=event('detach'),gone=event('gone')
  if(job.probe)assert(next===+(gone?.tick??job.cap-1)||next===job.at+1&&+gone?.tick===job.at)
  const loaded=!!seat&&carry.every(c=>c.parent==='1'&&c.attached&&c.member&&+c.complete===1&&+c.health>0)
    &&event('move').marker.split('|')[2]==='1'&&kill[6]==='1'
  const released=loaded&&!!detached&&+detached.tick>=job.at&&detached.marker==='detach|2|'+seat
  const sink=!job.carrierParents&&rows.some(r=>r.marker.startsWith('stage|StartSinking|'))
  return {carry,seat,loaded,released,lost:released&&+kill[7]>+kill[8]&&(!!gone||sink),
    ...(job.carrierParents?{flightReads,flightTicks:flightTick-5}:{}),
    sink,removed:!!gone,death,fold,frames:next-5,controls,deathReads,overlap}
}

export function inspectCargo(job,left,right){
  return {reference:inspect(job,left),candidate:inspect(job,right)}
}

// Read scope is this rider only. Scout and carrier animations are independent.
function staticSummary(job,paths,timing,samples,eligible){
  const models=paths.map(p=>p.has(job.staticModel))
  const clips=paths.map(p=>[...p].filter(v=>v.startsWith('/units/'+job.unit+'/')&&v.endsWith('.sca')))
  const clocks=timing?Object.values(timing.carried).map(f=>
    !!(f.deathReads||Object.keys(f.death).length||Object.keys(f.fold).length)):[]
  const action=clips.some(c=>c.length)||clocks.some(Boolean)?'observed':
    eligible&&timing&&models.every(Boolean)?'none-observed':'unobserved'
  const timers=[]
  for(const {reference:a,candidate:b,state:side} of samples){
    const {tick,serial,slot,draw,surfaceY}=a??b
    const path=[]
    for(let n=slot;n>=0;n=job.parents[n])path.unshift(n)
    const index=a&&b?a.xyz.findIndex((v,i)=>v!==b.xyz[i]):-1
    const state=!a||!b?'unobserved':index===-1?'matched':'different'
    const field=!a||!b?'request':['x','y','z'][index]??null
    timers.push({tick,serial,slot,path,draw,surfaceY,stage:'read',state,field,side,
      reference:a?.xyz??null,candidate:b?.xyz??null})
  }
  timers.sort((a,b)=>a.tick-b.tick||a.draw-b.draw||a.serial-b.serial)
  function counts(slot) {
    const target=timers.filter(r=>r.slot===slot)
    return {reference:target.filter(r=>r.reference).length,candidate:target.filter(r=>r.candidate).length,
      paired:target.filter(r=>r.reference&&r.candidate).length,different:target.filter(r=>r.state==='different').length}
  }
  return {models,clips,clocks,action,timers,first:timers.find(r=>r.state!=='matched')??null,
    ...(job.watchedSlots
      ? {watched:job.watchedSlots.map(slot=>({slot,...counts(slot)}))}
      : {slot8:counts(8)})}
}

export function cargoSummary(trials,pairs){
  const records=new Map(trials.filter(t=>t.job.carried).map(t=>[t.job.id,t]))
  if(!records.size)return
  const attempts=[]
  for(const p of pairs){
    const ordinary=records.get(p.ordinary),probe=records.get(p.probe)
    if(!ordinary&&!probe)continue
    const {job}=ordinary??probe
    const arms=[ordinary,probe].filter(Boolean)
    const facts=arms.flatMap(t=>Object.values(t.events.carried))
    const all=key=>facts.length===4&&facts.every(f=>f[key])
    const paths=[ordinary,probe].flatMap(t=>['reference','candidate'].map(s=>
      new Set(t?.reads[s].filter(r=>+r.reads>0).map(r=>r.path))))
    const timing=probe?.events
    const actions=job.clips.map(c=>{
      const witnessed=paths.map(p=>p.has(c.clip))
      const clocks=['reference','candidate'].map(s=>timing?.carried[s][c.role][c.secondsBits])
      return {group:c.group,role:c.role,paths:witnessed,loaded:witnessed.every(Boolean),clock:clocks.every(Boolean),
        held:c.role==='fold'&&clocks.every(k=>k?.held>0)}
    })
    const neutral=!!p.sameLiveBehavior
    const exact=neutral&&arms.every(t=>t.live&&!t.events.different)
    const seats=[...new Set(facts.map(f=>f.seat))]
    const seat=all('loaded')&&seats.length===1?seats[0]:null
    const priorSeat=job.priorSeat===null?null:seat===job.priorSeat
    const deaths=actions.filter(c=>c.role==='death'&&c.paths.some(Boolean))
    const prefix='/units/'+job.unit+'/'+job.unit+'_adeath'
    const unknown=[...new Set(paths.flatMap(p=>[...p].filter(v=>v.startsWith(prefix)&&!job.clips.some(c=>v===c.clip))))]
    const isolated=!unknown.length&&deaths.length===1&&deaths[0].loaded?deaths[0]:null
    const sinking=!!timing&&Object.values(timing.carried).every(f=>f.sink)
    const lost=all('lost')||neutral&&all('released')&&sinking
    const selected=neutral&&seat&&priorSeat!==false&&lost&&isolated?.clock?isolated.group:null
    const heldDuringDeath=!!selected&&actions.some(c=>c.held&&c.loaded)
      &&Object.values(timing.carried).every(f=>f.overlap>0)
    const line=timing?.waterline.samples??[]
    attempts.push({unit:job.unit,prelude:job.prelude,ordinary:p.ordinary,probe:p.probe,neutral,exact,
      ...(job.staticModel?{static:staticSummary(job,paths,timing,line,neutral&&seat&&lost)}:{}),
      seat,priorSeat,carried:all('loaded'),released:all('released'),lost,sinking,removed:all('removed'),
      ...(job.carrierParents?{timerOwner:job.carrier}:{}),
      selected,heldDuringDeath,isolated:isolated?.group??null,
      actions,unknown,controls:timing?.byStage.control?.rows??0,reads:timing?.byStage.read?.rows??0,
      waterSamples:line.length,sideFlips:line.filter(s=>s.state==='different').length,
      offsetCount:timing?.byStage.offset?.rows??0,helperDraws:timing?.byStage.random?.rows??0,
      sinkEffects:timing?.callbacks.SinkDestructionEffects?.rows??0,projectiles:timing?.byStage.projectile?.rows??0})
  }
  return attempts
}
