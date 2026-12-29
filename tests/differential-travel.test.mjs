import assert from 'node:assert/strict'
import test from 'node:test'
import { audit } from '../spec/v2/attachments.mjs'
import { simulationFrames } from './helpers/attachment-frames.mjs'
import { generate, table } from '../tools/differential/cases.mjs'
import { inventory } from '../tools/differential/coverage.mjs'
import { crossings } from '../tools/differential/crossings.mjs'
import { travelSummary } from '../tools/differential/crossing-observations.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { planTravel, reduceTravel } from '../tools/differential/travel.mjs'

// Independently reconstructed sim-90 inputs select the same scripts as
// the installed sim-91 audit recorded in T354/plans.tsv.
const pin='076d9bb9af6f88573ce1ebe215ee3f794887d0e31209f86e551a97f48054d2b1'
const base=inventory(audit(simulationFrames('sim-90').bytes))
const fixture=path=>table(new URL('../spec/reference/fixtures/'+path+'.tsv',import.meta.url))
const {cases,selection}=planTravel(base,pin,3840)
const probes=cases.filter(c=>c.probe).map(c=>generate(c).job)

test('T354 covers all eligible movers once and reproduces every script in overlapping windows',()=>{
  assert.deepEqual([selection.scheduled,selection.deferred,selection.groups],[87,588,24])
  const eligible=fixture('T347/eligibility').filter(r=>r.decision!=='defer')
  const all=probes.flatMap(job=>job.actors)
  assert.deepEqual(all.map(a=>a.id).sort(),eligible.map(r=>r.id).sort())
  for(const [i,r] of fixture('T354/plans').entries()) {
    const {job}=generate(cases[i])
    assert.deepEqual([job.group,job.id,job.field,job.actors.map(a=>a.id).join(','),job.cap,job.digest],
      [+r.group,r.job,r.field,r.actors,+r.cap,r.scriptSHA256])
  }
  for(const [offset,batches] of [[0,3],[2,9],[8,20],[23,1]]) {
    const window=planTravel(base,pin,3840,{offset,batches})
    assert.deepEqual(window.cases,cases.slice(offset*2,(offset+batches)*2))
    assert.equal(window.selection.scheduled+window.selection.remaining,87)
  }
  for(const job of probes) for(const a of job.actors) {
    const r=eligible.find(e=>e.id===a.id)
    assert.equal(job.field==='beach',['Hover','AmphibiousFloating'].includes(r.motion))
    if(r.decision==='separate')assert.equal(job.actors.length,1)
    if(r.foot!=='-')assert.deepEqual(a.slots.filter(s=>s.watch!==false).map(s=>s.slot),r.foot.split(',').map(Number))
  }
  for(const c of cases.slice(0,2))
    assert.equal(generate(c).script,crossings({subject:'watch-wide',field:'slope',probe:c.probe}).script)
  const u=selection.decisions.find(r=>r.id==='uel0001')
  assert.equal(u.group,1)
  assert.deepEqual(u.leads.slice(0,2).map(p=>p.moving[0].at),[9,8])
  assert.equal(selection.decisions.find(r=>r.id==='url0111').leads[1].first,4)
  assert.deepEqual(all.find(a=>a.id==='url0101').route,[0])
})

test('T354 bends, timing and isolation preserve each chosen lane',()=>{
  assert.notDeepEqual(planTravel(base,pin,3841).cases,cases)
  for(const beach of [false,true]) {
    const actors=probes.filter(j=>(j.field==='beach')===beach).map(j=>j.actors[0])
    assert.equal(new Set(actors.map(a=>beach?a.orders[1][2]-a.x:a.orders[1][3]-a.z)).size,2)
    for(const i of [1,2])assert(new Set(actors.map(a=>a.orders[i][0])).size>1)
  }
  for(const job of probes.filter(j=>j.actors.length>1)) {
    const actor=job.actors[2]
    const twins=reduceTravel({job},actor.id)
    assert.deepEqual(twins.map(t=>t.probe),[false,true])
    for(const t of twins)assert.deepEqual(generate(t).job.actors,[actor])
    assert.throws(()=>reduceTravel({job},'not-an-actor'))
    assert.throws(()=>reduceTravel(generate(twins[1]),actor.id))
  }
})

test('T354 rejects stale inventory, invalid seeds and ambiguous placement',()=>{
  for(const params of [{offset:-1},{offset:24},{batches:0},{batches:1.5}])
    assert.throws(()=>planTravel(base,pin,3840,params))
  for(const seed of [0,-1,1.25,2**32])assert.throws(()=>planTravel(base,pin,seed))
  assert.throws(()=>planTravel(base,'bad',3840))
  const stale=base.units.map(u=>u.id==='uel0001'?{...u,scale:'00000000'}:u)
  assert.throws(()=>planTravel({...base,units:stale},pin,3840))
  const c=cases[2]
  for(const patch of [{field:'beach'},{lanes:[]},{lanes:[c.lanes[0],c.lanes[0]]},
    {lanes:[{id:'url0101',lane:4}]},{lanes:[{id:'uel0401',lane:0},c.lanes[1]]},
    {lanes:[{id:'daa0206',lane:0}]}])assert.throws(()=>generate({...c,...patch}))
})

test('T354 root-only inactive reads and a motion request give no movement or contact credit',()=>{
  const source=probes.find(job=>job.actors.some(a=>a.id==='url0101'))
  const job=generate(reduceTravel({job:source},'url0101')[1]).job
  const {id,x,z,orders}=job.actors[0], rows=[]
  const mark=(tick,...v)=>rows.push({tick:String(tick),marker:v.join('|')})
  mark(5,'spawn',1,id,x,16,z)
  for(let t=5;t<job.cap-1;t++) {
    mark(t,'body',1,x,16,z,1,0,0,0,false,'Land',16,16)
    mark(t,'clock',1,'-','-','-')
    mark(t,'bounds',1,x,16,z,x+1,17,z+1)
    mark(t,'point',1,0,x,16,z,0,0,1)
    for(const [tick,op,dx,dz] of orders)if(t===tick) {
      mark(t,'clear',1)
      if(op==='stop')mark(t,op,1)
      else mark(t,op,1,dx,job.field==='flat'?16:dx===112?22:18.5,dz)
    }
  }
  mark(job.cap-1,'end')
  const events=compareEvents(job,rows,rows)
  const items=activation({job,events})
  assert(!items.some(r=>r.stage==='contact' || (r.state==='matched' &&
    ['movement','animation','terrain'].includes(r.mechanic))))
  const {reference,candidate}=travelSummary([{job,events}])
  assert.deepEqual(reference,candidate)
  assert.equal(reference.boundaries['no-progress'],1)
  assert.deepEqual([reference.progressed,reference.stopped,reference.clockActors,reference.contactActors],[0,0,0,0])
  assert.equal(travelSummary([{job:{...job,probe:false},events}]),undefined)
})
