import assert from 'node:assert/strict'
import { releaseFields, releaseProbes, releaseProfile } from './release-build.mjs'

const byStage = (events, stage) => events.filter(row => row.stage === stage)
const numeric = v => typeof v==='string' && v.trim()!=='' && Number.isFinite(Number(v))
const xyz = r => [r.x,r.y,r.z]
const flag = v => ['true','false'].includes(v)

function validateLanding(events, build, detach, product) {
  const controls = byStage(events,'request')
  const exhaust = byStage(events,'pose').filter(r => r.phase==='landing')
  assert.equal(exhaust.length,2)
  const named = ['Left_Exhaust','Right_Exhaust']
  for (const [i,p] of exhaust.entries()) {
    const call = controls.find(r => r.serial===p.serial)
    assert(call)
    assert.deepEqual([call.kind,call.selector,call.tick,p.tick],['CreateAttachedEmitter',named[i],detach.tick+5,detach.tick+5])
    const point = events.find(r => r.stage==='point' && r.serial===p.serial && +r.slot===16+i)
    assert.deepEqual(xyz(call),xyz(point))
  }
  const sources = byStage(events,'source')
  assert.equal(sources.length,1)
  const source = sources[0]
  const calls = controls.filter(r => r.serial===source.serial)
  assert.deepEqual([controls.length,source.selector,+source.ordinal,source.tick],[5,'Left_Arm_Muzzle',1,build.tick+3])
  assert.deepEqual(calls.map(r => [r.kind,r.product,r.target]),[
    ['CreateAttachedEmitter','-1','-'],
    ['AttachBeamEntityToEntity',product,'-1'],
    ['AttachBeamEntityToEntity',product,'-1'],
  ])
  const origin = events.find(r => r.stage==='point' && r.serial===source.serial && r.slot==='13')
  assert.deepEqual(xyz(source),xyz(origin))
  for (const call of calls) {
    assert(call.index>source.index && call.tick===source.tick && call.selector===source.selector)
    assert.deepEqual(xyz(call),xyz(source))
  }
}

function positionOnly({stage,field,reference,candidate}) {
  const allowed = stage==='point' ? ['x','y','z','fx','fy','fz'] :
    ['source','request'].includes(stage) ? ['x','y','z'] : []
  if(!allowed.includes(field)) return false
  const a=reference.split('|'), b=candidate.split('|'), keys=releaseFields[stage].split(' ')
  return a.length===b.length && a.every((v,j)=>v===b[j] || (allowed.includes(keys[j-1])&&numeric(b[j])))
}

export function inspectRelease(job, rows) {
  const { unit, productKey, first: start, slots: path, exhaust } = releaseProfile(job)
  const events = rows.map(({ tick, marker }, index) => {
    const [stage, ...args] = marker.split('|')
    assert(Object.hasOwn(releaseFields, stage), stage)
    assert(Number.isInteger(+tick) && +tick>=0 && +tick<job.cap && (!index || +tick>=+rows[index-1].tick))
    const keys = releaseFields[stage] ? releaseFields[stage].split(' ') : []
    assert.equal(keys.length, args.length, marker)
    assert(job.probe || !releaseProbes.includes(stage), 'Unexpected probe')
    return { tick: +tick, index, stage, ...Object.fromEntries(keys.map((k,i) => [k==='stage'?'phase':k,args[i]])) }
  })
  const many = stage => byStage(events,stage)
  const one = stage => {
    const found = many(stage)
    assert.equal(found.length, 1, stage)
    return found[0]
  }
  const spawned = many('spawn')
  assert.deepEqual(spawned.map(r => [r.unit,+r.army,r.tick]), [['ura0104',1,5],[unit,1,5]])
  assert.deepEqual(spawned.map(r=>[...xyz(r).map(Number),r.layer]),[
    [274,45.890625,170,'Air'], [274,36.90625,174,'Land'],
  ])
  const [plane,rider] = spawned.map(r => r.entity)
  assert(plane!==rider && numeric(plane) && numeric(rider))
  const load = one('load'), unload = one('unload'), attach = one('attach'), detach = one('detach'), build = one('build')
  assert.deepEqual([load.entity,load.plane,load.tick], [rider,plane,10])
  assert.deepEqual([unload.entity,+unload.cargo,unload.tick,+unload.x,+unload.y,+unload.z], [plane,1,200,322,36.9140625,186])
  assert.equal(attach.entity,rider)
  assert.equal(detach.entity,rider)
  assert(attach.seat && attach.seat===detach.seat)
  assert(load.tick<=attach.tick && attach.tick<unload.tick && unload.tick<detach.tick)
  assert.deepEqual([build.tick,build.entity,build.product,+build.x,+build.y,+build.z], [detach.tick+job.delay,rider,productKey,328,36.875,186])
  assert([build.allowed,build.valid,build.issued].every(flag) && numeric(build.rate))
  assert.equal(build.issued, String(build.allowed==='true' && build.valid==='true'))
  assert.equal(one('end').tick,job.cap-1)
  const final = one('final')
  assert.equal(final.tick,job.cap-1)
  assert.equal(final.index,events.length-2)
  assert.deepEqual([final.entity,final.plane,+final.cargo,+final.detached], [rider,plane,0,detach.tick])
  const work = many('work'), bank = many('bank')
  assert.equal(work.length,160)
  assert.equal(bank.length,work.length)
  let product,previous=0,growth=-1,advances=0
  for (const [i,r] of work.entries()) {
    assert(r.tick===220+i && bank[i].tick===r.tick && r.entity===rider)
    assert(bank[i].index<r.index && releaseFields.bank.split(' ').every(k=>numeric(bank[i][k])))
    assert(flag(r.building) && numeric(r.rate))
    if (r.count==='0') {
      assert.equal(product,undefined)
      assert.deepEqual([r.focus,r.product,r.key,...xyz(r),r.progress,r.active,r.health],['-1','-1','-','-','-','-','-','-','-'])
      continue
    }
    assert.equal(r.count,'1')
    assert(build.issued==='true' && r.tick>=build.tick)
    assert.equal(r.key,productKey)
    assert(numeric(r.product) && +r.product>=0 && ![plane,rider].includes(r.product))
    product ??= r.product
    assert.equal(product,r.product)
    assert([product,'-1'].includes(r.focus))
    assert([...xyz(r),r.progress,r.health].every(numeric) && flag(r.active))
    assert(+r.progress>=previous && +r.progress<=1)
    if(+r.progress>previous && r.focus===product && r.building==='true'){
      if(growth===-1) growth=r.tick
      advances++
    }
    previous=+r.progress
  }
  const first = fn => work.find(fn)?.tick ?? -1
  const summary = { detached:detach.tick, order:build.tick, issued:build.issued==='true',
    product:first(r=>+r.count===1), growth, advances,
    complete:first(r=>+r.progress===1), effects:many('effect').length, sources:many('source').length,
    requests:many('request').length, poses:many('pose').length, poseFieldsOnly:true }
  const poses=many('pose')
  if(job.probe){
    assert.equal(summary.poses,many('clock').length)
    assert.equal(path.length*summary.poses,many('point').length)
    const ticks=poses.filter(r=>r.phase==='tick').map(r=>r.tick)
    assert.deepEqual(ticks,Array.from({length:job.cap-start},(_,i)=>start+i).filter(t=>t<=115||t>=220))
    assert.deepEqual(poses.filter(p=>p.phase==='detach').map(p=>p.tick),[detach.tick])
    for(const [i,p] of poses.entries()){
      assert(p.entity===rider && +p.serial===i+1)
      assert(['tick','detach','prepare','start','stop','effect'].includes(p.phase) || (exhaust && p.phase==='landing'))
      assert([...xyz(p),p.qw,p.qx,p.qy,p.qz].every(numeric))
      const data=events.slice(p.index+1,p.index+2+path.length)
      assert(data.every(r=>r.entity===rider && r.serial===p.serial && r.tick===p.tick))
      assert.equal(data[0].stage,'clock')
      const c=data[0]
      for(const group of [[c.seconds,c.duration,c.fraction,c.rate],[c.heading,c.pitch]])
        assert(group.every(numeric) || group.every(v=>v==='-'))
      assert.deepEqual(data.slice(1).map(r=>+r.slot),path)
      assert(data.slice(1).every(r=>r.stage==='point'&&[r.x,r.y,r.z,r.fx,r.fy,r.fz].every(numeric)))
    }
    const effects=new Set()
    for(const r of events.filter(r=>['source','request','effect'].includes(r.stage))){
      const p=poses[+r.serial-1]
      assert(p && p.index+1+path.length<r.index && !(poses[+r.serial]?.index<r.index))
      assert(r.entity===rider && xyz(r).every(numeric))
      if (r.stage==='effect') {
        assert(product && r.product===product && r.key===productKey)
        assert(p.phase==='effect' && r.tick===p.tick && !effects.has(r.serial))
        effects.add(r.serial)
      } else if(r.stage==='source') {
        assert(effects.has(r.serial) && r.tick===p.tick && r.selector)
      } else {
        assert(r.tick>=detach.tick && r.selector)
        if(r.kind==='AttachBeamEntityToEntity') assert(product && r.product===product)
        else assert.deepEqual([r.kind,r.product,r.target],['CreateAttachedEmitter','-1','-'])
      }
    }
    assert.equal(effects.size,poses.filter(r=>r.phase==='effect').length)
    if(exhaust) validateLanding(events,build,detach,product)
  }
  const owners=new Map([[plane,'ura0104'],[rider,unit]])
  if(product) owners.set(product,productKey)
  return {owners,summary,describe(i){
    const row=events[i]
    if(!row)return
    return {entity:row.entity,id:owners.get(row.entity),slot:row.slot,selector:row.selector,
      input:{field:job.field,detach:detach.tick,order:build.tick,delay:job.delay,serial:row.serial}}
  },difference(i,delta){
    const a=events[i]
    if(!a || !positionOnly(delta)) summary.poseFieldsOnly=false
    if(a?.slot)delta.slot=+a.slot
  }}
}

export function activateRelease(job,events,add){
  const { unit, productKey, slots: path } = releaseProfile(job)
  const r=events.releaseBuild
  add('ura0104','transport','attach','observed seating')
  add('ura0104','release','detach','detachment before construction')
  if(r.issued && r.growth>=0) add(unit,'construction','work','focused construction of '+productKey)
  if(!job.probe) return
  for(const slot of path)
    add(unit,'attachment','point','sampled builder slot '+slot,events.points[unit+'/'+slot] ?? null)
  add(unit,'attachment','clock','transport clock and build arm heading and pitch')
  if(r.sources) add(unit,'construction','source','declared construction effect origin')
  if(r.requests) add(unit,'attachment','request','observed emitter and beam requests')
}
