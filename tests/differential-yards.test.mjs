import assert from 'node:assert/strict'
import test from 'node:test'
import { sha256 } from '../tools/files.mjs'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { reduceIndustry } from '../tools/differential/industry.mjs'
import { activation } from '../tools/differential/report.mjs'

const jobs=familyCases('industryYards').map(o=>generate(o).job)
const fixture=path=>table(new URL('../spec/reference/fixtures/'+path+'.tsv',import.meta.url))

test('T479 covers the eleven untouched T466 water yards with same-faction HQs and T05 products',()=>{
  const caps=new Map(fixture('T306/capabilities').map(r=>[r.id,r]))
  const edges=fixture('T306/build-options')
  const gaps=fixture('T466/operations').filter(r=>{
    const s=caps.get(r.id)
    return s.layer==='Water' && s.factory==='1' && s.categories.split(',').includes('STRUCTURE') &&
      [r.matched,r.different,r.blocked].every(k=>k==='-')
  }).map(r=>r.id)
  assert.equal(gaps.length,11)
  assert.equal(jobs.length,8)
  const seen=[]
  for(const [i,j] of jobs.entries()){
    assert.deepEqual([j.cap,j.field,j.y,j.z,j.probe],[350,'beach',12,192,i%2===1])
    if(j.probe){
      const a=jobs[i-1]
      assert.deepEqual(j,{...a,id:a.id.slice(0,-1)+'p',probe:true,digest:j.digest})
      continue
    }
    assert.equal(Object.keys(j.slots).length,8)
    for(const [n,s] of j.sites.entries()){
      const b=caps.get(s.source),p=caps.get(s.target)
      assert.deepEqual([b.faction,b.tech,p.faction,p.tech,s.x,s.mechanic],
        [caps.get(j.sites[0].source).faction,n%2?'TECH3':'TECH2',b.faction,
         ['TECH1','TECH1','TECH2','TECH3'][n],52+n*48,'factory'])
      assert(b.categories.split(',').includes(n<2?'RESEARCH':'SUPPORTFACTORY'))
      assert(p.layers.split(',').includes('Water'))
      assert(edges.some(e=>e.id===s.source && e.buildId===s.target && e.evidence==='T05'))
      if(gaps.includes(s.source)){
        seen.push(s.source)
        assert.equal(s.role,'pause')
      }
    }
  }
  assert.deepEqual(seen.sort(),gaps.sort())
  assert.equal(sha256(jobs.map(j=>j.digest).join('\n')),'29e33ada44c153ecd960f187d0865f34445e81e1a82878e9ebcc788c9474fbd2')
})

test('T479 reductions preserve support context, spawn coordinates, order times and the original cap',()=>{
  const job=jobs.at(-1)
  for(const [i,site] of job.sites.entries()){
    const keep=i<2?[i]:[0,1,i]
    const expected=job.orders.filter(([,n])=>keep.includes(n-1))
      .map(([t,n,op])=>[t,keep.indexOf(n-1)+1,op])
    for(const options of reduceIndustry({job},site.source)){
      const {job:j,script}=generate(options)
      assert.deepEqual(j.sites,keep.map(k=>job.sites[k]))
      assert.equal(j.cap,job.cap)
      assert.deepEqual(j.orders,expected)
      assert.equal(script.match(/IssueBuildFactory/g).length,expected.filter(o=>o[2]==='factory').length)
      assert(!script.includes('IssueUpgrade'))
    }
  }
  assert.throws(()=>reduceIndustry({job:{...job,cap:100}},job.sites[3].source))
})

// Short synthetic census. The first yard loses child 11 and retries with 21.
function sample(probe,blocked=false,retry=21){
  const job={...jobs.at(probe?-1:-2),cap:104}
  job.slots=Object.fromEntries(Object.keys(job.slots).map(k=>[k,1]))
  const rows=[]
  function add(t,...v){rows.push({tick:String(t),marker:v.join('|')})}
  job.sites.forEach((s,n)=>add(5,'spawn',n+1,s.source,1,s.x,12,192))
  for(let t=5;t<=102;t++){
    if(t===5||t%20===0)add(t,'grant',1000,t===5?1000000:0)
    const live=[]
    job.sites.forEach(({source,target},n)=>{
      const id=n+1,p=id===1&&t>76?retry:id+10
      const present=t>=15 && !(id===1&&t>45&&t<=76) && !(blocked&&id===4)
      const held=t>=31&&t<=45,done=t>=95
      live.push(id)
      add(t,'census',id,source,1,false,held,present&&!done?p:-1,id)
      if(!present)return
      live.push(p)
      const f=held?0.3:(id===1&&t>76?t-76:t)/100
      add(t,'census',p,target,done?1:f,!done,false,-1,done?p:id)
    })
    add(t,'frame',live.length)
    if(probe && (t===5||t>=10&&t<=90||[95,100,102].includes(t))){
      add(t,'bank',0,0,0,0,0,0)
      for(const id of live){
        add(t,'pose',id,0,12,0,1,0,0,0)
        add(t,'work',id,90,0,false,false)
        add(t,'clock',id,'absent',-1,-1,-1,-1)
        add(t,'point',id,0,0,12,0,0,0,1)
      }
    }
    for(const [tick,n,op] of job.orders)if(t===tick)
      add(t,'order',n,n,op,job.sites[n-1].target,!(blocked&&n===4))
  }
  add(103,'end')
  return {job,rows}
}

test('T479 requires held work, distinct retry and detached release, with no credit for blocked production',()=>{
  const {job,rows}=sample(false)
  const result=other=>compareEvents(job,rows,other).industry.sites.map(s=>s.candidate)
  assert(result(rows).every(s=>s.finished&&s.interrupted&&s.heldSamples===15))
  assert(!result(sample(false,false,11).rows)[0].interrupted)
  const blocked=sample(false,true)
  const events=compareEvents(job,blocked.rows,blocked.rows)
  assert.equal(events.industry.sites[3].reference.result,'blocked')
  assert.deepEqual(activation({job,events}).filter(a=>a.id==='zeb9603').map(a=>a.state),
    ['unobserved','unobserved'])
  const change=(tick,marker,to)=>rows.map(r=>+r.tick===tick&&r.marker===marker?{...r,marker:to}:r)
  assert(!result(change(35,'census|13|uel0208|0.3|true|false|-1|3','census|13|uel0208|0.4|true|false|-1|3'))[2].interrupted)
  assert(!result(change(102,'census|14|uel0309|1|false|false|-1|14','census|14|uel0309|1|false|false|-1|4'))[3].finished)
  for(const prefix of ['spawn|2|','order|1|1|clear','frame|']){
    const broken=rows.filter(r=>!r.marker.startsWith(prefix))
    assert.throws(()=>compareEvents(job,broken,broken))
    assert(compareEvents(job,rows,broken).industry.invalid)
  }
})

test('T479 aligns ordinary markers and attributes a changed slot to its site and preceding order',()=>{
  const {job,rows}=sample(true)
  assert.equal(commonDifference(job,sample(false).rows,rows),null)
  const i=rows.findIndex(r=>r.tick==='35'&&r.marker.startsWith('point|14|'))
  const altered=rows.with(i,{...rows[i],marker:rows[i].marker.replace('|12|','|13|')})
  const {first}=compareEvents(job,rows,altered)
  assert.deepEqual([first.id,first.slot,first.field,first.input.source,first.input.order],
    ['uel0309',0,'y','zeb9603',[30,4,'pause']])
})
