import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { table, familyCases, generate } from '../tools/differential/cases.mjs'
import { inspectFerry } from '../tools/differential/ferry-observations.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { helperEvidence } from '../tools/differential/helper-roles.mjs'
import { activation } from '../tools/differential/report.mjs'

const data=name=>table(new URL('../spec/reference/fixtures/T446/'+name+'.tsv',import.meta.url))
const cases=[...familyCases('ferryRoute'),...familyCases('ferryRoutes')]
const jobs=cases.map(c=>generate(c).job)
const first=jobs[0]

test('T446 keeps all ten routes, exact script identity, leg observations and probe custody',()=>{
  assert.equal(hash('sha256',JSON.stringify(jobs.map(j=>[j.id,j.digest]))),
    '041fd79f3e8d84a66a4a565e508452cee1fbccf03a6b038ba0e894a65af4309d')
  assert.throws(()=>generate({...cases[0],request:150}))
  const trials=data('trials'),legs=data('outcomes'),coverage=data('probe-credit')
  const poses=['pilot','fleet'].flatMap(w=>data(w+'/poses'))
  assert.equal(new Set(jobs.map(j=>j.carrier)).size,10)
  assert.equal(poses.length,1917)
  assert.equal(poses.reduce((n,r)=>n+r.path.split('/').length,0),5137)
  for(const job of jobs){
    const score=trials.find(r=>r.id===job.id)
    assert.equal(job.digest,score.script)
    assert.deepEqual([score.states,score.checks,score.reports,score.live,score.ordered],['1001','21','21','1','1'])
    const id=job.id.slice(0,-2)
    const row=coverage.find(r=>r.case===id)
    assert.deepEqual([row.beaconEntity,row.secondRider,row.queueCleared,row.originGone],['3','4','951','952'])
    assert.equal(poses.filter(r=>r.id===job.id).length,job.probe?+row.occupiedTicks:0)
    const [a,b]=legs.filter(r=>r.case===id)
    assert.equal(a.rider,'2')
    assert.equal(b.rider,'4')
    assert(+a.delivered<+a.returned&&+a.returned<+b.attached&&+b.attached<=+b.boarding)
    assert(+b.moved<+b.released&&+b.released<=+b.landed&&+b.landed<+b.emptyReturnAfterLand)
    assert.equal(b.returned!=='-',job.carrier==='uaa0107')
  }
})

// Reuse the measured pilot queue. Artificial positions isolate the two
// distance thresholds without reproducing a trajectory.
function sample(secondX=160,job=first){
  const rows=[]
  const add=(t,...fields)=>rows.push({tick:String(t),marker:fields.join('|')})
  const queue=data(job.carrier===first.carrier?'pilot/queue':'fleet/queue').filter(r=>r.id===job.id)
  const state=(t,id)=>queue.find(r=>r.entity===id&&+r.firstTick<=t&&+r.lastTick>=t).fields.split('/')
  const legs=data('outcomes').filter(r=>r.case===job.id.slice(0,-2))
  const beacon=data('probe-credit').find(r=>r.case===job.id.slice(0,-2)).beaconType
  add(5,'spawn',1,job.carrier,112,25,80)
  add(5,'spawn',2,first.rider,112,16,84)
  for(let t=5;t<999;t++){
    for(const leg of legs){
      if(t===+leg.attached)add(t,'attach',leg.rider,leg.callback,1)
      if(t===+leg.released)add(t,'detach',leg.rider,leg.callback,1)
    }
    const away=(t>=112&&t<221)||(t>=277&&t<379)
    const carrier=[away?160:112,20,away?96:84]
    add(t,'carrier',1,...carrier,...state(t,'1'))
    for(const {rider,callback,path,attached,released} of legs){
      if(rider==='4'&&t<=140)continue
      const xyz=[rider==='4'?secondX:160,16,96]
      add(t,'rider',rider,...xyz,...state(t,rider))
      if(!job.probe||t<+attached||t>=+released)continue
      add(t,'body',1,...carrier,1,0,0,0)
      add(t,'body',rider,...xyz,1,0,0,0)
      for(const slot of path.split('/'))add(t,'socket',1,callback,slot,...xyz,0,0,1)
    }
    if(t>100&&t<952){
      add(t,'beacon',3,beacon,112,16,84)
      add(t,'choice',1,1,1,3)
    }else if(t>=952)add(t,'choice',1,0,0,-1)
    if(t===10)add(t,'order',2,'load','issued')
    if(t===100){
      add(t,'order',1,'origin','issued')
      add(t,'order',1,'destination','issued')
    }
    if(t===140){
      add(t,'spawn',4,first.rider,110,16,84)
      add(t,'order',4,'request','issued')
    }
    if(t===950)add(t,'order',1,'clear','issued')
  }
  add(999,'end')
  return rows
}

const native=Array.from({length:850},(_,i)=>(i+101)+' e 00000003 0000000000000000')
function role(job,a,b=a,x=native,y=x){
  const events=compareEvents(job,a,b)
  events.helper=helperEvidence(job,events,{markers:a,entries:x},{markers:b,entries:y})
  const row={job,events,live:true}
  return {row,roles:activation(row,true).filter(r=>r.mechanic==='beacon')}
}

test('T608 admits exactly the four selected beacon types and preserves the rider delivery threshold',()=>{
  const ids=new Set()
  for(const job of jobs){
    const {roles,row}=role(job,sample(160,job))
    assert.equal(roles.length,1)
    const [r]=roles
    assert.deepEqual([r.state,r.stage,r.rows],['matched','beacon',851])
    ids.add(r.id)
    if(job.carrier==='xea0306')assert.equal(r.id,'ueb5102')
    assert.deepEqual(row.events.helper.reference,row.events.helper.candidate)
    assert(!activation({...row,live:false},true).some(r=>r.id===roles[0].id))
    if(job.probe)assert(!activation(row).some(r=>r.id===roles[0].id))
  }
  assert.deepEqual([...ids].sort(),['uab5102','ueb5102','urb5102','xsb5102'])
  assert.equal(role(first,sample(151.99)).roles.length,1)
})

test('T608 requires both native lifetimes, command 22, wait, pickup, clear and actual absence',()=>{
  const a=sample()
  for(const entries of [native.slice(1),native.toSpliced(200,1),[...native,native.at(-1)]]){
    const {row,roles}=role(first,a,a,native,entries)
    assert(row.events.helper.reference)
    assert.equal(row.events.helper.candidate,null)
    assert.deepEqual(roles,[])
  }
  for(const [tick,from,to] of [[141,'|22|true','|21|true'],[158,'|22|true','|22|unknown'],
    [265,'|1|true|true|Land','|1|true|false|Land'],[950,'|clear|issued','|clear|failed'],
    [381,'uab5102|112','uab5102|113']]){
    const changed=structuredClone(a)
    const target=changed.find(r=>+r.tick===tick&&r.marker.includes(from))
    target.marker=target.marker.replace(from,to)
    assert.deepEqual(role(first,changed).roles,[])
  }
  const unclear=structuredClone(a)
  const at=unclear.findIndex(r=>r.tick==='952'&&r.marker.startsWith('choice|'))
  unclear.splice(at,1,...['beacon|3|uab5102|112|16|84','beacon|5|uab5102|112|16|84','choice|1|2|2|-1']
    .map(marker=>({tick:'952',marker})))
  assert.deepEqual(role(first,unclear).roles,[])
})

test('T446 a waiting scout is not proof of transport and an empty return can follow a missed drop',()=>{
  const rows=sample(152)
  const {reference:a,candidate:b}=inspectFerry(first,rows,sample(151.99)).summary
  assert.deepEqual([a.one.returned,a.waiting,a.two.boarding,a.two.released,a.lastWaiting,a.two.delivered,
    a.two.returned,a.emptyQueue,a.emptyOrigin],[221,141,265,339,345,351,379,951,952])
  assert.deepEqual([b.two.delivered,b.two.returned,b.two.emptyAfterLand],[null,null,379])
  for(const [from,to]of [['choice|1|1|1|3','choice|1|1|1|1'],['order|4|request','order|2|request'],
    ['spawn|4|','spawn|3|'],['detach|4|','detach|2|']]){
    const bad=structuredClone(rows)
    const r=bad.find(v=>v.marker.startsWith(from))
    r.marker=r.marker.replace(from,to)
    assert.throws(()=>inspectFerry(first,bad,rows))
  }
})

test('each T445 ordinary carrier proves the one additional model read',()=>{
  const load=file=>table(new URL('../spec/reference/fixtures/T445/'+file+'.tsv',import.meta.url))
  const access=load('access'),[marker]=load('models-extra'),measured=load('beacon-all')
  const native=['pilot','fleet'].flatMap(k=>load(k+'/native'))
  assert.equal(marker.vpath,'/meshes/game/ferry_lod0.scm')
  assert.equal(marker.bone_count,'1')
  assert.equal(access.length,10)
  assert.equal(access.map(r=>r.trial).join(','),marker.read_in)
  for(const {trial,vpath,provider,loaded,recording_sha256}of access){
    const id='ferry-445-'+trial+'-a'
    const r=measured.find(row=>row.id===id)
    assert.equal(recording_sha256,native.find(row=>row.id===id).nativeSHA256)
    assert.deepEqual([vpath,provider,loaded,r.modelReads],[marker.vpath,r.modelProvider,'yes','1'])
  }
})
