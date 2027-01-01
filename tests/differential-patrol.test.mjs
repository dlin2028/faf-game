import assert from 'node:assert/strict'
import test from 'node:test'
import {familyCases,generate} from '../tools/differential/cases.mjs'
import {yardKind,matchSeed} from '../tools/differential/actor-lab.mjs'
import {commonDifference,compareEvents} from '../tools/differential/compare.mjs'
import {activation} from '../tools/differential/report.mjs'

const jobs=familyCases('patrol740').map(c=>generate(c).job)
const [move,,patrol,probe,reclaim]=jobs

function trace(job,{other=false,east=false}={}){
  const rows=[],works=job.order!=='move'
  const stone=[74.5,36.9765625,223.5]
  let t=5
  const mark=(...v)=>rows.push({tick:String(t),marker:v.join('|')})
  mark('spawn',7,'ual0105',1,'Land',82.5,36.9453125,223.5,1,0,0,0)
  mark('withdraw',7,185,650,465)
  mark('selection',7,1)
  mark('rock',88,'/env/redrocks/props/boulder01_prop.bp',...stone,150,75,0,1)
  if(job.probe)mark('cost',7,88,5,1.5,0,75,1)
  const pose=(id,xyz)=>{
    mark('pose',id,...xyz,1,0,0,0)
    mark('point',id,0,...xyz,0,0,1)
  }
  for(;t<=238;t++){
    const active=works&&t>=15&&t<=30,gone=works&&t>=30
    const queue=t>12&&t<100,kind={move:2,patrol:16,reclaim:19}[job.order]
    const x=82.5-Math.max(0,Math.min(12,(t-34)*0.5))+Math.max(0,Math.min(east?12:0.01,(t-60)*0.5))
    const xyz=[x,37,223.5]
    mark('travel',7,...xyz,false,+queue,queue?kind:-1)
    mark('work',7,active,active?(gone?-2:other?99:88):-1,active?(t-15)/15:0)
    if(gone)mark('gone',88)
    else mark('stone',88,150,1)
    mark('supply',7,gone?540:465,gone?0.82:0.705,0.1,0,4000,1,2,0)
    if(job.probe){
      mark('state',7,-1,-1,0,0,0)
      for(const channel of ['move','work'])mark('clock',7,channel,'absent','-','-','-','-')
      pose(7,xyz)
      if(!gone)pose(88,stone)
      mark('endpoint',7,-1,'-','-','-')
    }
    if(t===12)mark('order',7,job.order,...(job.order==='reclaim'?[88,...stone]:[-1,70.5,36.98046875,223.5]))
  }
  mark('end')
  return rows
}
const compare=(job,options)=>{
  const rows=trace(job,options)
  return compareEvents(job,rows,rows)
}

test('T740 keeps three distinct command pairs on the pinned T731 yard',()=>{
  assert.equal(jobs.length,6)
  assert.equal(yardKind('industry-clearance-731-steady-a'),'industry')
  for(const job of jobs){
    assert.deepEqual([yardKind(job.id),matchSeed(job.id),job.cap],['patrol',9821,240])
    assert.equal(commonDifference(job,trace({...job,probe:false}),trace(job)),null)
  }
  assert.throws(()=>yardKind('patrol-740-repair-p'))
  assert.throws(()=>generate({...familyCases('patrol740')[0],order:'patrol'}))
})

test('T740 separates target identity, work and sustained return from incidental eastward motion',()=>{
  assert.equal(compare(move).patrol.reference.reclaimed,false)
  const explicit=compare(reclaim).patrol.reference
  assert.deepEqual([explicit.reclaimed,explicit.auto],[true,false])
  const r=compare(patrol).patrol.reference
  assert.deepEqual([r.work,r.progress,r.removed,r.endWork,r.auto,r.roundTrip],[15,16,30,31,true,false])
  assert.equal(compare(patrol,{east:true}).patrol.reference.roundTrip,true)
  const different=compare(patrol,{other:true}).patrol.reference
  assert.deepEqual([different.auto,different.targets[0].entity],[false,'99'])
  const row={job:probe,events:compare(probe)}
  assert.deepEqual(activation(row),[])
  const actions=activation(row,true)
  assert(actions.some(r=>r.mechanic==='patrol'&&r.state==='matched'))
  assert(actions.some(r=>r.mechanic==='reclaim'&&r.state==='matched'))
  assert(actions.some(r=>r.scope==='patrol return leg'&&r.state==='unobserved'))
})

test('T740 rejects missing or inconsistent observations and identifies a root difference',()=>{
  const rows=trace(probe)
  function reject(tick,prefix,change){
    const i=rows.findIndex(r=>+r.tick===tick&&r.marker.startsWith(prefix))
    assert(i>=0)
    const altered=rows.slice()
    if(change)altered[i]={...rows[i],marker:change(rows[i].marker)}
    else altered.splice(i,1)
    assert.throws(()=>compareEvents(probe,altered,altered))
  }
  reject(5,'selection',()=> 'selection|7|2')
  reject(5,'rock',s=>s.replace('boulder01','boulder02'))
  reject(5,'rock',s=>s.replace('|75|','|74|'))
  reject(12,'supply',s=>s.replace('0.705','0.9'))
  reject(12,'order',s=>s.replace('patrol','move'))
  reject(13,'travel',s=>s.replace('|16','|2'))
  reject(19,'work')
  reject(238,'point')
  const changed=rows.map(r=>r.tick==='19'&&r.marker.startsWith('point|88|')?
    {...r,marker:r.marker.replace('74.5','74.25')}:r)
  const {first,different}=compareEvents(probe,rows,changed)
  assert.deepEqual([different,first.entity,first.field,first.input.path,first.input.order],[1,'88','x',[0],'patrol'])
})
