import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { table } from '../tools/differential/tables.mjs'
import { inspectDart, schedule } from '../tools/differential/dart.mjs'
import { inspectLauncherBands } from '../tools/differential/launcher-bands.mjs'

const data=(n,name)=>table(new URL('../spec/reference/fixtures/T'+n+'/'+name+'.tsv',import.meta.url))
const pin='932f47521000a8becbfbd7c6dd5d810820f9f8a56f9317f560d648c1f18d52e6'
const comparison={
  644:{base:[1110,1081,1111],damage:[660,654,649],missing:[200,197,200],both:[0,0,0]},
  646:{base:[87,43],damage:[16,38],both:[0,0]}
}

for(const [n,family,count] of [[644,'dart',6],[646,'launcherBands',4]]){
  const plan=familyCases(family)
  const trials=data(n,'reference')
  const arms=data(n,'arms')
  test('T'+n+' binds both members of each pair to the intended schedule',()=>{
    assert.equal(plan.length,count)
    assert.equal(trials.length,plan.length)
    const timings=new Set()
    for(const [i,options] of plan.entries()){
      const {job,script}=generate(options)
      const r=trials[i]
      assert.deepEqual([job.id,job.digest,job.cap,job.field,job.probe],
        [r.id,r.scriptSHA256,+r.cap,'flat',Boolean(i%2)])
      assert.equal(r.seed,'9821')
      assert.equal(+r.state,job.cap+1)
      assert.equal(r.stored,r.checks)
      assert.equal(r.extraFaults,'0')
      assert.equal(script.includes('CreateProjectileForWeapon'),job.probe)
      assert.equal(script.includes('CreateAttachedEmitter'),job.probe)
      assert.throws(()=>generate({...options,id:job.id+'-unknown'}))
      const phase=j=>family==='dart'?schedule(j):j.phase
      const key=JSON.stringify(phase(job))
      if(!job.probe){
        assert(!timings.has(key))
        timings.add(key)
        assert.equal(JSON.stringify(phase(plan[i+1])),key)
        for(const field of ['state','views','entries','checks','common'])assert.equal(trials[i+1][field],r[field])
      }
    }
    assert.equal(timings.size,count/2)
  })

  test('T'+n+' isolates point differences while retaining every sampled launch and state',()=>{
    const layers=data(644,'layers')
    assert.equal(arms.length,count*Object.keys(comparison[n]).length)
    assert.equal(new Set(arms.map(r=>r.arm+'/'+r.id)).size,arms.length)
    for(const [arm,expected] of Object.entries(comparison[n])){
      const layer=layers.find(v=>v.arm===arm)?.digest??'-'
      for(const [i,r]of trials.entries()){
        const t=arms.find(v=>v.arm===arm&&v.id===r.id)
        assert.deepEqual([t.scriptSHA256,t.replaySHA256,t.candidate,t.layer],[r.scriptSHA256,r.replaySHA256,pin,layer])
        assert.deepEqual([t.states,t.checks,t.entries,t.views,t.markers,t.live,t.native,t.strict],
          [r.state,r.checks,r.entries,r.views,r.markers,'1','0',String(+[t.unequal,t.stateTail,t.checksTail,t.viewTail,t.entryTail].every(x=>x==='0'))])
        assert.equal(+t.unequal,i%2?expected[(i-1)/2]:0)
        assert.equal(+t.slotUnequal + +t.pointUnequal,+t.unequal)
        assert.equal(t.eventsSHA256===r.eventsSHA256,t.unequal==='0')
        if(+t.unequal)assert(['point','slot'].includes(t.stage))
      }
    }
  })
}

test('T644 keeps repack timing distinct from T137 and from uninterrupted fire',()=>{
  const packets=data(644,'packets')
  assert.equal(packets.length,18)
  for(const [pair,rows]of Map.groupBy(packets,t=>t.pair)){
    assert.deepEqual(rows.map(t=>+t.scriptTick),
      [36,46,56,...(pair==='reverse'?[153,163,173]:[136,146,156])])
    for(const r of rows)assert.equal(r.scriptTick,r.firstCreateBeat)
  }
  const motion=data(644,'clocks').filter(t=>t.pair==='reverse'&&t.stage==='tick')
  const rate=t=>Buffer.from(motion.find(c=>+c.tick===t).rate313,'hex').readFloatBE()
  for(let t=127;t<=134;t++)assert(rate(t)<0)
  assert(rate(135)>0)
  assert.throws(()=>inspectDart(generate(familyCases('dart')[1]).job,[]))
})

test('T646 compares group selections, emitter requests and full ancestor paths separately',()=>{
  const groups=data(646,'groups'),points=data(646,'damage')
  assert.equal(groups.length,120)
  assert.equal(groups.reduce((a,b)=>a+Number(b.emitters),0),173)
  assert.equal(points.length,386)
  const sets=Map.groupBy(groups,r=>r.pair)
  for(const phase of ['open','reload']){
    const g=sets.get(phase)
    assert.equal(g.length,60)
    assert.deepEqual([...new Set(g.map(r=>+r.slot))].sort((a,b)=>a-b),
      Array.from({length:14},(_,i)=>i))
    for(const row of g){
      assert.equal(+row.slot,+row.oneBased-1)
      assert.equal(+row.priorHP- +row.damage,+row.afterHP)
      const calls=Map.groupBy(points.filter(t=>t.pair===phase&&t.group===row.group),v=>v.request)
      assert.equal(calls.size,+row.emitters)
      for(const p of calls.values())assert.equal(p.map(t=>t.readSlot).join('>'),row.route)
    }
  }
  assert.throws(()=>inspectLauncherBands(generate(familyCases('launcherBands')[1]).job,
    [{tick:'5',marker:'spawn|0|1|xel0306|19|16|64|1700|14|Land'}]))
})
