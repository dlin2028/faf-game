import assert from 'node:assert/strict'

const status = 'entity hull shield active enabled energy usage'
export const shieldFields = {
  spawn:'entity id army x y z fire', toggle:'entity enabled', hold:'entity fire',
  drain:'entity before after', supply:'entity income requested consumed',
  aim:'entity slot x y z forwardX forwardY forwardZ',
  checkpoint:status, shield:status, contact:'entity radar contact visible selected',
  pose:'serial entity x y z w qx qy qz', point:'serial slot x y z forwardX forwardY forwardZ',
  launch:'serial index selector argc selected', birth:'serial index selector entity x y z w qx qy qz vx vy vz'
}
export const shieldProbes = ['contact','shield','supply','aim','pose','point','launch','birth','no-shot']

// Only the two observed timings have a pinned transition schedule.
// Tick 81 is a single active observation with no coincident impact.
function powerState(t, restore, damage) {
  const low=restore===72
  const active=low ? t<=40 || t===81 || t>=133 : t<100 || t>=221
  const hp=low ? (t<140 ? 700 : 400+2*Math.max(0,t-170)) :
    (t<221 ? Math.max(0,700-damage) : 700)
  const absorbed=low ? (t<140 ? 0 : 300) : Math.min(damage,700)
  const stored=t<40 ? 3908-0.5*(t-5) :
    Math.min(4000,49.5*Math.max(0,t-Math.max(restore,40)))
  return [2400-damage+absorbed,hp,active,true,stored,t===5?0:2.5]
}

// This checks the measured reference fixture. Let the stream comparator
// keep the first differing candidate field, including a missing observation.
export function validateShield(job,rows) {
  const {actor,enemy,power,station,enabled,probe,cap,route}=job
  assert.deepEqual(route,[0,3,7,12,14,19])
  const {restore}=job, timed=restore!==undefined
  if(timed) assert(enabled && [39,72].includes(restore))
  let i=0, serial=0, lastAim
  function take(tick,stage,...expected) {
    const row=rows[i++]
    assert.equal(row?.tick,String(tick),'missing '+stage+' at '+tick)
    const [label,...args]=row.marker.split('|')
    assert.equal(label,stage)
    assert.equal(args.length,shieldFields[stage]?.split(' ').length ?? 0)
    assert.deepEqual(args.slice(0,expected.length),expected.map(String))
    const tail=args.slice(expected.length)
    assert(tail.every(v=>v.trim() && Number.isFinite(+v)),row.marker)
    return tail
  }
  const id='1048577'
  take(5,'spawn',1,actor,1,96,16,96,2)
  take(5,'spawn',id,enemy,2,125,16,96,1)
  if(!timed) take(5,'spawn',1048578,power,2,176,16,72,1)
  for(let t=5;t<cap-1;t++){
    if(t===30) take(t,'toggle',id,enabled)
    if(t===restore) take(t,'spawn',1048578,power,2,176,16,72,1)
    if(timed && t===40) take(t,'drain',id,restore===39?3940.5:3890.5,0)
    if(t===60) take(t,'spawn',2,station,1,64,16,96,1)
    if(t===126) take(t,'hold',1,1)
    const on=t<30 || enabled
    const damage=300*Math.min(7,Math.max(0,Math.floor((t-70)/10)))
    const hull=2400-Math.max(0,damage-(enabled?700:0))
    // A disabled shield retains its HP. Its drain stops one sample later.
    const hp=enabled && t<221 ? Math.max(0,700-damage) : 700
    const state=timed ? [id,...powerState(t,restore,damage)] : [id,hull,hp,on && hp>0,on,t===5?3908:t===6?3957.5:4000,
      t===5 || (!enabled && t>=31) ? 0 : 2.5]
    if([24,35,59,100,140,200,297].includes(t)) take(t,'checkpoint',...state)
    if(!probe) continue
    take(t,'contact',id,t>=60,t>=61,false,t>=61 && t<131 ? id : -1)
    take(t,'shield',...state)
    if(timed) {
      const delivery=t<7 ? 0 : restore===72 && t>=42 && t<=73 ? Math.fround(0.8).toPrecision(17) : 1
      take(t,'supply',id,t<=restore ? 2 : 52,t===5 ? 0 : 2.5,delivery)
      const aim=take(t,'aim',1,19)
      const changes=t<=6 || (t>=62 && t<=70) || (t>=137 && t<=142)
      if(changes) assert.notDeepEqual(aim,lastAim)
      else assert.deepEqual(aim,lastAim)
      lastAim=aim
    }
    // The final selection persists through tick 130 despite the hold at 126.
    if(t<67 || t>127 || (t-67)%10) continue
    take(t,'pose',++serial,1,96,16,96,1,0,0,0)
    let muzzle
    for(const slot of route) {
      const data=take(t,'point',serial,slot)
      if(timed && slot===19) assert.deepEqual(data,lastAim)
      muzzle=data.slice(0,3)
    }
    take(t,'launch',serial,1,'Arm_Left_Muzzle',0,id)
    const [projectile,...birth]=take(t,'birth',serial,1,'Arm_Left_Muzzle')
    assert.match(projectile,/^[1-9][0-9]*$/)
    assert.deepEqual(birth.slice(0,3),muzzle)
    assert.deepEqual(birth.slice(7),['0','0','0'])
  }
  assert.equal(serial,probe ? 7 : 0)
  take(cap-1,'end')
  assert.equal(i,rows.length)
  return new Map([['1',actor],['2',station],[id,enemy],['1048578',power]])
}

export function describeShield(job,rows) {
  let selected
  return i=>{
    if(!rows[i]) return
    const [stage,key,value,...rest]=rows[i].marker.split('|')
    if(!shieldProbes.includes(stage)) return
    if(stage==='contact') selected=rest.at(-1)
    const input={enabled:job.enabled,selected}
    if(job.restore!==undefined) input.restore=job.restore
    if(stage==='supply') return {entity:key,input}
    if(stage==='aim') return {entity:key,slot:+value,selector:'Arm_Left_Muzzle',input}
    if(stage==='shield' || stage==='contact') return {entity:key,input}
    const shot=['launch','birth','no-shot'].includes(stage)
    const slot=stage==='point' ? +value : shot ? 19 : undefined
    if(shot) Object.assign(input,{weapon:+value,selector:rest[0]})
    return {entity:'1',slot,selector:slot===19 ? 'Arm_Left_Muzzle' : undefined,
      projectile:stage==='birth' ? rest[1] : undefined,input:{...input,serial:+key}}
  }
}
