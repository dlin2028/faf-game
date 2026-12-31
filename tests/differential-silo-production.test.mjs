import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents, commonDifference } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'

const fixture = name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const jobs = ['strategic','strategicExtended'].flatMap(f=>familyCases(f).map(r=>generate(r).job))
const trials = fixture('T560/trials')
const trial = job=>trials.find(r=>r.id===job.id && r.profile==='base')

test('T559 and T561 pin both scripts and compare only the inclusive native windows',()=>{
  const receipts = ['T559','T561'].flatMap(s=>fixture(s+'/receipts'))
  const limits = ['T559','T561'].flatMap(s=>fixture(s+'/through-cap'))
  assert.deepEqual(jobs.map(j=>j.id).sort(),receipts.map(r=>r.id).sort())
  for(const job of jobs){
    const source=receipts.find(r=>r.id===job.id), cap=limits.find(r=>r.id===job.id.slice(0,-2))
    assert.deepEqual([job.field,job.seed,job.digest,job.cap],['flat',9821,source.scriptSHA256,+cap.cap])
    assert.throws(()=>generate({...job,probe:!job.probe}))
    const run=trial(job)
    assert.deepEqual([run.script,run.replay,run.manifest,run.events],
      [job.digest,source.nativeSHA256??source.replaySHA256,source.manifestSHA256,source.events])
    assert.deepEqual([+run.states,+run.views,+run.checks,run.entries,run.live,run.neutral],
      [job.cap+1,job.cap+1,job.cap/50+1,cap.entries,'true','true'])
  }
})

// Build synthetic observer inputs from the screened actions. Fill unsampled
// ticks for parser coverage only. These rows are not replay evidence.
const floats = words=>words.split(' ').map(w=>w==='-'?w:Buffer.from(w,'hex').readFloatBE())
function activity(job){
  if(job.id.startsWith('strategic-561'))return fixture('T561/activity').filter(r=>r.case===job.variant)
  const rows=fixture('T559/observed').filter(r=>r.id===job.id).map(r=>({...r,actor:r.unit,stage:r.marker}))
  const labels={xsb2401:'ExperimentalNuke',ueb4302:'AntiNuke',ueb2305:'NukeMissiles'}
  for(const u of job.units.filter(u=>u.rate))rows.push({tick:5,actor:u.key,stage:'bind',fields:'1|'+labels[u.key]+'|6'})
  for(const {pilot,tick,stage,fields} of fixture('T559/pilot-calls')){
    if(pilot!=='silo559-'+job.variant+'-p'||!['stock','hp','order','callback','gone','ground'].includes(stage))continue
    const [key,...args]=fields.split('|')
    const actor=stage==='ground'?job.units.find(u=>u.lane==='nuke').key:key
    if(stage==='callback'){
      if(!/^(On|ShowBone|HideBone)/.test(args[0]))continue
      args.splice(2,2)
    }
    rows.push({tick,stage,actor,fields:args.join('|').replace('defense','tactical')||'-'})
  }
  // Unlike the pilot, T559 polls both owners before issuing their orders.
  const command=r=>Number(r.stage==='order'||r.stage==='ground')
  return rows.sort((a,b)=>command(a)-command(b))
}

function probeRows(job){
  const rows=[], ids=new Map(), extended=job.id.startsWith('strategic-561')
  const emit=(tick,...args)=>rows.push({tick:String(tick),marker:args.join('|')})
  const selected=name=>fixture('T561/'+name).filter(r=>r.case===job.variant)
  const points=extended?selected('shifts'):fixture('T559/pilot-motion')
  const positions=new Map(points.map(r=>[[r.tick,r.actor??r.id,r.stage,r.slot].join('/'),r.measuredXYZ_forward??r.observedWorldXYZ_forward]))
  const clocks=new Map(selected('clocks').map(r=>[[r.tick,r.actor,r.stage,r.kind].join('/'),[r.seconds,r.duration,r.fraction,r.rate].join(' ')]))
  function point(t,key,reason,slot){
    const xyz=positions.get([t,key,reason,slot].join('/'))
    emit(t,'point',ids.get(key),slot,reason,...(xyz?floats(xyz):[0,0,0,0,0,1]))
  }
  function path(t,u,reason){
    emit(t,'pose',ids.get(u.key),reason,u.x,16,u.z,1,0,0,0)
    for(const slot of u.slots)point(t,u.key,reason,slot)
    if(extended && job.variant!=='restart')for(const kind of ['unpack','construction']){
      const clock=clocks.get([t,u.key,reason,kind].join('/'))
      emit(t,'clock',ids.get(u.key),reason,kind,...floats(clock??'- - - -'))
    }
  }
  for(const [i,u] of job.units.entries()){
    const entity=i?1048577:1
    ids.set(u.key,entity)
    if(u.rate)emit(5,'bank',i+1,30000,3000000)
    emit(5,'spawn',entity,u.key,i+1,u.x,16,u.z,u.lane)
  }
  for(const {tick,stage,actor,fields} of activity(job)){
    const args=fields==='-'?[]:fields.split('|').flatMap(a=>a.includes(' ')?floats(a):a)
    emit(tick,stage,ids.get(actor),...args)
    if(stage==='launch')path(tick,job.units.find(u=>u.key===actor),'launch')
    if(stage==='consume'||(stage==='callback'&&args[1]==='Nuke')){
      const slot={N01:1,N02:2,N03:3,Nuke:4,B04:4,Attachpoint:5}[args[1]]
      point(tick,actor,args[0],slot)
    }
  }
  const samples=extended?selected('progress'):fixture('T559/pilot-work')
  const work=new Map(samples.map(r=>[[r.tick,r.actor??r.id].join('/'),floats([r.progress,r.mass??r.storedMass,r.energy??r.storedEnergy].join(' '))]))
  const silos=job.units.filter(u=>u.rate)
  for(let t=5;t<job.cap-1;t++)for(const u of silos){
    const entity=ids.get(u.key), experimental=u.key==='xsb2401'
    if(!experimental && t%100===0 && t<=3000)emit(t,'supply',entity,500)
    const duration=experimental?600:u.lane==='tactical'?2400:3000
    const start=experimental?(job.variant==='restart'&&t>40?67:14):t>65?39:14
    const elapsed=!experimental&&t>40&&t<=65?26:t-start
    const fraction=elapsed>=0&&elapsed<=duration?Math.fround(elapsed/duration):0
    emit(t,'work',entity,...(work.get(t+'/'+u.key)??[fraction,0,0]))
    if(job.variant!=='interception'||t<=45||t>=3098)path(t,u,'poll')
  }
  emit(job.cap-1,'end')
  return rows.sort((a,b)=>a.tick-b.tick)
}

for(const job of jobs.filter(j=>j.probe))test(job.id+' validates production, launch chains and actual contact',()=>{
  const rows=probeRows(job), run=trial(job)
  const ordinary=rows.filter(r=>/^(bank|spawn|supply|stock|hp|gone|ground|order|end)(\||$)/.test(r.marker))
  const control=jobs.find(j=>!j.probe&&j.variant===job.variant)
  assert.equal(commonDifference(job,ordinary,rows),null)
  assert.equal(compareEvents(control,ordinary,ordinary).reference,+trial(control).events)
  const index=prefix=>rows.findIndex(r=>r.marker.startsWith(prefix))
  const change=(i,marker)=>rows.with(i,{...rows[i],marker})
  const first=fixture('T560/first').find(r=>r.id===job.id)
  let candidate=rows
  if(first){
    const i=index('point|1|4|CreateSlider')
    assert.deepEqual(rows[i].marker.split('|').slice(4).map(Number),first.reference.split('|').slice(4).map(Number))
    candidate=change(i,rows[i].marker.split('|').with(4,first.candidate.split('|')[4]).join('|'))
  }
  const events=compareEvents(job,rows,candidate)
  assert.deepEqual([events.reference,events.strategic.queries.points,events.strategic.queries.clocks,events.byStage.birth.rows],
    [+run.events,+run.points,+run.clocks,+run.births])
  assert.deepEqual(activation({job,events}),[])
  const credited=activation({job,events},true)
  assert(credited.some(c=>c.mechanic==='weapons'&&c.state==='matched'))
  if(first){
    const {tick,id,slot,field,input}=events.first
    assert.deepEqual([events.different,tick,id,slot,field,input.context,input.route],[1,5,'xsb2401',4,'x','CreateSlider',[0,4]])
    assert.equal(credited.filter(c=>c.state==='different').length,1)
    const layer=trials.find(r=>r.id===job.id&&r.profile==='silo')
    assert.deepEqual([+run.changed,+layer.changed,layer.installedEvents],[job.variant==='restart'?4197:4195,0,run.referenceEvents])
  }else assert.equal(events.different,0)
  if(job.variant==='experimental'){
    const i=ordinary.findIndex(r=>r.marker==='order|1|pause')
    const extra=ordinary.toSpliced(i,0,{tick:'40',marker:'order|1048577|pause'})
    assert.throws(()=>compareEvents(control,ordinary,extra),/silo command order/)
    const work=t=>rows.findIndex(r=>+r.tick===t&&r.marker.startsWith('work|'))
    assert.throws(()=>compareEvents(job,rows,change(work(65),rows[work(40)].marker)))
  }
  if(job.variant==='interception'){
    const i=ordinary.findIndex(r=>r.marker==='order|1|release')
    const swapped=ordinary.with(i,ordinary[i+1]).with(i+1,ordinary[i])
    assert.throws(()=>compareEvents(control,ordinary,swapped),/silo command order/)
    assert.throws(()=>compareEvents(job,rows,change(index('impact|'),'impact|1|268435456|Projectile|1')))
  }
  if(job.variant==='restart'){
    const i=rows.findIndex(r=>r.tick==='41'&&r.marker.startsWith('work|'))
    assert.throws(()=>compareEvents(job,rows,change(i,'work|1|0.01|600|3900')))
  }
  if(job.variant==='aeon'){
    const i=index('point|1048577|4|launch')
    assert.throws(()=>compareEvents(job,rows.with(i,rows[i+1]),rows),/launch point/)
    assert.throws(()=>compareEvents(job,rows.toSpliced(index('point|1048577|4|poll'),1),rows),/poll point/)
    assert.throws(()=>compareEvents(job,rows.toSpliced(index('clock|1|poll|construction'),1),rows),/construction clock/)
  }
})
