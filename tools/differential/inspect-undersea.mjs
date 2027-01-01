import assert from 'node:assert/strict'
import { launchTrace } from './launch-trace.mjs'
import { undersea, underseaFields } from './undersea.mjs'

const torpedoes=[26,41,40,39,25,24,35,38,34,37,33,36]
const flares=[32,31,30,29,28,27]
const paths=[[0],...Array.from({length:18},(_,i)=>[0,i+24])]

// Same tick launches must retain callback order, including calls without
// a live return. Do not promote a selector request to a projectile birth.
export function inspectUndersea(job,left,right){
  const {plan}=undersea({id:job.id,kind:job.kind,field:job.field,probe:job.probe})
  assert.equal(job.cap,plan.cap)
  const trace=launchTrace(left,underseaFields,['Seabed'],paths)
  const {owners,requests,sessions,summary,pose,take,values,index,describe}=trace
  const [builder,layer,rate]=take('builder',5)
  assert.deepEqual([layer,rate],['Water','10000'])
  owners.set(builder,'url0309')
  assert.deepEqual(take('build',10),['true','true'])
  const [ship,...spawn]=take('spawn',12)
  assert.deepEqual(spawn,['xrl0403','Seabed','43'])
  assert(!owners.has(ship))
  owners.set(ship,'xrl0403')
  if(job.probe){
    assert.deepEqual(take('bind',12),[ship,'3','Torpedo01'])
    assert.deepEqual(take('bind',12),[ship,'4','AntiTorpedo'])
  }
  let enemy
  function launch(tick,weapon,outlet,periodic){
    const n=requests.length+1,anti=weapon===4
    const selector=(anti?'Flare':'Torpedo')+'_Muzzle'+String(outlet+1).padStart(2,'0')
    const slot=(anti?flares:torpedoes)[outlet],path=[0,slot]
    const call={tick,serial:n,weapon,selector,path,slot}
    const event={entity:ship,slot,selector,input:call}
    const args=take('launch',tick,event)
    const target=call.target=args.pop()
    assert.deepEqual(args,[String(n),ship,String(weapon),'string',selector])
    if(anti)assert(+target>0&&!owners.has(target))
    else assert.equal(target,enemy)
    const [seq,medium,...aim]=take('aim',tick,event)
    assert.deepEqual([seq,medium],[String(n),anti?'-':'Water'])
    call.aim=values(aim)
    const [id,...muzzle]=take('muzzle',tick,event)
    assert.equal(+id,n)
    call.muzzle=values(muzzle)
    const before=pose(tick,n,ship,call)
    assert.deepEqual(before.points.get(slot).slice(0,3),call.muzzle)
    call.clock=before.sample.clock??null
    call.request=index()
    if(tick===158&&!anti){
      assert.deepEqual(take('no-shot',tick,event),[String(n)])
      call.projectile=call.birth=null
    }else{
      const [shot,projectile,...birth]=take('birth',tick,event)
      assert(+shot===n&&!sessions.has(projectile)&&!owners.has(projectile))
      sessions.set(projectile,n)
      call.projectile=projectile
      call.birth=values(birth)
      assert.deepEqual(call.birth.slice(0,3),call.muzzle)
      assert.deepEqual(call.birth.slice(7),[0,0,0])
    }
    call.matches=right[call.request]?.marker===left[call.request].marker&&+right[call.request].tick===tick
    for(const reading of [before,pose(tick,-n,ship,call)]){
      assert.deepEqual(reading.points,periodic.points)
      assert.deepEqual(reading.sample.clock,periodic.sample.clock)
      assert.deepEqual(reading.sample.body,periodic.sample.body)
    }
    requests.push(call)
  }
  let fraction=0
  for(let tick=12;tick<job.cap-1;tick++){
    if(tick===71){
      const [unit,...placement]=take('spawn',tick)
      assert.deepEqual(placement,['ueb2109','Water','1700'])
      assert(!owners.has(unit))
      owners.set(unit,'ueb2109')
      enemy=unit
    }
    const [actor,layer,progress,locked,hp,targetHP]=take('actor',tick,{entity:ship,input:{tick,enemy}})
    assert.deepEqual([actor,layer,locked],[ship,'Seabed',String(tick>=74&&tick<=124)])
    assert(+progress>=fraction&&+progress<=1&&+hp>0)
    fraction=+progress
    assert.equal(fraction>=0.95,tick>=71)
    assert.equal(fraction===1,tick>=74)
    if(tick<71||tick>=161)assert.equal(targetHP,'-')
    else assert(tick<159?+targetHP>0:targetHP==='0')
    if(!job.probe||tick!==15&&fraction<0.92)continue
    const periodic=pose(tick,0,ship)
    const {clock,body,moving}=periodic.sample
    assert.deepEqual(body,[112,4,192,1,0,0,0])
    assert(!moving)
    if(tick<125){
      assert.equal(clock.duration,5)
      assert.equal(clock.rate,tick<74?0:1)
      assert.equal(clock.seconds===0,tick<=74)
    }else assert.equal(clock,undefined)
    if(tick>=80&&tick<=158&&(tick-80)%13===0){
      const offset=((tick-80)/13)%3
      for(let i=offset;i<12;i+=3)launch(tick,3,i,periodic)
    }
    if(tick===78||tick===158)for(let i=0;i<6;i++)launch(tick,4,i,periodic)
  }
  take('end',job.cap-1)
  assert.equal(index(),left.length)
  if(job.probe)assert.deepEqual([requests.length,sessions.size,summary.poses,summary.clocks],[40,36,217,101])
  return {owners,describe,summary}
}

export function activateUndersea(job,events,add){
  add('url0309','construction','build','mobile build at the submerged site')
  add('xrl0403','construction','actor','progress, selection and health during activation')
  add('xrl0403','damage','actor','health while under torpedo attack')
  add('ueb2109','damage','actor','health through destruction and absence')
  if(!job.probe)return
  add('xrl0403','targeting','aim','naval target and incoming torpedoes')
  add('xrl0403','weapons','launch','torpedoes and countermeasures')
  add('xrl0403','weapons','birth','36 live returns with world XYZ, WXYZ and velocity')
  for(const [key,counts] of Object.entries(events.points)){
    const [unit,slot]=key.split('/')
    add(unit,'attachment','point','activation slot '+slot,counts)
  }
}
