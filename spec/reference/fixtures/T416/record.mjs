import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { familyCases, generate, table } from '../../../../tools/differential/cases.mjs'
import { readBatch, report } from '../../../../tools/differential/report.mjs'
import { engineerSummary } from '../../../../tools/differential/service-observations.mjs'

const [work,out,selection='abcdefghijk']=process.argv.slice(2)
assert(work&&out&&/^[a-k]+$/.test(selection),'record.mjs <work> <new-directory> [batch letters]')
const families=['engineerPilot','engineerRest','engineerVariantsPilot','engineerTiming',
  'engineerCommanders','engineerPresetsA','engineerPresetsB','engineerTurrets','engineerIsolated',
  'engineerPower','engineerEarly']
const sim96='dbe39895fa63cda8ea67866655a66ec7cd7b3e0452a02aa78192c53b859a0198'
const layers={
  b:{name:'open',digest:'d71b46900a1cee14f081b9bf85790caf73a36bc0a80de23445b4521d14317da6'},
  c:{name:'arm',digest:'2ab2bc731a1327f13faf458438ebc225fd8b79c19f75c4d0a0ba038bfe8310d1'}
}
const trials=[],pairs=[],pins=[],results=[],workRows=[],other=[],differences=[],poses=[]
const diagnostic={open:[],arm:[]},armPoses=[],power=[]
const channels=new Map()

// Consecutive changes share one start tick. Hold the last value until the next run.
function encode(rows,fields){
  const series=[]
  let next=5
  for(const r of rows){
    assert.equal(+r.firstTick,next)
    assert(+r.lastTick>=next)
    const values=fields.flatMap(k=>r[k].split(' '))
    for(const [i,value] of values.entries()){
      assert.match(value,/^[0-9a-f]{8}$/)
      const axis=series[i]??=[]
      if(axis.at(-1)?.[1]!==value)axis.push([next,value])
    }
    next=+r.lastTick+1
  }
  assert.equal(next,399)
  return series.map(s=>{
    const runs=[]
    for(const [i,[t,value]] of s.entries()){
      if(i&&s[i-1][0]===t-1)runs[runs.length-1]+=value
      else runs.push(t+'/'+value)
    }
    const key=runs.join(',')
    if(!channels.has(key))channels.set(key,channels.size+1)
    return channels.get(key)
  }).join(' ')
}

function recordPoints({job,events},rows){
  const {id}=job
  const byEntity=Map.groupBy(rows,r=>r.engineer)
  assert.equal(byEntity.size,3)
  for(const lane of events.engineer.reference.lanes){
    const engineer=lane.entity
    const bySlot=Map.groupBy(byEntity.get(engineer),r=>+r.slot)
    assert.equal(bySlot.size,job.route.length)
    if(job.actor==='xel0209')for(const interval of bySlot.get(6)){
      const {firstTick,lastTick,bodyXYZ_WXYZ}=interval
      const arm={engineer,firstTick,lastTick,bodyXYZ_WXYZ}
      for(const slot of job.route){
        const r=bySlot.get(slot).find(p=>+p.firstTick<=+firstTick&&+lastTick<=+p.lastTick)
        assert.equal(r.bodyXYZ_WXYZ,bodyXYZ_WXYZ)
        arm['slot'+slot+'XYZ_Forward']=r.measuredXYZ+' '+r.measuredForward
      }
      armPoses.push(arm)
    }
    for(const {slot,selector,path} of job.chains){
      const parent=path.at(-2)??-1
      const series=bySlot.get(slot)
      const rest=series[0].scaledRestXYZ_WXYZ
      assert(series.every(r=>+r.parent===parent&&r.selector===selector&&r.scaledRestXYZ_WXYZ===rest))
      const body=encode(series,['bodyXYZ_WXYZ'])
      const point=encode(series,['measuredXYZ','measuredForward'])
      const restMatches=series.reduce((n,r)=>n+(+r.exact)*(r.lastTick-r.firstTick+1),0)
      poses.push({id,engineer,slot,parent,selector,rest,body,point,restMatches})
    }
  }
}

function recordWork({job,events}){
  const {id,actor}=job
  const {reference,candidate}=events.engineer
  const condition=job.powered?'two-generators':'grid'
  for(const r of reference.power)power.push({id,condition,side:'reference',...r})
  if(JSON.stringify(candidate.power)!==JSON.stringify(reference.power))
    for(const r of candidate.power)power.push({id,condition,side:'candidate',...r})
  for(const [i,l] of reference.lanes.entries()){
    const op=l.operation
    const changed=events.sites['site/'+(i+1)].different+events.sites['work/'+(i+1)].different
    const rates=reference.rates.filter(x=>x.entity===l.entity).map(x=>x.t+'/'+x.rate).join(',')
    workRows.push({id,actor,condition,op,entity:l.entity,target:l.target,rates,start:job.start,clear:job.clear,resume:job.resume,
      firstFocus:l.firstFocus,lastFocus:l.lastFocus,firstProgress:l.firstProgress,lastProgress:l.lastProgress,
      ticks:l.progressTicks,continuing:l.continuing,before:l.before,atClear:l.atClear,
      stopped:l.stopped,unfocusedTicks:l.unfocusedTicks,idle:l.idle,
      reissued:l.reissued,restart:l.restart,stoppedAndResumed:l.stoppedAndResumed,
      interrupted:l.interrupted,finalEntity:l.outcome.id,army:l.outcome.army,
      hp:l.outcome.hp,complete:l.outcome.complete,stalled:l.stalled,finalProgress:l.finalProgress,changed})
  }
  for(const span of reference.extra)other.push({id,side:'reference',...span})
  if(JSON.stringify(reference.extra)!==JSON.stringify(candidate.extra))
    for(const span of candidate.extra)other.push({id,side:'candidate',...span})
}

function measure(t,pair){
  const {job:{id},events,streams,scheduled}=t
  const points=Object.values(events.points)
  const sum=k=>points.reduce((n,p)=>n+p[k],0)
  return {id,live:t.live,neutral:pair.sameLiveBehavior,first:t.first?.tick,
    states:streams.state.live.reference,stateDiff:streams.state.live.different,
    checks:streams.checks.live.reference,checkDiff:streams.checks.live.different,
    reports:scheduled.received,missing:scheduled.missing.join(','),wrong:t.native,
    views:streams.views.live.reference,viewDiff:streams.views.live.rows,
    entries:streams.entries.live.reference,entryDiff:streams.entries.live.rows,
    events:events.reference,eventDiff:events.different,firstMarker:events.first?.tick,
    points:sum('rows'),pointDiff:sum('different'),spent:t.job.probe?events.engineer.reference.spent:null,
    paid:t.job.probe?events.engineer.reference.paid:null,tailState:streams.state.tail.rows,tailChecks:streams.checks.tail.rows,
    tailViews:streams.views.tail.rows,tailEntries:streams.entries.tail.rows}
}

for(const batch of selection){
  const suffix=batch==='a'?'':batch
  const root=join(work,'phase416'+suffix)
  const installed=join(work,'qualification27/differential/service416'+suffix+'-96')
  const data=report(readBatch(installed,root))
  const expected=familyCases(families[batch.charCodeAt(0)-97]).map(c=>generate(c).job)
  assert.deepEqual(data.trials.map(t=>t.job),expected)
  const screened=k=>table(join(root,'screened',k+'.tsv'))
  const checks=screened('native'),receipts=screened('pins')
  const samples=Map.groupBy(screened('poses'),r=>r.id)
  for(const t of data.trials){
    const {job}=t
    assert.equal(t.candidate,sim96)
    assert.equal(t.overlay,null)
    const receipt=receipts.find(r=>r.id===job.id)
    const native=checks.find(r=>r.id===job.id)
    assert.equal(receipt.receiptSHA256,t.manifest)
    assert.equal(receipt.scriptSHA256,job.digest)
    assert.equal(receipt.nativeRecordingSHA256,t.replay)
    assert.equal(native.nativeSHA256,t.replay)
    pins.push({batch,...receipt,reports:native.reports,missing:native.missing,wrong:native.wrong,
      stateDiff:native.changedStates,checkDiff:native.changedChecks})
    const pair=data.pairs.find(p=>p.ordinary===job.id||p.probe===job.id)
    results.push(measure(t,pair))
    for(const [key,s] of Object.entries({...t.events.byStage,...t.events.points}))if(s.first){
      const {tick,entity,field,reference,candidate}=s.first
      differences.push({id:job.id,key,rows:s.rows,different:s.different,tick,entity,field,reference,candidate})
    }
    if(job.probe){
      recordWork(t)
      recordPoints(t,samples.get(job.id))
    }
  }
  if(layers[batch]){
    const {name,digest}=layers[batch]
    const observed=report(readBatch(join(work,'qualification27/differential/service416'+batch+'-'+name),root))
    assert.deepEqual(observed.trials.map(t=>t.job),expected)
    for(const [i,t] of observed.trials.entries()){
      assert.equal(t.candidate,sim96)
      assert.equal(t.overlay,digest)
      assert.equal(t.manifest,data.trials[i].manifest)
      const pair=observed.pairs.find(p=>p.ordinary===t.job.id||p.probe===t.job.id)
      diagnostic[name].push(measure(t,pair))
    }
  }
  trials.push(...data.trials)
  pairs.push(...data.pairs)
}
assert.equal(new Set(trials.map(t=>t.job.id)).size,trials.length)
const summary=engineerSummary(trials,pairs)
mkdirSync(out)
function write(name,rows){
  if(!rows.length)return
  const header=Object.keys(rows[0])
  const text=rows.map(r=>header.map(k=>{
    const v=r[k]
    return (Array.isArray(v)?v.join(','):typeof v==='boolean'?String(+v):String(v??''))||'-'
  }).join('\t'))
  writeFileSync(join(out,name+'.tsv'),[header.join('\t'),...text].join('\n')+'\n',{flag:'wx'})
}
write('pins',pins)
write('sim-96',results)
for(const [name,rows] of Object.entries(diagnostic))write(name,rows)
write('xel0209',armPoses)
write('actors',summary.actors)
write('work',workRows)
write('power',power)
if(selection.includes('j')&&selection.includes('f')){
  const matchedPower=table(join(work,'phase416j/screened/paired-power.tsv'))
  assert(matchedPower.every(r=>trials.some(t=>t.job.id===r.id)))
  write('paired-power',matchedPower)
}
write('automatic',other)
write('differences',differences)
write('poses',poses)
write('channels',Array.from(channels,([changes,index])=>({index,changes})))
console.log(JSON.stringify({trials:trials.length,actors:summary.attempted,completed:summary.completed,
  interrupted:summary.interrupted,live:results.filter(r=>r.live).length,ordered:results.filter(r=>!r.eventDiff).length}))
