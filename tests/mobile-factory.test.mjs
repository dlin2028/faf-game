import test from 'node:test'
import assert from 'node:assert/strict'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { inspectIndustry } from '../tools/differential/industry-observations.mjs'
import { inventory } from './helpers/attachment-frames.mjs'

const jobs=['mobileStill','mobileMove'].map(name=>familyCases(name).map(generate))

test('T489 issues production to each natural external helper on both schedules',()=>{
  const helpers=inventory('roster').filter(r=>r.rule==='external').map(r=>r.id)
  assert.equal(helpers.length,7)
  for(const [index,group] of jobs.entries()){
    const seen=new Set()
    assert.equal(group.length,14)
    for(const [i,entry] of group.entries()){
      const {job,script}=entry
      assert.deepEqual(generate(job),entry)
      const [{source,helper,target}]=job.sites
      seen.add(helper)
      assert.equal(helper,source+'ef')
      assert.equal(job.probe,Boolean(i%2))
      assert.equal(job.cap,index?400:250)
      assert.equal(job.slots[helper],2)
      assert.equal(job.slots.zxa0003,2)
      assert.equal(job.sockets.length,2)
      for(const {slot,route} of job.sockets){
        assert.equal(route[0],0)
        assert.equal(route.at(-1),slot)
        assert(slot<job.slots[source])
      }
      if(source==='uel0401')assert.deepEqual(job.sockets[1].route,[0,1,11,39,76])
      assert.equal(script.split('CreateUnit(').length,2)
      assert(script.includes("CreateUnit('"+source+"'"))
      assert(script.includes("IssueBuildFactory({factory},'"+target+"',1)"))
      assert.equal(script.includes('parent:GetCargo()'),!['uel0401','uas0401'].includes(source))
      assert.equal(script.includes("mark('point'"),job.probe)
      assert.equal(script.includes("mark('socket'"),job.probe)
      assert.equal(script.includes('IssueMove({parent}'),Boolean(index))
      if(job.probe)assert.deepEqual(job,{...group[i-1].job,id:job.id,digest:job.digest,probe:true})
    }
    assert.deepEqual(seen,new Set(helpers))
  }
})

// Small synthetic histories exercise admission independently of the native ledgers.
function assess(id,moving,change=()=>{}) {
  const {job}=jobs[+moving].find(({job:j})=>j.sites[0].source===id && !j.probe)
  const [{target,helper,x}]=job.sites
  const rows=[]
  for(let t=5;t<job.cap;t++){
    const add=(...cells)=>rows.push({tick:String(t),marker:cells.join('|')})
    if(t===job.cap-1){add('end');break}
    if(t===5)add('spawn',1,id,1,x,job.y,job.z)
    if(t===5||!(t%20))add('grant',1000,t===5?1000000:0)
    const paused=moving&&t>30&&t<=45
    const building=t>=13&&t<80
    const product=building?4:-1
    const state={holder:2,owner:1,cargo:job.storage&&t>=17?4:-1,
      parent:building||job.storage?1:4,paused,
      fraction:building?Math.min(0.95,(t-13-(moving?Math.min(15,Math.max(0,t-31)):0))/70):1}
    change(state,t)
    add('census',1,id,1,false,false,-1,1)
    add('census',3,helper,1,false,state.paused,product,state.holder)
    if(t>=13)add('census',4,target,state.fraction,building,false,-1,state.parent)
    add('frame',t>=13?3:2)
    add('mobile',1,job.layer,moving&&t>9?x+2:x,job.y,job.z,3,1,state.owner,product,state.cargo)
    for(const [tick,site,op] of job.orders)if(t===tick)add('order',op==='move'?1:3,site,op,target,true)
  }
  return inspectIndustry(job,rows,rows,assert.fail).summary.sites[0].reference
}

test('Storage requires a completed product, its helper owner and a distinct attachment',()=>{
  const ok=assess('uas0303',false)
  assert(ok.finished&&ok.stored&&!ok.released)
  assert.equal(ok.complete,80)
  for(const edit of [
    s=>{s.owner=2},s=>{s.holder=1},
    (s,t)=>{if(t===25)s.holder=9},
    (s,t)=>{if(t>=80)s.cargo=-1},
    (s,t)=>{if(t>=80)s.fraction=0.99},
  ])assert.equal(assess('uas0303',false,edit).finished,false)
})

test('A pause needs a full hold and later growth, and release requires an attachment first',()=>{
  const ok=assess('uel0401',true)
  assert(ok.finished&&ok.released&&!ok.stored&&ok.moved&&ok.interrupted)
  assert.deepEqual([ok.seen,ok.attached,ok.detached,ok.heldSamples],[13,13,80,15])
  assert.equal(assess('uel0401',true,(s,t)=>{if(t===38)s.paused=false}).interrupted,false)
  assert.equal(assess('uel0401',true,(s,t)=>{if(t===38)s.fraction+=0.01}).interrupted,false)
  assert.equal(assess('uel0401',true,s=>{s.parent=4}).released,false)
})
