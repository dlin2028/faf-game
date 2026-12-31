import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { test } from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { inspectCargo } from '../tools/differential/cargo-observations.mjs'
import { describeProbe } from '../tools/differential/observations.mjs'

const rows = key => table(new URL('../spec/reference/fixtures/T604/'+key+'.tsv',import.meta.url))
const profiles = rows('arms')
const batch = name => profiles.filter(t=>t.profile===name)
const total = (r,key) => r.reduce((n,t)=>n+ +t[key],0)
const receipts = rows('identities')
const jobs = familyCases('carrierLift')
const pilot = [...familyCases('carrierPilot'),...familyCases('carrierLand')]
const installed = '3db9e18c1b8f92696b9694c5be192e975873e28c4c59c620ee7e82af59bc84e5'

test('T604 changes only the loss tick in ordinary runs and pins the entire probe',()=>{
  assert.deepEqual(jobs.map(j=>j.prelude),[9,9,6,6,11,11,0,0])
  for(const [i,request] of jobs.entries()){
    const {job,script}=generate(request)
    const {job:old,script:base}=generate(pilot.find(t=>t.carrier==='ura0104'&&
      t.prelude===request.prelude&&t.probe===request.probe))
    const pin=receipts[i]
    assert.equal(job.id,pin.id)
    assert.equal(job.digest,pin.scriptSHA256)
    assert.equal(old.digest,batch('base')[i].script444)
    assert.deepEqual([job.carrier,job.unit,job.at,job.cap,job.probe],
      ['ura0104','ual0303',136,500,!!(i%2)])
    if(!job.probe)assert.equal(script,base.replace('elseif t==250 then','elseif t==136 then'))
    assert.equal(pin.sim118Manifest,installed)
    assert.deepEqual([pin.seed,pin.field],['9821','flat'])
    assert.equal(pin.writerInit,pin.readerInit)
    assert.equal(pin.mountsSHA256,receipts[0].mountsSHA256)
  }
  for(const change of [{prelude:12},{seed:444},{unit:'url0303'},{carrier:'uea0104'},
    {probe:true},{field:'beach'},{id:'lift-604-ura0104-9-p'}])
    assert.throws(()=>generate({...jobs[0],...change}))
})

test('T604 attributes a named point to the carrier and rejects incomplete observations',()=>{
  const {job}=generate(jobs[1])
  const markers=['effect|1|Front_Right_Leg03_B02|26|0.5','effectbody|1|0|1|0|1|0|0|0|2|1|2|3.5|1|4.6666665',
    ...[0,6,18,26].map(n=>'effectpoint|1|'+n+'|0|0|0|0|0|1')]
  const sample=markers.map(marker=>({tick:'136',marker}))
  const describe=describeProbe(job,sample)
  const end=sample.map((_,i)=>describe(i)).at(-1)
  assert.deepEqual(end.path,[0,6,18,26])
  assert.equal(end.entity,'1')
  assert.equal(end.input.namedSlot,26)
  assert.equal(end.input.draw,1)
  assert.deepEqual(end.input.clocks,['2','1','2','3.5','1','4.6666665'])
  const broken=sample.slice(0,-1)
  assert.throws(()=>inspectCargo(job,broken,broken))
  const swapped=sample.toSpliced(3,1,sample[4])
  assert.throws(()=>inspectCargo(job,swapped,swapped))
})

test('T604 the held takeoff separates at joint 23, then crosses water at the timed read',()=>{
  const hit=rows('points').filter(p=>p.tick==='175' && p.terminal==='38')
  assert.deepEqual(hit.map(p=>[+p.slot,p.firstField]),[[0,'='],[6,'='],[23,'forwardX'],[31,'X'],[38,'X']])
  const stages=new Map(rows('stages').map(s=>[s.key,s]))
  const [a,b]=[hit[2].refKey,hit[2].sim118Key].map(key=>stages.get(key))
  assert.equal(a.afterA,b.afterA)
  assert.deepEqual([a.groupA,a.phaseA,a.groupB,a.phaseB],['192','42700000','193','430c0000'])
  assert.deepEqual([a,b].map(t=>t.afterB.split(' ')[1]),['bf16d97e','bf16d982'])
  const [ref,before]=rows('timers').filter(t=>t.tick==='175'&&t.slot==='38')
  for(const t of [ref,before]){
    assert.equal(t.path,'0/6/23/31/38')
    assert.equal(t.draw,'35')
    for(const k of ['previousClocks','scheduledClocks','readClocks'])assert.equal(t[k],ref[k])
  }
  assert.deepEqual([ref,before].map(r=>[r.measuredY,r.side]),[['4142f8bd','above'],['413fdf8e','below']])
  const draw=rows('draws').find(r=>r.id===ref.id&&r.exact==='0')
  assert.equal(draw.draw,'37')
  assert.equal(draw.refFunctionMinMaxValue,ref.nextDraw)
  assert.equal(draw.sim118FunctionMinMaxValue,before.nextDraw)
  assert.match(ref.nextDraw,/^GetRandomFloat\//)
  assert.equal(before.nextDraw,'GetRandomInt/42480000 43480000 43410000')
  const subsets=rows('counterfactual')
  assert.equal(new Set(subsets.map(r=>r.patched193)).size,8)
  for(const r of subsets){
    const parent=r.patched193.split(',').includes('23')
    assert.equal(r.xyzMatch,parent?'1':'0')
    assert.equal(r.side,parent?'above':'below')
    assert.equal(r.forwardMatch,r.patched193==='23,31,38'?'1':'0')
  }
})

test('T604 a parent repairs the decision while the complete binding restores ordered observations',()=>{
  const scores=rows('scores')
  assert.equal(profiles.length,24)
  for (const profile of ['base','parent','full']){
    const trials=batch(profile)
    assert.deepEqual(trials.map(t=>t.id),receipts.map(r=>r.id))
    for(const [i,t] of trials.entries()){
      assert(+t.takeoffReads>0)
      assert.deepEqual([+t.state,+t.checks,+t.views,+t.strict],[501,11,501,0])
      const fails=profile==='base' && jobs[i].prelude===11
      assert.equal(t.first,fails?'179':'-')
      assert.equal(+t.live,fails?0:1)
      assert.deepEqual([t.stateDiff,t.checksDiff,t.viewsDiff,t.entriesDiff].map(Number),
        fails?[239,5,239,239]:[0,0,0,0])
      if(profile==='base'){
        assert.equal(+scores[i].differentEntries,fails?380:0)
        assert.equal(scores[i].firstChecks,fails?'200':'-')
        assert.equal(t.events,receipts[i].sim118EventsSHA256)
      }
      if(profile==='full')assert.equal(t.events,receipts[i].refEventsSHA256)
    }
  }
  assert.deepEqual(['base','parent','full'].map(k=>total(batch(k),'markerDiff')),[1873,318,0])
  assert.deepEqual(['state','checks','entries','markers'].map(k=>total(batch('full'),k)),[4008,88,42210,13985])
  assert.deepEqual(rows('paths').map(r=>+r.slot),[1,18,21,23,26,29,31,38])
  assert.equal(total(rows('projection'),'afterAimWithPatch'),1066)
  for(const row of rows('interventions')){
    const bytes=JSON.stringify([[row.path,+row.bytes,row.digest]])+'\n'
    assert.equal(hash('sha256',bytes),row.overlay)
  }
})
