import assert from 'node:assert/strict'
import { launchTrace } from './launch-trace.mjs'
import { waterEntry, entryFields } from './water-entry.mjs'

// The ordinary and probe scripts run the same order. A probe records the
// actual callback before and after creation. Negative serials are returns.
export function inspectEntry(job,left,right){
  const {plan}=waterEntry({id:job.id,kind:job.kind,field:job.field,probe:job.probe})
  assert.equal(job.cap,plan.cap)
  const trace=launchTrace(left,entryFields,['Land','Water'],[[0],[0,11],[0,11,30],[0,9],[0,9,29]])
  const {owners,requests,sessions,summary,pose,take,peek,values,index,describe}=trace
  function spawn(tick,id,layer){
    const [entity,unit,medium,hp]=take('spawn',tick)
    assert.deepEqual([unit,medium],[id,layer])
    assert(!owners.has(entity)&&+hp>0)
    owners.set(entity,id)
    return entity
  }
  const ship=spawn(5,'urs0201','Land')
  if(job.probe)assert.deepEqual(take('bind',5),[ship,'3','TorpedoL'])
  let target
  function launch(tick){
    const n=requests.length+1,selector=n%2?'Torpedo_L':'Torpedo_R'
    const path=n%2?[0,11,30]:[0,9,29],slot=path.at(-1)
    const call={tick,serial:n,weapon:3,selector,path,target}
    const context={entity:ship,slot,selector,input:call}
    assert.deepEqual(take('launch',tick,context),[String(n),ship,'3','string',selector,target])
    const [aim,layer,...targetXYZ]=take('aim',tick,context)
    assert.deepEqual([aim,layer],[String(n),'Water'])
    call.aim=values(targetXYZ)
    const [serial,...origin]=take('muzzle',tick,context)
    assert.equal(+serial,n)
    const before=pose(tick,n,ship,call)
    assert.equal(before.sample.layer,'Water')
    assert.deepEqual(before.points.get(slot).slice(0,3),values(origin))
    call.clock=before.sample.clock??null
    call.muzzle=values(origin)
    call.request=index()
    const [shot,projectile,...birth]=take('birth',tick,context)
    assert(+shot===n&&!sessions.has(projectile)&&!owners.has(projectile))
    sessions.set(projectile,n)
    call.projectile=projectile
    call.birth=values(birth)
    assert.deepEqual(call.birth.slice(0,3),call.muzzle)
    call.matches=right[call.request]?.marker===left[call.request].marker&&+right[call.request].tick===tick
    const after=pose(tick,-n,ship,call)
    assert.deepEqual(after.points,before.points)
    assert.deepEqual(after.sample.clock,before.sample.clock)
    requests.push(call)
  }
  for(let tick=5;tick<job.cap-1;tick++){
    if(tick===160)target=spawn(tick,'uab0103','Water')
    if(tick===50)assert.deepEqual(take('move',tick),[ship,'112','12','158'])
    if(tick%5===0){
      const [entity,layer,...xyz]=take('actor',tick)
      assert.equal(entity,ship)
      assert(['Land','Water'].includes(layer))
      values(xyz)
      if(target){
        const [id,hp]=take('health',tick)
        assert(id===target&&+hp>0)
      }
    }
    if(job.probe&&tick>=168){
      pose(tick,0,ship)
      if(peek()==='launch'&&+left[index()].tick===tick) launch(tick)
    }
  }
  take('end',job.cap-1)
  assert.equal(index(),left.length)
  if(job.probe){
    assert.deepEqual(requests.map(r=>r.tick),[187,195,227,235])
    assert.deepEqual(requests.map(r=>r.clock?.rate??null),[-2,-2,null,null])
  }
  return {owners,describe,summary}
}

export function activateEntry(job,events,add){
  add('urs0201','movement','actor','land to water by straight move')
  add('uab0103','damage','health','naval factory health sampled every five ticks')
  if(!job.probe)return
  add('urs0201','targeting','aim','acquired naval factory and current target point')
  add('urs0201','weapons','launch','third weapon on entry and after the transition')
  add('urs0201','weapons','birth','world position, quaternion and velocity on return')
  for(const [key,counts]of Object.entries(events.points)){
    const [unit,slot]=key.split('/')
    add(unit,'attachment','point','launcher path slot '+slot,counts)
  }
}
