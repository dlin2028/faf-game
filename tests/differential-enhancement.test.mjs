import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents, commonDifference } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { classifyEnhancement } from '../tools/differential/enhancement-observations.mjs'

// Synthetic observations for the decision rule. The actual unit,
// controls and commands are checked against the screened interface.
const timing={enabled:true,start:10,clear:18,retry:25,remove:45,cap:60,base:4,effect:8,omniBase:2,omniEffect:3}
function samples() {
  const rows=new Map()
  for(let tick=5;tick<timing.cap-1;tick++) {
    const installed=tick>=38 && tick<49
    const progress=tick>=12 && tick<=19 ? 0.2 : tick>=27 && tick<38 ? 0.5 : 0
    rows.set(tick,{tick,installed,progress,control:installed?8:4,omni:installed?3:2})
  }
  return rows
}
const verdict=rows=>classifyEnhancement(timing,rows)

test('T357 credits fractional work, cancellation, reissue, control change and removal separately',()=>{
  assert.deepEqual(verdict(samples()),{baseline:true,firstWork:12,interrupted:20,restarted:27,applied:38,removed:49})
  const early=samples()
  for(let t=12;t<=19;t++)early.get(t).progress=0
  assert.equal(verdict(early).interrupted,null)
  assert.equal(verdict(early).restarted,null)
  assert.equal(verdict(early).applied,38)
  const stuck=samples()
  for(let t=20;t<=25;t++)stuck.get(t).progress=0.2
  assert.equal(verdict(stuck).interrupted,null)
  assert.equal(verdict(stuck).applied,null)
})

test('T357 excludes a stale baseline and missing, corrupt, mismatched or idle observations',()=>{
  const stale=samples()
  stale.get(8).installed=true
  assert.equal(verdict(stale).baseline,false)
  assert.equal(verdict(stale).applied,null)
  const missing=samples()
  missing.delete(31)
  assert.equal(verdict(missing).applied,null)
  assert.equal(verdict(missing).interrupted,20)
  const wrong=samples()
  for(const row of wrong.values())row.control=timing.base
  assert.equal(verdict(wrong).applied,null)
  assert.equal(verdict(wrong).removed,null)
  const corrupt=samples()
  corrupt.get(55).control=NaN
  assert.equal(verdict(corrupt).applied,38)
  assert.equal(verdict(corrupt).removed,null)
  const idle=samples()
  for(const row of idle.values())Object.assign(row,{progress:0,installed:false,control:4,omni:2})
  assert.deepEqual(verdict(idle),{baseline:true,firstWork:null,interrupted:null,restarted:null,applied:null,removed:null})
  assert.deepEqual(classifyEnhancement({...timing,enabled:false},idle),verdict(idle))
})

const pilots=familyCases('enhancement').map(generate)
const [ordinary,probe,idleA,idleP]=pilots.map(p=>p.job)

function timeline(job,activate=true) {
  const rows=[]
  const mark=(tick,...values)=>rows.push({tick:String(tick),marker:values.join('|')})
  job.spawns.forEach(([id,x,z],i)=>mark(5,'spawn',i+1,id,1,x,16,z))
  const entered=job.enabled && activate
  for(let t=5;t<job.cap-1;t++) {
    if(job.probe) {
      if(entered && [16,131,741].includes(t))mark(t,'event',1,'OnWorkBegin',t===741?job.undo:job.item)
      if(entered && [667,742].includes(t))mark(t,'event',1,'CreateEnhancement',t===742?job.undo:job.item)
      const active=entered && t>=667 && t<742
      const progress=entered && (t>=18 && t<=100 || t>=132 && t<667)?0.3:0
      mark(t,'work',1,progress,active,active?45:26,active?80:16)
      mark(t,'supply',1,650,3908,1,10)
    }
    for(const [tick,op,...args] of job.orders)if(tick===t) {
      mark(t,op,1,...args)
      if(op==='clear' && entered && job.probe)mark(t,'event',1,'OnWorkFail',job.item)
    }
  }
  mark(job.cap-1,'end')
  return rows
}

test('T357 issues native commands and leaves state-specific completion alone',()=>{
  assert.equal(pilots.length,4)
  for(const {job,script} of pilots) {
    assert.equal((script.match(/IssueScript\(/g)??[]).length,job.enabled?3:0)
    assert.equal(script.includes('actor:GetWorkProgress()'),job.probe)
    assert(!script.includes('OnWorkEnd'))
    assert(!script.includes(':CreateEnhancement('))
    if(job.probe)assert.match(script,/return original\(self,unpack\(arg\)\)/)
  }
  for(const [a,p] of [[ordinary,probe],[idleA,idleP]]) {
    assert.equal(commonDifference(p,timeline(a),timeline(p)),null)
    const data=compareEvents(a,timeline(a),timeline(a))
    assert.deepEqual(activation({job:a,events:data}),[])
  }
  const score=compareEvents(probe,timeline(probe),timeline(probe))
  assert.equal(score.enhancement.reference.applied,667)
  assert.equal(score.enhancement.reference.removed,742)
  const items=activation({job:probe,events:score})
  assert(items.some(x=>x.mechanic==='enhancement' && x.state==='matched'))
  assert(items.some(x=>x.mechanic==='interruption' && x.state==='matched'))
  assert.equal(items.filter(x=>x.id!=='uel0301').length,0)
})

test('T357 ignores control and never-started work and rejects mistimed orders and incomplete evidence',()=>{
  const rows=timeline(probe), absent=timeline(probe,false)
  const idle=compareEvents(idleP,timeline(idleP),timeline(idleP))
  assert.deepEqual(activation({job:idleP,events:idle}),[])
  const missed=compareEvents(probe,absent,absent)
  assert(activation({job:probe,events:missed}).every(x=>x.state==='unobserved'))
  const changed=compareEvents(probe,rows,absent)
  assert(activation({job:probe,events:changed}).every(x=>x.state==='different'))
  for(const prefix of ['issue|1','work|1','supply|1','clear|1']) {
    const i=rows.findIndex(r=>r.marker.startsWith(prefix))
    assert(i>0)
    assert.throws(()=>compareEvents(probe,rows.toSpliced(i,1),rows))
    assert.throws(()=>compareEvents(probe,rows.with(i,{...rows[i],tick:String(+rows[i].tick+1)}),rows))
  }
  const work=rows.findIndex(r=>r.marker.startsWith('work|'))
  assert.throws(()=>compareEvents(probe,rows.with(work,{tick:'5',marker:'work|2|0|false|26|16'}),rows))
  assert.throws(()=>compareEvents(probe,rows.with(work,{tick:'5',marker:'work|1|NaN|false|26|16'}),rows))
  const first=rows.findIndex(r=>r.marker.endsWith('|true|45|80'))
  const actual=rows.with(first,{tick:rows[first].tick,marker:'work|1|0|true|45|16'})
  const score=compareEvents(probe,rows,actual)
  assert.equal(score.first.field,'omni')
  assert.equal(score.enhancement.operations.applied.different,1)
  assert.equal(score.enhancement.operations.restarted.different,0)
  assert.equal(score.enhancement.operations.interrupted.different,0)
  const missing=compareEvents(probe,rows,rows.toSpliced(first,1))
  assert.equal(missing.enhancement.operations.applied.first.field,'presence')
  assert.equal(missing.enhancement.candidate.applied,null)
  const fail=rows.findIndex(r=>r.marker.startsWith('event|1|OnWorkFail'))
  const swapped=rows.toSpliced(fail,2,rows[fail+1],rows[fail])
  const reordered=compareEvents(probe,rows,swapped)
  assert.equal(reordered.enhancement.operations.interrupted.first.field,'order')
  assert.throws(()=>compareEvents(probe,rows.with(fail,{tick:'100',marker:'event|1|OnWorkEnd|SensorRangeEnhancer'}),rows))
})

test('T357 preserves the rejected observer and verifies the revised control edges',()=>{
  const fixture=file=>table(new URL('../spec/reference/fixtures/T357/'+file+'.tsv',import.meta.url))
  const identities=fixture('identity')
  for(const {job} of pilots) {
    const matches=identities.filter(r=>r.id===job.id)
    assert.equal(matches.length,2)
    const initial=matches.find(r=>r.version==='initial')
    const revised=matches.find(r=>r.version==='revised')
    assert.equal(revised.scriptSHA,job.digest)
    assert.equal(+revised.cap,job.cap)
    for(const key of ['scriptSHA','recordingSHA','manifestSHA'])
      assert.equal(initial[key]===revised[key],!job.probe)
  }
  const differences=fixture('neutrality').filter(r=>r.firstState!=='-')
  assert.deepEqual(differences.map(r=>[r.version,r.condition,r.firstState,r.firstCheck]),
    [['initial','retry','667','700']])
  const edges=fixture('edges')
  const at=(tick,version='revised')=>edges.find(r=>+r.tick===tick && r.version===version)
  const controls=r=>[r.installed,r.vision,r.omni]
  assert.deepEqual(controls(at(667,'initial')),['false','26','16'])
  assert.equal(at(100).progress,'0.15493345260620117')
  assert.equal(at(100).commandsAndHooks,'clear/1,event/1/OnWorkFail/SensorRangeEnhancer,stop/1')
  assert.equal(at(101).progress,'0')
  assert.equal(at(132).progress,at(18).progress)
  assert.deepEqual(controls(at(667)),['true','45','80'])
  assert.deepEqual(controls(at(741)),['true','45','80'])
  assert.deepEqual(controls(at(742)),['false','26','16'])
  assert.equal(at(742).commandsAndHooks,'event/1/CreateEnhancement/SensorRangeEnhancerRemove')
})
