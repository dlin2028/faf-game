import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { aimSummary } from '../tools/differential/aim-observations.mjs'

const options=['aimPilot','aimArtillery'].flatMap(name=>familyCases(name))
const plans=options.map(o=>generate(o).job)
test('T429 isolates the two confirmed models, signed control paths and command schedules',()=>{
  assert.deepEqual(plans.map(j=>j.digest),[
    'cf8d0bf126d721f8746af7dee74463db1b4aaca40abd7b5267402f29668e98d9',
    '3e94e551987e827f165c8ab20107df944b4c0bfdf86721afe70a1898d55e0977',
    'a6128fc4f12495c082094cae274b34cee9fbf39db97dc00c91be73555ce22675',
    'b7faa310e5a47300d65d619d5dbf63e4eac9e53640a944847d78803292ed8fcf'
  ])
  for(const o of options){
    const {job,script}=generate(o)
    assert.equal(job.model,'/units/'+o.unit+'/'+o.unit+'_lod0.scm')
    assert.deepEqual(job.route,job.order?[0,1,2,3]:[0,15])
    assert.equal(script.includes('IssueAttack'),!!job.order)
    assert.equal(script.includes('PlayFxBeamStart'),job.probe&&!job.order)
    assert.equal(script.includes('CreateProjectileForWeapon'),job.probe&&!!job.order)
    assert.throws(()=>generate({...o,unit:'url0401'}))
    assert.throws(()=>generate({...o,field:'beach'}))
  }
})

// Synthetic short streams test attribution independently of the native pilot.
function trace(job,{selector=job.selector,enabled=true,born=true,block=false,start=true,linked=true}={}){
  const rows=[]
  const emit=(tick,marker)=>rows.push({tick:String(tick),marker})
  emit(5,'spawn|2|url0001|2|'+job.tx+'|16|'+job.tz+'|Land|10000')
  if(block)emit(5,'blocked|'+job.unit)
  else{
    emit(5,'spawn|1|'+job.unit+'|1|112|16|112|Land|100')
    if(job.probe)emit(5,'bind|1|'+job.label+'|'+job.count+'|true|'+(!job.order)+'|true')
  }
  let serial=0
  for(let t=5;t<job.cap-1;t++){
    emit(t,'health|2|'+(t===10?9000:10000)+'|false|false')
    if(block)continue
    function pose(phase){
      const sample=phase+'|'+(phase==='start'?1:0)
      emit(t,'pose|1|'+sample+'|112|16|112|1|0|0|0')
      for(const n of job.route)emit(t,'point|1|'+n+'|'+sample+'|112|17|112|0|0|1')
      if(phase==='start')emit(t,'exit|1|1|112|'+(linked?17:18)+'|112')
      if(!job.order)emit(t,'beam|1|'+serial+'|'+phase+'|88|'+(serial>0&&enabled)+'|112|17|112|1|0|0|0')
    }
    if(job.probe)pose('sample')
    if(t===job.order)emit(t,'attack|1|2')
    if(t===9&&job.probe&&start){
      serial=1
      emit(t,'start|1|1|string|'+selector+'|2|'+(job.order?'-':enabled))
      pose('start')
      if(job.order)emit(t,born?'birth|1|1|88|112|17|112|1|0|0|0|0|0|0':'absent|1|1')
      else emit(t,'impact|1|1|Unit|2')
      emit(t,'damage|2|1|1|1000')
      emit(t,'damage|2|1|88|1')
    }
  }
  emit(job.cap-1,'end')
  return rows
}

function run(index,opts){
  const job={...plans[index],cap:12}
  const markers=trace(job,opts)
  const events=compareEvents(job,markers,markers)
  const ref=[{path:job.model,reads:1}]
  return {job,events,markers,reads:{candidate:[...ref],reference:ref},live:true}
}
const summary=(a,b,neutral=true)=>aimSummary([a,b],[{ordinary:a.job.id,probe:b.job.id,sameLiveBehavior:neutral}])[0]

test('No setup, disabled start, invalid selector, missing birth or unit substitution earns firing credit',()=>{
  for(const i of [0,2]){
    const a=run(i),b=run(i+1)
    assert.equal(commonDifference(b.job,a.markers,b.markers),null)
    assert.equal(summary(a,b).activeOnTarget,true)
    assert.equal(summary(a,b,false).active,false)
    assert.equal(summary(a,run(i+1,{linked:false})).linked,false)
    assert.equal(b.events.aim.reference.attributed,1)
    b.reads.candidate=[]
    assert.equal(summary(a,b).active,false)
    for(const option of [{start:false},{selector:'wrong'},i?{born:false}:{enabled:false}]){
      const inactive=run(i+1,option)
      assert.equal(summary(a,inactive).active,false)
      assert(!activation(inactive).some(r=>r.mechanic==='weapons'&&r.state==='matched'))
    }
  }
  assert.equal(summary(run(2,{block:true}),run(3,{block:true})).active,false)
})

test('First unequal component retains the full shot path, slot and timing',()=>{
  const {job,markers}=run(3)
  const n=markers.findIndex(r=>r.marker.startsWith('point|1|3|start|'))
  const candidate=markers.with(n,{tick:'9',marker:markers[n].marker.replace('17','18')})
  const {first}=compareEvents(job,markers,candidate)
  assert.deepEqual([first.tick,first.stage,first.field,first.slot,first.input.serial],[9,'point','y',3,1])
  assert.deepEqual(first.path,[0,1,2,3])
  assert.throws(()=>compareEvents(job,markers,candidate.toSpliced(n,1)))
})
