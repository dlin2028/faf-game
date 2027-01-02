import assert from 'node:assert/strict'
import test from 'node:test'
import {familyCases,generate} from '../tools/differential/cases.mjs'
import {yardKind,matchSeed} from '../tools/differential/actor-lab.mjs'
import {commonDifference,compareEvents} from '../tools/differential/compare.mjs'
import {activation,family} from '../tools/differential/report.mjs'

const [ordinary,probe]=familyCases('pods778').map(c=>generate(c).job)
// Synthetic lifetimes. Generator 2 disappears before its ID is reused by the LeftPod.
function trace(job,mode){
  let t=5
  const rows=[],mark=(...args)=>rows.push({tick:String(t),marker:args.join('|')})
  function pose(e,slots){
    if(!job.probe)return
    mark('pose',e,102,37,202,1,0,0,0)
    mark('clock',e,false,0,0,'-','-','-','-','-','-')
    mark('move',e,'-','-','-','-')
    for(const n of slots)mark('point',e,n,102,37,202,0,0,1)
  }
  const lanes=job.lanes.map((l,i)=>({...l,n:i+1,o:i?3:1,f:i?4:2,h:100+i,p:i?2:5,s:i?10:7,birth:i?409:7}))
  for(const {n,o,f,h,owner,x,z}of lanes){
    mark('spawn',o,n,1,3*n-2,owner,1,'Land',x,37,z)
    mark('spawn',f,n,2,3*n-1,'ueb1101',1,'Land',x+4,37,z)
    mark('spawn',h,n,3,3*n,'ueb1101',2,'Land',x-4,37,z)
  }
  for(;t<job.cap-1;t++){
    if(t===15)mark('enhance',3,'LeftPod')
    for(const {n,o,f,h,p,s,reclaim:r,capture:c}of lanes){
      if(t===r)mark('order',n,'Reclaim',o,3*n-2,f,1,false,0,'-','-','issue')
      if(t===c)mark('order',n,'Capture',p,s,h,1,n===1,1,29,true,mode==='skip'?'busy':'issue')
      if(!job.probe)continue
      if(t===r+3&&mode!=='missed')mark('callback',f,'OnReclaimed',o,0)
      if(t===c+1)mark('callback',p,'OnStartCapture',h,0)
      if(t===c+3)mark('callback',h,'OnCaptured',mode==='credit'?o:p,0)
    }
    mark('equipped',3,t>=409)
    for(const {n,o,f,h,p,s,owner,pod,slots,birth,reclaim:r,capture:c,x,z}of lanes){
      const work=t===r+1||t===r+2,cap=t===c+1||t===c+2,other=t===r+5
      mark('unit',o,n,'owner',3*n-2,owner,1,'Land',o,false,-1,-1,false,10)
      mark('activity',o,work?f:-1,work?f:-1,false,work,false,0,+work,work?19:'-')
      pose(o,slots)
      mark('pods',n,+(t>=birth))
      if(t<birth)mark('absent',n,'pod')
      else{
        const attached=n===1&&!work&&!cap&&!other
        mark('unit',p,n,'pod',mode==='swap'&&t>=c+1?s+20:s,pod,1,'Air',attached?o:p,attached,o,-1,false,35)
        mark('activity',p,work?f:cap?h:-1,work?f:other?99:-1,false,work||other,cap&&mode!=='queue',
          t===c+2&&mode!=='stalled'?0.5:0,cap?2:1,cap?'29,21':'29')
        pose(p,[0,1])
        mark('absent',n,'anchor')
      }
      mark('census',n,'friendly',+(t<r+3))
      if(t<r+3){
        mark('site',f,n,'friendly',3*n-1,'ueb1101',1,x+4,37,z,work&&mode!=='flat'?300:600,0,false,false)
        pose(f,[0,1,2,3,4,5,6,7])
      }
      const captured=t>=c+3&&mode!=='retained',e=captured?12+n:h
      mark('census',n,'hostile',1)
      mark('site',e,n,'hostile',captured?12+n:n*3,'ueb1101',captured?1:2,x-4,37,z,600,0,false,cap)
      pose(e,[0,1,2,3,4,5,6,7])
    }
    mark('bank',650,0.54,1,0,5000,1,10,0)
  }
  mark('end')
  return rows
}
const rows=trace(probe)
function inspect(ref){return compareEvents(probe,ref,ref)}
function edit(t,prefix,fn){
  const i=rows.findIndex(r=>+r.tick===t&&r.marker.startsWith(prefix))
  assert(i>=0)
  const copy=rows.slice()
  if(fn)copy[i]={...rows[i],marker:fn(rows[i].marker)}
  else copy.splice(i,1)
  return copy
}
test('T778 requires a neutral pair and separates automatic follow-up from verified work',()=>{
  assert.equal(family(ordinary),family(probe))
  for(const j of [ordinary,probe])assert.deepEqual([yardKind(j.id),matchSeed(j.id),j.cap],['podOrders',9821,720])
  assert.equal(commonDifference(probe,trace(ordinary),rows),null)
  const events=inspect(rows),row={job:probe,events}
  assert.deepEqual(activation(row),[])
  assert.equal(activation(row,true).filter(x=>x.mechanic!=='attachment'&&x.state==='matched').length,4)
  for(const {reclaim:r,capture:c}of events.podOrders.lanes){
    assert.deepEqual([r.zero,r.samples,r.other.target,r.finished],[2,2,'99',true])
    assert.deepEqual([c.order.before,c.samples,c.finished],[[29],2,true])
  }
})
test('T778 rejects absent HP loss, missing callback and command-only or misattributed transfers',()=>{
  for(const mode of ['flat','missed','skip','swap','queue','stalled','credit','retained']){
    const kind=['flat','missed'].includes(mode)?'reclaim':'capture'
    for(const lane of inspect(trace(probe,mode)).podOrders.lanes)assert.equal(lane[kind].finished,false,mode)
  }
})
test('T778 requires each progress and pose field, the correct owner and the original pod serial',()=>{
  for(const altered of [
    edit(182,'activity|5|'),edit(182,'activity|5|',s=>s.replace('|0|1|29','||1|29')),
    edit(461,'unit|2|',s=>s.replace('|false|3|-1','|false|1|-1')),
    edit(560,'order|2|Capture',s=>s.replace('|10|101','|2|101')),edit(562,'point|2|1|')
  ])assert.throws(()=>inspect(altered))
})
test('T778 uses row-time identity for signed slot differences before and after reuse',()=>{
  for(const [t,unit,serial]of [[150,'ueb1101','2'],[562,'uea0001','10']]){
    const candidate=edit(t,'point|2|1|',s=>s.replace('|0|0|1','|-0|0|1'))
    const {first,different,points}=compareEvents(probe,rows,candidate)
    assert.deepEqual([different,first.entity,first.slot,first.field,first.input.path],[1,'2',1,'fx',[0,1]])
    assert.deepEqual([first.input.unit,first.input.serial,points[unit+'/1'].different],[unit,serial,1])
  }
})
