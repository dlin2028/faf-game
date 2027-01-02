import assert from 'node:assert/strict'
import test from 'node:test'
import { activation } from '../tools/differential/report.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { sightMarkers } from './helpers/differential-sight.mjs'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { inspectVision, visionActors } from '../tools/differential/vision.mjs'
import { matchSeed, syrtisKind } from '../tools/differential/actor-lab.mjs'
import { table } from '../tools/differential/tables.mjs'

const groups={
  factories:[45,1650,[336,340,350]],
  deployment:[5,250,[330,334,340]],
  power:[25,950,[336,340,350]],
  defenses:[48,1750,[340,350,360]],
  shore:[29,1100,[340,350,382]]
}
const source=n=>table(new URL('../spec/reference/fixtures/T306/'+n+'.tsv',import.meta.url))

test('T803 selects disjoint observers of the expected kind and fixes each terrain input',()=>{
  const profiles=source('capabilities')
  const lists=familyCases('landSight')
  assert.equal(lists.length,10)
  const seen=new Set([...visionActors(),...visionActors('vision-802-p')].map(t=>t.id))
  assert.equal(seen.size,81)
  const registered=new Set()
  for(const [name,[count,cap,locations]] of Object.entries(groups)){
    const cases=familyCases('landSight'+name[0].toUpperCase()+name.slice(1))
    assert.equal(cases.length,2)
    for(const [i,options]of cases.entries()){
      const {job,script}=generate(options)
      const id='vision-803-'+name+(i?'-p':'-a')
      assert.equal(job.id,id)
      registered.add(id)
      assert.equal(syrtisKind(id),'vision')
      assert.equal(matchSeed(id),9821)
      assert.equal(job.cap,cap)
      assert.equal(job.probe,Boolean(i))
      for(const [slot,key] of [['target','1'],['observer',visionActors(id)[0].id]]){
        const marker='gone|'+slot+'|'+key
        assert(script.includes("mark('gone','"+slot+"'"))
        assert.throws(()=>inspectVision(job,[{tick:'5',marker}]),new RegExp('missing '+slot+' '+key+' at 5'))
      }
      assert(script.includes('while GetGameTick()<'+(cap-1)+' do'))
      assert(script.includes('local locations={'+locations.join(',')+'}'))
      const heights=locations.map(x=>x===336?36.9375:x===382?36.8515625:36.9453125)
      if(new Set(heights).size!==1){
        assert(script.includes('local elevations={'+heights.join(',')+'}'))
        assert(script.includes('locations[i],elevations[i],342'))
      }else assert(script.includes('locations[i],36.9453125,342'))
      assert.throws(()=>generate({...options,probe:!i}))
      assert.throws(()=>inspectVision({...job,cap:cap+1},[]),/strictly equal/)
      assert.equal(visionActors(id),visionActors(cases[0].id))
    }
    const actors=visionActors(cases[0].id)
    assert.equal(actors.length,count)
    for(const [i,actor]of actors.entries()){
      const {id,radius,tick,removed}=actor
      assert(!seen.has(id))
      seen.add(id)
      assert.equal(tick,20+36*i)
      assert.equal(removed,tick+18)
      const p=profiles.find(r=>r.id===id)
      assert.deepEqual([p.variant,p.layer,p.intel],['base','Land','VisionRadius,WaterVisionRadius'])
      if(name==='shore')assert(['RULEUMT_Hover','RULEUMT_Amphibious','RULEUMT_AmphibiousFloating'].includes(p.motion))
      else{
        assert(p.categories.split(',').includes('STRUCTURE'))
        assert.equal(p.motion,'RULEUMT_None')
        if(name==='factories'||name==='deployment'){
          assert.equal(p.factory,'1')
          assert.equal(radius===4,name==='deployment')
        }else{
          assert(+p.weaponCount>0)
          assert.equal(p.weaponKinds==='Death',name==='power')
        }
      }
      assert(locations[0]-328<radius&&locations[2]-328>radius)
    }
  }
  assert.deepEqual(lists.map(t=>t.id),[...registered])
  assert.equal(seen.size,233)
  assert.throws(()=>syrtisKind('vision-803-wrong-p'))
  assert.throws(()=>visionActors('vision-803-wrong-a'))
})

test('T803 locates a candidate-only change to the distant target at its actual sight query',()=>{
  const {job}=generate(familyCases('landSightDeployment')[1])
  const positions=groups.deployment[2]
  const actors=visionActors(job.id)
  const interval=(kind,index,id,entity,firstTick,lastTick,x)=>({
    kind,index:String(index),id,entity:String(entity),firstTick:String(firstTick),
    lastTick:String(lastTick),X:String(x),Y:'37',Z:'342',W:'1',QX:'0',QY:'0',QZ:'0'
  })
  // Use synthetic, stationary body and contact intervals, distinct from any recording.
  const observers=actors.map((a,i)=>({id:a.id,index:String(i+1),entity:'7',arrival:a.tick,removed:a.removed,
    radius:a.radius,nearAcquire:a.tick+1,nearLast:a.removed+2,middleAcquire:-1,middleLast:-1,farAcquire:-1,farLast:-1}))
  const bodies=positions.map((x,i)=>interval('target',i+1,'uel0103',101+i,5,job.cap-2,x))
    .concat(actors.map((a,i)=>interval('observer',i+1,a.id,7,a.tick,a.removed-1,328)))
  const trace=sightMarkers({observers,bodies,positions,cap:job.cap},true)
  const transitions=[]
  for(const o of observers)for(const [i,x]of positions.entries()){
    const sample=(tick,seen)=>transitions.push({
      index:o.index,id:o.id,entity:o.entity,target:String(i+1),offset:String(x-328),
      tick:String(tick),present:String(+seen),seen:String(+seen),radar:'0'
    })
    sample(o.arrival,false)
    if(!i){
      sample(o.arrival+1,true)
      if(o.index==='2'){sample(60,false);sample(63,true)}
      sample(o.removed+3,false)
    }
  }
  const bounded=observers.map((o,i)=>({...o,windowEnd:i+1<observers.length?o.arrival+35:job.cap-2}))
  const inputs={observers:bounded,bodies,positions,cap:job.cap,transitions}
  const gap=sightMarkers(inputs,true)
  assert.deepEqual(gap.filter((r,n)=>r.marker!==trace[n].marker).map(r=>+r.tick),[60,61,62])
  assert.throws(()=>sightMarkers({...inputs,transitions:transitions.slice(1)},true))
  assert.throws(()=>sightMarkers({...inputs,transitions:transitions.toSpliced(1,0,transitions[0])},true))
  const i=trace.findIndex(r=>r.tick==='60'&&r.marker.startsWith('sight|7|3|103|'))
  assert(i>=0)
  const altered=trace.with(i,{...trace[i],marker:trace[i].marker.replace('|340|37|342|','|341|37|342|')})
  const result=compareEvents(job,trace,altered)
  const {first}=result
  assert.deepEqual([result.different,first.tick,first.id,first.stage,first.field,first.input.target],
    [1,60,actors[1].id,'sight','x','103'])
  assert.deepEqual(first.input.targetBody,[340,37,342,1,0,0,0])
  assert.deepEqual(first.input.body,[328,37,342,1,0,0,0])
  const entries=activation({job,events:result},true)
  assert.deepEqual(entries.filter(a=>a.state==='different').map(a=>a.id),[actors[1].id])
  assert.equal(entries.filter(a=>a.state==='matched').length,4)
  assert.throws(()=>inspectVision(job,trace.toSpliced(i,1)))
  assert.throws(()=>inspectVision(generate(familyCases('landSightFactories')[1]).job,trace))
})
