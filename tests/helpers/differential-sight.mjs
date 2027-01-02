import assert from 'node:assert/strict'

// Expand recorded contacts in each observer window without filling a gap
// between separate sightings. Require a reading at every window boundary.
function contacts(observers,positions,transitions){
  const spans=new Map()
  let at=0
  for(const observer of observers)for(const [i,x]of positions.entries()){
    const start=+observer.arrival, end=+observer.windowEnd
    let tick=start, flags
    while(tick<=end){
      const r=transitions[at++]
      assert(r,'missing contact transition')
      assert.deepEqual([r.index,r.id,r.entity,+r.target,+r.offset,+r.tick],
        [observer.index,observer.id,observer.entity,i+1,x-328,tick])
      const values=[r.present,r.seen,r.radar].map(v=>{
        assert(v==='0'||v==='1')
        return v==='1'
      })
      assert(values[0]||!(values[1]||values[2]))
      if(flags)assert.notDeepEqual(values,flags)
      flags=values
      const next=transitions[at]
      const until=next?.index===r.index&&next.target===r.target?+next.tick:end+1
      assert(Number.isInteger(until)&&until>tick&&until<=end+1)
      for(;tick<until;tick++){
        const key=tick+'/'+r.target
        assert(!spans.has(key))
        spans.set(key,values)
      }
    }
  }
  assert.equal(at,transitions.length)
  return spans
}

// Expand each inclusive interval exactly once. Decimal fields retain
// the measured serialization even when two strings round to the same float.
export function sightMarkers({observers,bodies,positions,cap=1500,transitions,products},probe,reduced=false){
  const spans=probe&&transitions?contacts(observers,positions,transitions):null
  const poses=new Map()
  for(const r of bodies){
    const body=[r.X,r.Y,r.Z,r.W,r.QX,r.QY,r.QZ]
    assert(body.every(s=>s.length&&Number.isFinite(+s)))
    assert(+r.firstTick<=+r.lastTick)
    for(let t=+r.firstTick;t<=+r.lastTick;t++){
      const key=[t,r.kind,r.index,r.entity,r.id].join('/')
      assert(!poses.has(key))
      poses.set(key,body)
    }
  }
  assert.equal(poses.size,3*(cap-1-5)+18*observers.length)
  const list=[]
  const add=(tick,...values)=>list.push({tick:String(tick),marker:values.join('|')})
  const targets=bodies.filter(t=>t.kind==='target'&&t.firstTick==='5')
  assert.deepEqual(targets.map(t=>+t.X),positions)
  for(const t of targets)add(5,'target',t.index,t.entity,t.id,'Land')
  if(products)assert.equal(products.length,observers.length)
  let watcher
  for(let tick=5;tick<cap-1;tick++){
    const body=(kind,r)=>{
      const key=[tick,kind,r.index,r.entity,r.id].join('/')
      const value=poses.get(key)
      assert(poses.delete(key),key)
      return value
    }
    const next=observers.find(w=>+w.arrival===tick)
    if(next){
      watcher=next
      add(tick,'observe',next.entity,next.index,next.id,'Land')
      if(products){
        const r=products[+next.index-1]
        assert.deepEqual([+r.tick,r.entity,r.index],[tick,next.entity,next.index])
        add(tick,'product',r.entity,r.index,r.child,r.type,r.linked,r.count)
      }
    }
    if(tick===+watcher?.removed)add(tick,'remove',watcher.entity,watcher.index)
    if(!probe)continue
    const changed=reduced&&watcher?.index==='1'
    if(changed)assert.equal(watcher.id,'dalk003')
    if(tick<+watcher?.removed)add(tick,'observer',watcher.entity,true,changed?4:watcher.radius,...body('observer',watcher))
    for(const t of targets){
      const key=['near','middle','far'][+t.index-1]
      const seen=Boolean(watcher&&!changed&&tick>=+watcher[key+'Acquire']&&tick<=+watcher[key+'Last'])
      let flags=[seen,seen,false]
      if(spans&&watcher){
        const id=tick+'/'+t.index
        flags=spans.get(id)
        assert(spans.delete(id))
      }
      add(tick,'sight',watcher?.entity??-1,t.index,t.entity,...flags,...body('target',t))
    }
  }
  if(probe)assert.equal(poses.size,0)
  if(spans)assert.equal(spans.size,0)
  add(cap-1,'end')
  return list
}
