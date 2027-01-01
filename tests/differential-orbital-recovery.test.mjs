import assert from 'node:assert/strict'
import test from 'node:test'
import {familyCases,generate} from '../tools/differential/cases.mjs'
import {matchSeed,syrtisKind} from '../tools/differential/actor-lab.mjs'
import {commonDifference,compareEvents} from '../tools/differential/compare.mjs'
import {activation,family} from '../tools/differential/report.mjs'

const options=familyCases('orbitalRecovery')
const [command,observed,loss,scripted]=options.map(c=>generate(c).job)

// Synthetic polls use a short build, independent IDs and distinct launch times.
function trace(job,{status=job.trigger==='loss'?'scripted':'permitted',lag=job.trigger==='loss'?0:50,ignored=false}={}){
  const rows=[]
  const killed=ignored||status==='blocked'?Infinity:180+lag
  let t=5
  const mark=(...args)=>rows.push({tick:String(t),marker:args.join('|')})
  function watch(id){
    if(!job.probe)return
    mark('body',id,706,36.9609375,502,1,0,0,0)
    mark('motion',id,0,0,0)
    mark('clock',id,0.25,-1,2,0.125)
    for(const slot of id===7?[0,1,2,3,4,5,6,7]:[0,1,3,4,5,6,7,11,17])
      mark('point',id,slot,706,37+slot,502,0,0,1)
  }
  mark('site',7,'xeb2402','Land',706,36.9609375,502,1,0,0,0,8)
  for(;t<=1498;t++){
    const age=t-killed
    const present=t>=30
    const work=age>0&&age<7
    if(t===5||t%20===0)mark('grant',7,1000,t===5?1000000:0)
    mark('factory',7,1,1,false,work?12:-1,age>=9?12:age>0||!present?-1:8,work,false,+present+Number(age>0))
    watch(7)
    if(age>=6)mark('discarded',8)
    else if(present){
      const countdown=job.trigger==='command'&&t>180&&Number.isFinite(killed)
      mark('product',8,'xea0002',1,1,false,t<45?7:8,t<45,age>0,age>0,countdown,-1)
      watch(8)
    }
    if(age>0){
      const attached=age>=2&&age<12
      mark('product',12,'xea0002',1,work?age/8:1,work,attached?7:12,attached,false,false,false,-1)
      watch(12)
    }
    if(t===180){
      mark('trigger',8,job.trigger,status)
      if(job.probe&&job.trigger==='command'&&Number.isFinite(killed))mark('counter',8,'StartCountdown',5)
    }
    if(!job.probe)continue
    if(t===29||age===8)mark('read',7,'string','Attachpoint01',706,42,502)
    if(t===killed){
      mark('branch',8,'OnKilled',0)
      mark('velocity',8,-0.01,1,0.01)
      mark('order',7,'xea0002',1,0)
      mark('debris',8,0,18,706,90,502,1,0,0,0,0,0,0,0)
      mark('link',8,0,18,'anchor',0)
      mark('draw',1,1,8,4)
    }
    if(age===5)mark('branch',8,'OnDestroy',1)
  }
  mark('end')
  return rows
}

test('T732 registers two distinct Syrtis pairs and preserves T632 scripts',()=>{
  assert.deepEqual(options.map(c=>c.id),['lift-732-command-a','lift-732-command-p','lift-732-loss-a','lift-732-loss-p'])
  for(const c of options){
    assert.deepEqual([c.field,syrtisKind(c.id),matchSeed(c.id),generate(c).job.cap],['syrtis','orbital',9821,1500])
    for(const change of [{trigger:'other'},{field:'flat'},{probe:!c.probe},{site:[0,0,0]}])
      assert.throws(()=>generate({...c,...change}))
  }
  assert.equal(family(command),family(observed))
  assert.equal(family(loss),family(scripted))
  assert.notEqual(family(command),family(loss))
  assert.deepEqual(familyCases('orbital').map(c=>generate(c).job.digest),[
    '4b777e7ddf56c32cc03c1962e4d2d18a51bdb308aa363eb9952343dcfaaf6655',
    '98662d16255f300d0ec6383978bfb553461a710373a63c2a295f5a2ed3a44ae8'
  ])
})

test('T732 separates countdown, death, new work, publication and release',()=>{
  for(const [clean,probe,lag]of [[command,observed,50],[loss,scripted,0]]){
    const ordinary=trace(clean),rows=trace(probe)
    assert.equal(commonDifference(clean,ordinary,rows),null)
    const plain=compareEvents(clean,ordinary,ordinary)
    assert.deepEqual(plain.orbital.delay,{ticks:lag+1,source:'first dead poll'})
    const events=compareEvents(probe,rows,rows)
    const {result,missing,products,delay,velocity,orders,draws}=events.orbital
    assert.deepEqual([result,missing,events.different],['replaced',[],0])
    assert.deepEqual(delay,{ticks:lag,source:'OnKilled'})
    const [a,b]=products
    assert.deepEqual([a.release,a.loss,a.discarded],[45,181+lag,186+lag])
    assert.deepEqual([b.focus,b.partial,b.increase,b.complete,b.published,b.release],
      [181,181,182,187,189,192].map(t=>t+lag))
    assert.deepEqual([velocity.slow,orders.length,draws],[true,1,1])
    assert.equal(activation({job:probe,events}).length,0)
    const items=activation({job:probe,events},true)
    assert(items.some(r=>r.mechanic==='factory'&&r.state==='matched'))
    assert(items.some(r=>r.stage==='link'&&r.state==='matched'))
  }
})

test('T732 withholds credit for blocked, ignored and mistimed callbacks',()=>{
  for(const [config,result]of [[{status:'blocked'},'blocked'],[{ignored:true},'incomplete']]){
    const rows=trace(command,config)
    const events=compareEvents(command,rows,rows)
    assert.equal(events.orbital.result,result)
    assert(events.orbital.missing.includes('replacement.release'))
    assert.deepEqual(activation({job:command,events}),[])
  }
  const late=trace(observed,{lag:51})
  const events=compareEvents(observed,late,late)
  assert.deepEqual(events.orbital.missing,['countdown interval'])
  assert.deepEqual(activation({job:observed,events},true),[])
  assert.equal(compareEvents(observed,trace(observed),late).first.tick,230)
})

test('T732 rejects changes in placement, sampling, ownership and release history',()=>{
  const rows=trace(command)
  function reject(tick,prefix,change){
    const altered=rows.slice()
    const i=rows.findIndex(r=>+r.tick===tick&&r.marker.startsWith(prefix))
    assert(i>=0)
    if(!change)altered.splice(i,1)
    else altered[i]={...rows[i],marker:change(rows[i].marker)}
    assert.throws(()=>compareEvents(command,altered,altered))
  }
  reject(5,'site|',s=>s.replace('|706|','|705|'))
  reject(180,'trigger|')
  reject(230,'factory|')
  reject(233,'product|12|')
  reject(233,'product|12|',s=>s.replace('|12|','|8|'))
  reject(233,'product|12|',s=>s.replace('|xea0002|1|','|xea0002|2|'))
  reject(250,'product|12|',s=>s.replace('|false|12|false|','|false|7|true|'))
  reject(1498,'discarded|')
})

test('T732 locates the changed slot, contributing path and held clock',()=>{
  const rows=trace(scripted)
  for(const [entity,slot,path]of [[7,5,[0,4,5]],[12,3,[0,1,3]],[12,17,[0,1,7,11,17]]]){
    const i=rows.findIndex(r=>r.tick==='189'&&r.marker.startsWith(['point',entity,slot,''].join('|')))
    assert(i>=0)
    const altered=rows.slice()
    altered[i]={...rows[i],marker:rows[i].marker.replace('|706|','|705|')}
    const {first,different}=compareEvents(scripted,rows,altered)
    assert.deepEqual([different,first.stage,first.entity,first.slot,first.field,first.input.path,first.input.clock],
      [1,'point',String(entity),slot,'x',path,[0.25,-1,2,0.125]])
    if(slot===17){
      altered.splice(i,1)
      assert.throws(()=>compareEvents(scripted,altered,altered))
    }
  }
})
