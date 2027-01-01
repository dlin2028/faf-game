import assert from 'node:assert/strict'
import test from 'node:test'
import {familyCases,generate} from '../tools/differential/cases.mjs'
import {yardKind} from '../tools/differential/actor-lab.mjs'
import {commonDifference,compareEvents} from '../tools/differential/compare.mjs'
import {activation} from '../tools/differential/report.mjs'

const jobs=familyCases('patrol741').map(c=>generate(c).job)
const [move,moveProbe,patrol,probe]=jobs
const start=[82.5,36.9453125,223.5],goal=[70.5,36.98046875,223.5],rock=[74.5,36.9765625,223.5]

// Queue transitions and direction changes deliberately occur at different ticks.
function trace(job,{hold=false,noRotation=false}={}){
  const rows=[],cyclic=job.order==='patrol',type=cyclic?16:2
  let t=5
  const mark=(...parts)=>rows.push({tick:String(t),marker:parts.join('|')})
  mark('spawn',6,'ual0105',1,'Land',...start,1,0,0,0)
  mark('withdraw',6,185,650,465)
  mark('selection',6,1)
  mark('rock',37,'/env/redrocks/props/boulder01_prop.bp',...rock,150,75,0,1)
  if(job.probe)mark('cost',6,37,5,1.5,0,75,1)
  for(;t<=318;t++){
    const x=82.5-Math.max(0,Math.min(12,(t-20)/4))+Math.max(0,Math.min(12,(t-70)/4))-
      (cyclic?Math.max(0,Math.min(12,(t-120)/4)):0)
    const xyz=[hold?82.5:x,37,223.5]
    const queue=t<=12?[]:t<50||noRotation?[goal,start]:cyclic?(t<95?[start,goal]:[goal,start]):t<95?[start]:[]
    mark('travel',6,...xyz,false,queue.length,queue.length?type:-1)
    queue.forEach((p,n)=>mark('queue',6,n+1,type,...p))
    mark('work',6,false,-1,0)
    mark('stone',37,150,1)
    mark('supply',6,465,0.705,0.1,0,4000,1,2,0)
    if(job.probe){
      mark('state',6,-1,-1,0,0,0)
      for(const channel of ['move','work'])mark('clock',6,channel,'absent','-','-','-','-')
      mark('clock',6,'open','ready',0,1,0,0)
      for(const [entity,pos]of [[6,xyz],[37,rock]]){
        mark('pose',entity,...pos,1,0,0,0)
        mark('point',entity,0,...pos,0,0,1)
      }
      mark('endpoint',6,-1,'-','-','-')
    }
    if(t===12)for(const p of [goal,start])mark('order',6,job.order,-1,...p)
  }
  mark('end')
  return rows
}
function result(job,config){
  const rows=trace(job,config)
  return compareEvents(job,rows,rows).patrol.reference
}

test('T741 detects two removals, two rotations and separate west/east/west crossings',()=>{
  assert.equal(jobs.length,4)
  assert.throws(()=>yardKind('patrol-741-reclaim-a'))
  for(const [a,b]of [[move,moveProbe],[patrol,probe]]){
    assert.equal(yardKind(a.id),'patrol')
    assert.equal(a.cap,320)
    assert.equal(commonDifference(a,trace(a),trace(b)),null)
    const r=result(b)
    assert.deepEqual(r.transitions.map(q=>q.tick),[13,50,95])
    assert.deepEqual([r.advanced,r.roundTrip,r.renewed],[true,true,b===probe])
    assert.deepEqual(r.crossings.map(c=>c.tick),b===probe?[57,107,157]:[57,107])
    assert.deepEqual([r.open.ready,r.open.zeroRate,r.open.held],[314,314,313])
    assert.deepEqual(r.turns[0].body,[70.5,37,223.5,1,0,0,0])
    assert.deepEqual(r.turns[0].queue[0].position,start)
    assert.deepEqual([r.rotations,r.removals],b===probe?[2,0]:[0,2])
  }
})

test('T741 awards the queue and actual travel independently',()=>{
  const stationary=result(patrol,{hold:true})
  assert.deepEqual([stationary.advanced,stationary.roundTrip,stationary.renewed],[true,false,false])
  const fixed=result(patrol,{noRotation:true})
  assert.deepEqual([fixed.advanced,fixed.roundTrip,fixed.renewed],[false,true,true])
  const rows=trace(probe),events=compareEvents(probe,rows,rows)
  assert.deepEqual(activation({job:probe,events}),[])
  assert(activation({job:probe,events},true).some(r=>r.stage==='queue'&&r.state==='matched'))
})

test('T741 rejects missing, repeated and altered waypoint records and requires the open clock',()=>{
  const rows=trace(probe)
  function reject(tick,prefix,replace){
    const i=rows.findIndex(r=>+r.tick===tick&&r.marker.startsWith(prefix))
    assert(i>=0)
    const bad=rows.slice()
    bad.splice(i,1,...(replace?replace(rows[i]):[]))
    assert.throws(()=>compareEvents(probe,bad,bad))
  }
  reject(12,'order')
  reject(12,'order',r=>[r,r])
  reject(13,'queue|6|2',r=>[{...r,marker:r.marker.replace('82.5','80.5')}])
  reject(14,'queue|6|1')
  reject(15,'travel',r=>[r,r])
  reject(16,'clock|6|open')
  const changed=rows.map(r=>r.tick==='31'&&r.marker.startsWith('clock|6|open')?
    {...r,marker:r.marker.slice(0,-1)+'1'}:r)
  const {different,first}=compareEvents(probe,rows,changed)
  assert.deepEqual([different,first.tick,first.stage,first.field,first.input.queue[0].position],[1,31,'clock','rate',goal])
})
