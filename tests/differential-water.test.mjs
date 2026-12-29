import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { planWater } from '../tools/differential/water.mjs'

const windows=table(new URL('../spec/reference/fixtures/T374/windows.tsv',import.meta.url))
const units=table(new URL('../spec/v2/attachments/roster.tsv',import.meta.url))
  .map(({id,model})=>({id,model,blocked:[],structuralGroups:[]}))
const cases=[370,371,373].flatMap(n=>familyCases('water'+n))
const roster={units,actions:[]}

test('T374 preserves the original 45 pairs across ranking changes and slices',()=>{
  assert.deepEqual([370,371,373].map(n=>familyCases('water'+n).length),[12,26,52])
  const expected=new Map()
  for (const [i,{unit,field,offset,ordinary,probe}] of windows.entries()) {
    assert.equal(+offset,i)
    const [a,b]=cases.slice(i*2,i*2+2).map(o=>generate(o).job)
    assert.deepEqual([a.unit,a.field,a.seed,a.digest,b.digest],[unit,field,3840,ordinary,probe])
    expected.set(unit,[a.digest,b.digest])
  }
  const all=planWater(roster,'test',3840,{batches:45})
  assert.deepEqual([all.selection.decisions.length,all.selection.scheduled,all.cases.length],[675,45,90])
  assert.equal(new Set(all.cases.map(o=>o.unit)).size,45)
  for (const o of all.cases) assert.equal(generate(o).job.digest,expected.get(o.unit)[+o.probe])
  const slice=planWater(roster,'test',3840,{offset:11,batches:3})
  assert.deepEqual(slice.cases,all.cases.slice(22,28))
  const varied=planWater(roster,'test',0xffffffff,{batches:45})
  assert.notEqual(generate(varied.cases[0]).job.digest,generate(all.cases[0]).job.digest)
  for(const o of varied.cases) {
    const {at,x,z,heading,subject}=generate(o).job
    assert(x>=80 && x<=176)
    if(subject==='drop') assert(at>=222 && at<=261 && z===204 && heading===0)
    else assert(at>=10 && at<=25 && [156,164,176,192].includes(z) && heading>=0 && heading<4)
  }
})

test('Only positive file witnesses raise a water action gap above structural leads',()=>{
  const gap={path:'/sink.sca',differing:1,read:'group',pathRead:'-',group:'10'}
  const actions=[
    {...gap,id:'uas0305'}, {...gap,id:'uas0305',pathRead:undefined},
    {...gap,id:'ues0202',read:'-',pathRead:'T371',group:'11'},
    {...gap,id:'ues0202',group:'12'}, {...gap,id:'urs0302',pathRead:'T371',path:'/walk.sca'},
    {...gap,id:'urs0303',path:'/fold.sca',timing:'missing',differing:0,pathRead:'T371'},
  ]
  const {selection}=planWater({units,actions},'pin',0,{offset:8,batches:2})
  const byId=id=>selection.decisions.find(u=>u.id===id)
  assert.deepEqual(selection.decisions.filter(u=>u.state==='scheduled').map(u=>u.id).sort(),['ues0202','urs0303'])
  assert.deepEqual(byId('ues0202').observed,['11'])
  assert.deepEqual(byId('uas0305').observed,[])
  assert.deepEqual([byId('uas0305').priority,byId('urs0302').priority],[9,10])
  for(const seed of [-1,0.5,4294967296]) assert.throws(()=>planWater(roster,'pin',seed))
  for(const opts of [{offset:45},{batches:0},{batches:46}]) assert.throws(()=>planWater(roster,'pin',0,opts))
  assert.throws(()=>planWater({units:units.with(0,units[1]),actions},'pin',0))
  assert.throws(()=>generate({...cases[0],field:'flat'}))
  assert.throws(()=>generate({...cases[0],unit:'unsupported'}))
})

const row=(tick,marker)=>({tick:String(tick),marker})
const probe=unit=>generate(cases.find(o=>o.probe && o.unit===unit)).job

test('The water reader validates the numeric chain, draw and offset before classifying depth',()=>{
  const job=probe('urs0303')
  assert.deepEqual([job.at,job.x,job.z,job.heading,job.parents[20],job.parents[1]],[14,147,176,1,1,0])
  // Synthetic selector 20 exercises the parser only. T371 did not sample this muzzle.
  const input=[row(5,'spawn|1|urs0303|Water|147|12|176|12|4'),row(14,'kill|1|Water|147|12|176')]
  const end=[row(206,'gone|1'),row(449,'end')]
  const stream=y=>[...input,...[
    'stage|SeabedWatcher|0|0','random|1|GetRandomInt|0|36|20','read|1|20|147|'+y+'|176|1',
    'pose|1|147|12|176|1|0|0|0|0.25|1|2','point|1|0|147|12|176|0|0|1',
    'point|1|1|147|13|176|0|0|1','point|1|20|147|'+y+'|176|0|0|1','offset|1|0|0|0|1',
    'projectile|-1|7|147|12|176|1|0|0|0|1','stage|CreateWreckage|1|1',
  ].map(s=>row(15,s)),...end]
  const left=stream(12),right=stream(12.25)
  assert.equal(commonDifference(job,[...input,...end],left),null)
  const events=compareEvents(job,left,right)
  const {tick,stage,field,id,slot,input:given}=events.first
  assert.deepEqual([tick,stage,field,id,slot,given.draw,given.seconds,given.heading],[15,'read','y','urs0303',20,1,'0.25',1])
  assert.deepEqual(events.water.projectileSlots,['-1'])
  assert.equal(events.waterline.samples[0].state,'different')
  assert.equal(events.waterline.bottomContact,'unobserved')
  assert.equal(events.points['urs0303/1'].different,0)
  assert.equal(events.points['urs0303/20'].different,1)
  assert.equal(compareEvents(job,left,right.toSpliced(9,1)).waterline.samples[0].state,'unobserved')
  for(const bad of [left.toSpliced(7,1),left.with(9,row(15,'offset|1|0|0|0|2')),
    left.with(4,row(15,'read|1|37|147|12|176|1')),left.with(3,row(15,'random|1|GetRandomInt|0|19|20'))])
    assert.throws(()=>compareEvents(job,bad,bad))
  const none=[...input,row(449,'present|1'),row(449,'end')]
  const quiet=compareEvents(job,none,none)
  assert.deepEqual(quiet.callbacks,{})
  const acts=activation({job,events:quiet})
  assert(!acts.some(a=>a.mechanic==='sinking'||a.mechanic==='destruction'))
  assert.equal(acts.find(a=>a.mechanic==='death-effects').state,'unobserved')
})

test('A missed airlift cannot credit a crash, detachment or rider removal',()=>{
  const job=probe('del0204')
  const rows=[row(5,'spawn|1|ura0104|Air|112|25|108'),row(5,'spawn|2|del0204|Land|112|16|112'),
    row(10,'load|2|1'), row(100,'move|1|0|'+job.x+'|12|204'),
    row(job.at,'kill|1|Air|112|20|204|0|12|4'),row(429,'present|2'),row(429,'end')]
  const events=compareEvents(job,rows,rows)
  assert.deepEqual(activation({job,events}).map(a=>[a.mechanic,a.state]),[['transport','unobserved']])
  assert.throws(()=>compareEvents(job,rows.with(4,row(job.at,'kill|1|Air|112|20|204|1|12|4')),rows))
  const loaded=rows.toSpliced(3,3,row(50,'attach|2|Seat'),row(100,'move|1|1|'+job.x+'|12|204'),
    row(job.at,'kill|1|Air|112|20|204|1|12|4'),row(job.at,'detach|2|Seat'),row(job.at+1,'gone|2'))
  const ok=compareEvents(job,loaded,loaded)
  assert.equal(ok.water.seat,'Seat')
  assert.equal(activation({job,events:ok}).find(a=>a.mechanic==='destruction').state,'matched')
})
