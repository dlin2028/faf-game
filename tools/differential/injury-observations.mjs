import assert from 'node:assert/strict'

export const injuryFields={
  spawn:'entity id army x y z maximum',hit:'entity phase source damageType amount before',
  result:'entity phase health dead gone',follow:'entity phase health dead gone',skip:'entity phase',
  gone:'entity',site:'entity units reclaimables',status:'entity health progress dead',
  pose:'entity x y z w qx qy qz seconds rate duration',point:'entity slot x y z forwardX forwardY forwardZ',
  stage:'entity callback',read:'entity method selector x y z'
}
export const injuryProbes=['status','pose','point','stage','read']

// Never credit a hit just because its input was scheduled. Keep attempted
// damage, HP loss, death, wreck creation and removal independently visible.
export function injuryFacts(job,rows) {
  const byId=new Map()
  for(const {tick,marker} of rows){
    const [stage,entity,key,...args]=marker.split('|')
    if(stage==='spawn'){
      byId.set(entity,{entity,id:key,maxHp:+args[4],injure:{},lethal:{},callbacks:[],reads:0})
      continue
    }
    const actor=byId.get(entity)
    if(!actor) continue
    const phase=key==='injure'||key==='lethal'?actor[key]:null
    if(stage==='hit' && phase) Object.assign(phase,{sent:+tick,before:+args[3],amount:+args[2]})
    if(stage==='skip' && phase) phase.skipped=+tick
    if((stage==='result'||stage==='follow') && phase) {
      const hp=args[0]==='-'?null:+args[0]
      phase[stage]={tick:+tick,hp,dead:args[1]==='true',gone:args[2]==='true'}
    }
    if(stage==='gone') actor.gone=+tick
    if(stage==='stage') actor.callbacks.push({tick:+tick,name:key})
    if(stage==='read') actor.reads++
    if(stage==='site') actor.site={tick:+tick,units:+key,reclaimables:+args[0]}
  }
  return [...byId.values()].map((a,i)=>{
    const {injure:h,lethal:k}=a
    const nonlethal=h.sent!==undefined && h.result?.dead===false && h.follow?.dead===false
    const injured=nonlethal && [h.result,h.follow].some(r=>r.hp!==null && r.hp>0 && r.hp<h.before)
    const killed=k.sent!==undefined && (k.result?.dead===true || k.follow?.dead===true)
    return {...a,index:i,nonlethal,injured,killed,removed:a.gone!==undefined,
      initialShortfall:h.sent!==undefined && h.before<a.maxHp,
      onDamage:job.probe?a.callbacks.filter(x=>x.name==='OnDamage').length:null,
      wreckCallback:job.probe?a.callbacks.some(x=>x.name==='CreateWreckage'):null}
  })
}

export function validateInjury(job,rows) {
  const facts=injuryFacts(job,rows)
  assert.equal(facts.length,job.actors.length)
  const owners=new Map(facts.map(a=>[a.entity,a.id]))
  const finite=xs=>assert(xs.every(x=>x.trim() && Number.isFinite(+x)))
  let index=0,source
  function take(t,stage,...expected) {
    const row=rows[index++]
    assert.equal(row?.tick,String(t),'missing '+stage+' at '+t)
    const [k,...data]=row.marker.split('|')
    assert.equal(k,stage)
    assert.equal(data.length,injuryFields[stage]?.split(' ').length??0,row.marker)
    assert.deepEqual(data.slice(0,expected.length),expected.map(String))
    return data.slice(expected.length)
  }
  function callbacks(t){
    if(!job.probe) return
    while(rows[index]?.tick===String(t)){
      const [key,entity]=rows[index].marker.split('|')
      if(key!=='stage' && key!=='read') return
      assert(owners.has(entity))
      if(key==='stage'){
        const [name]=take(t,'stage',entity)
        assert(['OnDamage','OnKilled','CreateWreckage','OnDestroy'].includes(name))
      } else {
        const [method,selector,...xyz]=take(t,'read',entity)
        assert(['position','xyz'].includes(method) && selector.length)
        finite(xyz)
      }
    }
  }
  for(const {entity,id,index:i,maxHp} of facts) {
    assert.equal(id,job.actors[i].id)
    assert.match(entity,/^\d+$/)
    assert(Number.isFinite(maxHp) && maxHp>0)
    const cell=job.actors[i].cell??i
    const [hp]=take(5,'spawn',entity,id,1,64+40*(cell%4),16,84+40*Math.floor(cell/4))
    assert.equal(+hp,maxHp)
  }
  function observe(t,stage,entity,phase){
    const [hp,dead,gone]=take(t,stage,entity,phase)
    for(const x of [dead,gone])assert(['true','false'].includes(x))
    if(gone==='true') assert(hp==='-' && dead==='true')
    else finite([hp])
  }
  for(let t=5;t<job.cap-1;t++){
    callbacks(t)
    for(const actor of facts){
      const {entity,index:i,maxHp,gone}=actor
      const first=job.start+job.stride*(job.actors[i].cell??i)
      for(const phase of job.passive?[]:['injure','lethal']){
        const h=actor[phase],at=phase==='injure'?first:first+job.span
        if(t===at){
          if(h.skipped!==undefined) take(t,'skip',entity,phase)
          else {
            const [who,type,amount,before]=take(t,'hit',entity,phase)
            source??=who
            assert.equal(who,source)
            assert.match(who,/^\d+$/)
            assert.equal(type,'Normal')
            finite([amount,before])
            assert.equal(+amount,phase==='injure'?Math.max(1,Math.floor(maxHp*0.6)):+before+1)
            callbacks(t)
            observe(t,'result',entity,phase)
          }
        }
        if(t===at+1) observe(t,'follow',entity,phase)
      }
      if(t===gone) take(t,'gone',entity)
      if(job.probe && (gone===undefined || t<gone)){
        const [hp,progress,dead]=take(t,'status',entity)
        finite([hp,progress])
        assert(['true','false'].includes(dead))
        const pose=take(t,'pose',entity)
        finite(pose.slice(0,7))
        if(pose[7]==='-') assert.deepEqual(pose.slice(7),['-','-','-'])
        else finite(pose.slice(7))
        for(const slot of job.actors[i].route) finite(take(t,'point',entity,slot))
      }
      if(t===job.cap-2) {
        const counts=take(t,'site',entity)
        assert(counts.every(n=>/^\d+$/.test(n)))
      }
    }
    callbacks(t)
  }
  take(job.cap-1,'end')
  assert.equal(index,rows.length)
  return owners
}

export function describeInjury(job,rows) {
  const bindings=new Map(rows.filter(r=>r.marker.startsWith('spawn|')).map((r,i)=>
    [r.marker.split('|')[1],job.actors[i]]))
  const state=new Map()
  return i=>{
    if(!rows[i]) return
    const [stage,entity,key,...args]=rows[i].marker.split('|')
    const actor=bindings.get(entity)
    if(!actor) return
    if(stage==='hit')state.set(entity,{phase:key,amount:args[2],before:args[3]})
    if(!injuryProbes.includes(stage))return
    const input={...state.get(entity)}
    if(stage==='pose') [input.seconds,input.rate,input.duration]=args.slice(-3)
    if(stage==='stage') input.callback=key
    if(stage==='read') input.method=key
    const slot=stage==='point'?+key:stage==='read' && /^\d+$/.test(args[0])?+args[0]:undefined
    const selector=stage==='read'?args[0]:slot===actor.route.at(-1)?actor.selector:undefined
    return {entity,slot,selector,input}
  }
}
