import assert from 'node:assert/strict'

export const routeFields={
  carrier:'entity x y z queue first next cargo',
  rider:'entity x y z parent attached member layer queue first waiting',
  beacon:'entity unit x y z',
  choice:'entity count near target'
}

const number=v=>{
  assert(v!==''&&Number.isFinite(+v),'missing or invalid number')
  return +v
}
const distance=([x,,z],[a,,c])=>Math.hypot(x-a,z-c)
const tick=r=>r?.t??null
const beforeClear=(job,rows,min,fn)=>rows.find(r=>r.t>=min&&r.t<job.clear&&fn(r))

function trip(job,frames,callbacks,rider,start) {
  const find=(at,test)=>beforeClear(job,frames,at,test)
  const active=f=>f.queue[0]==='17'&&f.queue[1]==='17'
  const boarding=find(start,f=>f.riders.get(rider)?.loaded)
  if(!boarding)return null
  const at=boarding.riders.get(rider)
  const moved=find(boarding.t,r=>active(r)&&r.riders.get(rider)?.loaded&&distance(r.xyz,boarding.xyz)>=4)
  const arrived=moved&&find(moved.t,r=>distance(r.xyz,job.destination)<=8)
  const released=beforeClear(job,callbacks,boarding.t,r=>r.stage==='detach'&&r.id===rider&&r.seat===at.seat)
  const off=f=>f.empty&&f.riders.get(rider)?.land
  const landed=released&&find(released.t,off)
  const delivered=arrived&&landed&&moved.t<released.t&&find(Math.max(arrived.t,landed.t),
    r=>off(r)&&distance(r.riders.get(rider).xyz,job.destination)<=8)
  const back=at=>at&&find(at.t+1,r=>r.empty&&distance(r.xyz,job.origin)<=8)
  const returned=back(delivered)
  return {id:rider,seat:at.seat,boarding:boarding.t,moved:tick(moved),arrived:tick(arrived),
    released:tick(released),landed:tick(landed),delivered:tick(delivered),returned:tick(returned),
    emptyAfterLand:tick(back(landed))}
}

export function inspectRoute(job,rows,fields){
  const {carrier,rider,dispatch,request,load,clear,cap}=job
  const routes=new Map(job.routes.map(r=>[r.selector,r.chain]))
  const actors=new Map(), seats=new Map(), callbacks=[], frames=[], orders={}
  const sequence=[[load,'load'],[dispatch,'origin'],[dispatch,'destination'],[request,'request'],[clear,'clear']]
  let i=0,second,target,samples=0,points=0
  const current=()=>rows[i]?.marker.split('|',1)[0]
  function take(t,stage){
    const row=rows[i++]
    assert(row,stage+' missing at '+t)
    const [key,...v]=row.marker.split('|')
    assert.deepEqual([+row.tick,key,v.length],[t,stage,stage==='end'?0:fields[stage].split(' ').length])
    return v
  }
  const body=(t,id,xyz)=>{
    const [who,...v]=take(t,'body')
    assert.equal(who,id)
    assert.deepEqual(v.map(number).slice(0,3),xyz)
  }
  function order(t,id,action){
    const [key,kind,status]=take(t,'order')
    assert.deepEqual([key,kind],[id,action])
    assert.deepEqual(sequence.shift(),[t,action])
    assert(['missing','failed','rejected','issued'].includes(status)||
      (action==='request'&&status==='unavailable'))
    orders[action]=status
  }
  assert.deepEqual(take(5,'spawn'),['1',carrier,'112','25','80'])
  assert.deepEqual(take(5,'spawn'),['2',rider,'112','16','84'])
  actors.set('1',carrier)
  actors.set('2',rider)
  for(let t=5;t<cap-1;t++){
    while(current()==='attach'||current()==='detach'){
      const stage=current(),[id,seat,owner]=take(t,stage)
      assert((id==='2'||id===second)&&owner==='1'&&routes.has(seat))
      if(stage==='attach'){
        assert(!seats.has(id)&&![...seats.values()].includes(seat))
        seats.set(id,seat)
      }else{
        assert.equal(seats.get(id),seat)
        seats.delete(id)
      }
      callbacks.push({t,id,stage,seat})
    }
    const [owner,x,y,z,count,first,next,cargo]=take(t,'carrier')
    assert.equal(owner,'1')
    assert.equal(+count===0,first==='-1')
    assert.equal(+count<2,next==='-1')
    assert([count,cargo].every(v=>Number.isSafeInteger(number(v))&&+v>=0))
    const frame={t,xyz:[x,y,z].map(number),queue:[first,next],empty:+cargo===0,riders:new Map()}
    for(const id of second?['2',second]:['2']){
      const [key,x,y,z,parent,attached,member,layer,size,command,waiting]=take(t,'rider')
      assert.equal(key,id)
      assert(Number.isSafeInteger(number(size))&&+size>=0)
      assert.equal(+size===0,command==='-1')
      assert(['true','false','unknown'].includes(waiting))
      assert([member,attached].every(v=>v==='true'||v==='false'))
      const seat=seats.get(id)
      const loaded=!!seat&&member==='true'&&attached==='true'&&parent==='1'
      const land=member==='false'&&attached==='false'&&parent!=='1'&&layer==='Land'
      const xyz=[x,y,z].map(number)
      frame.riders.set(id,{xyz,seat,loaded,land,command,waiting})
      if(loaded&&job.probe){
        body(t,'1',frame.xyz)
        body(t,id,xyz)
        samples++
        for(const slot of routes.get(seat)){
          const [source,name,n,...values]=take(t,'socket')
          assert.deepEqual([source,name,n],['1',seat,String(slot)])
          values.forEach(number)
          points++
        }
      }
    }
    if(t>dispatch){
      const seen=new Set(),near=[]
      while(current()==='beacon'){
        const [key,type,...values]=take(t,'beacon')
        assert(['uab5102','ueb5102','urb5102','xsb5102'].includes(type))
        assert(!seen.has(key)&&(!actors.has(key)||actors.get(key)===type))
        seen.add(key)
        actors.set(key,type)
        if(distance(values.map(number),job.origin)<=8)near.push(key)
      }
      const chosen=near.length===1?near[0]:'-1'
      assert.deepEqual(take(t,'choice'),['1',String(seen.size),String(near.length),chosen])
      frame.target=chosen
      if(t===request)target=chosen
    }
    frames.push(frame)
    if(t===load)order(t,'2','load')
    if(t===dispatch){
      order(t,'1','origin')
      order(t,'1','destination')
    }
    if(t===request){
      const values=take(t,'spawn')
      second=values[0]
      assert(/^[1-9]\d*$/.test(second)&&!actors.has(second))
      assert.deepEqual(values.slice(1),[rider,'110','16','84'])
      actors.set(second,rider)
      order(t,second,'request')
      assert.equal(orders.request==='unavailable',target==='-1')
    }
    if(t===clear)order(t,'1','clear')
  }
  take(cap-1,'end')
  assert.equal(i,rows.length)
  assert.equal(sequence.length,0)
  const queue=beforeClear(job,frames,dispatch+1,r=>r.queue.every(c=>c==='17'))
  const waiting=frames.filter(f=>f.t>request&&f.t<clear&&f.riders.get(second).waiting==='true')
  const ordered=beforeClear(job,frames,request+1,f=>f.riders.get(second).command==='22')
  const ready=frames[dispatch-5].riders.get('2').loaded
  const one=trip(job,frames,callbacks,'2',dispatch)
  const two=trip(job,frames,callbacks,second,request+1)
  return {actors,summary:{orders,second,target,beacon:actors.get(target)??null,callbacks,samples,points,loaded:ready,
    queue:tick(queue),waiting:tick(waiting[0]),lastWaiting:tick(waiting.at(-1)),ordered:tick(ordered),
    one,two,emptyQueue:tick(frames.find(r=>r.t>clear&&r.queue[0]==='-1')),
    emptyOrigin:tick(frames.find(r=>r.t>clear&&r.target==='-1'))}}
}

export function activateRoute(job,events,add){
  const rows=[events.ferry.reference,events.ferry.candidate]
  if(rows.every(s=>s.loaded)){
    add(job.carrier,'transport','attach','first ferry passenger')
    add(job.rider,'rider','rider','membership and seated parent at dispatch')
  }
  const issued=s=>s.loaded&&s.queue&&s.orders.origin==='issued'&&s.orders.destination==='issued'
  if(rows.every(s=>issued(s)&&s.one?.moved))add(job.carrier,'special','carrier','two-point ferry movement')
  const requested=s=>issued(s)&&s.target!=='-1'&&s.orders.request==='issued'&&s.ordered&&s.waiting
  if(rows.every(requested))add(job.rider,'special','rider','beacon request and WaitForFerry')
  if(rows.every(s=>requested(s)&&s.two?.boarding)){
    add(job.carrier,'transport','attach','pickup of independent second rider from beacon')
    if(rows.every(s=>s.two.landed))add(job.carrier,'release','detach','second passenger released and on Land')
    if(rows.every(s=>s.two.delivered))add(job.carrier,'release','detach','second ferry delivery')
    if(rows.every(s=>s.one?.returned&&s.two.returned))add(job.carrier,'special','carrier','two delivered passengers and empty returns')
  }
  if(job.probe&&rows.every(s=>s.points))add(job.carrier,'attachment','socket','occupied ferry route paths')
}
