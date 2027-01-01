import { hash } from 'node:crypto'
import assert from 'node:assert/strict'
import { inspectCrossing, activateCrossing } from './rear.mjs'
import { shoreTurn, shoreTurnFields, shoreTurnProbes, shoreTurnSlots } from './shore-turn.mjs'

const numeric = v => typeof v==='string' && v.trim()!=='' && Number.isFinite(+v)

function parse(job, rows) {
  return rows.map(({tick,marker},index) => {
    const [stage,...values] = marker.split('|')
    assert(Object.hasOwn(shoreTurnFields,stage),stage)
    const fields = shoreTurnFields[stage].split(' ').filter(Boolean)
    assert.equal(fields.length,values.length,marker)
    assert(Number.isInteger(+tick) && +tick>=0 && +tick<job.cap && (!index||+tick>=+rows[index-1].tick))
    return {stage,tick:+tick,index,...Object.fromEntries(fields.map((k,i)=>[k,values[i]]))}
  })
}

function inspectMotion(events, ship, enemy) {
  const many = stage => events.filter(t => t.stage===stage)
  assert.deepEqual(many('move').map(t => [t.tick,t.entity,+t.x,+t.y,+t.z]),
    [[50,ship,451,25,632],[187,ship,451,27.1796875,610]])
  const actors = many('actor'), health = many('health')
  assert.deepEqual(actors.map(t => t.tick),
    Array.from({length:514},(_,i)=>5+i).filter(t=>t%5===0 || t>=148))
  for(const {entity,x,y,z} of actors) assert(entity===ship && [x,y,z].every(numeric))
  const transitions = actors.filter((r,i) => actors[i-1]?.layer!==r.layer)
  assert.deepEqual(transitions.map(r=>r.layer),['Land','Water','Land'])
  const [,enter,leave] = transitions
  assert(enter.tick<187 && leave.tick>187)
  assert(health.length>0 && health.at(-1).tick<actors.at(-1).tick)
  for (const [i,r] of health.entries()) {
    assert.equal(r.tick,148+i)
    assert(r.entity===ship && r.target===enemy && [r.health,r.targetHealth].every(numeric))
  }
  const zero = health.find(t=>+t.targetHealth<=0)
  assert(zero)
  return {entry:enter.tick,exit:leave.tick,zero:zero.tick,lastHealth:health.at(-1).tick}
}

function checkBodies(events, ship, trace) {
  const callbacks = new Map(), regular=[], reads=[], effects=[]
  for(const t of events){
    const {index:i,tick,stage,serial}=t
    const body=events[i+1]
    if(stage==='change'||stage==='step'){
      assert.equal(+serial,10001+callbacks.size)
      assert.deepEqual([body.stage,body.tick,body.serial,body.entity],['body',tick,serial,ship])
      callbacks.set(serial,t)
      trace.set(i,{entity:ship,input:t})
    } else if (stage==='body') {
      assert.equal(t.entity,ship)
      assert([t.x,t.y,t.z,t.w,t.qx,t.qy,t.qz].every(numeric))
      assert.deepEqual([body.stage,body.tick,body.serial],['travel',tick,serial])
      if(serial==='0')regular.push(tick)
      if(+serial>10000)assert.equal(callbacks.get(serial)?.index,i-1)
      trace.set(i,{entity:ship,input:t})
    } else if(stage==='travel'){
      const prior=events[i-1]
      assert.deepEqual([prior.stage,prior.tick,prior.serial],['body',tick,serial])
      assert([t.vx,t.vy,t.vz].every(numeric) && [t.waiting,t.walking,t.switch].every(s=>['0','1'].includes(s)))
      trace.set(i,{entity:ship,input:prior})
    } else if(stage==='read'||stage==='effect'){
      const cb = callbacks.get(serial)
      assert(cb && cb.stage==='step' && cb.tick===tick)
      assert([t.x,t.y,t.z].every(numeric))
      if(stage==='read') reads.push(t)
      else {
        assert(Number.isInteger(+t.count) && +t.count>=0)
        effects.push(t)
      }
      trace.set(i,{entity:ship,selector:cb.selector,input:cb})
    }
  }
  assert.deepEqual(regular,Array.from({length:514},(_,i)=>i+5))
  return {callbacks:callbacks.size,steps:[...callbacks.values()].filter(t=>t.stage==='step').length,reads:reads.length,effects:effects.length}
}

const profile = {
  fields:shoreTurnFields, probes:shoreTurnProbes, slots:shoreTurnSlots, placed:148,
  layers:['Land','Water','Land'], allowEmpty:true,
  bindings:[
    ['urs0201',4,'AntiTorpedoF'],['urs0201',1,'ParticleGun'],
    ['urs0201',3,'TorpedoL'],['ueb2109',1,'Turret01'],
  ],
  launchers:{
    1:['CannonBarrel_R','CannonBarrel_L'],
    3:['Torpedo_L','Torpedo_R'],
    4:['Muzzle_Front','Muzzle_Back'],
  },
}

function checkShots(events, shots) {
  const pending = new Map()
  for (const {stage,tick,serial,shot,kind} of events) {
    if(stage==='impact'){
      assert(!pending.has(shot))
      pending.set(shot,{tick,serial,kind})
    }
    if(stage==='contact'){
      const hit=pending.get(shot)
      assert(hit && hit.tick===tick && hit.serial===serial)
      pending.delete(shot)
    }
  }
  assert.equal(pending.size,0)
  const launches = new Set(shots.map(t=>t.serial))
  for(const t of events.filter(r=>r.stage==='body' && r.serial!=='0' && +r.serial<10000)){
    assert(launches.has(Math.abs(+t.serial)))
  }
  const bodies = events.filter(t=>t.stage==='body' && t.serial!=='0' && +t.serial<10000)
  assert.deepEqual(bodies.map(t=>[t.tick,+t.serial]),shots.flatMap(t=>[[t.tick,t.serial],[t.tick,-t.serial]]))
  const births = shots.filter(t=>t.projectile).map(t=>t.projectile)
  assert.equal(new Set(births).size,births.length)
  return {births:births.length,empty:shots.length-births.length}
}

export function inspectTurn(job,left) {
  const {id,kind,probe,field}=job
  assert.equal(shoreTurn({id,kind,probe,field}).plan.cap,job.cap)
  const sample = inspectCrossing(job,left,profile)
  const [ship,enemy] = sample.owners.keys()
  const events = parse(job,left)
  const motion = inspectMotion(events,ship,enemy)
  if(!probe) return {...sample,summary:{...sample.summary,motion}}
  const trace = new Map()
  const calls = checkBodies(events,ship,trace)
  const launches = checkShots(events,sample.summary.shots)
  return {
    owners:sample.owners,
    summary:{...sample.summary,motion,calls,launches},
    describe:i=>trace.get(i)??sample.describe(i),
  }
}

export function activateTurn(job,events,add) {
  add('urs0201','movement','move','outbound and cleared return orders')
  add('urs0201','terrain','actor','observed return to land')
  add('ueb2109','damage','health','health through tower destruction')
  if(!job.probe) return
  activateCrossing(events,add,shoreTurnSlots)
  add('urs0201','movement','travel','velocity and animation transition flags')
  add('urs0201','collision','step','animation collision callback')
  add('urs0201','collision','read','position lookup during callback')
  add('urs0201','terrain','effect','terrain effects requested during callback')
  add('urs0201','weapons','no-shot','launch call returned no live projectile')
}

export function compareTurnDecals(csv,expected) {
  const [header,...data]=csv.trimEnd().split(/\r?\n/)
  const names=header.split(',')
  const keys=['beat','decals_add','decals_remove']
  const indices=keys.map(key=>{
    const index=names.indexOf(key)
    assert(index>=0 && index===names.lastIndexOf(key),key)
    return index
  })
  assert.equal(expected.length,521)
  assert(data.length>=expected.length)
  const live=[]
  let first=null,different=0,added=0,removed=0
  for(const [tick,line] of data.entries()) {
    const row=line.split(',')
    assert.equal(row.length,names.length)
    const values=indices.map(index=>row[index])
    assert.equal(values[0],String(tick))
    if(tick>=expected.length)continue
    const source=expected[tick]
    assert.equal(source.beat,values[0])
    for(const [i,field] of keys.entries()){
      const a=source[field],b=values[i]
      for(const text of [a,b])assert(/^(0|[1-9][0-9]*)$/.test(text)&&Number.isSafeInteger(+text))
      if(a===b)continue
      different++
      first??={tick,stage:'decals',row:tick+1,field,reference:a,candidate:b}
    }
    live.push(values)
    added+=+values[1]
    removed+=+values[2]
  }
  return {rows:expected.length,added,removed,different,first,digest:hash('sha256',JSON.stringify(live))}
}
