import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { compareEvents, commonDifference } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { unfoldWeapons } from '../tools/differential/unfold.mjs'
import { compose, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { decode, table } from './helpers/weapon-models.mjs'
import { scaled, simulationFrames } from './helpers/attachment-frames.mjs'

const file=name=>table('T465/'+name),rows=name=>file('pair/'+name)
const sha=v=>hash('sha256',v),json=v=>sha(JSON.stringify(v,null,2)+'\n')
const family=familyCases('unfoldFire')
const [{job:plain},{job}]=family.map(generate)
const banks=unfoldWeapons(job.unit),f=Math.fround
const clocks=rows('clock'),births=rows('births')
const prior=simulationFrames('sim-101').action(job.unit,'aunfold')
const routes=new Map(rows('bindings').map(r=>[+r.slot,r]))
const aim=[14,25,13,12,17,18]
const keys=['X','Y','Z','QW','QX','QY','QZ']
const frames=new Map([...rows('parents'),...rows('all-values')].map(row=>{
  const v=keys.map(k=>decode(row[k].replaceAll(',',' ')))
  assert(v.every(a=>[1,41].includes(a.length)&&a.every(Number.isFinite)))
  return [row.refSha256,Array.from({length:41},(_,i)=>v.map(a=>a[i%a.length]))]
}))
const words=values=>values.map(v=>{
  const b=Buffer.alloc(4)
  b.writeFloatBE(v)
  return b.toString('hex')
}).join(' ')
const digest=values=>{
  const buf=Buffer.alloc(values.length*4)
  values.forEach((v,i)=>buf.writeFloatLE(v,4*i))
  return sha(buf)
}

test('T465 pins the two generated scenarios and all six weapon declarations',()=>{
  const pins=new Map(rows('case-pins').map(r=>[r.file,r.sha256]))
  assert.equal(json(family),pins.get('cases/cases.json'))
  for(const input of family){
    const {job,script}=generate(input)
    assert.equal(json(job),pins.get('cases/'+job.id+'.json'))
    assert.equal(sha(script),pins.get('cases/'+job.id+'.lua'))
    assert.equal(script.includes('CreateProjectileForWeapon'),job.probe)
    for(const v of [{yaw:1},{field:'slope'},{unit:'ura0104'},{id:'replacement'}])
      assert.throws(()=>generate({...input,...v}))
    const native=rows('native').find(r=>r.case===input.id)
    assert.equal(native.scriptSHA256,job.digest)
    assert.deepEqual([+native.cap,+native.seed,+native.scheduledMismatches],[100,9821,0])
  }
  const exits=banks.flatMap(b=>b.muzzles)
  assert.equal(new Set(exits.map(e=>e.selector)).size,26)
  assert.deepEqual(new Set(exits.flatMap(e=>e.route)),new Set(routes.keys()))
  assert.deepEqual(new Set(births.map(b=>b.selector)),new Set(exits.map(e=>e.selector)))
  assert.equal(routes.size,45)
  assert.equal(prior.seconds,f(40/30))
  for(const [slot,row]of routes){
    const ref=frames.get(row.refSha256)
    assert.equal(digest(ref.flat()),row.refSha256)
    const i=+row.simIndex0
    assert.equal(prior.tracks[i],row.selector)
    const live=Array.from({length:41},(_,j)=>prior.key(i,j))
    assert.equal(digest(live.flat()),row.simSha256)
    assert.equal(words(scaled(job.unit,decode(row.restXYZ_WXYZ))),row.scaledXYZ_WXYZ)
    const unequal=live.flatMap((p,i)=>words(p)===words(ref[i])?[]:[i])
    assert.equal(unequal.join(',')||'-',row.unequalKeys0,String(slot))
  }
})

function evaluate(clock,overrides) {
  const {tick,shot,weapon}=clock
  const bank=banks[+weapon-1],birth=+shot?births[shot-1]:null
  const route=birth?bank.muzzles.find(m=>m.selector===birth.selector).route:bank.branch
  const [seconds,,duration,phase]=decode(clock.unfoldSecondsRateDurationPhase)
  assert.equal(phase,Math.min(40,f(seconds*f(40/duration))))
  const [h,p]=decode(clock.headingPitch)
  const yaw=[f(Math.cos(h/2)),0,f(Math.sin(h/2)),0]
  const pitch=[f(Math.cos(-p/2)),f(Math.sin(-p/2)),0,0]
  let world=decode(clock.bodyXYZ_WXYZ)
  const points=new Map()
  for(const [i,slot]of route.entries()){
    const row=routes.get(slot)
    assert.equal(+row.parent,route[i-1]??-1)
    const rest=decode(row.restXYZ_WXYZ)
    let local=decode(row.scaledXYZ_WXYZ)
    if(+tick>job.spawn){
      const use=overrides.has(slot)
      const clip=use?{frames:41,key:(_,j)=>frames.get(row.refSha256)[j]}:prior
      const delta=join(interpolate(clip,+row.simIndex0,phase),inv(rest))
      local=join(scaled(job.unit,delta),local)
    }
    const before=words(local)
    if(slot===aim[weapon-1])
      local=[...local.slice(0,3),...compose(pitch,compose(yaw,local.slice(3)))]
    world=join(local,world)
    points.set(slot,{before,local:words(local),world:words(world),forward:words(rotate([0,0,1],world.slice(3)))})
  }
  return {points,exit:words(world)}
}

const ref=new Set(routes.keys()),empty=new Set()
test('T465 predicts both providers from spawn through fractional movement and the final hold',()=>{
  const seen=new Map(),different=[]
  let count=0
  assert.equal(clocks.length,182)
  for(const c of clocks){
    const a=evaluate(c,ref),b=evaluate(c,empty)
    for(const [slot,v]of a.points){
      const key=[c.tick,c.shot,slot].join('/')
      const row=[v,b.points.get(slot)]
      if(seen.has(key))assert.deepEqual(seen.get(key),row)
      seen.set(key,row)
    }
    if(+c.shot){
      const birth=births[c.shot-1]
      assert.equal(a.exit,birth.birthXYZ_WXYZ)
      assert.equal(b.exit,birth.sim101BirthXYZ_WXYZ)
      if(a.exit!==b.exit)different.push([+c.tick,+c.shot,+c.weapon,+birth.slot])
      count++
    }
  }
  assert.equal(count,56)
  assert.deepEqual(different,[[13,2,4,94]])
  const stages=rows('stages')
  assert.equal(stages.length,430)
  for(const r of stages){
    const [a,b]=seen.get([r.tick,r.shot,r.slot].join('/'))
    assert.deepEqual([a.before,a.local,a.world,a.forward],[r.preAimXYZ_WXYZ,r.localXYZ_WXYZ,r.worldXYZ_WXYZ,r.forwardXYZ])
    assert.equal(b.local,r.changedSim101LocalXYZ_WXYZ==='-'?a.local:r.changedSim101LocalXYZ_WXYZ)
    assert.equal(b.world,r.changedSim101WorldXYZ_WXYZ==='-'?a.world:r.changedSim101WorldXYZ_WXYZ)
  }
  for(const row of rows('controls')){
    const override=new Set(row.referenceOverrides.split(',').map(Number))
    const shots=clocks.filter(c=>+c.shot).map(c=>evaluate(c,override).exit)
    assert.equal(shots[1],row.secondWorldXYZ_WXYZ)
    assert.equal(shots.filter((v,i)=>births[i].birthXYZ_WXYZ!==v).length,+row.unequalBirths)
    assert.equal(+row.unequalBirths,override.has(94)?0:1)
  }
})

// Rebuild the sampled columns from the screened controls, before comparing markers.
function events(probe,overrides) {
  const rowsOut=[]
  const emit=(t,...args)=>rowsOut.push({tick:String(t),marker:args.join('|')})
  emit(5,'placed',1,1048577,1048578,1048579)
  if(probe)for(const n of job.weapons)emit(5,'bind',n,1,6,120,'true')
  emit(5,'free',1)
  const status=rows('status')
  for(let t=5;t<=97;t++){
    const s=status.find(r=>+r.tick===t)
    if(s)emit(t,'status',...decode(s.actorXYZ),s.groundHP,s.plusXAirHP,s.minusXAirHP)
    if(!probe)continue
    for(const c of clocks.filter(v=>+v.tick===t)){
      const b=+c.shot?births[c.shot-1]:null
      const {points,exit}=evaluate(c,overrides)
      if(b){
        emit(t,'launch',b.shot,b.weapon,b.selector,...decode(exit).slice(0,3))
        emit(t,'aim',b.shot,b.target,b.layer,...decode(b.targetBodyXYZ_WXYZ))
      }
      const prefix=[b?'before':'step',c.shot,c.weapon]
      emit(t,'pose',...prefix,...decode(c.bodyXYZ_WXYZ),...decode(c.unfoldSecondsRateDurationPhase).slice(0,3),
        ...decode(c.landingSecondsRateDurationPhase).slice(0,3),...decode(c.headingPitch))
      for(const k of banks[c.weapon-1].branch){
        const p=points.get(k)
        emit(t,'point',...prefix,k,...decode(p.world).slice(0,3),...decode(p.forward))
      }
      if(b)emit(t,'birth',b.shot,parseInt(b.key,16),...decode(exit),...decode(b.getterVelocityXYZ),...decode(b.projectileGoalXYZ))
    }
  }
  emit(98,'end')
  return rowsOut
}

test('T465 detects the second launch and birth independently of every scheduled check',()=>{
  const ordinary=events(false,ref),expected=events(true,ref),actual=events(true,empty)
  assert.equal(ordinary.length,9)
  assert.equal(expected.length,1302)
  assert.equal(commonDifference(job,ordinary,expected),null)
  assert.equal(commonDifference(job,ordinary,actual),null)
  assert.equal(compareEvents(plain,ordinary,ordinary).different,0)
  const report=compareEvents(job,expected,actual),first=report.first
  assert.equal(report.different,2)
  assert.deepEqual([first.tick,first.stage,first.row,first.field,first.entity,first.slot],[13,'launch',353,'y','1',94])
  assert.deepEqual(first.path,[0,4,6,12,20,94])
  assert.equal(first.input.before.phase,24.000001907348633)
  assert.equal(first.input.projectile,'268435457')
  assert.equal(report.byStage.birth.different,1)
  assert.deepEqual(activation({job,events:report},false),[])
  assert.deepEqual(activation({job,events:report},true).map(r=>[r.mechanic,r.state]),[
    ['attachment','different'],['targeting','matched'],['weapons','different']])
  assert.equal(compareEvents(job,expected,events(true,new Set([94]))).different,0)
  const changed=structuredClone(actual)
  changed.splice(360,1)
  const missing=compareEvents(job,expected,changed)
  assert.equal(missing.unfoldFire.candidate,null)
  assert(activation({job,events:missing},true).every(r=>r.state==='unobserved'))
  const shifted=structuredClone(actual)
  const hp=shifted.find(r=>r.marker.startsWith('status|'))
  hp.marker=hp.marker.replace(/\|4000$/,'|3999')
  assert.equal(commonDifference(job,ordinary,shifted).entity,'1048579')
  assert.throws(()=>compareEvents(job,expected,actual.slice(0,-1)),/missing end/)
})

test('T465 requires a positive action read and preserves negative controls and reader tails',()=>{
  const results=file('comparison'),launches=file('launches'),tails=file('tails')
  assert.equal(results.length,8)
  assert.equal(launches.length,8)
  assert.equal(tails.length,32)
  for(const r of results){
    const p=rows('native').find(v=>v.case===r.case)
    const probe=p.probe==='true',fixed=['muzzle','all'].includes(r.arm)
    const l=launches.find(v=>v.case===r.case&&v.arm===r.arm)
    assert.deepEqual([r.scriptSHA256,r.replaySHA256,r.manifest],[p.scriptSHA256,p.recordingSHA256,rows('runtime').find(v=>v.key==='kit').digest])
    assert.deepEqual([+r.states,+r.views,+r.entries,+r.checks,+r.unequalChecks,+r.reads,+r.markers],[101,101,1674,3,0,1,+p.events])
    assert.deepEqual([+r.unequalStates,+r.unequalViews,+r.unequalEntries],Array(3).fill(fixed?0:5))
    assert.deepEqual([+l.live,+r.strict,+l.missingReports,+r.unequalMarkers],[+fixed,0,0,probe&&!fixed?2:0])
    if(probe){
      assert.deepEqual([+l.launches,+l.births,+l.differentLaunches,+l.differentBirths],[56,56,+!fixed,+!fixed])
      assert.equal(l.birth2XYZ_WXYZ,fixed?births[1].birthXYZ_WXYZ:births[1].sim101BirthXYZ_WXYZ)
    }
    const after=tails.filter(v=>v.case===r.case&&v.arm===r.arm&&+v.unequalRows)
    assert.deepEqual(after.map(v=>v.stream),['views','entries'])
    assert(after.every(v=>+v.firstBeat>job.cap))
  }
})
