import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { familyCases, generate, table } from '../../../../tools/differential/cases.mjs'
import { dockBlocked } from '../../../../tools/differential/dock.mjs'

const pin='dbe39895fa63cda8ea67866655a66ec7cd7b3e0452a02aa78192c53b859a0198'
const rootLayer='2755d3ffd5226a7ac17b26cfb110992788e443d05937fafed8be7c9cdcfb3ccd'
const fixture=name=>table(new URL(name+'.tsv',import.meta.url))
const jobs=['dockComplete','dockApproach','dockPower','dockFundedRest'].flatMap(familyCases).map(c=>generate(c).job)
const eventList=f=>f.visits.map(v=>[v.stage,v.tick,v.slot??v.selector].join('/')).join(',')||'-'

export function gradeActor(id,role,attempts){
  let attached=0,visits=0,repaired=0,fueled=0,different=0,probeEffects=0,missingReports=0
  for(const {ordinary,probe,pair} of attempts){
    const arms=[ordinary,probe]
    missingReports+=arms.reduce((n,t)=>n+t.scheduled.missing.length,0)
    if(arms.some(t=>!t.live||t.events.different)){different++;continue}
    if(!pair.sameLiveBehavior){probeEffects++;continue}
    const facts=ordinary.events.dock.reference
    const index=facts.visits.findIndex(v=>v.stage==='attach')
    if(index<0)continue
    const seat=facts.visits[index]
    attached++
    if(facts.gains.length)repaired++
    if(facts.fuelGains.length)fueled++
    if(seat.slot!==null&&facts.visits.slice(index+1).some(v=>v.stage==='detach'&&v.slot===seat.slot))visits++
  }
  const state=different?'different':probeEffects?'probe-effect':visits?'matched-visit':attached?'attached-only':
    attempts.length?'no-attachment':dockBlocked.some(r=>r.id===id)?'blocked':'untested'
  const noAttachment=attempts.length-attached-different-probeEffects
  return {id,role,state,attempts:attempts.length,attached,visits,repaired,fueled,noAttachment,
    noRelease:attached-visits,different,probeEffects,missingReports}
}

function measure(t){
  const {job,events,streams}=t
  const {state,checks,views,entries}=streams
  const {reference,candidate}=events.dock
  const points=Object.values(events.points)
  const rows=key=>points.reduce((n,p)=>n+p[key],0)
  return {id:job.id,manifestSHA256:t.manifest,live:+t.live,events:+!events.different,
    states:state.live.reference,stateUnequal:state.live.different,firstBeat:t.first?.tick??'-',
    checks:checks.live.reference,checkUnequal:checks.live.different,
    reports:t.scheduled.received,missing:t.scheduled.missing.join(',')||'-',native:t.native,
    views:views.live.reference,viewUnequal:views.live.rows,entries:entries.live.reference,entryUnequal:entries.live.rows,
    markers:events.reference,markerUnequal:events.different,firstMarker:events.first?.tick??'-',
    points:rows('rows'),pointUnequal:rows('different'),referenceCalls:eventList(reference),
    candidateCalls:eventList(candidate),healthGains:reference.gains.length,fuelGains:reference.fuelGains.length,
    bodySlots:reference.matches.map(m=>m.slot).join(',')||'-',rootSlots:reference.rootMatches.map(m=>m.slot).join(',')||'-',
    stateTail:state.tail.rows,checkTail:checks.tail.rows,viewTail:views.tail.rows,entryTail:entries.tail.rows}
}

function checkedTrials(report,expected,overlay,prefix=''){
  const records=report.trials.filter(t=>t.job.kind==='dock')
  const trials=new Map(records.map(t=>[t.job.id,t]))
  assert.equal(trials.size,records.length)
  const ids=new Set(expected.map(j=>j.id))
  assert.deepEqual(new Set(trials.keys()),ids)
  const native=fixture(prefix+'native').filter(r=>ids.has(r.id)),paired=fixture(prefix+'paired')
  assert.deepEqual(new Set(native.map(n=>n.id)),new Set(trials.keys()))
  const attempts=[],rows=[]
  for(const n of native){
    const t=trials.get(n.id)
    assert.equal(t.candidate,pin)
    assert.equal(t.overlay,overlay)
    assert.deepEqual(t.job,jobs.find(j=>j.id===n.id))
    assert.equal(t.replay,n.nativeSHA256)
    assert.equal(t.job.digest,n.scriptSHA256)
    assert.equal(t.scheduled.missing.join(',')||'-',n.missing)
    const saved=paired.find(p=>p.id===n.id.slice(0,-2))
    assert.equal(t.manifest,t.job.probe?saved.probeSHA256:saved.ordinarySHA256)
    if(!t.job.probe){
      const pair=report.pairs.find(p=>p.ordinary===n.id)
      assert.equal(pair.probe,saved.id+'-p')
      attempts.push({ordinary:t,probe:trials.get(pair.probe),pair})
    }
    rows.push(measure(t))
  }
  assert.equal(attempts.length*2,rows.length)
  return {rows,attempts}
}

export function rootDiagnostic(report){
  const {rows}=checkedTrials(report,familyCases('dockRosterAComplete'),rootLayer)
  return rows
}

export function measurements(report){
  const {rows,attempts}=checkedTrials(report,jobs,null)
  const providers=[...new Set(fixture('class-seats').map(r=>r.id))]
  const riders=fixture('riders').map(r=>r.id)
  const actors=[...providers,...riders].sort().map(id=>gradeActor(id,providers.includes(id)?'provider':'aircraft',
    attempts.filter(({ordinary:{job}})=>job.unit===id||job.rider===id)))
  return {rows,actors}
}

if(import.meta.main){
  const [input,out,diagnostic,repeat]=process.argv.slice(2)
  const read=path=>JSON.parse(readFileSync(path,'utf8'))
  const {rows,actors}=measurements(read(input))
  const outputs=[['sim-96',rows],['actors-96',actors]]
  if(diagnostic)outputs.push(['root-diagnostic',rootDiagnostic(read(diagnostic))])
  if(repeat)outputs.push(['repeat-96',checkedTrials(read(repeat),familyCases('dockReportRepeat'),null,'repeat-').rows])
  mkdirSync(out)
  for(const [name,data] of outputs){
    const lines=[Object.keys(data[0]),...data.map(Object.values)].map(row=>row.join('\t'))
    writeFileSync(join(out,name+'.tsv'),lines.join('\n')+'\n',{flag:'wx'})
  }
}
