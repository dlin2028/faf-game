import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { cargoSummary } from '../tools/differential/cargo-observations.mjs'
import { activation } from '../tools/differential/report.mjs'

const cases=familyCases('cargoPilot')
const [ordinary,probe]=cases.map(c=>generate(c).job)
const expanded=familyCases('cargoLand').filter(c=>c.probe).map(c=>generate(c).job)

test('T422 keeps the same load and loss inputs across arms while varying only the earlier scout loss',()=>{
  assert.equal(cases.length,4)
  assert.deepEqual(probe.route,[0,1,4,10,14])
  assert.deepEqual(probe.clips.map(c=>[c.group,c.role]),[[162,'death'],[163,'death'],[164,'fold']])
  assert.deepEqual(expanded.map(c=>[c.unit,c.size,c.priorSeat]),[
    ['xsl0101',1,'Right_Attachpoint05'],['xsl0104',1,'Right_Attachpoint05'],
    ['del0204',2,null],['ual0303',3,'Attachpoint_Lrg_01']])
  const plans=['cargoPilot','cargoScout2','cargoScout3','cargoLand','cargoLandScout'].flatMap(f=>familyCases(f))
  assert.equal(plans.length,22)
  assert.equal(new Set(plans.map(p=>p.id)).size,22)
  assert.deepEqual(familyCases('cargoLandScout').filter(o=>o.probe).map(o=>o.unit),['xsl0101','xsl0104','ual0303'])
  for(const o of [...plans,...familyCases('cargoScout8')]){
    const {job,script}=generate(o)
    assert.deepEqual([job.carrier,job.at,job.cap],['ura0104',250,500])
    assert.equal(script.includes('clock:GetAnimationTime()'),o.probe)
    assert.equal(script.includes('scout:Kill()'),o.prelude>0)
    assert(!script.includes('unit:Kill()'))
    assert(script.includes('IssueTransportLoad({unit},plane)'))
    assert(script.includes('IssueMove({plane},{112,12,204})'))
    assert(script.includes('plane:Kill()'))
    for(const n of job.route)assert(n===0||job.route.includes(job.parents[n]))
    assert.throws(()=>generate({...o,prelude:9}))
    assert.throws(()=>generate({...o,id:o.id+'-altered'}))
    assert.throws(()=>generate({...o,field:'beach'}))
  }
})

test('T516 varies the prelude alone and keeps same-duration rider actions distinct',()=>{
  const cases=['cargoSeraphim',...[4,5,6,7,8].map(n=>'cargoSeraphim'+n)].flatMap(f=>familyCases(f))
  assert.equal(cases.length,14)
  const prior=familyCases('cargoLandScout').filter(o=>o.unit==='xsl0104').map(generate)
  for(const [i,c] of cases.entries()){
    const n=2+Math.floor(i/2),arm=i%2
    const {job,script}=generate(c)
    assert.deepEqual([job.carrier,job.unit,job.prelude,job.probe,job.at,job.cap],
      ['ura0104','xsl0104',n,Boolean(arm),250,500])
    assert.deepEqual(job.route,[0,1,6,11,18])
    assert.deepEqual(job.clips.map(r=>[r.group,r.frames,r.secondsBits]),[
      [411,53,'3fddddde'],[412,66,'400aaaab'],[413,66,'400aaaab'],[414,11,'3eaaaaab']])
    assert.equal(new Set(job.clips.map(r=>r.clip)).size,4)
    assert.equal(script.replace('for n=1,'+n+' do','for n=1,1 do'),prior[arm].script)
  }
})

// Parser fixtures only. These ticks and measurements make no claim about native results.
function rows(job,{seat=job.priorSeat,member=true,censored=false,stage=false,held=true}={}){
  const entries=[]
  const log=(tick,marker)=>entries.push({tick:String(tick),marker})
  log(5,'spawn|1|ura0104|Air|112|25|108')
  log(5,'spawn|2|'+job.unit+'|Land|112|16|112')
  for(let t=5;t<=(censored?498:251);t++){
    if(job.probe){
      const state=t>250?'2|false|Water':t>40?'1|true|Air':'2|false|Land'
      const death=t>250?'0.2|1|1.9':'-|-|-'
      const fold=t>250&&!held?'0.5|1':'0|-1'
      log(t,'rider|2|'+state+'|112|13|204|1|0|0|0|'+death+'|'+fold+'|1.8333333730697632')
      for(const s of job.route)log(t,'control|2|'+s+'|112|13|204|0|0|1')
    }
    if(t===10)log(t,'load|2|1')
    if(t===40)log(t,'attach|2|'+seat)
    if(t===100||t===250)log(t,'carry|2|1|true|Air|'+member+'|100|1')
    if(t===100)log(t,'move|1|1|112|12|204')
    if(t===250){
      log(t,'kill|1|Air|112|20|204|1|12|4')
      log(t,'detach|2|'+seat)
    }
    if(t===251&&stage&&job.probe)log(t,'stage|StartSinking|0|0')
  }
  if(censored)log(499,'present|2')
  else log(252,'gone|2')
  log(499,'end')
  return entries
}

test('Scheduled controls cannot credit actual water reads. Keep signed fields and both leg chains',()=>{
  const input=rows(probe)
  assert.equal(commonDifference(probe,rows(ordinary),input),null)
  const right=input.with(2,{tick:'5',marker:input[2].marker.replace('|1|0|0|0|','|-1|0|0|0|')})
  const delta=compareEvents(probe,input,right)
  assert.deepEqual([delta.first.stage,delta.first.field],['rider','w'])
  assert.deepEqual(delta.reads,{})
  assert.equal(delta.waterline.samples.length,0)
  assert.equal(delta.controls['uel0303/14'].rows,247)
  const twin=expanded.find(r=>r.unit==='del0204')
  const left=rows(twin,{seat:'test'})
  const n=left.findIndex(r=>r.marker.startsWith('control|2|17|'))
  const changed=left.with(n,{tick:'5',marker:left[n].marker.replace('112','113')})
  const difference=compareEvents(twin,left,changed)
  assert.deepEqual(difference.first.path,[0,1,14,15,16,17])
  assert.equal(difference.controls['del0204/17'].different,1)
  assert.throws(()=>compareEvents(twin,left,changed.toSpliced(n,1)))
})

test('T422 separates a timer choice from the incidental root request and preserves height-side differences',()=>{
  const base=rows(probe)
  const timer=y=>base.toSpliced(-2,0,...[
    'stage|SinkDestructionEffects|0|0','random|1|GetRandomInt|0|26|14','read|1|14|112|'+y+'|204|1',
    'pose|1|112|13|204|1|0|0|0|0.2|1|1.9',
    ...probe.route.map(s=>'point|1|'+s+'|112|'+(s===14?y:13)+'|204|0|0|1'),
    'offset|1|0|0|0|1','random|2|GetRandomFloat|0.25|0.5|0.375','read|2|0|112|13|204|2',
    'pose|2|112|13|204|1|0|0|0|0.2|1|1.9','point|2|0|112|13|204|0|0|1',
  ].map(marker=>({tick:'251',marker})))
  const result=compareEvents(probe,timer(12.25),timer(12))
  assert.equal(result.byStage.read.rows,2)
  assert.equal(result.waterline.samples.length,1)
  const [sample]=result.waterline.samples
  assert.deepEqual([sample.reference.slot,sample.reference.draw,sample.state],[14,1,'different'])
  assert.equal(sample.candidate.derivedSide,'submerged')
  assert.equal(result.callbacks.SinkDestructionEffects.rows,1)
  assert.equal(result.controls['uel0303/14'].different,0)
  assert.equal(result.points['uel0303/14'].different,1)
})

test('Require same passenger, seat, unique positive paths on both providers, matching duration and neutral capture',()=>{
  const make=(job,opts)=>{
    const input=rows(job,opts)
    const events=compareEvents(job,input,input)
    const reads=job.clips.slice(1).map(c=>({path:c.clip,reads:1}))
    return {job,events,reads:{reference:reads,candidate:structuredClone(reads)},live:true}
  }
  function result(a,b,sameLiveBehavior=true){
    return cargoSummary([a,b],[{ordinary:a.job.id,probe:b.job.id,sameLiveBehavior}])[0]
  }
  const a=make(ordinary),b=make(probe)
  assert.equal(result(a,b).selected,163)
  assert.equal(result(a,b).actions[2].held,true)
  assert.equal(result(a,b).heldDuringDeath,true)
  assert.equal(result(a,make(probe,{held:false})).heldDuringDeath,false)
  assert.equal(result(a,b,false).selected,null)
  const no=make(probe,{member:false})
  assert.equal(result(a,no).lost,false)
  assert(!activation(no).some(r=>r.mechanic==='destruction'))
  const wrong={seat:'Other'}
  assert.equal(result(make(ordinary,wrong),make(probe,wrong)).selected,null)
  b.reads.candidate[0].reads=0
  assert.equal(result(a,b).selected,null)
  b.reads.candidate[0].reads=1
  b.reads.candidate.push({path:probe.clips[0].clip,reads:1})
  assert.equal(result(a,b).selected,null)
  b.reads.candidate.pop()
  b.events.carried.candidate.death={}
  assert.equal(result(a,b).selected,null)
  const end=make(ordinary,{censored:true})
  const noStage=make(probe,{censored:true})
  const withStage=make(probe,{censored:true,stage:true})
  assert.equal(result(end,noStage).selected,null)
  assert.equal(result(end,withStage,false).selected,null)
  assert.equal(result(end,withStage).selected,163)
  assert.equal(result(end,withStage).removed,false)
  withStage.reads.reference.push({path:'/units/uel0303/uel0303_adeath03.sca',reads:1})
  assert.equal(result(end,withStage).selected,null)
})
