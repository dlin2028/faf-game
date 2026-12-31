import assert from 'node:assert/strict'
import { strategicFields, strategicProbes } from './strategic-observations.mjs'
import { wreckFields, wreckProbes, transfers } from './wreck-observations.mjs'

// The two existing probes both use "follow". Preserve the recorded bytes.
// An injury result is a shared event. A projectile reading is probe-only.
export function defenseStage(marker) {
  const [stage,,phase]=marker.split('|',3)
  return stage==='follow' && (phase==='injure'||phase==='lethal')?'afterhit':stage
}
export const defenseFields={
  ...wreckFields,...strategicFields,
  afterhit:wreckFields.follow,
  spawn:'entity id army x y z role maximum',
  lost:'entity projectile',death:'entity time rate duration',
  request:'entity method type selector slot',valid:'entity type selector valid',
  attached:'entity prop type slot'
}
export const defenseProbes=new Set([...wreckProbes,...strategicProbes,'death','request','valid','attached'])

const shots={
  tactical:[['ueb2108',376,'Muzzle',3,null,477],['ueb4201',457,'Turret_Muzzle',5,460,461],
    ['ueb4201',475,'Turret_Muzzle',5,476,477]],
  strategic:[['ueb2305',3128,'Muzzle',5,null,3254],['ueb4302',3238,'Turret_Muzzle01',4,3253,3254]],
}
const numeric=(row,columns)=>assert(columns.split(' ').every(k=>row[k]?.trim()&&Number.isFinite(+row[k])),
  'Invalid '+row.stage+' at '+row.tick)

function decode(job,rows) {
  return rows.map(({tick,marker})=>{
    const stage=defenseStage(marker)
    const [, ...values]=marker.split('|')
    assert(stage==='end'||Object.hasOwn(defenseFields,stage),stage)
    assert(job.probe||!defenseProbes.has(stage),'Unexpected '+stage)
    const names=stage==='end'?[]:defenseFields[stage].split(' ')
    assert.equal(values.length,names.length,marker)
    const row={stage,tick:+tick,...Object.fromEntries(names.map((name,i)=>[name,values[i]]))}
    if (stage!=='end'&&stage!=='bank')assert.match(row.entity,/^\d+$/)
    if (['point','wreck-point'].includes(stage)) numeric(row,'slot x y z forwardX forwardY forwardZ')
    if (['pose','wreck-body'].includes(stage)) numeric(row,'x y z w qx qy qz')
    if (['birth','follow','contact'].includes(stage)) numeric(row,'projectile x y z w qx qy qz vx vy vz tx ty tz')
    return row
  })
}

function trace(job,rows) {
  const events=decode(job,rows)
  const spawned=events.filter(r=>r.stage==='spawn')
  const owners=new Map(spawned.map(r=>[r.entity,r.id]))
  assert.equal(owners.size,job.units.length)
  const actors=[],injured=new Map()
  for (const [i,unit] of job.units.entries()) {
    const s=spawned[i]
    assert.deepEqual([s.tick,s.id,+s.army,+s.x,+s.y,+s.z,s.role],[5,unit.key,unit.army,unit.x,16,unit.z,unit.role])
    if (!unit.injure) continue
    injured.set(s.entity,s.id)
    actors.push({id:s.id,route:unit.route})
  }
  const wrecks=transfers({...job,actors},rows,injured)
  const units=new Map(job.units.map(u=>[u.key,u]))
  const rounds=[],onPath=new Set(),calls=[]
  // Consume each path in actor order, separately from a call-site sample.
  for (const [i,r] of events.entries()) {
    if (r.entity) assert(owners.has(r.entity))
    const id=owners.get(r.entity)
    const readPoint=(index,slot,reason)=>{
      const p=events[index]
      assert(p?.stage==='point'&&p.entity===r.entity&&p.tick===r.tick&&+p.slot===slot&&p.reason===reason,
        'Missing '+id+' slot '+slot+' for '+reason+' at '+r.tick)
      assert(!onPath.has(index))
      onPath.add(index)
    }
    if (r.stage==='point')assert(onPath.has(i),'Unattributed point')
    if (r.stage==='request') {
      if(+r.slot>=0)readPoint(i+1,+r.slot,r.method)
      calls.push({id,entity:r.entity,tick:r.tick,method:r.method,type:r.type,selector:r.selector,slot:+r.slot})
    }
    if (r.stage==='pose') {
      assert(['poll','launch'].includes(r.reason))
      units.get(id).route.forEach((slot,k)=>readPoint(i+1+k,slot,r.reason))
    }
    if (r.stage==='clock') {
      const keys=['time','duration','phase','rate']
      if (!keys.every(k=>r[k]==='-')) {
        numeric(r,keys.join(' '))
        assert(+r.duration>0&&+r.phase>=0&&+r.phase<=1)
      }
    }
    if (r.stage==='launch') {
      const p=events[i+1]
      assert(p?.stage==='pose'&&p.reason==='launch'&&p.tick===r.tick&&p.entity===r.entity)
      const launch={id,tick:r.tick,selector:r.selector,target:r.target}
      rounds.push(launch)
    }
    if (r.stage==='birth') {
      const current=rounds.at(-1)
      assert(current&&current.id===id&&current.tick===r.tick&&!current.projectile,'Unpaired birth')
      assert(!rounds.some(a=>a.projectile===r.projectile))
      current.projectile=r.projectile
    }
    if (['impact','contact','follow','lost'].includes(r.stage)) {
      const current=rounds.find(a=>a.projectile===r.projectile)
      assert(current&&current.id===id&&!current[r.stage]&&!current.lost,'Out-of-order missile '+r.projectile)
      current[r.stage]=r.tick
      if (r.stage==='impact')current.victim=r.target
    }
  }
  return {events,owners,summary:{rounds,calls,wrecks}}
}

function checkReference(job,{events,owners,summary:{rounds,wrecks}}) {
  for (const unit of job.units.filter(u=>u.injure)) {
    const rows=events.filter(e=>owners.get(e.entity)===unit.key)
    for (const phase of ['injure','lethal']) {
      const t=unit[phase],lethal=phase==='lethal'
      const filtered=rows.filter(e=>e.phase===phase)
      assert.deepEqual(filtered.map(r=>[r.stage,r.tick]),[['hit',t],['result',t],['afterhit',t+1]])
      const [h,...after]=filtered
      // T570 uses the opposing commander's entity in these two fixed armies.
      assert.deepEqual([h.source,h.damageType],[unit.army===1?'1048576':'0','Normal'])
      assert.equal(+h.amount,lethal?+h.before+1:Math.floor(+rows[0].maximum*0.6))
      for (const r of after) {
        assert.equal(r.dead,String(lethal))
        assert.equal(+r.health,Math.max(0,+h.before-Number(h.amount)))
      }
    }
    assert(rows.some(r=>r.stage==='gone'&&r.tick>unit.lethal))
    assert(rows.some(r=>r.stage==='site'&&r.tick===job.cap-2&&r.reclaimables==='1'))
    if(job.probe)assert(wrecks.some(w=>w.id===unit.key&&w.accepted&&w.emitters.length))
  }
  if (!job.probe) return
  for (const e of events) {
    if(e.stage==='request'&&e.type==='number')assert.equal(e.selector,e.slot,'Numeric selector and slot disagree')
    if(e.stage==='impact')assert.equal(e.kind,'Projectile')
  }
  assert.equal(rounds.length,shots[job.variant].length)
  for (const [i,[id,tick,selector,slot,impact,lost]] of shots[job.variant].entries()) {
    const r=rounds[i]
    assert.deepEqual([r.id,r.tick,r.selector,r.follow,r.impact??null,r.contact??null,r.lost],
      [id,tick,selector,tick+1,impact,impact,lost])
    assert(r.projectile)
    assert(events.some(e=>e.stage==='point'&&e.reason==='launch'&&e.tick===tick&&
      owners.get(e.entity)===id&&+e.slot===slot))
    assert.equal(r.target,i?rounds[0].projectile:'-1')
    if(i)assert.equal(r.victim,rounds[0].projectile)
  }
}

function use(r,selection) {
  if (r.stage==='point') {
    if (r.reason==='poll') return 'poll'
    if (r.reason==='launch') {
      const muzzle=shotsById[r.id]
      return muzzle===+r.slot?'muzzle':'adjacent'
    }
    if (r.reason==='CreateAttachedEmitter'||r.reason==='CreateEmitterAtBone') {
      return selection.type==='number'?'numeric':'named'
    }
    return 'visibility'
  }
  if (r.stage==='wreck-point') {
    if(r.phase==='emission') {
      assert(selection?.stage==='debris'&&selection.entity===r.entity&&selection.prop===r.target&&selection.tick===r.tick)
      return selection.slot===r.slot?'emitted':'adjacentProp'
    }
    return r.entity===r.target?'source':'prop'
  }
  if (r.stage==='request'&&r.slot==='-1')return 'special'
  return r.stage
}
const shotsById=Object.fromEntries(Object.values(shots).flat().map(([id,,,slot])=>[id,slot]))

export function inspectDefense(job,left,right) {
  const a=trace(job,left),b=trace(job,right)
  checkReference(job,a)
  const uses={},contexts=[]
  let debris
  for (const [i,r] of a.events.entries()) {
    const id=a.owners.get(r.entity)
    if (!id) continue
    if (r.stage==='debris')debris=r
    const kind=use({...r,id},r.stage==='wreck-point'?debris:a.events[i-1])
    const stats=(uses[id]??={})[kind]??={rows:0,different:0}
    stats.rows++
    const other=right[i]
    if(other?.tick!==left[i].tick||other.marker!==left[i].marker)stats.different++
    const input={variant:job.variant,operation:kind,context:r.reason??r.phase??r.method,
      subject:r.target,selector:r.selector,projectile:r.projectile}
    if (['point','wreck-point'].includes(r.stage)) {
      const unit=job.units.find(u=>u.key===id)
      const slot=+r.slot
      if (unit.injure) {
        input.route=slot===0?[0]:[0,slot]
        input.parent=slot===0?-1:0
      }
      contexts[i]={entity:r.entity,slot,input}
    } else contexts[i]={entity:r.entity,input}
  }
  return {owners:a.owners,describe:i=>contexts[i],summary:{reference:a.summary,candidate:b.summary,uses}}
}

export function activateDefense(job,events,add) {
  for (const {key:id,role,injure,route} of job.units) {
    if(!route.length)continue
    const record=(kind,mechanic,stage,scope)=>add(id,mechanic,stage,scope,events.defense.uses[id]?.[kind]??null)
    record('poll','attachment','point','Sampled route during opening, holding or closing')
    if(role!=='spare') {
      record('birth','weapons','birth','Manufactured missile or automatic intercept')
      record('launch','targeting','launch','Ground order or incoming projectile')
      record('muzzle','attachment','point','Selected muzzle at actual launch')
      if(role==='antinuke'||role==='interceptor')record('impact','weapons','impact','Interception target and time')
      if(role!=='interceptor')record('stock','special','stock','Ammunition production and expenditure')
    }
    if (injure) {
      record('afterhit','damage','follow','Injury and lethal result one tick after each hit')
      record('numeric','attachment','point','Numeric arguments to live emitter calls')
      record('special','death-effects','request','Special -1 arguments, no slot position inferred')
      record('gone','destruction','gone','Disappearance following damage')
      record('copied','death-effects','copied','Wreck transfer result')
      record('source','attachment','wreck-point','Transfer source at copy')
      record('prop','attachment','wreck-point','Prop before and after copy, including two later ticks')
      record('emitted','attachment','wreck-point','Wreck slot selected for emission')
    }
  }
}
