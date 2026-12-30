import assert from 'node:assert/strict'

import { routeFields, inspectRoute, activateRoute } from './ferry-route.mjs'

export const ferryFields={
  ...routeFields,
  spawn:'entity unit x y z',
  frame:'entity x y z queue first cargo member parent attached layer riderX riderY riderZ',
  order:'entity action status',
  attach:'entity seat carrier',
  detach:'entity seat carrier',
  body:'entity x y z w qx qy qz',
  socket:'entity seat slot x y z forwardX forwardY forwardZ'
}
export const ferryProbes=['body','socket']
const numeric=a=>assert(a.every(x=>x!==''&&Number.isFinite(+x)))
const near=([x,,z],[a,,c],radius)=>Math.hypot(x-a,z-c)<=radius
const elapsed=(t,min,max)=>t>min&&t<max

function inspect(job,rows){
  const {carrier,rider,dispatch,clear,destination}=job
  const routes=new Map(job.routes.map(r=>[r.selector,r.chain]))
  const orders=new Map([[job.load,['2','load']],[dispatch,['1','ferry']],[clear,['1','clear']]])
  const calls={},frames=[],attachments=[],releases=[]
  let seat=null,samples=0,points=0
  function parse(i){
    const {tick,marker}=rows[i]
    const [stage,...v]=marker.split('|')
    assert.equal(v.length,stage==='end'?0:ferryFields[stage].split(' ').length,marker)
    return {t:+tick,stage,v}
  }
  assert.deepEqual(parse(0),{t:5,stage:'spawn',v:['1',carrier,'112','25','80']})
  assert.deepEqual(parse(1),{t:5,stage:'spawn',v:['2',rider,'112','16','84']})
  for(let i=2;i<rows.length-1;i++){
    const {t,stage,v}=parse(i)
    const [id,...args]=v
    assert(t>=+rows[i-1].tick&&t<job.cap)
    if(stage==='order'){
      const [action,status]=args
      assert.deepEqual([id,action],orders.get(t))
      assert(['missing','failed','rejected','issued'].includes(status))
      orders.delete(t)
      calls[action]=status
    }else if(stage==='attach'||stage==='detach'){
      const [name,owner]=args
      assert(id==='2'&&owner==='1'&&routes.has(name))
      if(stage==='attach'){
        assert.equal(seat,null,'seat already occupied')
        attachments.push({tick:t,seat:name})
        seat=name
      }else{
        assert.equal(seat,name,'unexpected released seat')
        releases.push({tick:t,seat:name})
        seat=null
      }
    }else{
      assert.equal(stage,'frame')
      assert.equal(t,5+frames.length)
      assert.equal(id,'1')
      const [x,y,z,count,first,cargo,member,parent,attached,layer,a,b,c]=args
      numeric([x,y,z,count,cargo,parent,a,b,c])
      assert(['true','false'].includes(member)&&['true','false'].includes(attached))
      assert([count,cargo].every(v=>Number.isSafeInteger(+v)&&+v>=0))
      assert.equal(+count===0,first==='-1')
      const loaded=seat!==null&&+cargo===1&&attached==='true'&&member==='true'&&parent==='1'
      const empty=+cargo===0&&member==='false'&&attached==='false'&&parent!=='1'
      frames.push({tick:t,plane:[+x,+y,+z],rider:[+a,+b,+c],seat,loaded,empty,layer,queue:+count,first})
      if(job.probe&&loaded){
        for(const [entity,coords] of [['1',[x,y,z]],['2',[a,b,c]]]){
          const body=parse(++i)
          assert.deepEqual([body.t,body.stage,...body.v.slice(0,4)],[t,'body',entity,...coords])
          numeric(body.v.slice(4))
        }
        samples++
        for(const n of routes.get(seat)){
          const point=parse(++i)
          assert.deepEqual([point.t,point.stage,...point.v.slice(0,3)],[t,'socket','1',seat,String(n)])
          numeric(point.v.slice(3))
          points++
        }
      }
    }
  }
  assert.equal(orders.size,0)
  assert.equal(frames.length,job.cap-6)
  assert.deepEqual(parse(rows.length-1),{t:job.cap-1,stage:'end',v:[]})
  const start=frames[dispatch-5]
  const find=(min,fn)=>frames.find(f=>elapsed(f.tick,min,clear)&&fn(f))
  const queue=find(dispatch,f=>f.queue>0&&(f.first!==start.first||f.queue!==start.queue))
  const active=calls.ferry==='issued'&&queue?.first==='17'
  const moved=active&&start.loaded&&find(queue.tick-1,f=>f.first==='17'&&f.loaded&&f.seat===start.seat&&Math.hypot(f.plane[0]-start.plane[0],f.plane[2]-start.plane[2])>=4)
  const arrival=moved&&find(moved.tick-1,f=>near(f.plane,destination,8))
  const released=moved&&releases.find(r=>r.seat===start.seat&&elapsed(r.tick,moved.tick,clear))
  const landed=released&&find(released.tick-1,f=>f.empty&&f.layer==='Land')
  const delivered=arrival&&landed&&find(Math.max(arrival.tick,landed.tick)-1,
    f=>f.empty&&f.layer==='Land'&&near(f.rider,destination,8))
  const returned=delivered&&find(delivered.tick,f=>f.empty&&near(f.plane,start.plane,8))
  const afterClear=frames.find(f=>f.tick>clear&&f.queue===0)
  return {calls,attachments,releases,samples,points,loaded:start.loaded,seat:start.seat,
    origin:start.plane,queue:queue?{tick:queue.tick,first:queue.first}:null,
    moved:moved?.tick??null,arrived:arrival?.tick??null,released:released?.tick??null,
    landed:landed?.tick??null,delivered:delivered?.tick??null,returned:returned?.tick??null,emptyQueue:afterClear?.tick??null}
}

export function inspectFerry(job,left,right){
  const get=rows=>job.route?inspectRoute(job,rows,ferryFields):{summary:inspect(job,rows)}
  const a=get(left),b=get(right)
  const reference=a.summary,candidate=b.summary
  const owners=a.actors??new Map([['1',job.carrier],['2',job.rider]])
  const describe=i=>{
    const row=left[i]??right[i]
    const [stage,entity,seat,slot]=row.marker.split('|')
    const input={dispatch:job.dispatch,destination:job.destination,carrier:job.carrier,rider:job.rider}
    if(job.route)Object.assign(input,{origin:job.origin,request:job.request,target:reference.target})
    if(stage==='socket'){
      const route=job.routes.find(r=>r.selector===seat)
      return {entity,slot:+slot,selector:seat,path:route.chain.slice(0,route.chain.indexOf(+slot)+1),input}
    }
    return {entity,input}
  }
  return {owners,describe,summary:{reference,candidate}}
}

export function activateFerry(job,events,add){
  if(job.route)return activateRoute(job,events,add)
  const {carrier,rider}=job
  const {reference:a,candidate:b}=events.ferry
  if(a.loaded&&b.loaded){
    add(carrier,'transport','attach','confirmed cargo and seat before ferry')
    add(rider,'rider','frame','membership and parent')
  }
  if(a.moved&&b.moved)add(carrier,'special','frame','RULEUCC_Ferry queue 17 with loaded movement')
  if(a.landed&&b.landed)add(carrier,'release','detach','seat released and empty with rider on Land')
  if(a.delivered&&b.delivered)add(carrier,'special','frame','delivery within ferry destination radius')
  if(a.returned&&b.returned)add(carrier,'special','frame','empty return to ferry origin')
  if(job.probe&&a.points&&b.points)add(carrier,'attachment','socket','occupied ferry seat paths')
}
