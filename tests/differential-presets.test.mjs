import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import test from 'node:test'
import {table} from '../tools/differential/tables.mjs'
import {generate,familyCases} from '../tools/differential/cases.mjs'
import {compareEvents} from '../tools/differential/compare.mjs'
import {activation,family} from '../tools/differential/report.mjs'
import {schedulePreset,inspectPreset} from '../tools/differential/preset-observations.mjs'

const rows=s=>table(new URL('../spec/reference/fixtures/T656/'+s+'.tsv',import.meta.url))
const traceHash=list=>hash('sha256','tick\tmarker\n'+list.map(t=>t.tick+'\t'+t.marker+'\n').join(''))
const sum=(rows,key)=>rows.reduce((n,r)=>n+Number(r[key]),0)

function expand(){
  const lookup=Object.fromEntries(['schedule','reference','pilots','equipment','launches'].map(n=>[n,rows(n)]))
  const dictionary=name=>{
    const values=rows(name)
    const seen=new Set()
    for(const [i,{key,...fields}]of values.entries()){
      assert.equal(+key,i+1)
      const value=JSON.stringify(fields)
      assert(!seen.has(value))
      seen.add(value)
    }
    return n=>{
      const {key,...data}=values[+n-1]
      assert.equal(String(n),key)
      return data
    }
  }
  const body=dictionary('bodies'),control=dictionary('controls'),point=dictionary('points'),target=dictionary('targets')
  lookup.bodies=[];lookup.controls=[];lookup.trajectories=[];lookup.targets=[]
  const routes=new Map(lookup.pilots.map(t=>[t.unit,schedulePreset(t.unit).route]))
  for(const {unit,tick,entity,phase,shot,body:b,control:c,path,target:t}of rows('frames')){
    const sample={unit,tick,entity,phase,shot}
    lookup.bodies.push({...sample,...body(b)})
    lookup.controls.push({...sample,...control(c)})
    const route=routes.get(unit),indices=path.split(',')
    assert.equal(indices.length,route.length)
    for(const [i,slot]of route.entries())lookup.trajectories.push({...sample,slot:String(slot),...point(indices[i])})
    if(t!=='-'){
      assert.equal(phase,'tick')
      lookup.targets.push({unit,tick,actor:entity,...target(t)})
    }else assert.notEqual(phase,'tick')
  }
  return lookup
}

const bodyFields='x y z w qx qy qz vx vy vz'
const params=(row,names)=>names.split(' ').map(k=>{
  assert.equal(typeof row[k],'string',k)
  return row[k]
})
const count={ual0301:20,uel0301:25,url0301:42,xsl0301:18}

// Schedules identify units, not individual shots. Use the measured order
// of body samples to put each launch between the correct two snapshots.
function reconstruct(job,lookup){
  const {id,unit,probe}=job,def=schedulePreset(unit)
  const run=lookup.schedule.find(r=>r.id===id)
  assert.deepEqual([run.actor,run.probe],[unit,String(probe)])
  const trial=lookup.pilots.find(t=>t.unit===unit)
  const byUnit=n=>lookup[n].filter(t=>t.unit===unit)
  const [bodies,controls,tracks,items,targets,births]=
    ['bodies','controls','trajectories','equipment','targets','launches'].map(byUnit)
  const rows=[]
  const mark=(tick,...parts)=>rows.push({tick:String(tick),marker:parts.join('|')})
  const actor=run.actorEntity
  let poseIndex=0,trackIndex=0,itemIndex=0,targetIndex=0,seenShots=0
  function sample(tick,phase,n){
    const key=[unit,String(tick),actor,phase,String(n)]
    const match=r=>assert.deepEqual(params(r,'unit tick entity phase shot'),key)
    const b=bodies[poseIndex],c=controls[poseIndex++]
    match(b)
    match(c)
    mark(tick,'body',actor,phase,n,...params(b,bodyFields))
    mark(tick,'control',actor,phase,n,...params(c,'seconds duration fraction rate heading pitch sliders returnSpeed maxRadius'))
    for(const slot of def.route){
      const tr=tracks[trackIndex++]
      match(tr)
      assert.equal(+tr.slot,slot)
      mark(tick,'path',actor,phase,n,slot,...params(tr,'x y z forwardX forwardY forwardZ'))
    }
  }
  function equipment(tick,phase,n){
    for(const expected of def.items){
      const r=items[itemIndex++]
      assert.deepEqual(params(r,'tick entity phase shot item'),[String(tick),actor,phase,String(n),expected.name])
      mark(tick,'equipped',actor,phase,n,r.item,r.present)
    }
  }
  function shots(tick){
    while(probe&&+bodies[poseIndex]?.tick===tick&&bodies[poseIndex].phase==='before'){
      const l=births[seenShots++]
      assert.deepEqual([+l.tick,l.actor,l.weapon1,+l.shot],[tick,actor,def.label,seenShots])
      assert.deepEqual(params(l,'px py pz'),params(l,'x y z'))
      mark(tick,'launch',actor,l.shot,...params(l,'chosen selectorType selector x y z'))
      equipment(tick,'launch',l.shot)
      sample(tick,'before',l.shot)
      mark(tick,'birth',actor,l.shot,...params(l,'projectile px py pz w qx qy qz vx vy vz'))
      sample(tick,'after',l.shot)
    }
  }
  mark(run.actorTick,'create','actor',actor,unit,'Land')
  mark(run.spotterTick,'create','spotter',run.spotterEntity,run.spotter,'Land')
  if(probe){
    mark(run.actorTick,'assigned',actor,trial.assignedName,trial.base,trial.orderedItems)
    mark(run.actorTick,'bind',actor,1,def.label,count[def.base],true)
  }
  for(let tick=5;tick<179;tick++){
    shots(tick)
    if(tick===+run.freeTick)mark(tick,'order','free',actor)
    if(tick===+run.moveTick)mark(tick,'order','move',actor)
    if(tick===+run.targetTick)mark(tick,'create','target',run.targetEntity,run.target,'Land')
    if(!probe)continue
    if(tick<=10)equipment(tick,'tick',0)
    sample(tick,'tick',0)
    const t=targets[targetIndex++]
    assert.deepEqual([+t.tick,t.actor],[tick,actor])
    mark(tick,'target',actor,...params(t,'alive entity seen radar chosen x y z w qx qy qz'))
    shots(tick)
  }
  mark(run.finishTick,'finish',...params(trial,'actorAlive targetAlive spotterAlive'))
  mark(run.finishTick,'end')
  if(probe)assert.deepEqual([poseIndex,poseIndex,trackIndex,itemIndex,targetIndex,seenShots],
    [bodies.length,controls.length,tracks.length,items.length,targets.length,births.length])
  return rows
}

const lookup=expand()
const jobs=familyCases('preset').map(c=>generate(c).job)
const pilot=jobs.find(t=>t.unit==='uel0301_combat'&&t.probe)

test('T656 reproduces every preset and bare control through each weapon birth',()=>{
  assert.equal(jobs.length,58)
  assert.deepEqual(jobs,[...familyCases('presetPilot'),...familyCases('presetRest')].map(c=>generate(c).job))
  assert.equal(new Set(jobs.map(family)).size,29)
  assert.deepEqual([lookup.bodies.length,lookup.controls.length,lookup.trajectories.length,lookup.targets.length],
    [5744,5744,37626,5046])
  const schedules=rows('shots'),activity=rows('activities')
  const evidence=rows('installed').filter(t=>t.arm!=='recheck')
  assert.deepEqual(['state','checks','stored','views','entries','markers','strict','viewsExtra','entriesExtra']
    .map(k=>sum(evidence,k)),[10498,232,231,10498,643784,56211,0,452,452])
  assert.equal(lookup.launches.length,349)
  for(const [i,job] of jobs.entries()){
    const list=reconstruct(job,lookup)
    const r=lookup.reference[i],t=evidence[i]
    assert.deepEqual([r.id,r.scriptSHA256,r.eventsSHA256,+r.markers],[job.id,job.digest,traceHash(list),list.length])
    assert.deepEqual([t.id,t.script,t.events,t.replay,t.manifest,t.stored],
      [r.id,r.scriptSHA256,r.eventsSHA256,r.replaySHA256,r.manifestSHA256,r.stored])
    assert.equal(t.pin,'832e30dfcf3e6ce76fde1ba3d60f16dd550addc0ac8aa0364283f5167365cd87')
    assert.deepEqual([t.live,t.native,t.ordered,t.unresolved],['1','0','1','1,2'])
    const events=compareEvents(job,list,list)
    assert.deepEqual(activation({job,events},false),[])
    const observed=activation({job,events},true)
    if(!job.probe){
      assert.deepEqual(observed,[])
      continue
    }
    const summary=events.preset
    const evidenceRow=schedules.find(t=>t.id===job.id)
    for(const [k,v]of Object.entries(evidenceRow))if(k!=='id')assert.equal(String(summary[k]??'-'),v,k)
    assert.deepEqual([summary.firstWalk,summary.firstClock,summary.walkTicks,summary.clockTicks,
      summary.reached,summary.firstStop,summary.failed],[64,64,66,66,119,130,0])
    assert(summary.firstMovingShot>=64&&summary.firstMovingShot<130)
    const project=r=>[r.mechanic,r.stage,r.state,+r.rows,+r.different]
    assert.deepEqual(observed.map(project),activity.filter(x=>x.id===job.id).map(project))
    assert(observed.every(t=>t.state==='matched'&&t.rows>0))
  }
  const old=table(new URL('../spec/reference/fixtures/T641/operations.tsv',import.meta.url))
  const fresh=activity.filter(t=>old.find(p=>p.id===t.unit).untested.split(',').includes(t.mechanic))
  assert.equal(activity.length,112)
  assert.equal(new Set(fresh.map(t=>t.unit+'/'+t.mechanic)).size,100)
})

test('T656 distinguishes assignment, replacement and active range from the bare controls',()=>{
  const units=rows('presets'),shots=rows('shots')
  assert.equal(units.length,25)
  assert.equal(units.reduce((s,t)=>s+t.assigned.split(',').length,0),45)
  assert.equal(units.reduce((s,t)=>s+t.active.split(',').length,0),42)
  assert.equal(units.filter(t=>t.replaced!=='-').length,3)
  assert.equal(shots.filter(t=>+t.long>0).length,12)
  assert.deepEqual([sum(shots,'births'),sum(shots,'long')],[349,51])
  for(const t of shots){
    const p=units.find(u=>u.id===t.unit)
    if(!p){
      assert.equal(t.installed,'-')
      assert.equal(t.long,'0')
      assert(+t.firstShot>=60)
      continue
    }
    assert.equal(t.installed,'7')
    const enabled=p.active.split(',')
    const seen=lookup.equipment.filter(e=>e.unit===p.id)
    assert.equal(seen.length,(6+(+t.shots))*p.assigned.split(',').length)
    for(const e of seen)assert.equal(e.present,String(+e.tick>=7&&enabled.includes(e.item)))
    assert.equal(t.radius,p.expectedMaxRadius)
    const enhanced=+p.expectedMaxRadius>+p.bareMaxRadius
    assert.equal(+t.long>0,enhanced)
    assert.equal(+t.firstShot<60,enhanced)
    const control=shots.find(k=>k.unit===p.base)
    assert.equal(control.radius,p.bareMaxRadius)
    if(enhanced)assert(+t.firstShot<+control.firstShot)
  }
})

test('T656 preserves the absent report and checks the two independent repeat recordings',()=>{
  const primary=rows('installed').filter(t=>t.arm!=='recheck'),repeat=rows('installed').filter(t=>t.arm==='recheck')
  const id='preset-656-xsl0301-engineer-a'
  assert.deepEqual(primary.filter(t=>+t.stored!==4).map(t=>t.id),[id])
  const checks=rows('repeat-report-positions')
  assert.equal(checks.length,16)
  assert.deepEqual(checks.filter(t=>t.reported==='-').map(t=>[t.arm,t.attempt,t.beat]),[['a','primary','150']])
  assert.equal(checks.find(t=>t.arm==='a'&&t.attempt==='repeat'&&t.beat==='150').priorAdvances,'152')
  for(const t of checks)if(t.reported!=='-')assert.equal(t.reported,t.computed)
  assert.deepEqual(rows('repeat-advances').map(t=>+t.advances),[181,191,194,194])
  assert(rows('repeat-comparison').every(t=>t.firstLiveDifference==='-'))
  assert.equal(repeat.length,2)
  for(const t of repeat){
    const old=primary.find(p=>p.id===t.id)
    const source=rows('repeat-reference').find(r=>r.id===t.id)
    assert.deepEqual([t.script,t.events,t.replay,t.manifest],[old.script,old.events,source.replaySHA256,source.manifestSHA256])
    assert.notEqual(t.replay,old.replay)
    assert.deepEqual([t.live,t.ordered,t.native,t.stored,t.strict],['1','1','0','4','0'])
  }
})

test('T656 rejects a wrong parent, suppresses unpaired coverage and identifies changed launch inputs',()=>{
  const original=reconstruct(pilot,lookup)
  const at=original.findIndex(t=>t.marker.startsWith('path|1|before|1|'))
  const missing=original.toSpliced(at+1,1)
  assert.throws(()=>inspectPreset(pilot,missing))
  const wrong={...pilot,unit:'uel0301'}
  assert.throws(()=>inspectPreset(wrong,original))
  for(const [prefix,column,field,mechanic]of [
    ['equipped|1|launch|1|',5,'present','enhancement'],
    ['path|1|before|1|',5,'x','weapons'],
    ['launch|1|1|',3,'target','targeting'],
    ['birth|1|1|',11,'vx','weapons']
  ]){
    const changed=structuredClone(original)
    const row=changed.find(t=>t.marker.startsWith(prefix))
    const parts=row.marker.split('|')
    parts[column]=field==='present'?'false':String(Number(parts[column])+1)
    row.marker=parts.join('|')
    const events=compareEvents(pilot,original,changed)
    assert.deepEqual([events.different,events.first.id,events.first.field],[1,pilot.unit,field])
    assert.deepEqual(activation({job:pilot,events},false),[])
    assert.equal(activation({job:pilot,events},true).find(t=>t.mechanic===mechanic).state,'different')
  }
})
