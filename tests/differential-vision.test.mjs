import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { inspectVision, visionActors } from '../tools/differential/vision.mjs'

const rows=name=>table(new URL('../spec/reference/fixtures/T655/'+name+'.tsv',import.meta.url))
const baseline=table(new URL('../spec/reference/fixtures/T639/operations.tsv',import.meta.url))
const observers=rows('observers')
const cases=familyCases('vision').map(generate)
const digest=s=>hash('sha256',s)
const traceHash=list=>digest('tick\tmarker\n'+list.map(t=>t.tick+'\t'+t.marker+'\n').join(''))

// Expand each inclusive interval exactly once. Decimal fields retain
// the measured serialization even when two strings round to the same float.
function reconstruct(probe,reduced=false){
  const poses=new Map()
  for(const r of rows('bodies')){
    const body=[r.X,r.Y,r.Z,r.W,r.QX,r.QY,r.QZ]
    assert(body.every(s=>s.length&&Number.isFinite(+s)))
    assert(+r.firstTick<=+r.lastTick)
    for(let t=+r.firstTick;t<=+r.lastTick;t++){
      const key=[t,r.kind,r.index,r.entity,r.id].join('/')
      assert(!poses.has(key))
      poses.set(key,body)
    }
  }
  assert.equal(poses.size,5220)
  const list=[]
  const add=(tick,...values)=>list.push({tick:String(tick),marker:values.join('|')})
  const targets=rows('bodies').filter(t=>t.kind==='target'&&t.firstTick==='5')
  assert.deepEqual(targets.map(t=>+t.X),[340,350,360])
  for(const t of targets)add(5,'target',t.index,t.entity,t.id,'Land')
  let watcher
  for(let tick=5;tick<1499;tick++){
    const body=(kind,r)=>{
      const key=[tick,kind,r.index,r.entity,r.id].join('/')
      const value=poses.get(key)
      assert(poses.delete(key),key)
      return value
    }
    const next=observers.find(w=>+w.arrival===tick)
    if(next){
      watcher=next
      add(tick,'observe',next.entity,next.index,next.id,'Land')
    }
    if(tick===+watcher?.removed)add(tick,'remove',watcher.entity,watcher.index)
    if(!probe)continue
    const changed=reduced&&watcher?.index==='1'
    if(tick<+watcher?.removed)add(tick,'observer',watcher.entity,true,changed?4:watcher.radius,...body('observer',watcher))
    for(const t of targets){
      const key=['near','middle','far'][+t.index-1]
      const seen=Boolean(watcher&&!changed&&tick>=+watcher[key+'Acquire']&&tick<=+watcher[key+'Last'])
      add(tick,'sight',watcher?.entity??-1,t.index,t.entity,seen,seen,false,...body('target',t))
    }
  }
  if(probe)assert.equal(poses.size,0)
  add(1499,'end')
  return list
}

test('T655 checks both scripts, all 5,220 observer and target bodies and installed playback',()=>{
  assert.equal(cases.length,2)
  for(const [i,{job,script}]of cases.entries()){
    const ref=rows('reference')[i],actual=rows('installed')[i],identity=rows('identities')[i]
    const list=reconstruct(job.probe)
    assert.deepEqual([job.id,digest(script),traceHash(list),list.length],
      [ref.id,ref.scriptSHA256,ref.eventsSHA256,+ref.markers])
    assert.deepEqual([actual.id,actual.script,actual.events,actual.replay,actual.manifest,identity['events.tsv']],
      [job.id,job.digest,ref.eventsSHA256,ref.replaySHA256,ref.manifestSHA256,ref.eventsSHA256])
    assert.equal(actual.pin,'832e30dfcf3e6ce76fde1ba3d60f16dd550addc0ac8aa0364283f5167365cd87')
    assert.deepEqual(['state','checks','stored','views','entries','markers','reads','native','live','ordered','strict']
      .map(k=>+actual[k]),[1501,31,31,1501,18066,i?5306:86,i?41:0,0,1,1,0])
    assert.deepEqual(['stateExtra','checksExtra','viewsExtra','entriesExtra'].map(k=>+actual[k]),
      i?[0,0,1,1]:[0,0,9,9])
    assert.equal(actual.unresolved,'1,2')
    const events=compareEvents(job,list,list)
    assert.deepEqual(activation({job,events},false),[])
    const covered=activation({job,events},true).map(({id,mechanic,state,rows,different})=>
      [id,mechanic,state,rows,different])
    assert.deepEqual(covered,i?rows('operations').map(t=>[t.id,t.mechanic,t.state,+t.rows,+t.different]):[])
  }
})

test('T655 measures sight and clearance independently, including observers at radius 22',()=>{
  const actors=visionActors()
  assert.equal(actors.length,41)
  assert.equal(observers.length,actors.length)
  for(const [i,r]of observers.entries()){
    assert.deepEqual([r.id,+r.radius,+r.arrival,+r.removed],
      [actors[i].id,actors[i].radius,20+i*36,38+i*36])
    assert(baseline.find(q=>q.id===r.id).untested.split(',').includes('intel'))
    for(const name of ['near','middle','far']){
      const visible=name==='near'||(name==='middle'&&+r.radius>22)
      const fields=['Acquire','Last','Clear','Seen','AfterRemoval','RetainedOnly','Radar']
      assert.deepEqual(fields.map(k=>+r[name+k]),visible?
        [+r.arrival+1,+r.removed+2,+r.removed+3,20,3,0,0]:[-1,-1,-1,0,0,0,0])
    }
  }
  const seen=observers.filter(t=>+t.middleSeen>0)
  assert.equal(seen.length,14)
  assert.equal(observers.filter(t=>t.radius==='22'&&t.middleSeen==='0').length,4)
  const changed=reconstruct(true,true)
  const {windows}=inspectVision(cases[1].job,changed).summary
  assert.deepEqual(windows.filter(w=>!w.exercised).map(w=>w.id),['dalk003'])
  assert.throws(()=>inspectVision(cases[1].job,changed.slice(1)))
  const late=changed.find(t=>t.tick==='22'&&t.marker.startsWith('observer|'))
  late.marker=late.marker.replace('|true|4|','|true|invalid|')
  assert.throws(()=>inspectVision(cases[1].job,changed))
})

test('T655 catches the isolated change before the failed check even with matching state digests',()=>{
  const [diag]=rows('diagnostic')
  const lanes=rows('sensitivity')
  const [before,after]=[false,true].map(reduced=>reconstruct(true,reduced))
  const {job,script}=cases[1]
  const line="            actor:SetFireState('1')"
  assert.equal(digest(script.replace(line,line+"\n            if n==1 then actor:SetIntelRadius('Vision',4) end")),diag.diagnostic)
  const events=lanes.find(t=>t.lane==='events')
  assert.deepEqual([traceHash(before),traceHash(after)],[events.before,events.after])
  const result=compareEvents(job,before,after),first=result.first,sight=result.byStage.sight.first
  assert.deepEqual([first.id,first.entity,first.stage,first.field,first.tick,first.row],
    ['dalk003','1','observer','radius',20,50])
  assert.deepEqual([sight.id,sight.input.target,sight.field,sight.tick,sight.row],['dalk003','1048577','present',21,55])
  assert.deepEqual([result.different,result.byStage.observer.different,result.byStage.sight.different],[58,18,40])
  assert.deepEqual(lanes.slice(0,4).map(r=>[r.lane,r.before===r.after,r.first,+r.unequal,+r.rows]),
    [['state',true,'-',0,0],['checks',false,'50',1,1],['views',false,'20',61,61],['entries',false,'20',61,215]])
  assert.deepEqual([+diag.native,+diag.desync,+diag.count],[1,52,1])
  const items=activation({job,events:result},true)
  assert.deepEqual(items.filter(t=>t.state==='different').map(t=>[t.id,t.different]),[['dalk003',58]])
})
