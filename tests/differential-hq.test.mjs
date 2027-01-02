import assert from 'node:assert/strict'
import test from 'node:test'
import {familyCases,generate} from '../tools/differential/cases.mjs'
import {matchSeed,syrtisKind} from '../tools/differential/actor-lab.mjs'
import {commonDifference,compareEvents} from '../tools/differential/compare.mjs'
import {activation,family} from '../tools/differential/report.mjs'

const [ordinary,probe]=familyCases('hq785').map(o=>generate(o).job)
// Synthetic progress is deliberately independent of the reference completion ticks.
function trace(j){
  const rows=[]
  let t=5
  const mark=(...args)=>rows.push({tick:String(t),marker:args.join('|')})
  const sites=j.sites
  for(const [i,s] of sites.entries())mark('spawn',i+1,s.source,1,s.x,s.y,j.z)
  for(;t<j.cap-1;t++){
    if(t===5||t%20===0)mark('grant',1000,t===5?1000000:0)
    if(j.probe&&t===16)mark('hat',2,'beam','number',65,1,2,3,1,0,0,0,0,2,3,0,0,1,0)
    const live=[],working=t>=13&&t<46
    const unit=(e,id,f,b,p,focus,parent,site)=>{
      mark('census',e,id,f,b,p,focus,parent)
      mark('hid',e,e)
      live.push({e,id,site})
    }
    for(const [i,s] of sites.entries()){
      unit(i+1,s.source,1,false,t>20&&t<=35,working?i+5:-1,i+1,s)
      if(t>=13)unit(i+5,s.target,t<21?(t-13)*.05:t<=35?.4:t<46?.4+(t-35)*.05:1,working,false,-1,t<47?i+1:i+5)
    }
    mark('frame',live.length)
    if(j.probe){
      mark('bank',10,20,1,2,3,4)
      for(const {e,id,site} of live){
        mark('pose',e,1,2,3,1,0,0,0)
        mark('work',e,90,0,false,false)
        mark('clock',e,'absent',-1,-1,-1,-1)
        for(let k=0;k<j.slots[id];k++)mark('point',e,k,1,2,3,0,0,1)
        mark('hstate',e,'-','-','-','-','absent',0,'-')
        mark('hclock',e,'ready',.5,1,.5,0)
        if(site){
          mark('socket',e,site.socket,'Attachpoint',1,2,3)
          if(t>10)mark('hgoal',e,1,2,3)
        }
      }
    }
    for(const [time,i,op] of j.orders)if(time===t)mark('order',i,i,op,sites[i-1].target,true)
  }
  mark('end')
  return rows
}
const rows=trace(probe)
function edit(t,prefix,fn){
  const i=rows.findIndex(r=>+r.tick===t&&r.marker.startsWith(prefix))
  assert(i>=0)
  const changed=rows.slice()
  if(fn)changed[i]={...rows[i],marker:fn(rows[i].marker)}
  else changed.splice(i,1)
  return changed
}
test('T785 requires a neutral pair and four held partial builds followed by release',()=>{
  assert.equal(family(ordinary),family(probe))
  for(const job of [ordinary,probe])assert.deepEqual([syrtisKind(job.id),matchSeed(job.id),job.cap],['industry',9821,150])
  assert.equal(commonDifference(probe,trace(ordinary),rows),null)
  const events=compareEvents(probe,rows,rows),row={job:probe,events}
  assert.deepEqual(activation(row),[])
  assert.equal(activation(row,true).filter(r=>r.mechanic==='interruption'&&r.state==='matched').length,4)
  for(const {reference:r}of events.industry.sites)assert.deepEqual([r.heldSamples,r.regrowth,r.complete,r.firstFree],[15,36,46,47])
})
test('T785 rejects changed fraction, lost parent, serial replacement, and missing clock',()=>{
  for(const mutated of [
    edit(27,'census|6|',s=>s.replace('|0.4|','|0.41|')),
    edit(32,'census|6|',s=>s.slice(0,-1)+'8'),
    edit(37,'hid|6|',s=>s+'7')
  ]){
    const result=compareEvents(probe,mutated,mutated)
    assert(!result.industry.sites[1].reference.interrupted)
  }
  const missing=edit(37,'hclock|2|')
  assert.throws(()=>compareEvents(probe,missing,missing))
})
test('T785 detects a signed endpoint change and delayed detachment',()=>{
  const sign=edit(16,'hat|2|beam',s=>s.replace('|0|2|3|0|0|1|0','|-0|2|3|0|0|1|0'))
  const {first,different}=compareEvents(probe,rows,sign)
  assert.deepEqual([different,first.entity,first.field],[1,'2','px'])
  const delayed=edit(47,'census|6|',s=>s.slice(0,-1)+'2')
  const result=compareEvents(probe,rows,delayed)
  assert.equal(result.industry.sites[1].candidate.firstFree,48)
  assert.equal(result.different,1)
})
