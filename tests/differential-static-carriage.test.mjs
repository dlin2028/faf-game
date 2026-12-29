import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents, commonDifference } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { cargoSummary } from '../tools/differential/cargo-observations.mjs'

const pilot=familyCases('staticPilot')
const scouts=familyCases('staticScouts')
const [ordinary,probe]=pilot.map(c=>generate(c).job)

test('T424 covers zero to twelve scouts with URA0107 and one medium rider, preserving T422 pins',()=>{
  assert.deepEqual([pilot.length,scouts.length],[4,22])
  const cases=[...pilot,...scouts]
  assert.equal(new Set(cases.map(r=>r.id)).size,26)
  for(const [i,o] of cases.entries()){
    const {job,script}=generate(o)
    assert.deepEqual([job.carrier,job.unit,job.size,job.prelude,job.probe],['ura0107','url0306',2,i>>1,!!(i%2)])
    assert.deepEqual(job.clips,[])
    assert.deepEqual(job.parents,[-1,0,1,1,1,2,3,4,0,0,0,1])
    assert.deepEqual(job.route,[...job.parents.keys()])
    assert(script.includes("CreateUnit('ura0107',1,112,25,108"))
    assert.equal(script.includes('n>8 and 80 or 64'),job.prelude>8)
    assert.equal(script.includes('watch()'),job.probe)
    assert(!script.includes('unit:Kill()'))
    assert.throws(()=>generate({...o,seed:422}))
    assert.throws(()=>generate({...o,unit:'uel0303'}))
    assert.throws(()=>generate({...o,prelude:13}))
  }
  const windows={pilot:'cargoPilot',two:'cargoScout2',three:'cargoScout3',land:'cargoLand',seek:'cargoLandScout'}
  for(const [dir,family] of Object.entries(windows)){
    const pins=table(new URL('../spec/reference/fixtures/T422/'+dir+'/native.tsv',import.meta.url))
    assert.deepEqual(familyCases(family).map(o=>{
      const {job}=generate(o)
      assert(job.clips.some(c=>c.role==='death'))
      return [job.id,job.digest]
    }),pins.map(r=>[r.id,r.scriptSHA256]))
  }
})

// Synthetic parser cases. The commanded route is fixed, actual native heights and ticks are independent.
function rows(job,{y='12',clock=false}={}){
  const result=[]
  const log=(t,marker)=>result.push({tick:String(t),marker})
  log(5,'spawn|1|ura0107|Air|112|25|108')
  log(5,'spawn|2|url0306|Land|112|16|112')
  for(let t=5;t<=251;t++){
    if(t===6)for(let n=0;n<job.prelude;n++)
      log(t,'prelude|'+(n+3)+'|uel0101|Land|'+(96+16*(n%8))+'|16|'+(n<8?64:80))
    if(job.probe){
      const state=t>250?'2|false|Water':t>40?'1|true|Air':'2|false|Land'
      log(t,'rider|2|'+state+'|112|13|204|1|0|0|0|'+(clock?'0|1|2':'-|-|-')+'|-|-|-')
      for(const slot of job.route)log(t,'control|2|'+slot+'|112|13|204|0|0|1')
    }
    if(t===10)log(t,'load|2|1')
    if(t===40)log(t,'attach|2|Attachpoint_Med_01')
    if(t===100||t===250)log(t,'carry|2|1|true|Air|true|100|1')
    if(t===100)log(t,'move|1|1|112|12|204')
    if(t===250){
      log(t,'kill|1|Air|112|20|204|1|12|4')
      log(t,'detach|2|Attachpoint_Med_01')
    }
  }
  if(job.probe&&y!==null){
    for(const marker of ['random|1|GetRandomInt|0|11|8','read|1|8|112|'+y+'|204|1',
      'pose|1|112|13|204|1|0|0|0|-|-|-','point|1|0|112|13|204|0|0|1',
      'point|1|8|112|'+y+'|204|0|0|1','offset|1|0|0|0|1'])log(251,marker)
  }
  log(252,'gone|2')
  log(499,'end')
  return result
}

test('T424 keeps the timer operation, signed inputs, capped scout locations and unmatched requests separate',()=>{
  const clean=rows(ordinary),sample=rows(probe)
  assert.equal(commonDifference(probe,clean,sample),null)
  const other=rows(probe,{y:'12.25'})
  const arm=(job,a,b)=>{
    const reads=[{path:job.staticModel,reads:1},{path:'/units/ura0107/ura0107_afold.sca',reads:1}]
    return {job,events:compareEvents(job,a,b),reads:{reference:reads,candidate:[...reads]},live:true}
  }
  const a=arm(ordinary,clean,clean)
  const summary=b=>cargoSummary([a,b],[{ordinary:ordinary.id,probe:probe.id,sameLiveBehavior:true}])[0]
  const b=arm(probe,sample,other)
  assert.deepEqual(activation(b).filter(x=>x.mechanic==='crash').map(x=>x.id),['ura0107'])
  const {first}=b.events
  assert.deepEqual([first.tick,first.stage,first.field,first.slot,first.input.draw],[251,'read','y',8,1])
  assert.deepEqual(first.input.path,[0,8])
  assert.deepEqual(first.input.body,['112','13','204','1','0','0','0'])
  const s=summary(b)
  assert.equal(s.selected,null)
  assert.equal(s.static.action,'none-observed')
  assert.equal(s.sideFlips,1)
  assert.deepEqual(s.static.first.path,[0,8])
  assert.equal(s.static.first.field,'y')
  const missing=summary(arm(probe,sample,rows(probe,{y:null}))).static
  assert.equal(missing.first.field,'request')
  assert.deepEqual(missing.slot8,{reference:1,candidate:0,paired:0,different:0})
  const absent=rows(probe,{y:null})
  assert.deepEqual(summary(arm(probe,absent,absent)).static.timers,[])
  b.reads.candidate.shift()
  assert.equal(summary(b).static.action,'unobserved')
  b.reads.reference.push({path:'/units/url0306/other.sca',reads:1})
  assert.equal(summary(b).static.action,'observed')
  assert.equal(summary(arm(probe,sample,rows(probe,{clock:true}))).static.action,'observed')
  const last=generate(scouts.at(-2)).job
  const events=rows(last)
  assert(compareEvents(last,events,events).carried.reference.loaded)
  assert.throws(()=>compareEvents(last,events,events.with(10,{tick:'6',marker:'prelude|11|uel0101|Land|96|16|64'})))
})

test('Both T424 plans reproduce the screened scripts and cover every numeric timer slot',()=>{
  const ref=name=>table(new URL('../spec/reference/fixtures/T424/'+name+'.tsv',import.meta.url))
  const timers=[]
  for(const [group,cases] of [['pilot',pilot],['scouts',scouts]]){
    const pins=ref(group+'/native')
    assert.deepEqual(cases.map(c=>{
      const {job}=generate(c)
      return [job.id,job.digest]
    }),pins.map(r=>[r.id,r.scriptSHA256]))
    const pairs=ref(group+'/through-cap')
    assert.equal(pairs.length*2,cases.length)
    for(const r of pairs)assert.deepEqual([+r.cap,+r.states,+r.checks,r.differences],[500,501,11,'-'])
    timers.push(...ref(group+'/selected').filter(r=>r.role==='timer'))
  }
  assert.equal(timers.length,52)
  assert.deepEqual(new Set(timers.map(r=>+r.slot)),new Set(ordinary.route))
  assert.equal(timers.filter(r=>r.derivedSide==='above').length,42)
  const measurements=Map.groupBy(ref('sim-96'),r=>r.arm)
  for(const [arm,total,matched] of [['sim-96',26,13],['lug8',4,2],['complete',26,26]]){
    const rows=measurements.get(arm)
    assert.equal(rows.length,total)
    assert.equal(rows.filter(r=>+r.ordered).length,matched)
    for(const r of rows)assert.deepEqual([+r.live,+r.states,+r.checks,+r.strict],[1,501,11,0])
  }
})
