import assert from 'node:assert/strict'
import test from 'node:test'
import { generate, table } from '../tools/differential/cases.mjs'
import { crashCases, crashContact } from '../tools/differential/crash.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'

const pilot=crashCases[1],{job}=generate(pilot)
const row=(t,marker)=>({tick:String(t),marker})
const spawn=row(5,'spawn|1|xsa0402|Air|128|15|134|14.5')
const kill=row(5,'kill|1'),gone=row(6,'gone|1'),end=row(99,'end')
const sample=()=>[spawn,row(5,'pose|1|128|15|134|1|0|0|0'),
  ...job.slots.map(s=>row(5,'point|1|'+s+'|128|15|134|0|0|1|'+(s===3?16:14))),
  kill,gone,end]
const collision=selector=>row(5,'collision|1|'+selector+'|128|15|134')

test('T405 reproduces sealed jobs from the screened numeric paths',()=>{
  const jobs=[...crashCases,...crashContact]
  const rows=['pilot','variations','contact'].flatMap(k=>
    table(new URL('../spec/reference/fixtures/T405/'+k+'-native.tsv',import.meta.url)))
  assert.equal(jobs.length,20)
  assert.equal(rows.length,jobs.length)
  assert.equal(new Set(jobs.map(r=>r.id)).size,20)
  for(const opts of jobs) {
    const {job,script}=generate(opts)
    assert.equal(job.digest,rows.find(r=>r.id===job.id).scriptSHA256,job.id)
    assert.equal(job.probe,script.includes('unit.OnAnimTerrainCollision'))
    assert.equal(job.probe,script.includes('unit:GetBoneDirection(slot)'))
    assert.equal(job.slots.length,job.unit==='xsa0402'?5:21)
    if(job.pilotSite)assert.deepEqual([job.heading,job.y,job.z],[2,15,134])
  }
  assert.deepEqual(job.slots,[0,4,5,2,3])
  const second=generate(crashCases[3]).job
  assert.deepEqual(second.routes.map(r=>r.slot),[29,24,30,26,33,28,15,14])
  assert.deepEqual(second.routes[0].path,[0,4,10,29])
  for(const edit of [{pilotSite:true},{heading:4},{heading:1.1},{unit:'ual0001'},{seed:0},{field:'flat'}])
    assert.throws(()=>generate({...pilot,...edit}))
})

test('A height crossing cannot substitute for a terrain callback or a removal',()=>{
  const a=sample()
  const exact=compareEvents(job,a,a)
  assert.equal(exact.different,0)
  assert.deepEqual(exact.crash.reference.crossings,[{tick:5,slot:3,clearance:-1}])
  assert.deepEqual(exact.crash.reference.notices,[])
  const evidence=activation({job,events:exact})
  assert.equal(evidence.find(e=>e.mechanic==='collision').state,'unobserved')
  assert.equal(evidence.find(e=>e.mechanic==='destruction').state,'matched')
  const probe=a.toSpliced(-2,0,collision('Tail_Extent'))
  assert.equal(commonDifference(job,[spawn,kill,gone,end],probe),null)
  const changed=compareEvents(job,probe,a)
  assert(changed.different>0)
  assert.equal(changed.first.field,'tick')
  assert.equal(changed.first.slot,3)
  assert.equal(changed.alignedStages.collision.referenceOnly,1)
  assert.equal(changed.alignedStages.gone.different,0)
  assert.equal(changed.alignedStages.point.different,0)
})

test('An earlier callback cannot displace later points, but the ordered comparison still detects it',()=>{
  const a=sample(),b=sample()
  const late=sample().slice(1,7).map(r=>row(6,r.marker))
  a.splice(-2,1,collision('Tail_Extent'),...late,row(7,'gone|1'))
  b.splice(-2,1,...late,row(7,'gone|1'))
  const result=compareEvents(job,a,b)
  assert.equal(result.crash.reference.gone,7)
  assert.equal(result.alignedStages.point.rows,10)
  assert.equal(result.alignedStages.point.different,0)
  assert(result.byStage.point.different>0)
  const altered=b.with(4,row(5,'point|1|5|128|15|134|0|0|-1|14'))
  const found=compareEvents(job,b,altered).points['xsa0402/5']
  assert.equal(found.different,1)
  assert.equal(found.first.field,'forwardZ')
  assert.deepEqual(found.first.path,[0,5])
  assert.deepEqual(found.first.input.body,[128,15,134,1,0,0,0])
})

test('Validate both arms independently and preserve callback order',()=>{
  const good=sample()
  for(const rows of [
    good.toSpliced(2,1),good.with(2,good[3]),good.with(3,good[2]).with(2,good[3]),
    good.with(2,row(5,'point|1|0|128|NaN|134|0|0|1|14')),
    good.toSpliced(-2,0,collision('tail_extent')),good.toSpliced(1,0,collision('Nose_Extent')),
    good.with(-2,row(7,'gone|1')),good.with(1,row(5,'pose|2|128|15|134|1|0|0|0'))
  ]) {
    assert.throws(()=>compareEvents(job,rows,good))
    assert.throws(()=>compareEvents(job,good,rows))
  }
  const x=collision('Nose_Extent'),y=collision('Tail_Extent')
  assert.equal(compareEvents(job,good.toSpliced(-2,0,x,y),good.toSpliced(-2,0,y,x)).alignedStages.collision.different,2)
})

test('Every declared aircraft extent has a positive notification with independently screened provenance',()=>{
  const fixture=k=>table(new URL('../spec/reference/fixtures/T405/'+k+'.tsv',import.meta.url))
  const receipts=['pilot','variations','contact'].flatMap(k=>fixture(k+'-paired'))
  const calls=fixture('contacts'),watches=fixture('watch'),seen=new Set()
  assert.equal(calls.length,25)
  for(const c of calls) {
    const w=watches.find(r=>r.id===c.actor&&r.slot===c.slot)
    const y=Buffer.from(c.beforeXYZ_forward.split(' ')[1],'hex').readFloatBE()
    assert.equal(+c.beforeClearance,Math.fround(y-Math.max(12,+c.beforeGround)))
    assert.equal(w.selector,c.selector)
    assert.equal(w.order,c.watchOrder)
    seen.add(c.actor+'/'+c.slot)
  }
  assert.equal(seen.size,12)
  assert.equal(seen.size,watches.length)
  for(const v of [94,95]) {
    const rows=fixture('sim-'+v)
    assert.equal(rows.length,20)
    assert.equal(new Set(rows.map(r=>r.id)).size,20)
    for(const r of rows) {
      const receipt=receipts.find(p=>r.id===p.id+'-p'||r.id===p.id+'-a')
      assert.equal(r.manifestSHA256,r.id.endsWith('-p')?receipt.probeSHA256:receipt.ordinarySHA256)
      const stream=calls.filter(c=>c.probe===r.id).map(c=>c.tick+'/'+c.slot).join(',')||'-'
      assert.equal(r.referenceCalls,stream)
      if(v===95)assert.equal(r.candidateCalls,stream)
    }
    const sum=k=>rows.reduce((s,r)=>s+Number(r[k]),0)
    assert.deepEqual(['stateRows','checks','entries','points'].map(sum),[2020,60,94728,1456])
    assert.deepEqual(['live','events','stateUnequal','checkUnequal','pointUnequal','native'].map(sum),
      v===94?[12,15,740,16,224,16]:[20,20,0,0,0,0])
    if(v===95)assert.deepEqual(['viewUnequal','entryUnequal','stateTail','viewTail','entryTail'].map(sum),[0,0,0,99,396])
  }
})

test('The higher surface controls clearance and exact contact stays outside',()=>{
  const point=(y,ground,forward=1)=>sample().with(6,row(5,'point|1|3|128|'+y+'|134|0|0|'+forward+'|'+ground))
  for(const [height,ground] of [[12,10],[16,16],[12.544244766235352,10.811378479003906]]) {
    const a=point(height,ground),b=point(height,ground,-1)
    const events=compareEvents(job,a,b)
    assert.deepEqual(events.crash.reference.crossings,[])
    const p=events.points['xsa0402/3'].first
    assert.equal(p.clearance,Math.fround(height-Math.max(12,ground)))
    assert.equal(p.groundClearance,Math.fround(height-ground))
    assert.equal(activation({job,events}).find(r=>r.mechanic==='terrain').state,'matched')
  }
  const wet=compareEvents(job,point(11,10),point(11,9))
  assert.deepEqual(wet.crash.reference.crossings,[{tick:5,slot:3,clearance:-1}])
  assert.equal(wet.alignedStages.surface.different,1)
})

test('An aircraft removed on just one side differs in either direction',()=>{
  const plain=generate(crashCases[0]).job
  const present=[spawn,kill,row(99,'present|1'),end]
  const missing=[spawn,kill,gone,end]
  function status(a,b) {
    const events=compareEvents(plain,a,b)
    return activation({job:plain,events}).find(r=>r.mechanic==='destruction').state
  }
  assert.equal(status(present,missing),'different')
  assert.equal(status(missing,present),'different')
  assert.equal(status(present,present),'unobserved')
  const late=sample().toSpliced(-1,0,row(6,'collision|1|Tail_Extent|128|15|134'))
  assert.throws(()=>compareEvents(job,late,sample()))
})
