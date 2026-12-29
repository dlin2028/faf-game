import assert from 'node:assert/strict'

export const diveFields={
  spawn:'entity unit layer surface terrain',listen:'entity layer vertical',
  frame:'entity layer diving surfacing moving x y z count first',
  clear:'entity status count first',order:'entity action status count first',
  change:'entity event current previous',pose:'entity w qx qy qz',
  clock:'entity status seconds rate duration fraction',point:'entity slot x y z forwardX forwardY forwardZ'
}
export const diveProbes=['listen','change','pose','clock','point']
const layers=['Sub','Water']
const states=['issued','missing','failed','rejected']
const numeric=values=>assert(values.every(v=>v.trim()&&Number.isFinite(+v)))
function flag(v){
  assert(v==='true'||v==='false')
  return v==='true'
}
function queue([count,first]){
  assert(/^\d+$/.test(count)&&/^-?\d+$/.test(first))
  return {count:+count,first:+first}
}

function inspect(job,rows){
  const frames=new Map(),orders=[],callbacks=[],changes=[],clocks=[]
  const id=rows[0].marker.split('|')[1]
  assert(/^[1-9]\d*$/.test(id))
  let cursor=0,listener=null
  function consume(t,stage){
    const row=rows[cursor++]
    assert.equal(row?.tick,String(t),'expected '+stage+' at '+t)
    const [kind,entity,...v]=row.marker.split('|')
    assert.equal(kind,stage)
    assert.equal(entity,id)
    assert.equal(v.length+1,diveFields[stage].split(' ').length)
    return v
  }
  function take(t,stage){
    while(rows[cursor]?.marker.startsWith('change|')){
      const tick=+rows[cursor].tick
      const [event,current,previous]=consume(tick,'change')
      assert(event==='OnLayerChange'?listener?.layer:event==='OnMotionVertEventChange'&&listener?.vertical)
      callbacks.push({tick,event,current,previous})
    }
    return consume(t,stage)
  }
  const [unit,initial,surface,terrain]=take(5,'spawn')
  numeric([surface,terrain])
  if(job.probe){
    const [layer,vertical]=take(5,'listen').map(flag)
    listener={layer,vertical}
  }
  let prior=initial
  for(let t=5;t<job.cap-1;t++){
    const [layer,down,up,moving,x,y,z,...head]=take(t,'frame')
    numeric([x,y,z])
    if(layer!==prior)changes.push({tick:t,from:prior,to:layer})
    prior=layer
    const f={tick:t,layer,down:flag(down),up:flag(up),moving:flag(moving),x,y,z,...queue(head)}
    frames.set(t,f)
    if(job.probe){
      f.wxyz=take(t,'pose')
      numeric(f.wxyz)
      const [status,...values]=take(t,'clock')
      if(status==='ready')numeric(values)
      else assert(['absent','unavailable'].includes(status)&&values.every(v=>v==='-'))
      f.clock=[status,...values]
      const key=status==='ready'?values[1]:status
      if(key!==clocks.at(-1)?.key)clocks.push({tick:t,key,first:values})
      clocks.at(-1).last=values
      for(let slot=0;slot<job.parents.length;slot++){
        const [n,...v]=take(t,'point')
        assert.equal(n,String(slot))
        numeric(v)
      }
    }
    const input=job.orders.find(o=>o[0]===t)
    if(input){
      const [clear,...q]=take(t,'clear')
      const [action,result,...next]=take(t,'order')
      assert(states.includes(clear)&&states.includes(result))
      assert.equal(action,input[1])
      orders.push({tick:t,action,clear,cleared:queue(q),result,issued:queue(next)})
    }
  }
  assert.equal(cursor,rows.length-1,'extra dive markers')
  const blocked=unit!==job.unit?'alias':+surface<=+terrain?'dry':
    !layers.includes(initial)?'unsupported-layer':initial!==job.layer?'initial-layer':null
  const span=(order,end)=>[...frames.values()].filter(f=>f.tick>order.tick&&f.tick<=end)
  const step=(order,end)=>{
    const from=frames.get(order.tick).layer
    const to=from==='Sub'?'Water':'Sub'
    const events=changes.filter(e=>e.tick>order.tick&&e.tick<=end)
    const window=span(order,end),last=frames.get(end)
    const queued=order.issued.first===3||window.some(f=>f.first===3)
    const active=window.find(f=>to==='Water'?f.up:f.down)?.tick??null
    const edge=events.find(e=>e.from===from&&e.to===to)?.tick??null
    const callback=callbacks.find(e=>e.event==='OnLayerChange'&&e.current===to&&e.previous===from&&
      e.tick>=order.tick&&e.tick<=end)?.tick??null
    const reason=blocked??(!layers.includes(from)||window.some(f=>!layers.includes(f.layer))?'unsupported-layer':
      order.clear!=='issued'?'clear-'+order.clear:order.result!=='issued'?order.result:
      !queued&&!active?'unconfirmed-command':!edge?'no-transition':events.length!==1?'multiple-transitions':
      last.layer!==to||last.up||last.down?'incomplete':null)
    return {tick:order.tick,from,to,queued,active,edge,callback,reason,reached:reason===null}
  }
  const [out,move,back]=orders
  const outbound=step(out,back.tick),returning=step(back,job.cap-2)
  const roundTrip=outbound.reached&&returning.reached&&outbound.from===initial&&returning.to===initial
  const beforeMove=outbound.reached&&outbound.edge<=move.tick
  const movement=outbound.reached&&move.clear==='issued'&&move.result==='issued'?
    span(move,back.tick).find(f=>{
      const prev=frames.get(f.tick-1)
      return f.layer===outbound.to&&f.layer===prev.layer&&f.moving&&(move.issued.first===2||f.first===2)&&
        (+f.x!==+prev.x||+f.z!==+prev.z)
    })?.tick??null:null
  return {id,frames,summary:{id,unit,initial,surface,terrain,blocked,listener,callbacks,changes,clocks,
    orders,outbound,returning,roundTrip,beforeMove,movement}}
}

export function activateDive(job,events,add){
  const {reference:a,candidate:b}=events.dive
  for(const key of ['outbound','returning']){
    const left=a[key],right=b[key]
    add(job.unit,'special','frame','RULEUCC_Dive '+key+' '+left.from+' to '+left.to,
      left.reached||right.reached?{rows:1,different:Number(JSON.stringify(left)!==JSON.stringify(right))}:null)
  }
  add(job.unit,'movement','frame','ordered horizontal displacement on the changed layer',
    a.movement||b.movement?{rows:1,different:Number(a.movement!==b.movement||a.outbound.to!==b.outbound.to)}:null)
  if(job.probe){
    add(job.unit,'attachment','point','sampled dive and return controls')
    add(job.unit,'naval','change','reported layer and vertical callbacks')
  }
}

export function diveSummary(trials,pairs){
  const index=new Map(trials.filter(t=>t.job.kind==='dive').map(t=>[t.job.id,t]))
  if(!index.size)return
  const actors=[]
  for(const p of pairs){
    const jobs=[index.get(p.ordinary),index.get(p.probe)].filter(Boolean)
    if(!jobs.length)continue
    const {job}=jobs[0]
    const observations=jobs.flatMap(t=>Object.values(t.events.dive))
    const reads=jobs.flatMap(t=>[t.reads.reference,t.reads.candidate])
    const positive=path=>reads.length===4&&reads.every(list=>list.some(r=>r.path===path&&+r.reads>0))
    const neutral=!!p.sameLiveBehavior
    const verified=neutral&&observations.length===4&&positive(job.model)
    const complete=verified&&observations.every(r=>r.roundTrip)
    actors.push({unit:job.unit,root:job.root,model:job.model,modelRead:positive(job.model),
      groups:job.clips.filter(c=>positive(c.path)).map(c=>c.group),
      ordinary:p.ordinary,probe:p.probe,neutral,complete,
      movement:verified&&observations.every(r=>r.movement!==null),
      callbacks:complete&&observations.filter(r=>r.listener).length===2&&
        observations.every(r=>!r.listener||r.outbound.callback!==null&&r.returning.callback!==null),
      blocked:[...new Set(observations.flatMap(r=>[r.outbound.reason,r.returning.reason]).filter(Boolean))],
      live:neutral&&jobs.every(t=>t.live),ordered:neutral&&jobs.every(t=>!t.events.different)})
  }
  return {actors,roundTrips:actors.filter(a=>a.complete).length,moves:actors.filter(a=>a.movement).length}
}

export function inspectDive(job,left,right){
  const a=inspect(job,left),b=inspect(job,right)
  return {owners:new Map([[a.id,job.unit]]),summary:{reference:a.summary,candidate:b.summary},
    describe(i){
      const r=left[i]
      if(!r||r.marker==='end')return
      const [stage,entity,n]=r.marker.split('|')
      const issued=stage==='clear'||stage==='order'
      const input={order:job.orders.findLast(o=>o[0]<+r.tick||issued&&o[0]===+r.tick)??null,frame:a.frames.get(+r.tick)}
      if(stage!=='point')return {entity,input}
      const path=[]
      for(let slot=+n;slot>=0;slot=job.parents[slot])path.unshift(slot)
      return {entity,slot:+n,path,input}
    }}
}
