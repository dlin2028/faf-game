import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { diveSummary } from '../tools/differential/dive-observations.mjs'
import { activation } from '../tools/differential/report.mjs'

const pilot=familyCases('divePilot')
const rest=familyCases('diveRest')
const [clean,probe]=pilot.map(c=>generate(c).job)
test('T426 selects enabled commands exactly once per arm, preserving pilot scripts and alias boundaries',()=>{
  const inventory=table(new URL('../spec/reference/fixtures/T306/capabilities.tsv',import.meta.url))
    .filter(u=>u.commands.split(',').includes('RULEUCC_Dive'))
  assert.deepEqual([inventory.length,pilot.length,rest.length],[14,4,24])
  const plans=[...pilot,...rest]
  for(const mode of [true,false])assert.deepEqual(plans.filter(o=>o.probe===mode).map(o=>o.unit).sort(),inventory.map(r=>r.id))
  assert.deepEqual(pilot.map(o=>generate(o).job.digest),[
    '2e02e681bbbf2cd011f387aaa794bdbdfe78ae8947fb8bcde2360ea015a0897a',
    '8e6e339b4cb31b6438507e4799df6e1ee020a174574d4e758b036c8ee0a2ada2',
    'd97c7ff220bfd0d04a724b94557cac667aae81aca2ee7958c04cf58e2b62a296',
    '80d1e98ac144454923af98ad3a9d51dc3eedc35efbadac3faefcca77ef5df37f'
  ])
  for(const o of plans){
    const {job,script}=generate(o)
    assert.equal(job.layer,inventory.find(r=>r.id===o.unit).layer)
    assert.deepEqual(job.orders,[[8,'toggle'],[108,'move',112,12,214],[168,'toggle']])
    assert.equal(script.includes('OnLayerChange'),job.probe)
    assert.equal(script.match(/send\(u,IssueDive\)/g).length,2)
    if(o.unit==='xsb3202'){
      assert.equal(job.root,'XSB3102')
      assert.equal(job.model,'/units/xsb3202/xsb3202_lod0.scm')
    }
  }
  for(const patch of [{field:'flat'},{unit:'ues0202'},{probe:1},{id:'dive-426-uas0401-p'}])
    assert.throws(()=>generate({...pilot[0],...patch}))
})

// Parser-only traces. Use synthetic poses and independently place switches and motion.
function trace(job,{first=48,second=208,result='issued',moved=true,unit=job.unit,start=job.layer}={}){
  const rows=[]
  const emit=(tick,marker)=>rows.push({tick:String(tick),marker})
  const other=start==='Sub'?'Water':'Sub'
  emit(5,'spawn|1|'+unit+'|'+start+'|12|4')
  if(job.probe)emit(5,'listen|1|true|true')
  for(let t=5;t<job.cap-1;t++){
    const layer=t>=first&&t<second?other:start
    const moving=moved&&t>108&&t<=168
    const z=192+(moved?Math.min(60,Math.max(0,t-108))/4:0)
    emit(t,'frame|1|'+layer+'|false|false|'+moving+'|112|10|'+z+'|0|-1')
    if(job.probe){
      emit(t,'pose|1|1|0|0|0')
      emit(t,'clock|1|absent|-|-|-|-')
      for(const slot of job.parents.keys())emit(t,'point|1|'+slot+'|112|10|'+z+'|0|0|1')
      if(t===first-1||t===second-1)
        emit(t,'change|1|OnLayerChange|'+(layer===start?other:start)+'|'+layer)
    }
    if(t===8||t===108||t===168){
      emit(t,'clear|1|issued|0|-1')
      emit(t,'order|1|'+(t===108?'move|issued|1|2':'toggle|'+result+'|1|3'))
    }
  }
  emit(job.cap-1,'end')
  return rows
}
const run=(job,options)=>{
  const input=trace(job,options)
  return compareEvents(job,input,input)
}

test('Actual dive attribution requires an issued order, the right actor and a live opposite layer',()=>{
  const idle=run(clean,{first:500,second:600})
  const facts=idle.dive.reference
  assert(facts.outbound.queued&&!facts.outbound.reached&&!facts.roundTrip)
  assert.equal(facts.movement,null)
  assert(!activation({job:clean,events:idle}).some(a=>a.state==='matched'))
  for(const [options,reason] of [
    [{unit:'xss0203'},'alias'],[{start:'Seabed'},'unsupported-layer'],[{start:'Water'},'initial-layer'],
    [{result:'failed'},'failed'],[{result:'missing'},'missing'],[{result:'rejected'},'rejected'],
    [{first:8},'no-transition']
  ])assert.equal(run(clean,options).dive.reference.outbound.reason,reason)
  const stopped=run(clean,{moved:false}).dive.reference
  assert(stopped.roundTrip&&!stopped.movement)
  const late=run(clean,{first:137,second:297}).dive.reference
  assert(late.roundTrip&&!late.beforeMove)
  assert.equal(late.movement,138)
})

test('Callbacks, signed components, full parent chains and paired neutrality remain distinct',()=>{
  const a=trace(clean),b=trace(probe)
  assert.equal(commonDifference(probe,a,b),null)
  const loss=b.findIndex(r=>r.marker.startsWith('change|'))
  const shift=compareEvents(probe,b,b.toSpliced(loss,1))
  assert.equal(shift.first.stage,'change')
  assert.equal(shift.dive.candidate.outbound.callback,null)
  assert.equal(shift.dive.reference.outbound.callback,47)
  const n=b.findIndex(r=>r.tick==='49'&&r.marker.startsWith('point|1|14|'))
  const signed=b.with(n,{...b[n],marker:b[n].marker.replace('|0|0|1','|-0|0|1')})
  const {first}=compareEvents(probe,b,signed)
  assert.deepEqual([first.tick,first.stage,first.id,first.field,first.slot],[49,'point','xss0304','forwardX',14])
  assert.deepEqual(first.path,[0,3,4,14])
  assert.deepEqual(first.input.order,[8,'toggle'])
  assert.throws(()=>compareEvents(probe,b,b.toSpliced(n,1)))
  const reads=[{path:clean.model,reads:1}]
  const trials=[clean,probe].map(job=>({job,events:run(job),live:true,reads:{reference:reads,candidate:[...reads]}}))
  const summary=ok=>diveSummary(trials,[{ordinary:clean.id,probe:probe.id,sameLiveBehavior:ok}])
  assert.equal(summary(true).roundTrips,1)
  assert.equal(summary(false).roundTrips,0)
  trials[1].reads.candidate=[]
  assert.equal(summary(true).roundTrips,0)
})

test('Dive plans bind all recordings and retain the first unequal UES0401 direction',()=>{
  const read=name=>table(new URL('../spec/reference/fixtures/T426/'+name+'.tsv',import.meta.url))
  const rows=read('sim-97')
  for(const [group,list] of [['pilot',pilot],['rest',rest]]){
    const pins=read(group+'/native')
    assert.equal(pins.length,list.length)
    for(const o of list){
      const {job}=generate(o),p=pins.find(r=>r.id===job.id)
      const r=rows.find(r=>r.id===job.id)
      assert.equal(job.digest,p.scriptSHA256)
      assert.deepEqual([r.native,r.script],[p.nativeSHA256,p.scriptSHA256])
      assert.deepEqual([+r.live,+r.states,+r.checks,+r.missing],[1,301,7,0])
    }
    const motion=read(group+'/motion')
    assert.equal(motion.length*2,list.length)
    for(const r of motion)assert(+r.movingFrames>0 && r.gaps==='-')
  }
  const unequal=rows.filter(r=>!+r.ordered)
  assert.equal(unequal.length,1)
  const [u]=unequal
  assert.deepEqual([u.id,u.stage,u.field,+u.firstEvent,+u.slot],
    ['dive-426-ues0401-p','point','forwardX',6,1])
  const points=read('ues0401-differences')
  assert.deepEqual(points.map(r=>+r.slot),[1,2,3,4,9,10,44])
  assert.equal(points.reduce((s,r)=>s+Number(r.points),0),+u.badEvents)
  for(const r of points){
    const spans=r.intervals.split(',').map(i=>i.split('-').map(Number))
    const ticks=spans.flatMap(([a,b=a])=>Array.from({length:b-a+1},(_,i)=>a+i))
    assert.equal(new Set(ticks).size,+r.points)
    assert(ticks.every(i=>i>=6 && i<=298))
  }
})
