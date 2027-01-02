import assert from 'node:assert/strict'

// Expand each inclusive interval exactly once. Decimal fields retain
// the measured serialization even when two strings round to the same float.
export function sightMarkers({observers,bodies,positions},probe,reduced=false){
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
  assert.equal(poses.size,3*(1499-5)+18*observers.length)
  const list=[]
  const add=(tick,...values)=>list.push({tick:String(tick),marker:values.join('|')})
  const targets=bodies.filter(t=>t.kind==='target'&&t.firstTick==='5')
  assert.deepEqual(targets.map(t=>+t.X),positions)
  for(const t of targets)add(5,'target',t.index,t.entity,t.id,'Land')
  let watcher
  for(let tick=5;tick<1499;tick++){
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
    }
    if(tick===+watcher?.removed)add(tick,'remove',watcher.entity,watcher.index)
    if(!probe)continue
    const changed=reduced&&watcher?.index==='1'
    if(changed)assert.equal(watcher.id,'dalk003')
    if(tick<+watcher?.removed)add(tick,'observer',watcher.entity,true,changed?4:watcher.radius,...body('observer',watcher))
    for(const t of targets){
      const key=['near','middle','far'][+t.index-1]
      const seen=Boolean(watcher&&!changed&&tick>=+watcher[key+'Acquire']&&tick<=+watcher[key+'Last'])
      add(tick,'sight',watcher?.entity??-1,t.index,t.entity,seen,seen,false,...body('target',t))
    }
  }
  if(probe)assert.equal(poses.size,0)
  add(1499,'end')
  return list
}
