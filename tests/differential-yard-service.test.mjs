import assert from 'node:assert/strict'
import test from 'node:test'
import {familyCases,generate} from '../tools/differential/cases.mjs'
import {yardKind,matchSeed} from '../tools/differential/actor-lab.mjs'
import {commonDifference,compareEvents} from '../tools/differential/compare.mjs'
import {family,activation} from '../tools/differential/report.mjs'

const cases=name=>familyCases(name).map(c=>generate(c).job)
const [pilot,pilotProbe]=cases('service763Pilot')
const [ordinary,probe]=cases('service763')
function trace(job,{blocked=0,other=0,idle=0,unfinished=0}={}){
  let t=5
  const rows=[],mark=(...v)=>rows.push({tick:String(t),marker:v.join('|')})
  const lanes=job.lanes.map((l,i)=>({...l,n:i+1,u:i+1,v:i+31}))
  for(const {n,u,v,actor,rate,x,z,target,action,hp,tx} of lanes){
    mark('actor',u,n,actor,1,rate,x,37,z)
    mark('target',v,n,target,action==='Repair'?1:-1,hp,tx,37,z)
  }
  mark('withdraw',320,650,330)
  function watch(e,x,z,slots){
    mark('pose',e,x,37,z,1,0,0,0)
    for(const slot of slots)mark('point',e,slot,x,37,z,0,0,1)
  }
  for(;t<job.cap-1;t++){
    if(t===13&&job.probe){
      mark('random',1,1,8,2)
      mark('effect',1,'AttachBeamEntityToEntity','number',-1,31,-1,'-','-','-',1)
      mark('effect',2,'CreateAttachedEmitter','string','Reclaim_Point',-1,'-',80,37,210,1)
      mark('callback',6,'OnStartReclaim',36,1)
      mark('query',36,'nil','-',126.5,37,176.5,1)
    }
    for(const {n,u,v,action,hp,x,z,slots,tx} of lanes){
      const fix=action==='Repair',busy=t>=13&&t<20&&n!==blocked
      const target=busy?(n===other?99:v):-1
      const done=t>=20&&n!==blocked&&n!==unfinished
      const progress=busy&&n!==idle?(t-13)/7:0
      mark('work',u,n,fix?target:-1,fix?-1:target,busy&&fix,busy&&!fix,progress,+busy,busy?(fix?20:19):-1)
      if(fix)mark('site',v,n,done?600:hp+progress*50,'-',1,0)
      else if(done)mark('site',v,n,'-','-','-','-')
      else mark('site',v,n,hp,1-progress,'-','-')
      if(job.probe){
        watch(u,x,z,slots)
        for(const name of ['open','work','move'])mark('clock',u,name,'absent','-','-','-','-')
        mark('endpoint',u,-1,'-','-','-')
        if(fix||!done)watch(v,tx,z,fix&&job.cap===320?[0,1,7]:[0])
      }
    }
    mark('bank',330,2300,1,20,0,0)
    if(t===12)for(const {u,v,n,action} of lanes){
      if(n===blocked)mark('skip',u,n)
      else mark('order',u,n,action,v)
    }
  }
  mark('end')
  return rows
}

test('T763 two Yard windows preserve the controls and pair identical gameplay inputs',()=>{
  assert.deepEqual([pilot.cap,ordinary.cap],[240,320])
  assert.notEqual(family(pilot),family(ordinary))
  assert.deepEqual(pilot.lanes,ordinary.lanes)
  for(const [a,p] of [[pilot,pilotProbe],[ordinary,probe]]){
    assert.equal(family(a),family(p))
    assert.equal(commonDifference(p,trace(a),trace(p)),null)
    for(const c of [a,p])assert.deepEqual([yardKind(c.id),matchSeed(c.id)],['yardService',9821])
  }
  assert.throws(()=>yardKind('service-763-complete-p'))
  assert.throws(()=>generate({...familyCases('service763')[0],probe:true}))
})

test('T763 credits only the intended actor and target with completed work',()=>{
  const rows=trace(ordinary)
  const events=compareEvents(ordinary,rows,rows)
  assert.equal(events.yardService.lanes.filter(l=>l.finished).length,7)
  const failed=trace(ordinary,{other:2,blocked:4,idle:6,unfinished:3})
  const partial=compareEvents(ordinary,failed,failed)
  assert.deepEqual(partial.yardService.lanes.filter(l=>l.finished).map(l=>l.lane),[1,5,7])
  assert.equal(partial.yardService.lanes[3].blocked,true)
  const changed=compareEvents(ordinary,rows,failed)
  assert(changed.yardService.lanes[1].counts.different>0)
  assert.equal(changed.yardService.lanes[0].counts.different,0)
})

test('T763 distinguishes effect selectors, unobserved negative selectors and rock samples',()=>{
  const rows=trace(probe)
  const changed=rows.map(r=>r.tick==='15'&&r.marker.startsWith('point|36|0|')?
    {...r,marker:r.marker.replace('126.5','126.25')}:r)
  const events=compareEvents(probe,rows,changed)
  assert.equal(events.yardService.lanes[5].prop.different,1)
  assert.deepEqual([events.first.entity,events.first.field,events.first.input.lane],['36','x',6])
  assert(Object.keys(events.points).every(s=>!s.includes('boulder')))
  const [special,named]=events.yardService.effects
  assert.deepEqual([special.slot,special.xyz,special.path],[-1,null,undefined])
  assert.deepEqual(named.path,[0,15])
  const row={job:probe,events}
  assert.deepEqual(activation(row),[])
  assert.equal(activation(row,true).filter(a=>['repair','reclaim'].includes(a.mechanic)&&a.state==='matched').length,7)
})

test('T763 rejects a different site, identity, owner, command and malformed observations',()=>{
  const rows=trace(probe)
  function reject(t,prefix,fn){
    const i=rows.findIndex(r=>+r.tick===t&&r.marker.startsWith(prefix))
    assert(i>=0)
    const copy=rows.slice()
    if(fn)copy[i]={...rows[i],marker:fn(rows[i].marker)}
    else copy.splice(i,1)
    assert.throws(()=>compareEvents(probe,copy,copy))
  }
  reject(5,'target|32|',s=>s.replace('|84|','|85|'))
  reject(5,'target|32|',s=>s.replace('|32|','|31|'))
  reject(5,'target|32|',s=>s.replace('|1|300|','|2|300|'))
  reject(12,'order|2|',s=>s.replace('Repair','Capture'))
  reject(13,'work|6|',s=>s.replace('|19','|20'))
  reject(13,'effect|1|',s=>s.replace('|-|-|-|','|0|0|0|'))
  reject(14,'site|36|')
  reject(18,'point|3|10|')
})
