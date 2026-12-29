import assert from 'node:assert/strict'

export const serviceFields={
  spawn:'entity id army x y z',damage:'entity health',space:'massRemoved mass',
  order:'entity lane target',skip:'entity lane',clear:'entity lane',
  site:'entity lane army health',
  eco:'mass energy massIncome energyIncome massUse energyUse',
  work:'entity lane focus repairing reclaiming capturing progress health targetProgress army',
  pose:'entity x y z w qx qy qz',point:'entity slot x y z forwardX forwardY forwardZ',
}
export const serviceProbes=['eco','work','pose','point']

export function describeService(job,rows) {
  const contexts=new Map()
  return i=>{
    if(!rows[i]) return
    const [stage,entity,lane,focus,repair,reclaim,capture,progress]=rows[i].marker.split('|')
    if(!serviceProbes.includes(stage)) return
    if(stage==='eco') return {input:{army:1}}
    if(stage==='work') contexts.set(entity,{lane:+lane,focus,repair,reclaim,capture,progress})
    const slot=stage==='point' ? +lane : undefined
    return {entity,slot,selector:slot===job.route.at(-1)?job.selector:undefined,input:contexts.get(entity)}
  }
}

// Validate the original trial. Candidate differences are compared in order
// by the existing marker comparator, including omissions and changed entities.
export function validateService(job,rows) {
  const {actor,target,start,clear,resume,cap,probe,route}=job
  let index=0
  const owners=new Map(),units=[],sites=[],active=[false,false,false]
  const numeric=values=>assert(values.every(x=>x.trim() && Number.isFinite(+x)))
  const take=(t,stage,...expected)=>{
    const row=rows[index++]
    assert.equal(row?.tick,String(t),'missing '+stage+' at '+t)
    const [key,...args]=row.marker.split('|')
    assert.equal(key,stage)
    assert.equal(args.length,serviceFields[key]?.split(' ').length??0,row.marker)
    assert.deepEqual(args.slice(0,expected.length),expected.map(String))
    return args.slice(expected.length)
  }
  function spawn(id,army,x,i) {
    const [entity,...p]=take(5,'spawn')
    assert.match(entity,/^\d+$/)
    assert(!owners.has(entity))
    owners.set(entity,id)
    assert.deepEqual(p,[id,String(army),String(x),'16',String(76+20*i)])
    return entity
  }
  for(let i=0;i<3;i++) units.push(spawn(actor,1,96,i))
  for(let i=0;i<3;i++) sites.push(spawn(target,i===2?2:1,100,i))
  take(5,'damage',sites[0],300)
  const space=take(5,'space')
  numeric(space)
  assert(+space[0]>0 && +space[1]>=0)
  const samples=[[],[],[]]
  let spent=false,paid=false
  for(let t=5;t<cap-1;t++) {
    if(t===start || t===resume) {
      if(t===resume) active.fill(false)
      for(let i=0;i<3;i++) take(t,'order',units[i],i+1,sites[i])
    }
    if(t===clear) {
      if(probe) assert(active.every(Boolean),'order never started before clear')
      for(let i=0;i<3;i++) take(t,'clear',units[i],i+1)
    }
    if([5,start+10,cap-2,resume-1].includes(t)) {
      for(let i=0;i<3;i++){
        const [id,lane,army,hp]=take(t,'site')
        assert.equal(+lane,i+1)
        numeric([id,army,hp])
        if(t===5) assert.deepEqual([id,+army,+hp],[sites[i],i===2?2:1,i===0?300:600])
        if(t===cap-2) {
          if(i===0) assert.deepEqual([id,army,hp],[sites[0],'1','600'])
          if(i===1) assert.deepEqual([id,army,hp],['-1','-1','-1'])
          if(i===2) {
            assert(+id>=0 && !units.includes(id) && !sites.slice(0,2).includes(id))
            assert.equal(army,'1')
            assert.equal(hp,'600')
            owners.set(id,target)
          }
        }
      }
    }
    if(!probe) continue
    const eco=take(t,'eco')
    numeric(eco)
    if(+eco[4]>0 && +eco[5]>0) spent=true
    for(let i=0;i<3;i++){
      const [focus,...w]=take(t,'work',units[i],i+1)
      const flags=w.slice(0,3),[progress,hp,original,army]=w.slice(3).map(Number)
      numeric([focus,...w.slice(3)])
      assert(flags.every((f,j)=>f==='false'||(f==='true' && i===j)))
      const working=flags[i]==='true'
      if(focus!=='-1'){
        assert.equal(focus,sites[i])
        assert(working)
        active[i]=true
      }
      if(t<start || (t>=clear && t<=resume) || t===cap-2) {
        assert(!working && focus==='-1' && progress===0)
      }
      if(i===1 && working && hp===-1 && progress>0 && +eco[2]>1) paid=true
      if(hp<0) assert.deepEqual([hp,original,army],[-1,-1,-1])
      else assert.equal(army,i===2?2:1)
      samples[i].push({t,working,hp,progress})
      numeric(take(t,'pose',units[i]))
      for(const slot of route) numeric(take(t,'point',units[i],slot))
    }
  }
  take(cap-1,'end')
  assert.equal(index,rows.length)
  if(probe) {
    assert(active.every(Boolean) && spent && paid,'missing work, cost or reclaim income')
    const [repair,reclaim,capture]=samples
    assert(repair.some(x=>x.working && x.progress>0.5 && x.hp>300 && x.hp<600))
    assert(reclaim.some(x=>x.working && x.hp>0 && x.hp<600))
    assert(capture.some(x=>x.working && x.progress>0.9))
    assert.deepEqual(samples.map(v=>v.at(-1).hp),[600,-1,-1])
    if(clear!==undefined){
      for(const lane of samples){
        const gap=lane.filter(r=>r.t>=clear && r.t<=resume)
        assert.equal(new Set(gap.map(r=>r.hp)).size,1)
        assert(gap[0].hp>0)
      }
      assert(repair[clear-5].hp>300 && reclaim[clear-5].hp<600)
      assert(capture.some(r=>r.t<clear && r.progress>0))
      assert.equal(capture.find(r=>r.t>resume && r.working).progress,0)
    }
  }
  return owners
}
