import assert from 'node:assert/strict'

export const crashFields={
  spawn:'entity id layer x y z terrain',kill:'entity',gone:'entity',present:'entity',
  pose:'entity x y z w qx qy qz',
  point:'entity slot x y z forwardX forwardY forwardZ terrain',
  collision:'entity selector x y z'
}
export const crashProbes=['pose','point','collision']

function inspect(job,rows) {
  const {unit,probe,at,cap,slots,routes}=job
  assert.equal(job.field,'beach')
  const waterY=12
  const entity=rows[0].marker.split('|')[1]
  assert(/^[1-9]\d*$/.test(entity))
  const notices=[],sequence=[],observations=new Map(),crossings=new Map()
  const counts=new Map()
  const input={seed:job.seed,field:job.field,x:job.x,y:job.y,z:job.z,heading:job.heading,at}
  const description=new Map()
  let owner,body,killed=false,removed=false
  for(const [i,row] of rows.entries()){
    const [stage,key,...args]=row.marker.split('|')
    if(stage==='end'){
      assert.equal(i,rows.length-1)
      continue
    }
    assert(Object.hasOwn(crashFields,stage),stage)
    assert.equal(key,entity)
    assert.equal(args.length+1,crashFields[stage].split(' ').length,row.marker)
    const tick=+row.tick
    const numeric=stage==='spawn'?args.slice(2):stage==='collision'?args.slice(1):args
    assert(numeric.every(v=>v.trim()&&Number.isFinite(+v)),row.marker)
    if(crashProbes.includes(stage))assert(probe&&!removed)
    if(stage==='spawn'){
      assert.equal(i,0)
      assert.deepEqual(args.slice(0,2),[unit,'Air'])
      assert.deepEqual(args.slice(2,5).map(Number),[job.x,job.y,job.z])
      owner=new Map([[entity,unit]])
    }
    if(stage==='kill')killed=true
    if(stage==='gone'||stage==='present')removed=true
    if(stage==='pose')body=args.map(Number)
    const context={entity,input:{...input,body}}
    const counter=tick+'/'+stage
    const ordinal=counts.get(counter)??0
    counts.set(counter,ordinal+1)
    const slotKey=stage==='point'?args[0]:ordinal
    const index=stage==='gone'||stage==='present'?stage:counter+'/'+slotKey
    assert(!observations.has(index),row.marker)
    observations.set(index,{stage,i,row})
    if(stage==='collision'){
      const route=routes.find(t=>t.selector===args[0])
      assert(killed&&route,row.marker)
      notices.push({tick,selector:route.selector,slot:route.slot,xyz:args.slice(1).map(Number)})
      description.set(i,{...context,slot:route.slot,selector:route.selector,path:route.path})
      continue
    }
    if(stage==='point'){
      const slot=Number(args[0])
      const paths=routes.filter(t=>t.path.includes(slot)).map(t=>t.path.slice(0,t.path.indexOf(slot)+1))
      assert(paths.length,row.marker)
      const terrain=Number(args.at(-1))
      const height=Number(args[2])
      const groundClearance=Math.fround(height-terrain)
      const clearance=Math.fround(height-Math.max(waterY,terrain))
      if(clearance<0&&!crossings.has(slot)&&routes.some(t=>t.slot===slot))
        crossings.set(slot,{tick,slot,clearance})
      description.set(i,{...context,slot,path:paths[0],terrain,height,groundClearance,clearance})
    }else description.set(i,context)
    sequence.push([tick,stage,stage==='point'?args[0]:undefined])
  }
  // Callbacks may occur between scheduled samples. The trace comparator retains that order.
  let cursor=0
  const take=(tick,stage,key)=>assert.deepEqual(sequence[cursor++],[tick,stage,key])
  function sample(tick){
    if(!probe)return
    take(tick,'pose')
    for(const slot of slots)take(tick,'point',String(slot))
  }
  take(at,'spawn')
  sample(at)
  take(at,'kill')
  let gone=null
  for(let tick=at+1;tick<cap;tick++){
    if(sequence[cursor]?.[1]==='gone'&&sequence[cursor][0]===tick){
      take(tick,'gone')
      gone=tick
      break
    }
    sample(tick)
  }
  if(gone===null)take(cap-1,'present')
  assert.equal(cursor,sequence.length)
  return {owner,description,observations,summary:{entity,notices,gone,crossings:[...crossings.values()]}}
}

export function inspectCrash(job,left,right,difference) {
  const a=inspect(job,left),b=inspect(job,right)
  const stages={},points={}
  const keys=new Set([...a.observations.keys(),...b.observations.keys()])
  for(const key of keys){
    const x=a.observations.get(key),y=b.observations.get(key)
    const {stage,i}=x??y
    const info=x?a.description.get(i):b.description.get(i)
    const stats=stages[stage]??={rows:0,different:0,referenceOnly:0,candidateOnly:0}
    stats.rows++
    if(!y)stats.referenceOnly++
    if(!x)stats.candidateOnly++
    const point=stage==='point'?
      points[job.unit+'/'+info.slot]??={rows:0,different:0,first:null}:null
    if(point){
      point.rows++
      const surface=stages.surface??={rows:0,different:0,referenceOnly:0,candidateOnly:0}
      surface.rows++
      if(!x)surface.candidateOnly++
      if(!y)surface.referenceOnly++
      const other=y&&b.description.get(y.i)
      if(!x||!y||!Object.is(info.height,other.height)||!Object.is(info.terrain,other.terrain))
        surface.different++
    }
    if(x&&y&&x.row.tick===y.row.tick&&x.row.marker===y.row.marker)continue
    stats.different++
    if(point){
      point.different++
      point.first??={...difference(job,stage,i,x?.row,y?.row),id:job.unit,...info}
    }
  }
  return {owners:a.owner,describe:i=>a.description.get(i)??b.description.get(i),points,stages,
    summary:{reference:a.summary,candidate:b.summary}}
}
