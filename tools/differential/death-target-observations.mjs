import assert from 'node:assert/strict'
import { deathAction, deathPath, dropPlan } from './death-target.mjs'
import { fields, validateSink } from './observations.mjs'
import { inspectCargo } from './cargo-observations.mjs'

const words=values=>values.map(v=>{
  assert(v.trim()&&Number.isFinite(Math.fround(+v)))
  const b=Buffer.alloc(4)
  b.writeFloatBE(+v)
  return b.toString('hex')
}).join(' ')

function pose(job,tick,v) {
  const input={tick,group:job.group,body:words(v.slice(0,7))}
  const clock=v.slice(7,10)
  if(clock.every(x=>x==='-'))return input
  input.clock=words(clock)
  const {frames,secondsBits}=deathAction(job.group)
  assert.equal(words([clock[2]]),secondsBits)
  input.phase=Math.fround(+clock[0]*Math.fround((frames-1)/+clock[2]))
  return input
}

export function deathActor(job,row) {
  const [stage,a,b]=row.marker.split('|')
  if(job.group===309){
    if(stage==='random')return {entity:undefined,id:undefined}
    const plane=stage==='move'||stage==='kill'||stage==='spawn'&&a==='1'
    return plane?{entity:'1',id:job.partner}:{entity:'2',id:job.unit}
  }
  if(stage==='spawn')return {entity:b,id:a}
  return {entity:a,id:stage==='attack'||stage==='binding'?job.partner:job.unit}
}

function inspectDrop(job,rows) {
  const plan=dropPlan(job)
  const owners=validateSink(plan,rows)
  const cargo=inspectCargo(plan,rows,rows).reference
  const facts={cargo,draws:0,reads:0,callbacks:[]}
  let current
  const contexts=rows.map(row=>{
    const tick=+row.tick
    const [key,a,b,...v]=row.marker.split('|')
    const actor=deathActor(job,row)
    if(key==='random')facts.draws++
    if(key==='stage')facts.callbacks.push({tick,name:a})
    if(key==='read')facts.reads++
    if(key==='rider') {
      current=pose(job,tick,v.slice(2))
      current.layer=v[1]
      current.fold=v.slice(12)
    }
    if(key==='control')return {...actor,slot:+b,path:deathPath(+b),input:current}
    return actor
  })
  return {facts,owners,describe:i=>contexts[i]}
}

function inspectAir(job,rows) {
  const guide=job.partner==='xsa0203'
  const spawns=[[job.partner,'Air',112,guide?26:34,42],[job.unit,'Land',116,16,96],['uel0105','Land',104,16,90]]
  const owners=new Map(),contexts=[],shots=[],empty=[],bindings=[],flights=[]
  const victim=rows[1]?.marker.split('|')[2],shooter=rows[0]?.marker.split('|')[2]
  let pending,attacked=false,killed=false,gone,current
  let next=guide?45:23,lastFlight=0
  for(const [i,row] of rows.entries()){
    const [stage,...v]=row.marker.split('|')
    const tick=+row.tick,[a,b]=v
    const context=contexts[i]=deathActor(job,row)
    if(stage==='end'){
      assert.equal(i,rows.length-1)
      break
    }
    const columns=fields.deathTarget[stage]
    assert(columns&&columns.split(' ').length===v.length,'unexpected marker '+row.marker)
    if(pending)assert(['birth','empty'].includes(stage)&&tick===pending.tick)
    if(stage==='spawn'){
      assert(tick===job.spawn&&i<spawns.length)
      assert.match(b,/^\d+$/)
      assert.deepEqual([a,...v.slice(2)],spawns[i].map(String))
      owners.set(b,a)
    }else if(stage==='attack'){
      assert(!attacked&&tick===8)
      assert.deepEqual(v,[shooter,victim])
      attacked=true
    }else if(stage==='kill'){
      assert(attacked&&!killed&&tick===job.kill&&a===victim)
      words([b])
      killed=true
    }else if(stage==='gone'){
      assert(killed&&!gone&&a===victim)
      gone=tick
    }else{
      assert(job.probe,'unexpected ordinary observation')
      if(stage==='binding'){
        assert.equal(tick,job.spawn)
        assert.equal(a,shooter)
        assert.equal(v[2],'true')
        bindings.push(+b)
      }else if(stage==='launch'){
        assert(attacked&&+a===shots.length+1&&v[2]===victim)
        pending={tick,serial:+a,muzzle:b,target:v[2],exit:words(v.slice(3))}
        Object.assign(context,{entity:shooter,id:job.partner,input:pending})
      }else if(stage==='birth'||stage==='empty'){
        assert(pending&&pending.serial===+a)
        Object.assign(context,{entity:shooter,id:job.partner,input:pending})
        if(stage==='empty')empty.push(pending)
        else{
          assert.match(b,/^\d+$/)
          Object.assign(pending,{projectile:b,birth:words(v.slice(2,9)),velocity:words(v.slice(9,12)),
            goal:v.slice(12).every(x=>x==='-')?null:words(v.slice(12))})
          shots.push(pending)
        }
        pending=null
      }else if(stage==='target'){
        assert(!gone&&a===victim&&tick===next++)
        current=pose(job,tick,v.slice(1))
        context.input=current
        current.controls={}
        lastFlight=0
      }else if(stage==='control'){
        assert(current&&current.tick===tick&&a===victim)
        assert.equal(+b,[0,1,4][Object.keys(current.controls).length])
        current.controls[b]=words(v.slice(2))
        Object.assign(context,{slot:+b,path:deathPath(+b),input:current})
      }else{
        assert.equal(stage,'flight')
        const shot=shots[+a-1]
        assert(shot&&shot.projectile===b&&tick>shot.tick)
        assert(current?.tick===tick&&+a>lastFlight)
        lastFlight=+a
        const goal=v.slice(12).every(x=>x==='-')?null:words(v.slice(12))
        const slots=[1,4].filter(s=>goal&&current.controls[s]?.startsWith(goal+' '))
        const slot=slots.length===1?slots[0]:null
        const input={tick,serial:+a,projectile:b,muzzle:shot.muzzle,pose:words(v.slice(2,9)),
          velocity:words(v.slice(9,12)),goal,slot,phase:current.phase}
        flights.push(input)
        Object.assign(context,{entity:victim,id:job.unit,slot,input:{...input,target:current}})
        if(slot!==null)context.path=deathPath(slot)
      }
    }
  }
  assert(owners.size===3&&gone&&!pending)
  if(job.probe) {
    assert.deepEqual(bindings,guide?[1,2]:[2])
    assert.equal(next,gone)
    for(const {input} of contexts)if(input?.controls)assert.deepEqual(Object.keys(input.controls),['0','1','4'])
  }
  const targets=flights.filter(f=>f.tick>job.kill)
  return {facts:{gone,shots,empty,flights,targets},owners,describe:i=>contexts[i]}
}

const components={goal:['targetX','targetY','targetZ'],pose:['x','y','z','w','qx','qy','qz'],velocity:['vx','vy','vz']}
function compareReads(left,right,fields) {
  if(!left.length||!right||left.length!==right.length)return null
  const counts={rows:left.length,different:0}
  for(const [i,a] of left.entries()) {
    const b=right[i]
    const key=['tick','serial','projectile',...fields].find(k=>a[k]!==b[k])
    if(!key)continue
    counts.different++
    if(counts.first)continue
    let field=key
    if(components[key]&&a[key]&&b[key]){
      const other=b[key].split(' ')
      field=components[key][a[key].split(' ').findIndex((v,n)=>v!==other[n])]
    }
    counts.first={tick:a.tick,field,serial:a.serial,projectile:a.projectile,slot:a.slot,
      phase:a.phase,reference:a[key],candidate:b[key]}
  }
  return counts
}

export function inspectDeathTarget(job,left,right) {
  const drop=job.group===309
  const inspect=drop?inspectDrop:inspectAir
  const {facts:reference,owners,describe}=inspect(job,left)
  if(job.probe&&!drop) {
    const guide=job.partner==='xsa0203'
    assert.deepEqual([reference.shots.length,reference.empty.length,reference.targets.length],
      guide?[2,2,9]:[3,0,39])
    assert(reference.targets.every(r=>r.slot!==null&&r.phase>0))
  }
  let candidate=null
  try{candidate=inspect(job,right).facts}
  catch(error){
    if(!(error instanceof assert.AssertionError))throw error
    // Retain the first ordered difference on a missing or malformed candidate row.
  }
  const summary={reference,candidate}
  if(!drop&&job.probe) {
    summary.motion=compareReads(reference.flights,candidate?.flights,['pose','velocity'])
    summary.getters=compareReads(reference.targets,candidate?.targets,['goal','slot'])
  }
  return {summary,owners,describe}
}

export function loadedDeathTarget({job,reads}) {
  const required=[job.model,deathAction(job.group).clip]
  if(job.group===309)required.push(deathAction(310).clip)
  return [reads?.reference,reads?.candidate].every(list=>list&&
    required.every(path=>list.some(r=>r.path===path&&+r.reads>0)))
}

export function activateDeathTarget(row,add) {
  const {job,events}=row
  const {reference,candidate,getters,motion}=events.deathTarget
  if(!candidate||!loadedDeathTarget(row))return
  add(job.unit,'destruction','gone','first removal observation')
  if(job.group===309) {
    if(![reference,candidate].every(r=>r.cargo.loaded&&r.cargo.released))return
    add(job.partner,'transport','attach','loaded seat and timing')
    add(job.unit,'rider','detach','detachment on carrier loss')
    if([reference,candidate].every(r=>r.callbacks.some(c=>c.name==='CreateWreckage')))
      add(job.unit,'death-effects','stage','wreck creation callback')
    return
  }
  add(job.partner,'weapons','birth','projectiles returned by the selected weapons')
  add(job.partner,'weapons','flight','projectile position, rotation and velocity',motion)
  if(getters&&candidate.targets.every(r=>r.slot!==null&&r.phase>0)) {
    add(job.partner,'targeting','flight','projectile target XYZ after target death',getters)
    add(job.unit,'attachment','flight','target joint resolved at the getter tick',getters)
  }
}
