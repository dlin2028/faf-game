import assert from 'node:assert/strict'
import {inspectLocks,lockFields,lockProbes} from './plant-lock-observations.mjs'

const construction={
  spawn:'entity unit x y z', build:'entity unit allowed site', guard:'entity target',
  supply:'entity mass incomeMass requestedMass energy incomeEnergy requestedEnergy',
  walker:'entity unit x y z', progress:'entity x y z progress building',
  obstacle:'entity unit x y z prior', move:'entity x y z', census:'entity count',
  body:'entity x y z w qx qy qz', point:'entity slot x y z forwardX forwardY forwardZ terrain',
  contact:'entity selector slot offsetX offsetY offsetZ x y z terrain', unobserved:'entity selector'
}
export const plantFields={...construction,...lockFields}
export const plantProbes=['body','point','contact','unobserved',...lockProbes]

function collect(job,rows){
  const owners=new Map(), calls=[], poses=new Map(), starts=[], guards=[]
  const summary={start:null,move:null,travel:null,obstacle:null,progress:0,supplies:0,
    changes:[],contacts:{},unobserved:[],bodies:0,points:0,phase:{sampled:0,sameTick:0,nextTick:0}}
  let walker,expectedSlot=0,bodyTick=-1,latest=-1
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
  for(const row of rows.slice(0,-1)){
    const t=+row.tick,[stage,entity,...v]=row.marker.split('|')
    assert(Object.hasOwn(construction,stage)&&t<job.cap-1,row.marker)
    const keys=plantFields[stage].split(' ').slice(1)
    assert.equal(keys.length,v.length,row.marker)
    assert(/^\d+$/.test(entity))
    for(const [i,key] of keys.entries()){
      if(['unit','selector'].includes(key))assert(v[i])
      else if(['building','allowed','site'].includes(key))assert(['true','false'].includes(v[i]))
      else assert(v[i]&&Number.isFinite(+v[i]),row.marker)
    }
    if(plantProbes.includes(stage))assert(job.probe)
    if(expectedSlot)assert.equal(stage,'point')
    if(['spawn','walker','obstacle'].includes(stage)){
      assert(!owners.has(entity))
      owners.set(entity,v[0])
    }
    if(stage==='spawn'){
      const [dx,dz]=job.helpers[starts.length]
      assert.deepEqual([t,v[0],...v.slice(1).map(Number)],[5,job.builder,job.site[0]+dx,job.site[1],job.site[2]+dz])
      starts.push(entity)
    }else if(stage==='supply'){
      assert(job.grant)
      assert.deepEqual([t,entity],[++summary.supplies*10,starts[0]])
    }else if(stage==='build'){
      assert(!summary.order)
      assert.deepEqual([t,entity,v[0]],[job.build,starts[0],job.unit])
      summary.order=v.slice(1)
    }else if(stage==='guard'){
      assert.deepEqual([t,entity,v[0]],[job.assist,starts[guards.length+1],starts[0]])
      guards.push(entity)
    }else if(stage==='walker'){
      assert(!walker&&v[0]===job.unit)
      walker=entity
      summary.start=t
    }else if(stage==='obstacle'){
      assert(walker&&!summary.obstacle&&v[0]===job.scout)
      summary.obstacle={tick:t,entity,xyz:v.slice(1,4).map(Number),prior:+v[4]}
    }else{
      assert.equal(entity,walker)
      if(stage==='progress'){
        assert(t>latest&&+v[3]>=0&&+v[3]<=1)
        latest=t
        summary.progress=+v[3]
        if(summary.move&&!summary.travel&&distance(v,job.site)>0)summary.travel=t
      }else if(stage==='move'){
        assert(t===latest&&summary.progress>=1&&!summary.move)
        summary.move=t
      }else if(stage==='census'){
        assert(summary.obstacle&&Number.isInteger(+v[0])&&+v[0]>=0)
        if(summary.changes.at(-1)?.count!==+v[0])summary.changes.push({tick:t,count:+v[0]})
      }else if(stage==='body'){
        assert(t===latest&&t>bodyTick&&summary.progress>=0.95)
        bodyTick=t
        summary.bodies++
        expectedSlot=1
      }else if(stage==='point'){
        assert(t===bodyTick&&job.controls[expectedSlot-1]?.slot===+v[0])
        expectedSlot=expectedSlot===job.controls.length?0:expectedSlot+1
        poses.set(t+'/'+v[0],v.slice(1,4).join('|'))
        summary.points++
      }else if(stage==='contact'){
        const {slot,name}=job.controls.find(c=>c.slot===+v[1])
        assert(v[0]===name||v[0]===String(slot))
        const xyz=v.slice(5,8)
        const item=summary.contacts[slot]??={selector:v[0],first:t,total:0}
        item.total++
        if(summary.obstacle&&distance(xyz,summary.obstacle.xyz)<=1)item.firstNear??=t
        calls.push({t,slot,xyz:xyz.join('|')})
      }else if(stage==='unobserved')summary.unobserved.push({tick:t,selector:v[0]})
    }
  }
  assert.equal(expectedSlot,0)
  assert.equal(starts.length,job.helpers.length)
  assert.deepEqual(guards,starts.slice(1))
  assert(summary.order)
  assert.equal(summary.supplies,job.grant?Math.floor((job.cap-2)/10):0)
  for(const {t,slot,xyz} of calls){
    const a=poses.get(t+'/'+slot),b=poses.get((t+1)+'/'+slot)
    if(a&&b){
      summary.phase.sampled++
      if(a===xyz)summary.phase.sameTick++
      if(b===xyz)summary.phase.nextTick++
    }
  }
  return {owners,summary}
}

export function inspectPlant(job,left,right){
  if(job.label==='locks')return inspectLocks(job,left,right,collect)
  const {owners,summary:reference}=collect(job,left)
  const {summary:candidate}=collect(job,right)
  const describe=i=>{
    const [stage,entity,a,b]=(left[i]??right[i]).marker.split('|')
    const input={site:job.site,order:job.build,move:reference.move,obstacle:reference.obstacle}
    if(stage!=='point'&&stage!=='contact')return {entity,input}
    const slot=+(stage==='point'?a:b)
    const controls=new Map(job.controls.map(c=>[c.slot,c]))
    const path=[]
    for(let n=slot;n>=0;n=controls.get(n).parent)path.unshift(n)
    return {entity,slot,selector:stage==='point'?controls.get(slot).name:a,path,input}
  }
  return {owners,describe,summary:{reference,candidate}}
}

export function activatePlant(job,events,add){
  const {reference:a,candidate:b}=events.plant
  if(a.start&&b.start)add(job.builder,'construction','progress','assisted construction through observed progress')
  if(a.supplies&&b.supplies)add(job.builder,'economy','supply','pre-grant mass and energy')
  if(a.travel&&b.travel)add(job.unit,'movement','progress','displacement after completion')
  if(a.obstacle&&b.obstacle)add(job.scout,'destruction','census','local reclaimable counts after commanded death')
  if(a.points&&b.points)for(const {slot} of job.controls)
    add(job.unit,'attachment','point','post-build slot '+slot,events.points[job.unit+'/'+slot])
  if(a.locks&&b.locks){
    if(a.locks.shooters&&b.locks.shooters)add(job.enemy,'stimulus','attack','ordinary entity orders after completion')
    if(job.targets.some(slot=>a.locks.poll[slot]&&b.locks.poll[slot]))
      add(job.enemy,'targeting','lock','observed weapon targets during activation')
    if(a.locks.births&&b.locks.births)add(job.enemy,'weapons','birth','returned projectile pose and target position')
  }
  if(Object.keys(a.contacts).length&&Object.keys(b.contacts).length)
    add(job.unit,'collision','contact','animation collision callbacks with queried world positions')
}
