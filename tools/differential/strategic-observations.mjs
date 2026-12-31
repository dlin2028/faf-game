import assert from 'node:assert/strict'

const projectile = 'entity projectile x y z w qx qy qz vx vy vz tx ty tz'
const observed = {
  work:'entity progress mass energy',
  clock:'entity reason controller time duration phase rate',
  pose:'entity reason x y z w qx qy qz',
  point:'entity slot reason x y z forwardX forwardY forwardZ',
  consume:'entity call selector',
  bind:'entity weapon label bones',
  callback:'entity method bone progress',
  launch:'entity type selector target tx ty tz',
  birth:projectile, follow:projectile, contact:projectile,
  impact:'entity projectile kind target', lost:'entity', empty:'entity',
}
export const strategicProbes = Object.keys(observed)
export const strategicFields = {
  bank:'army mass energy', supply:'entity mass', spawn:'entity unit army x y z lane',
  stock:'entity nuke tactical active paused progress rate', order:'entity operation',
  ground:'entity x y z', gone:'entity', hp:'entity health', ...observed,
}

const expected = {
  xsb2401:{label:'ExperimentalNuke',slot:'Attachpoint',loaded:615,shot:741,lost:917},
  ueb2305:{label:'NukeMissiles',slot:'Muzzle',loaded:3040,shot:3128,lost:3254},
  ueb4302:{label:'AntiNuke',slot:'Turret_Muzzle01',loaded:2440,shot:3238,lost:3254},
  uab2305:{label:'QuantumMissiles',slot:'Turret_Muzzle01',loaded:3040,shot:3201,lost:3326},
  uab4302:{label:'MissileRack',slot:'Turret',loaded:2440,shot:3310,lost:3326},
  urb2305:{label:'NukeMissiles',slot:'Projectile',loaded:3040,shot:3168,lost:3294},
  urb4302:{label:'MissileRack',slot:'Missile_Attachpoint',loaded:2440,shot:3278,lost:3294},
  xsb2305:{label:'InainoMissiles',slot:'Projectile01',loaded:3040,shot:3185,lost:3313},
  xsb4302:{label:'MissileRack',slot:'Missile_Attachpoint',loaded:2440,shot:3298,lost:3313},
}

function decode(job,rows) {
  return rows.map(({tick,marker}) => {
    const [stage,...args] = marker.split('|')
    assert(stage==='end'||Object.hasOwn(strategicFields,stage),stage)
    assert(job.probe || !Object.hasOwn(observed,stage),'Unexpected probe '+stage)
    const columns = stage==='end' ? [] : strategicFields[stage].split(' ')
    assert.equal(args.length,columns.length,marker)
    const row={tick:+tick,stage,...Object.fromEntries(columns.map((key,i) => [key,args[i]]))}
    for (const name of ['entity','projectile','weapon','slot','bones']) {
      if (Object.hasOwn(row,name)) assert.match(row[name],/^\d+$/)
    }
    if (row.projectile && stage!=='impact') {
      for (const n of ['x','y','z','w','qx','qy','qz','vx','vy','vz','tx','ty','tz'])
        assert(row[n]!=='' && Number.isFinite(+row[n]),'Invalid '+stage+' '+n)
    }
    return row
  })
}

const observedSlots = {xsb2401:{N01:1,N02:2,N03:3,Nuke:4,Attachpoint:5},uab2305:{B04:4}}

function verifyQueries(job,rows,owners) {
  const extended = job.units[0].lane==='tactical' && job.variant!=='interception'
  const units = new Map(job.units.map(unit=>[unit.key,unit]))
  const numeric = values => values.every(v=>v.trim()!=='' && Number.isFinite(Number(v)))
  let points=0,clocks=0
  const point = (row,owner,slot,reason) => {
    assert(row && row.stage==='point' && row.entity===owner.entity && row.tick===owner.tick &&
      +row.slot===slot && row.reason===reason,'Missing or displaced '+reason+' point '+owner.entity+'/'+slot+' at '+owner.tick)
    assert(numeric([row.x,row.y,row.z,row.forwardX,row.forwardY,row.forwardZ]),'Invalid point')
    points++
  }
  const sampled = new Set()
  for (let i=0;i<rows.length;i++) {
    const r=rows[i]
    const unit=units.get(owners.get(r.entity))
    if(r.stage==='point' || r.stage==='clock' || r.stage==='pose') assert.fail('Orphan '+r.stage+' at '+r.tick)
    if(r.stage==='consume' || r.stage==='callback') {
      const slot=observedSlots[unit.key]?.[r.selector ?? r.bone]
      if (r.stage==='consume') assert(Number.isInteger(slot),'Unrecognized selector')
      if (slot!==undefined) point(rows[++i],r,slot,r.call ?? r.method)
      continue
    }
    if (r.stage!=='work' && r.stage!=='launch') continue
    if (r.stage==='work' && job.variant==='interception' && r.tick>45 && r.tick<3098) continue
    const reason=r.stage==='launch' ? 'launch' : 'poll'
    const pose=rows[++i]
    assert(pose?.stage==='pose' && pose.tick===r.tick && pose.entity===r.entity && pose.reason===reason,
      'Missing '+reason+' pose at '+r.tick)
    assert(numeric([pose.x,pose.y,pose.z,pose.w,pose.qx,pose.qy,pose.qz]),'Invalid pose')
    for (const slot of unit.slots) point(rows[++i],r,slot,reason)
    if (!extended) continue
    for (const clock of ['unpack','construction']) {
      const c=rows[++i]
      assert(c?.stage==='clock' && c.tick===r.tick && c.entity===r.entity && c.reason===reason && c.controller===clock,
        'Missing '+clock+' clock at '+r.tick)
      const values=[c.time,c.duration,c.phase,c.rate]
      if (numeric(values)) {
        assert(+c.duration>0 && +c.phase>=0 && +c.phase<=1,'Invalid playback phase')
        sampled.add(r.entity+'/'+clock)
      } else assert(values.every(x=>x==='-'),'Partial clock')
      clocks++
    }
  }
  return {points,clocks,controllers:[...sampled]}
}

function expectedProgress(unit,tick,restart) {
  if (unit.key==='xsb2401') {
    const elapsed = restart && tick>40 ? tick-67 : tick-14
    return elapsed>=0 && elapsed<=600 ? Math.fround(elapsed/600) : 0
  }
  const steps=unit.lane==='tactical' ? 2400 : 3000
  const elapsed=tick-14-Math.max(0,Math.min(25,tick-40))
  return elapsed>=0 && elapsed<=steps ? Math.fround(elapsed/steps) : 0
}

function activity(job,rows,reference) {
  const phases = Map.groupBy(rows,r=>r.stage)
  const select = name => phases.get(name) ?? []
  const spawns = select('spawn')
  assert.equal(spawns.length,2)
  const owners = new Map(spawns.map(r => [r.entity,r.unit]))
  assert.equal(owners.size,2)
  for (const [i,unit] of job.units.entries()) {
    const r=spawns[i]
    assert.deepEqual([r.tick,r.unit,+r.army,+r.x,+r.y,+r.z,r.lane],[5,unit.key,i+1,unit.x,16,unit.z,unit.lane])
  }
  for (const row of rows) if (row.entity) assert(owners.has(row.entity),'Unknown owner '+row.entity)
  const intercept=job.units[0].lane==='tactical'
  const restart=job.variant==='restart'
  const observed=job.probe ? verifyQueries(job,rows,owners) : null
  assert.deepEqual(select('bank').map(r=>[r.tick,+r.army,+r.mass,+r.energy]),
    (intercept?[1,2]:[1]).map(army=>[5,army,30000,3000000]))
  const silos=spawns.filter(s=>s.lane!=='target')
  const keys=silos.map(s=>s.entity)
  assert.deepEqual(select('supply').map(r=>[r.tick,r.entity,+r.mass]),
    intercept ? Array.from({length:30},(_,i)=>keys.map(e=>[(i+1)*100,e,500])).flat() : [])
  const launcher=spawns.find(r=>r.lane==='nuke').entity
  const commands = rows.filter(r=>r.stage==='order' || r.stage==='ground')
  assert.deepEqual(commands.map(r=>r.stage==='order' ? [r.tick,r.entity,r.operation] : [r.tick,r.entity,'ground',+r.x,+r.y,+r.z]),[
    ...silos.map(s=>[12,s.entity,s.lane]),
    ...keys.map(e=>[40,e,restart?'stop':'pause']),
    ...keys.map(e=>[65,e,restart?'restart':'resume']),
    ...keys.map(e=>[job.attack,e,'release']),
    [job.attack,launcher,'ground',...job.target],
  ],'Unexpected silo command order')
  const rounds = []
  for (const entity of keys) {
    const key=owners.get(entity),unit=job.units.find(u=>u.key===key)
    const {label,slot,shot,lost}=expected[key]
    const loaded=restart ? 668 : expected[key].loaded
    const at = name => select(name).filter(r=>r.entity===entity)
    const samples=at('stock')
    const times=[5,14,40,...(restart?[41,65,67]:intercept?[41,65,66]:[65]),loaded,job.attack,shot+1]
    assert.deepEqual(samples.map(r=>r.tick),times)
    for (const {tick,nuke,tactical,rate,active,paused} of samples) {
      const full=tick>=loaded && tick<=shot
      const working=tick>=14 && tick<loaded && !(restart&&tick>40&&tick<67)
      assert.deepEqual([+nuke,+tactical,+rate,active,paused],[Number(full&&unit.lane==='nuke'),
        Number(full&&unit.lane==='tactical'),unit.rate,String(working),String(intercept&&tick>=41&&tick<=65)])
    }
    if (!job.probe) continue
    const work=at('work')
    assert.equal(work.length,job.cap-6)
    for (const [j,r] of work.entries()) {
      assert.equal(r.tick,j+5)
      assert([r.progress,r.mass,r.energy].every(v=>v!==''&&Number.isFinite(+v)&&+v>=0) && +r.progress<=1)
      if (reference) assert.equal(+r.progress,expectedProgress(unit,r.tick,restart),key+' at '+r.tick)
    }
    const fraction=t=>Number(work[t-5].progress)
    assert(fraction(40)>0)
    if (restart) {
      for(let t=41;t<=67;t++) assert.equal(fraction(t),0)
      assert(fraction(68)>0)
    } else if (intercept) {
      assert(fraction(66)>fraction(65))
      for(let t=41;t<=65;t++) assert.equal(fraction(t),fraction(40))
    } else assert(fraction(65)>fraction(40))
    assert.deepEqual(at('bind').map(r=>[r.tick,+r.weapon,r.label]),[[5,1,label]])
    const callbacks=at('callback').filter(r=>r.method.startsWith('On'))
    assert.deepEqual(callbacks.map(r=>[r.tick,r.method]),[
      [13,'OnSiloBuildStart'],...(restart?[[66,'OnSiloBuildStart']]:[]),
      [loaded-1,'OnSiloBuildEnd'],[loaded-1,'OnNukeArmed'],
    ])
    const [launch]=at('launch'),[birth]=at('birth'),[next]=at('follow')
    assert.equal(at('launch').length,1)
    assert.deepEqual([launch.tick,launch.type,launch.selector],[shot,'string',slot])
    assert.deepEqual(at('birth').map(r=>r.tick),[shot])
    assert.deepEqual(at('follow').map(r=>r.tick),[shot+1])
    assert.match(birth.projectile,/^\d+$/)
    assert(!owners.has(birth.projectile))
    assert.equal(next.projectile,birth.projectile)
    assert.deepEqual(at('lost').map(r=>r.tick),[lost])
    assert.deepEqual(at('point').filter(r=>r.reason==='launch').map(r=>[r.tick,+r.slot]),unit.slots.map(s=>[shot,s]))
    if(unit.lane==='nuke')assert.deepEqual([+launch.target,+launch.tx,+launch.ty,+launch.tz],[-1,...job.target])
    rounds.push({key,entity,loaded,shot,projectile:birth.projectile,target:launch.target})
  }
  if (!intercept) {
    assert.deepEqual(select('hp').map(r=>[r.tick,+r.health]),[[5,9000],[918,8999],[919,8998],[934,1498],[983,0]])
    assert.deepEqual(select('gone').map(r=>[r.tick,r.entity]),[[1006,spawns[1].entity]])
  }
  if (job.probe) {
    assert.equal(select('empty').length,0)
    const source=rounds[0], victim=intercept?rounds[1].projectile:'-1'
    assert.equal(source.target,victim)
    const hit=expected[source.key].lost-1
    assert.deepEqual(select('impact').map(r=>[r.tick,r.entity,r.projectile,r.kind,r.target]),
      [[hit,source.entity,source.projectile,intercept?'Projectile':'Water',victim]])
    assert.deepEqual(select('contact').map(r=>[r.tick,r.entity,r.projectile]),[[hit,source.entity,source.projectile]])
    assert.equal(new Set(rounds.map(row=>row.projectile)).size,rounds.length)
    assert.deepEqual(select('consume').filter(r=>r.selector==='B04').map(r=>[r.tick,r.entity,r.call]),
      job.variant==='aeon'?[[3101,rounds[1].entity,'CreateAttachedEmitter']]:[])
    if(!intercept){
      const shown=select('callback').filter(r=>r.method==='ShowBone'||r.method==='HideBone')
      assert.deepEqual(shown.map(r=>[r.tick,r.method,r.bone]),[
        [19,'ShowBone','Nuke'],...(restart?[[40,'HideBone','Nuke'],[72,'ShowBone','Nuke']]:[]),
        [742,'HideBone','Nuke'],
      ])
      const requests=select('consume')
      assert.deepEqual(requests.filter(r=>r.call==='CreateSlider').map(r=>[r.tick,r.selector]),[[5,'Nuke']])
      for(const [i,bone] of ['N01','N02','N03'].entries()){
        const times=requests.filter(r=>r.selector===bone && r.call==='CreateAttachedEmitter').map(r=>r.tick)
        const first=71+66*i
        assert.deepEqual(times,[first,first,first+736,first+736])
      }
    }
  }
  return {owners,rounds,observed}
}

export function inspectStrategic(job,left,right) {
  const source=decode(job,left), other=decode(job,right)
  const a=activity(job,source,true), b=activity(job,other,false)
  const work=rows=>new Map(rows.filter(r=>r.stage==='work').map(r=>[r.entity+'/'+r.tick,r.progress]))
  const origin=work(source),candidate=work(other)
  const describe=i=>{
    const {entity,tick,stage,slot,reason}=source[i]??other[i]
    const key=entity+'/'+tick
    const input={variant:job.variant,attack:job.attack,target:job.target,context:reason,
      referenceProgress:origin.get(key),candidateProgress:candidate.get(key)}
    if(stage==='point') {
      const unit=job.units.find(u=>u.key===a.owners.get(entity))
      const route=unit.key==='xsb2401' && +slot!==0 ? [0,+slot] : unit.slots.slice(0,unit.slots.indexOf(+slot)+1)
      return {entity,slot:+slot,input:{...input,parent:route.at(-2) ?? -1,route}}
    }
    return {entity,input}
  }
  return {owners:a.owners,describe,summary:{reference:a.rounds,candidate:b.rounds,queries:a.observed}}
}

export function activateStrategic(job,events,add) {
  for(const unit of job.units){
    const id=unit.key
    if (unit.lane==='target') {
      add(id,'damage','hp','Strategic impact and health loss')
      add(id,'destruction','gone','Target removed after impact')
      continue
    }
    for(const slot of unit.slots) add(id,'attachment','point','Launch chain '+slot,events.points[id+'/'+slot])
    add(id,'special','stock','Production, pause request and ammunition expenditure')
    add(id,'weapons','birth','Live missile after manufacture')
    add(id,'targeting','launch',unit.lane==='nuke'?'Ground target':'Incoming missile')
  }
}
