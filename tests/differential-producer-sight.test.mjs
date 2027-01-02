import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { matchSeed, syrtisKind } from '../tools/differential/actor-lab.mjs'
import { inspectVision, visionActors } from '../tools/differential/vision.mjs'
import { commonEvents } from '../tools/differential/observations.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { sightMarkers } from './helpers/differential-sight.mjs'

const plans=familyCases('producerSight').map(generate)
const ids=['drlk005','xrl0002','xrl0003','xrl0004','xrl0005']
const outputs=['drlk001','url0309','xrl0305','url0205','url0304']

test('T804 keeps T803 deployment intact and isolates five products in a separate pair',()=>{
  assert.equal(plans.length,2)
  const earlier=familyCases('landSightDeployment').map(generate)
  assert.equal(familyCases('landSight').length,10)
  for(const [i,{job,script}]of plans.entries()){
    assert.equal(job.id,'vision-804-isolated-'+(i?'p':'a'))
    assert.equal(syrtisKind(job.id),'vision')
    assert.equal(matchSeed(job.id),9821)
    assert.equal(job.cap,250)
    const actors=visionActors(job.id)
    assert.deepEqual(actors.map(t=>t.id),ids)
    assert(actors.every(t=>t.radius===4))
    assert.deepEqual(actors,visionActors(earlier[i].job.id))
    assert(!earlier[i].script.includes('census()'))
    assert(script.includes("local products={'"+outputs.join("','")+"'}"))
    assert(script.includes('local locations={330,334,340}'))
    assert(script.includes('army:GetListOfUnits(categories.ALLUNITS,false,false)'))
    assert(script.includes('actor.Spawn'))
    assert(script.includes('if child~=pointer then'))
    const track=["mark('product'",'child:Destroy()','if not child:BeenDestroyed() or census()~=0',
      'while GetGameTick()<249','if census()~=0',"mark('observe'",'if not isolate(actor,id,n)']
    if(i)track.push('\n        sample(actor,id)')
    let last=-1
    for(const part of track){
      const offset=script.indexOf(part)
      assert(offset>last,part)
      last=offset
    }
  }
  assert.throws(()=>syrtisKind('vision-804-deployment-a'))
})

// Deliberately reuse both entity numbers in non-overlapping windows. Only
// identities live at the same time must be distinct.
function synthetic(job){
  const positions=[330,334,340]
  const observers=visionActors(job.id).map((a,i)=>({
    id:a.id,index:String(i+1),entity:'9',arrival:a.tick,removed:a.removed,radius:4,
    nearAcquire:a.tick+1,nearLast:a.removed+2,middleAcquire:-1,middleLast:-1,farAcquire:-1,farLast:-1
  }))
  const products=observers.map((o,i)=>({
    tick:o.arrival,entity:o.entity,index:o.index,child:'7',type:outputs[i],linked:String(i!==1),count:'1'
  }))
  const interval=(kind,index,id,entity,firstTick,lastTick,x)=>({
    kind,index:String(index),id,entity:String(entity),firstTick:String(firstTick),
    lastTick:String(lastTick),X:String(x),Y:'37',Z:'342',W:'1',QX:'0',QY:'0',QZ:'0'
  })
  const bodies=positions.map((x,i)=>interval('target',i+1,'uel0103',101+i,5,job.cap-2,x))
    .concat(observers.map(o=>interval('observer',o.index,o.id,o.entity,o.arrival,o.removed-1,328)))
  return sightMarkers({observers,products,positions,bodies,cap:job.cap},job.probe)
}

test('T804 detects missing, substituted, duplicate, delayed and still-live products on either arm',()=>{
  const shared=synthetic(plans[0].job)
  for(const {job}of plans){
    const rows=synthetic(job)
    assert.equal(rows.length,job.probe?841:19)
    assert.deepEqual(commonEvents(job,rows),shared)
    const windows=inspectVision(job,rows).summary.windows
    assert.deepEqual(windows.map(t=>t.product.type),outputs)
    assert.deepEqual(windows.map(t=>t.product.linked),[true,false,true,true,true])
    if(job.probe)assert(windows.every(w=>w.exercised))
    const at=rows.findIndex(r=>r.marker==='product|9|2|7|url0309|false|1')
    assert(at>0)
    const changed=(marker,tick='56')=>rows.with(at,{marker,tick})
    for(const marker of ['product|9|2|7|url0304|false|1','product|9|2|9|url0309|false|1',
      'product|9|2|101|url0309|false|1','product|9|2|7|url0309|false|2',
      'product|9|2|7|url0309|unknown|1','product|8|2|7|url0309|false|1']){
      assert.throws(()=>inspectVision(job,changed(marker)))
    }
    assert.throws(()=>inspectVision(job,rows.toSpliced(at,1)))
    assert.throws(()=>inspectVision(job,rows.toSpliced(at,0,rows[at])))
    assert.throws(()=>inspectVision(job,changed(rows[at].marker,'57')),/missing product at 56/)
    for(const why of ['pointer-conflict','disposal','remaining','incomplete']){
      assert.throws(()=>inspectVision(job,changed('gone|product|2|'+why)),new RegExp('invalid product 2 at 56 '+why))
    }
    const events=compareEvents(job,rows,changed('product|9|2|7|url0309|true|1'))
    const {first}=events
    assert.deepEqual([events.different,first.tick,first.id,first.stage,first.field,first.input.product.child],
      [1,56,'xrl0002','product','linked','7'])
    const states=activation({job,events},true)
    assert.deepEqual(states.map(t=>t.state),job.probe?
      ['matched','unobserved','matched','matched','matched']:[])
    assert(states.every(t=>t.scope.endsWith('after product disposal')))
  }
})
