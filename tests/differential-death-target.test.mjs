import assert from 'node:assert/strict'
import test from 'node:test'
import { hash } from 'node:crypto'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { deathAction, deathPath } from '../tools/differential/death-target.mjs'
import { commonEvents } from '../tools/differential/observations.mjs'
import { interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { clipRecord, assetText } from '../tools/forms.mjs'
import { encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const file=name=>table('T468/'+name),rows=name=>file('pair/'+name)
const family=familyCases('deathTarget'),jobs=family.map(input=>generate(input).job)
const unit='xel0305', prior=simulationFrames('sim-102'), rig=prior.rig(unit)
const sha=v=>hash('sha256',v),json=v=>sha(JSON.stringify(v,null,2)+'\n')
const f=Math.fround
const words=vs=>vs.map(v=>{
  const b=Buffer.alloc(4)
  b.writeFloatBE(v)
  return b.toString('hex')
}).join(' ')
const digest=keys=>{
  const values=keys.flat(),data=Buffer.alloc(4*values.length)
  values.forEach((v,i)=>data.writeFloatLE(v,i*4))
  return sha(data)
}
const bindings=rows('bindings'), inputs=rows('inputs')
const keys=new Map(rows('values').map(r=>{
  const columns=['X','Y','Z','QW','QX','QY','QZ'].map(k=>decode(r[k].replaceAll(',',' ')))
  assert(columns.every(a=>[1,+r.frames].includes(a.length)&&a.every(Number.isFinite)))
  const data=Array.from({length:+r.frames},(_,i)=>columns.map(a=>a[i%a.length]))
  assert.equal(digest(data),r.refSha256)
  return [r.refSha256,data]
}))
const actions=new Map()
for(const g of [307,308,309,310]){
  const {clip:path,frames,secondsBits}=deathAction(g)
  const live=prior.action(unit,path.split(unit+'_')[1].slice(0,-4))
  assert.equal(live.frames,+frames)
  assert.equal(words([live.seconds]),secondsBits)
  const records=bindings.filter(b=>+b.group===g)
  const data=records.map(b=>{
    const i=+b.simIndex0
    const before=i<0?null:Array.from({length:live.frames},(_,t)=>live.key(i,t))
    const changed=b.simSha256!==b.refSha256
    return changed?keys.get(b.refSha256):before
  })
  const measured={frames:live.frames,seconds:live.seconds,tracks:records.map(b=>b.selector),key:(i,t)=>data[i][t]}
  actions.set(g,{sim102:live,reference:measured})
}

test('T468 regenerates all six pinned cases with their own recordings and controllers',()=>{
  const pins=new Map(rows('pins').map(r=>[r.file,r.sha256]))
  assert.equal(json(family),pins.get('cases/cases.json'))
  assert.deepEqual(jobs.map(j=>j.cap),[500,500,100,100,100,100])
  for(const input of family){
    const {job,script}=generate(input)
    const n=rows('native').find(r=>r.case===job.id)
    assert.equal(json(job),pins.get('cases/'+job.id+'.json'))
    assert.equal(sha(script),pins.get('cases/'+job.id+'.lua'))
    assert.equal(n.scriptSHA256,job.digest)
    assert.deepEqual([+n.seed,+n.nativeCheckMismatches,+n.group],[9821,0,job.group])
    assert.equal(script.includes('GetBoneDirection'),job.probe)
    for(const change of [{field:'slope'},{id:'replaced'},{unit:'url0303'},{probe:!job.probe},{partner:'ura0107'}])
      assert.throws(()=>generate({...input,...change}))
    const reads=rows('reads').filter(r=>r.case===job.id)
    assert(reads.every(r=>+r.referenceReads&&+r.sim102Reads))
    assert(reads.some(r=>r.path===job.model)&&reads.some(r=>r.path===deathAction(job.group).clip))
  }
})

test('T468 links the eight changes to signed keys and checks every existing binding',()=>{
  assert.deepEqual([inputs.length,keys.size,bindings.length],[8,8,12])
  assert.deepEqual(deathPath(4),[0,1,4])
  for(const b of bindings){
    const slot=+b.slot,point=rig[slot]
    assert.equal(point.name,b.selector)
    assert.equal(point.parent,+b.parent)
    assert.equal(words(point.rest),b.restXYZ_WXYZ)
    assert.equal(words(scaled(unit,point.rest)),b.scaledXYZ_WXYZ)
    const {reference,sim102}=actions.get(+b.group)
    for(const [action,expected] of [[reference,b.refSha256],[sim102,b.simSha256]]){
      const i=action.tracks.indexOf(point.name)
      if(action===sim102)assert.equal(i,+b.simIndex0)
      assert.equal(i<0?'-':digest(Array.from({length:action.frames},(_,t)=>action.key(i,t))),expected)
    }
    const input=inputs.filter(r=>r.clip===deathAction(+b.group).clip&&r.slot===b.slot)
    assert.equal(input.length,Number(b.refSha256!==b.simSha256))
    if(input.length)for(const k of ['selector','parent','scaleBits','restXYZ_WXYZ','refSha256'])assert.equal(input[0][k],b[k])
  }
})

test('T468 reconstructs the private three-action layer from the signed handoff',()=>{
  const changes=file('intervention'),files=[]
  let records=''
  assert.deepEqual(changes.map(r=>r.slots),['1,4','0,1,4','0,1,4'])
  for(const r of changes){
    const c=actions.get(+r.group).reference
    const tracks=c.tracks.map((name,i)=>({name,sample:t=>c.key(i,Math.round(t*(c.frames-1)))}))
    const record=clipRecord(r.path,c.frames,c.seconds,tracks)
    const data=encodeClip(record)
    assert.deepEqual([r.path,+r.bytes,r.sha256,r.recipeSHA256],
      [deathAction(+r.group).clip,data.length,sha(data),sha(assetText(record))])
    records+=assetText(record)
    files.push([r.path,data.length,sha(data)])
  }
  for(const r of changes){
    assert.equal(sha(records),r.jsonlSHA256)
    assert.equal(sha(JSON.stringify(files)+'\n'),r.indexSHA256)
  }
})

test('T468 reproduces the held fold and both pose banks at 60 measured local and world stages',()=>{
  const stages=rows('stages'),masks=rows('masks')
  assert.equal(stages.length,60)
  const resolved=new Map()
  for(const r of stages){
    const group=+r.group,slot=+r.slot,point=rig[slot],action=actions.get(group)[r.provider]
    const [phase]=decode(r.phase)
    const m=masks.find(m=>m.case===r.case&&m.provider===r.provider)
    assert.equal(m.enabledBits,'1'.repeat(14))
    assert.equal(+m.boundCount,r.provider==='reference'?13:1)
    assert.equal(m.slope,words([f((action.frames-1)/action.seconds)]))
    assert([0,1].includes(+r.scriptTick-r.frame))
    if(+r.scriptTick>+r.frame)assert.equal(r.phase,m.phase)
    const held=r.case==='drop468-p'
    const layers=held?[[actions.get(310)[r.provider],0]]:[]
    if(held)assert.equal(m.foldRateSecondsPhase,'bf800000 00000000 00000000')
    const parent=decode(r.parentXYZ_WXYZ)
    if(slot)assert.equal(words(resolved.get(point.parent)),r.parentXYZ_WXYZ)
    let local=prior.evaluate(unit,slot,parent,layers).local
    assert.equal(words(local),r.incomingXYZ_WXYZ)
    const i=action.tracks.indexOf(point.name)
    if(i>=0){
      const sample=interpolate(action,i,phase)
      const delta=scaled(unit,join(sample,inv(point.rest)))
      assert.equal(words(sample),r.sampleXYZ_WXYZ)
      assert.equal(words(delta),r.scaledDeltaXYZ_WXYZ)
      local=join(delta,local)
    }else assert.deepEqual([r.sampleXYZ_WXYZ,r.scaledDeltaXYZ_WXYZ],['-','-'])
    assert.equal(words(local),r.storedLocalXYZ_WXYZ)
    const world=join(local,parent)
    assert.equal(words(world),r.worldXYZ_WXYZ)
    assert.equal(words(rotate([0,0,1],world.slice(3))),r.forwardXYZ)
    resolved.set(slot,world)
  }
})

// Assemble the two marker sequences from screened launches, flight readings
// and independently evaluated joint motion. No recording or log is needed.
function airRows(job,provider){
  const guide=job.partner==='xsa0203',name=job.id.slice(0,-2)
  const flights=rows('flight').filter(r=>r.case===name&&r.provider===provider)
  const targets=rows('resolve').filter(r=>r.case===name&&r.provider===provider)
  const seq=[],body=[116,16,96,1,0,0,0],actor=1048577
  const log=(tick,...args)=>seq.push({tick:String(tick),marker:args.join('|')})
  log(5,'spawn',job.partner,1,'Air',112,guide?26:34,42)
  log(5,'spawn',job.unit,actor,'Land',...body.slice(0,3))
  log(5,'spawn','uel0105',2,'Land',104,16,90)
  if(guide)log(5,'binding',1,1,true)
  log(5,'binding',1,2,true)
  log(8,'attack',1,actor)
  let seconds=0
  const action=actions.get(job.group)[provider]
  for(let tick=guide?45:23;tick<job.kill+22;tick++){
    if(tick===job.kill)log(tick,'kill',actor,7200)
    const active=tick>job.kill
    if(active)seconds=Math.min(2,f(seconds+f(.1)))
    const phase=f(seconds*30)
    log(tick,'target',actor,...body,...(active?[seconds,1,2]:['-','-','-']))
    for(const slot of [0,1,4]){
      const {world,observed}=prior.evaluate(unit,slot,body,active?[[action,phase]]:[])
      log(tick,'control',actor,slot,...observed)
      for(const r of targets.filter(r=>+r.tick===tick&&+r.slot===slot)){
        assert.equal(words([phase]),r.phase)
        assert.equal(words(world),r.targetXYZ_WXYZ)
        assert.equal(words(observed.slice(3)),r.forwardXYZ)
      }
    }
    for(const p of flights.filter(p=>+p.tick===tick)){
      const state=decode(p.projectileXYZ_WXYZ)
      if(p.event==='birth')log(tick,'launch',p.projectileNumber,p.muzzle,actor,...state.slice(0,3))
      log(tick,p.event,p.projectileNumber,parseInt(p.projectileKey,16),...state,...decode(p.velocityXYZ),...decode(p.targetXYZ))
    }
    if(guide&&tick===job.kill)for(const side of ['Left','Right']){
      log(tick,'launch',3,side+'_Muzzle02',actor,0,0,0)
      log(tick,'empty',3)
    }
  }
  log(job.kill+22,'gone',actor)
  log(99,'end')
  return seq
}

function reads(job) {
  const paths=rows('reads').filter(r=>r.case===job.id).map(r=>({path:r.path,reads:1}))
  return {reference:paths,candidate:paths}
}

test('T468 separates post-lethal target XYZ from integrated motion and other joint samples',()=>{
  for(const index of [3,5]){
    const job=jobs[index],plain=jobs[index-1],guide=index===5
    const expected=airRows(job,'reference'),actual=airRows(job,'sim102')
    const common=commonEvents(job,expected)
    assert.equal(commonDifference(plain,common,actual),null)
    assert.equal(compareEvents(plain,common,common).different,0)
    const events=compareEvents(job,expected,actual),{motion,getters,reference}=events.deathTarget
    const first=events.byStage.flight.first
    assert.deepEqual([events.byStage.control.different,events.different],[42,guide?51:81])
    assert.deepEqual([first.tick,first.field,first.entity,first.slot,first.input.phase],
      [job.kill+1,'targetX','1048577',guide?1:4,3])
    assert.deepEqual(first.path,deathPath(first.slot))
    assert.equal(getters.first.field,'targetX')
    assert.deepEqual([getters.rows,getters.different,motion.rows,motion.different],guide?[9,9,13,0]:[39,39,42,0])
    assert.deepEqual(reference.empty.map(e=>e.serial),guide?[3,3]:[])
    const trial={job,events,reads:reads(job)}
    assert.deepEqual(activation(trial),[])
    assert.deepEqual(activation({...trial,reads:{reference:trial.reads.reference,candidate:[]}},true),[])
    const exercised=activation(trial,true)
    assert(exercised.some(r=>r.mechanic==='attachment'&&r.state==='different'&&r.rows===getters.rows))
    assert(exercised.some(r=>r.stage==='flight'&&r.mechanic==='weapons'&&r.state==='matched'))
    assert.equal(compareEvents(job,expected,expected).different,0)
    const changed=structuredClone(expected)
    const i=changed.findIndex(r=>r.marker.startsWith('flight|'))
    const fields=changed[i].marker.split('|')
    fields[10]='100'
    changed[i].marker=fields.join('|')
    const altered=compareEvents(job,expected,changed)
    assert.equal(altered.first.field,'vx')
    assert.equal(altered.deathTarget.motion.first.field,'vx')
    assert.deepEqual([altered.deathTarget.motion.different,altered.deathTarget.getters.different],[1,0])
    changed.splice(changed.findIndex(r=>r.marker.startsWith('birth|')),1)
    const malformed=compareEvents(job,expected,changed)
    assert.equal(malformed.deathTarget.candidate,null)
    assert.deepEqual(activation({...trial,events:malformed},true),[])
    const missing=actual.filter(r=>!r.marker.startsWith('kill|'))
    assert.equal(commonDifference(plain,common,missing).tick,job.kill)
    assert.throws(()=>compareEvents(job,expected,actual.slice(0,-1)),/missing end/)
  }
})

test('T468 drop keeps the wreck and helper sequence separate from control-only measurements',()=>{
  const [plain,job]=jobs
  const probes=rows('drop').filter(r=>r.provider==='reference').map(({tick,marker})=>({tick,marker}))
  const common=commonEvents(job,probes)
  assert.equal(compareEvents(plain,common,common).reference,11)
  const sequence=[]
  for(let t=5;t<=499;t++){
    const at=probes.filter(r=>+r.tick===t)
    if(t===5)sequence.push(...at)
    if(t<286){
      const held=t>=41&&t<=250,active=t>=265
      const log=(...args)=>sequence.push({tick:String(t),marker:args.join('|')})
      log('rider',2,held?1:2,held,t<250?'Land':t===250?'Water':t<272?'Air':'Seabed',
        112,16,112,1,0,0,0,...(active?[f((t-264)/10),1,2]:['-','-','-']),0,-1,2)
      for(const n of [0,1,4,7,13])log('control',2,n,112,16,112,0,0,1)
    }
    if(t!==5)sequence.push(...at)
  }
  const changed=structuredClone(sequence)
  const point=changed.find(r=>r.tick==='265'&&r.marker.startsWith('control|2|7|'))
  point.marker=point.marker.replace('|112|','|113|')
  const events=compareEvents(job,sequence,changed)
  assert.equal(commonDifference(plain,common,changed),null)
  assert.deepEqual([events.first.tick,events.first.field,events.first.path,events.first.input.phase],[265,'x',[0,1,4,7],3])
  const {cargo,draws,reads:positions,callbacks}=events.deathTarget.reference
  assert(cargo.loaded&&cargo.released&&!cargo.sink)
  assert.deepEqual([draws,positions,callbacks],[28,0,[{tick:284,name:'CreateWreckage'}]])
  const exercises=activation({job,events,reads:reads(job)},true)
  assert(exercises.some(r=>r.mechanic==='death-effects'&&r.state==='matched'))
  assert(!exercises.some(r=>['attachment','sinking'].includes(r.mechanic)))
})

test('T468 intervention restores all 48 getters while leaving 42 sampled barrel and muzzle differences',()=>{
  const comparison=file('comparison'),effects=file('effects'),residual=file('residual'),tails=file('tails')
  assert.deepEqual([comparison.length,effects.length,residual.length,tails.length],[12,12,42,48])
  for(const arm of ['baseline','targets']){
    const trials=comparison.filter(r=>r.arm===arm)
    const sum=(rs,k)=>rs.reduce((a,r)=>a+Number(r[k]),0)
    assert.deepEqual(trials.map(t=>t.case),jobs.map(j=>j.id))
    assert.deepEqual(['states','checks','views','entries','unequalMarkers'].map(k=>sum(trials,k)),
      [1406,34,1406,12858,arm==='baseline'?237:42])
    for(const t of trials){
      const n=rows('native').find(n=>n.case===t.case)
      const result=effects.find(v=>v.arm===arm&&v.case===t.case)
      assert.deepEqual([t.scriptSHA256,t.replaySHA256,t.markers],[n.scriptSHA256,n.replaySHA256,n.referenceMarkers])
      assert.deepEqual([+t.unequalStates,+t.unequalChecks,+t.unequalViews,+t.unequalEntries,+t.nativeMismatches,+t.strict],Array(6).fill(0))
      assert.deepEqual([+t.reads,+result.neutral,+result.unequalMotion,+result.sinkingReads],[1,1,0,0])
      assert.deepEqual([result.timedDifferences,result.untimedDifferences],[t.unequalMarkers,t.unequalMarkers])
      const tail=tails.filter(v=>v.arm===arm&&v.case===t.case&&+v.unequalRows)
      assert.deepEqual(tail.map(v=>v.stream),['views','entries'])
      assert(tail.every(v=>+v.firstBeat>+n.cap))
    }
    const samples=effects.filter(r=>r.arm===arm)
    assert.deepEqual(['draws','flight','postLethalGetters','unequalGoals','unequalControls'].map(k=>sum(samples,k)),
      [28,55,48,arm==='baseline'?48:0,arm==='baseline'?189:42])
  }
  for(const [i,r] of residual.entries()){
    assert.deepEqual([r.case,+r.scriptTick,+r.slot],['drop468-p',265+Math.floor(i/2),i%2?13:7])
    assert.notEqual(r.referenceWords,r.candidateWords)
  }
})
