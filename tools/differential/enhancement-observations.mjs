import assert from 'node:assert/strict'

export const enhancementFields={
  spawn:'entity id army x y z',issue:'entity enhancement',clear:'entity',stop:'entity',
  work:'entity progress installed vision omni',supply:'entity mass energy massUsage energyUsage',
  event:'entity callback enhancement',
}
export const enhancementProbes=['work','supply','event']
const hooks=['OnWorkBegin','OnWorkFail','CreateEnhancement']
const finite=values=>values.every(s=>s.trim() && Number.isFinite(+s))

// The sample for tick t precedes commands at t. Keep each operation
// dependent on its own evidence, not on a successful later operation.
export function classifyEnhancement(job,samples) {
  const {enabled,start,clear,retry,remove,cap,base,effect}=job
  const idle=s=>!s.installed && s.control===base && s.omni===job.omniBase && s.progress===0
  const active=s=>s.installed && s.control===effect && s.omni===job.omniEffect
  const partial=s=>s.progress>0 && s.progress<1
  const stable=(rows,check)=>rows.length>=2 && rows.slice(-2).every(check)
  const valid=(row,t)=>row?.tick===t && typeof row.installed==='boolean' &&
    Number.isFinite(row.progress) && row.progress>=0 && row.progress<=1 &&
    Number.isFinite(row.control) && Number.isFinite(row.omni)
  function range(from,to) {
    const rows=[]
    for(let t=from;t<=to;t++) {
      const row=samples.get(t)
      if(!valid(row,t))return null
      rows.push(row)
    }
    return rows
  }
  const initial=range(5,enabled?start:cap-2)
  const baseline=initial?.every(idle) ?? false
  const result={baseline,firstWork:null,interrupted:null,restarted:null,applied:null,removed:null}
  if(!enabled || !baseline)return result
  const attempt=range(start+1,clear)
  const reset=range(clear+1,retry)
  const work=range(retry+1,remove)
  const undo=range(remove+1,cap-2)
  if(attempt)result.firstWork=attempt.find(partial)?.tick ?? null
  if(reset && attempt && partial(attempt.at(-1)) && [...attempt,...reset].every(s=>!s.installed) && stable(reset,idle))
    result.interrupted=reset.find(idle).tick
  if(work && reset && stable(reset,idle)) {
    const first=work.find(partial)
    if(first && result.interrupted)result.restarted=first.tick
    const applied=work.find(active)
    if(first && applied && first.tick<applied.tick && stable(work,active))result.applied=applied.tick
  }
  if(result.applied && undo && stable(undo,idle))result.removed=undo.find(idle).tick
  return result
}

function validate(job,rows) {
  let i=0
  const owners=new Map()
  const take=(t,kind,...expected)=>{
    const row=rows[i++]
    assert.equal(row?.tick,String(t),'missing '+kind+' at '+t)
    const [stage,...args]=row.marker.split('|')
    assert.equal(kind,stage)
    assert.equal(args.length,enhancementFields[stage]?.split(' ').length ?? 0,row.marker)
    assert.deepEqual(args.slice(0,expected.length),expected.map(String))
    return args.slice(expected.length)
  }
  for(const [unit,x,z] of job.spawns) {
    const [entity,...args]=take(5,'spawn')
    assert.match(entity,/^\d+$/)
    assert(!owners.has(entity))
    owners.set(entity,unit)
    assert.deepEqual(args,[unit,'1',String(x),'16',String(z)])
  }
  const [actor]=owners.keys()
  for(let t=5;t<job.cap-1;t++) {
    if(job.probe) {
      const [progress,installed,vision,omni]=take(t,'work',actor)
      assert(finite([progress,vision,omni]) && +progress>=0 && +progress<=1,'invalid unit observation')
      assert(['true','false'].includes(installed))
      assert(finite(take(t,'supply',actor)),'missing economy sample')
    }
    for(const [tick,command,...args] of job.orders)if(t===tick)take(t,command,actor,...args)
  }
  take(job.cap-1,'end')
  assert.equal(i,rows.length)
  return {owners,actor}
}

function read(job,rows,actor,strict) {
  const samples=new Map(), callbacks=[]
  for(const row of rows) {
    const tick=+row.tick
    const [kind,entity,...args]=row.marker.split('|')
    if(kind==='work') {
      const [progress,installed,vision,omni]=args
      if(entity!==actor || samples.has(tick) || args.length!==4 || !finite([progress,vision,omni]) ||
         !['true','false'].includes(installed))samples.set(tick,null)
      else samples.set(tick,{tick,installed:installed==='true',progress:+progress,control:+vision,omni:+omni})
    }
    if(kind==='event') {
      const [name,item]=args
      if(strict)assert(job.probe && entity===actor && args.length===2 && hooks.includes(name) &&
        [job.item,job.undo].includes(item) && tick>=job.start && tick<job.cap-1)
      callbacks.push({tick,entity,name,item})
    }
  }
  if(!job.probe)return null
  return {...classifyEnhancement(job,samples),callbacks}
}

const behavior=r=>/^(work|event|issue|clear|stop)\|/.test(r.marker)

// Keep timing and values within an operation distinct from later work.
// A dropped callback does not shift the keys for all subsequent ticks.
function compareWindow(job,actor,left,right,from,to,difference) {
  function group(rows) {
    const map=new Map()
    let tick,position
    for (const [i,r] of rows.entries()) {
      if(+r.tick<from || +r.tick>to || !behavior(r))continue
      if(tick!==r.tick) { tick=r.tick; position=0 }
      const key=r.tick+'|'+r.marker.split('|',1)[0]
      if(!map.has(key))map.set(key,[])
      map.get(key).push({...r,i,position:position++})
    }
    return map
  }
  const a=group(left),b=group(right)
  const counts={rows:0,different:0,first:null}
  for(const key of new Set([...a.keys(),...b.keys()])) {
    const x=a.get(key)??[], y=b.get(key)??[]
    for(let j=0;j<Math.max(x.length,y.length);j++) {
      counts.rows++
      const same=x[j]?.marker===y[j]?.marker
      if(same && x[j].position===y[j].position)continue
      counts.different++
      const row=x[j]??y[j]
      if(!counts.first || +row.tick<counts.first.tick)counts.first={
        ...difference(job,key.split('|')[1],row.i,x[j],y[j]),entity:actor,id:job.actor,
        ...(same?{field:'order'}:{}),
        input:{item:job.item,from,to},
      }
    }
  }
  return counts
}

export function inspectEnhancement(job,left,right,difference) {
  const {owners,actor}=validate(job,left.filter(r=>!r.marker.startsWith('event|')))
  const reference=read(job,left,actor,true)
  const candidate=read(job,right,actor,false)
  const operations={}
  if(job.probe && job.enabled) {
    const windows={interrupted:[job.start,job.retry-1],restarted:[job.retry,Math.max(
        reference.restarted ?? job.retry,candidate.restarted ?? job.retry)],
      applied:[job.retry,job.remove],removed:[job.remove,job.cap-2]}
    for(const [name,[from,to]] of Object.entries(windows)) {
      const seen=reference[name]!==null || candidate[name]!==null
      if(!seen)continue
      const counts=compareWindow(job,actor,left,right,from,to,difference)
      if(!counts.different && reference[name]!==candidate[name])
        Object.assign(counts,compareWindow(job,actor,left,right,5,to,difference))
      operations[name]=counts
    }
  }
  return {owners,enhancement:{actor,reference,candidate,operations}}
}

export function activateEnhancement(job,events,add) {
  if(!job.probe || !job.enabled)return
  const {operations}=events.enhancement
  add(job.actor,'interruption','work','partial enhancement cancelled',operations.interrupted ?? null)
  add(job.actor,'interruption','work','fresh work after cancellation',operations.restarted ?? null)
  add(job.actor,'enhancement','work',job.item+' installed with vision and omni',operations.applied ?? null)
  add(job.actor,'enhancement','work',job.undo+' restored vision and omni',operations.removed ?? null)
  add(job.actor,'intel','work','enhanced vision and omni',operations.applied ?? null)
}
