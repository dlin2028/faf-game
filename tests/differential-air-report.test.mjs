import assert from 'node:assert/strict'
import test from 'node:test'
import { airTargets } from '../tools/differential/air-targets.mjs'
import { airTargetReport } from '../tools/differential/air-target-report.mjs'
import { generate } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'

// Synthetic marker streams use the planned headings and geometry. Each
// shot belongs to the first actor, with an optional secondary weapon.
const plans=airTargets().cases.map(c=>generate(c).job)
function markers(job,{shots=[{}],runtime,bound=true,count=128}) {
  const {actors,probe,start,health}=job
  const rows=[]
  const emit=(t,...fields)=>rows.push({tick:String(t),marker:fields.join('|')})
  function pose(t,i,phase='sample',serial=0) {
    const {x,z,route}=actors[i]
    emit(t,'pose',i+2,phase,serial,x,16,z,1,0,0,0)
    for(const slot of route) {
      if(slot<count)emit(t,'point',i+2,phase,serial,slot,x+slot,17,z,0,0,1)
      else emit(t,'missing',i+2,phase,serial,slot)
    }
  }
  emit(5,'spawn',1,'urb1201',1,24,16,124,1,0,0,0,1,500)
  for(const [i,a] of actors.entries()) {
    const angle=a.heading*Math.PI/360
    emit(5,'spawn',i+2,a.id,1,a.x,16,a.z,Math.fround(Math.cos(angle)),0,Math.fround(Math.sin(angle)),0,2,500)
    if(!probe)continue
    const n=runtime??a.mounts.length
    emit(5,'runtime',i+2,n)
    for(const m of a.mounts) {
      if(m.index>n)emit(5,'unbound',i+2,m.index)
      else emit(5,'bind',i+2,m.index,count,bound)
    }
  }
  if(probe)for(const t of [5,start-1])for(const i of actors.keys())pose(t,i)
  for(const [i,a] of actors.entries()) {
    emit(start,'spawn',90+i,'uea0107',2,a.x+a.dx,25,a.z+a.dz,1,0,0,0,1,100)
    emit(start,'cross',90+i,a.x-a.dx,25,a.z+a.dz)
  }
  for(const t of health) {
    for(const i of actors.keys()) {
      emit(t,'health',i+2,90+i,100,false,false)
      if(probe)pose(t,i)
    }
    if(!probe || t!==health[0])continue
    for(const [i,{weapon=1,muzzle=0,target=90,layer='Air',birth=true,unknown=false}] of shots.entries()) {
      const a=actors[0],s=a.mounts[weapon-1].muzzles[muzzle],n=i+1
      const selector=unknown?'Unknown':s.selector
      emit(t,'launch',n,2,weapon,typeof selector,selector,0,target)
      if(target===-1)emit(t,'air-aim',n,-1,'-','-','-','-','-','-','-','-')
      else emit(t,'air-aim',n,target,layer,55,25,92,1,0,0,0)
      emit(t,'muzzle',n,a.x+s.route.at(-1),17,a.z)
      pose(t,0,'before',n)
      if(birth)emit(t,'birth',n,200+i,48,17,108,1,0,0,0,0,0,0)
      else emit(t,'no-shot',n)
      pose(t,0,'after',n)
    }
  }
  emit(job.cap-1,'end')
  return rows
}

function batch(options={},change=r=>r) {
  const offset=options.offset??0
  const jobs=plans.slice(offset,offset+2)
  const left=jobs.map(j=>markers(j,options))
  const right=left.map((rows,i)=>rows.map(r=>({...r,marker:change(r.marker,jobs[i].probe)})))
  const trials=jobs.map((job,i)=>{
    const events=compareEvents(job,left[i],right[i])
    return {job,candidate:'installed',overlay:null,events,first:null,live:true,tails:true,
      strict:!events.different,scheduled:{missing:[]},streams:{entries:{live:{first:null},tail:{first:null}}}}
  })
  const impact=rows=>{
    const firstEvent=commonDifference(jobs[0],...rows)
    return {matched:!firstEvent,firstEvent}
  }
  const reference=impact(left),candidate=impact(right)
  const pairs=[{ordinary:jobs[0].id,probe:jobs[1].id,reference,candidate,
    sameLiveBehavior:reference.matched&&candidate.matched,confirmedDivergence:false}]
  return {trials,pairs}
}

const pilot=report=>report.mounts.find(m=>m.key==='ueb2104/1')

test('T390 credits only witnessed selectors and keeps inactive and untested mounts distinct',()=>{
  const report=airTargetReport([batch({shots:[{},{},{muzzle:1,birth:false}]})])
  const s=report.summary
  assert.deepEqual([s.declarations,s.selected,s.actors,s.creditedMounts,s.creditedSelectors],[121,31,28,1,1])
  assert.deepEqual(s.status,{witnessed:1,'no-call':2,untested:28})
  assert.deepEqual([s.calls,s.births,s.creditedBirths],[3,2,2])
  assert.deepEqual(pilot(report).selectors.map(m=>m.results),[{witnessed:2},{'no-birth':1}])
  assert.equal(report.mounts.filter(m=>m.status==='deferred').length,90)
  assert.equal(report.failures.length,0)
})

test('T390 keeps exact calls separate from a changed target frame, weapon order, path or velocity',()=>{
  for(const [prefix,from,to,stage,field,credit] of [
    ['air-aim|1','|55|','|56|','air-aim','x',1],
    ['launch|','Muzzle_01','Muzzle_02','launch','selector',0],
    ['pose|2|before|1|','|16|','|17|','pose','y',1],
    ['point|2|before|1|1|','|17|','|18|','point','y',1],
    ['point|2|before|1|4|','|17|','|18|','point','y',1],
    ['point|2|after|1|5|','|17|','|18|','point','y',2],
    ['birth|1','0|0|0|0|0|0','0|0|0|1|0|0','birth','vx',1]
  ]) {
    const b=batch({shots:[{},{muzzle:1}]},r=>{
      if(!r.startsWith(prefix))return r
      if(stage==='launch' && r.includes(to))return r.replace(to,from)
      return r.replace(from,to)
    })
    const result=airTargetReport([b])
    const {firstMarker}=result.failures[0]
    assert.deepEqual([firstMarker.stage,firstMarker.field,firstMarker.tick,firstMarker.input.serial],[stage,field,26,1])
    assert.equal(result.summary.creditedBirths,credit)
    assert.equal(result.summary.ordinary.strict,1)
    assert.equal(result.summary.probe.strict,0)
  }
})

test('T390 requires both body samples and all ordered parent samples for each launch',()=>{
  for(const [change,result] of [
    [q=>q.poses.rows--,'missing-pose'],[q=>q.points.rows--,'missing-point'],
    [q=>q.points.missing++,'missing-point'],[q=>q.path=[0,3,1,4],'unknown-path'],
    [q=>q.events.rows--,'incomplete-call'],[q=>q.atSlot[0]='0','muzzle-slot-disagreement']
  ]) {
    const b=batch({shots:[{},{}]})
    change(b.trials[1].events.shots[0])
    const report=airTargetReport([b])
    assert.equal(report.summary.creditedBirths,1)
    assert.equal(pilot(report).selectors[0].exceptions[0].result,result)
  }
})

test('T390 refuses an absent, unintended or grounded target, an unknown selector or a missing binding',()=>{
  const shots=[{target:-1},{target:91},{layer:'Land'},{unknown:true}]
  const report=airTargetReport([batch({shots})])
  const actor=pilot(report)
  assert.deepEqual(actor.targets,{'missing-target':1,'other-target':1,'other-layer':1,'intended-air':1})
  assert.deepEqual(report.summary.targets,actor.targets)
  assert.deepEqual(actor.selectors[0].exceptions.map(x=>[x.tick,x.serial,x.result]),
    [[26,1,'missing-target'],[26,2,'other-target'],[26,3,'other-layer']])
  assert.equal(actor.selectors.at(-1).results['undeclared-selector'],1)
  assert.equal(report.summary.creditedBirths,0)
  for(const [options,status] of [[{runtime:0},'unbound'],[{bound:false},'unsupported-binding']])
    assert.equal(pilot(airTargetReport([batch({...options,shots:[]})])).status,status)
  const missing=pilot(airTargetReport([batch({count:4})]))
  assert.equal(missing.selectors[0].results['unknown-slot'],1)
  assert.equal(missing.creditedBirths,0)
  const changed=batch({},r=>r.replace('bind|2|1|128|true','bind|2|1|128|false'))
  assert.equal(pilot(airTargetReport([changed])).status,'disputed-binding')
})

test('T390 attributes simultaneous runtime and binding failures to their own actor and mount',()=>{
  const unrelated = batch({},r=>r.replace(/bind\|[34]\|1\|128\|true/g,x=>x.replace('true','false')))
  const air = airTargetReport([unrelated])
  assert.equal(pilot(air).creditedBirths,1)
  for(const id of ['uab2104','urb2104'])
    assert.equal(air.mounts.find(m=>m.key===id+'/1').status,'disputed-binding')
  const changed = batch({},r=>r.replace(/runtime\|[34]\|1/g,x=>x.slice(0,-1)+'2'))
  const result = airTargetReport([changed])
  assert.equal(pilot(result).creditedBirths,1)
  for(const id of ['uab2104','urb2104'])
    assert.equal(result.mounts.find(m=>m.key===id+'/1').status,'disputed-binding')
})

test('T390 rejects a changed movement command, a probe effect or a probe without its ordinary trial',()=>{
  for(const both of [true,false]) {
    const result=airTargetReport([batch({},(r,probe)=>(both||probe)?r.replace('cross|90|32','cross|90|33'):r)])
    assert.equal(result.pairs[0].status,both?'changed-input':'observer-effect')
    assert.equal(result.failures[0].firstInput.field,'x')
    assert.equal(result.summary.creditedBirths,0)
  }
  const b=batch()
  const report=airTargetReport([{trials:[b.trials[1]],pairs:[]}])
  assert.equal(pilot(report).status,'incomplete-pair')
  assert.equal(report.summary.creditedBirths,0)
})

test('T390 separates secondary fire, report gaps and provider identity from selected births',()=>{
  const a=batch(),b=batch({offset:2,shots:[{weapon:1},{weapon:7}]})
  a.trials[0].scheduled.missing=[100]
  a.trials[0].strict=false
  const report=airTargetReport([a,b])
  assert.equal(report.summary.ordinary.missing,1)
  assert.equal(report.pairs[0].strict,false)
  assert.equal(report.pairs[0].live,true)
  assert.equal(report.summary.creditedBirths,2)
  assert.equal(report.summary.secondaryBirths,1)
  assert.equal(report.secondary[0].key,'uel0401/1')
  assert.throws(()=>airTargetReport([a,a]))
  b.trials[0].candidate='other'
  assert.throws(()=>airTargetReport([a,b]))
  const changed=structuredClone(a)
  changed.trials[0].job.actors[0].heading=90
  assert.throws(()=>airTargetReport([changed]))
})
