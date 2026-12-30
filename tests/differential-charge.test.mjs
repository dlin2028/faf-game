import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents, commonDifference } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { chargeSummary } from '../tools/differential/charge-observations.mjs'

const family=familyCases('charge')
const [ordinary,observed]=family.map(generate)
const {job}=observed
const fixture=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const calls=fixture('T454/dispatch')
const launches=fixture('T241/launch').filter(r=>r.trial===job.unit)

test('T454 pins the flat charge pair and installs the probe before population',()=>{
  assert.deepEqual(family.map(x=>x.probe),[false,true])
  assert.deepEqual([job.field,job.order,job.cap,job.frames,job.group],['flat',7,160,66,58])
  assert.deepEqual(job.route,[0,1,7,10,11,14,15,16,17,18])
  assert.deepEqual(job.paths[18],[0,1,7,10,11,14,15,18])
  assert.deepEqual(job.paths[17],[0,1,7,10,11,14,17])
  assert.deepEqual(job.paths[16],[0,1,7,10,11,14,16])
  const native=fixture('T454/pair/native'),reads=fixture('T454/pair/reads')
  assert.deepEqual(native.map(r=>[r.id,r.scriptSHA256]),[ordinary,observed].map(r=>[r.job.id,r.job.digest]))
  for(const row of native){
    assert.deepEqual([row.writerStates,row.changedStates,row.reports,row.changedChecks,row.wrong],['161','0','4','0','0'])
    assert.deepEqual(reads.filter(r=>r.id===row.id&&+r.reads>0).map(r=>r.path),[job.model,job.clip])
  }
  const [scope]=fixture('T454/pair/through-cap')
  assert.deepEqual([scope.states,scope.checks,scope.views,scope.entries,scope.differences],['161','4','161','1416','-'])
  assert.doesNotMatch(ordinary.script,/CreateAttachedEmitter|CreateProjectileAtMuzzle|GetBoneDirection/)
  assert(observed.script.indexOf('_G.CreateAttachedEmitter=function')<observed.script.indexOf('import('))
  for(const arm of [observed,ordinary]){
    assert.match(arm.script,/GetGameTick\(\)==7/)
    assert.equal(arm.script.match(/IssueMove/g).length,1)
    assert.doesNotMatch(arm.script,/IssueAttack/)
  }
  for(const change of [{field:'beach'},{unit:'uab2104'},{order:8},{probe:false},{probe:1}])
    assert.throws(()=>generate({...family[1],...change}))
})

test('T454 measured callback order, phases and births agree with the independent T241 run',()=>{
  const pair=fixture('T454/pair/dispatch')
  const clock=new Map(fixture('T454/control/clock').map(c=>[c.tick,c]))
  const births=fixture('T454/control/births')
  assert.deepEqual([pair.length,calls.length,launches.length,births.length],[72,60,12,12])
  let last=-1
  for(const [i,r] of pair.entries()){
    assert(last<+r.event0&&+r.event0<+r.pointEvent0&&+r.pointEvent0<+r.namedEvent0)
    last=+r.namedEvent0
    const launch=i%6===5,shot=Math.floor(i/6)
    const c=calls[shot*5+Math.min(i%6,4)]
    assert.deepEqual([r.kind,r.ordinal],[launch?'launch':'emit',launch?c.shot:c.seq])
    assert.deepEqual([r.tick,r.selector,r.slot,r.phase,r.namedXYZ,r.forwardXYZ],
      [c.tick,c.selector,c.slot,c.phase,c.observedXYZ,c.observedForward])
    const t=clock.get(r.tick)
    assert.deepEqual([t.phase,t.yaw,t.pitch],[c.phase,c.yaw,c.pitch])
    if(!launch)continue
    const a=launches[shot],b=births[shot]
    assert.deepEqual([b.tick,b.selector,b.XYZ_WXYZ,b.velocityXYZ,b.targetXYZ],
      [a.tick,a.selector,a.birthXYZ_WXYZ,a.birthVelocity,a.birthTargetXYZ])
  }
})

// Use measured callbacks and births. The unrelated poll and parent
// coordinates below are synthetic, not a reconstruction of their motion.
const decode=s=>s.split(' ').map(v=>Buffer.from(v,'hex').readFloatBE())
function trace(){
  const rows=[]
  const at=(tick,...fields)=>rows.push({tick:String(tick),marker:fields.map(v=>Object.is(v,-0)?'-0':v).join('|')})
  const f=Math.fround,duration=f(65/30)
  let elapsed=0
  const sample=(t,stage,n,call)=>{
    const angles=call?decode(call.yaw+' '+call.pitch):[0,0]
    at(t,'clock',1,stage,n,'permanent',elapsed,duration,f(elapsed/duration),1,...angles)
    at(t,'pose',1,stage,n,...decode(launches[0].bodyXYZ_WXYZ),0,0,0)
    for(const s of job.route){
      const frame=s===+call?.slot?decode(call.observedXYZ+' '+call.observedForward):[112,16,80,0,0,1]
      at(t,'point',1,s,stage,n,...frame)
    }
    if(call)at(t,'named',1,stage,n,...decode(call.observedXYZ))
  }
  at(5,'spawn',1,job.unit,1,112,16,80,'Land',2450)
  at(5,'spawn',2,job.enemy,2,120,32,94,'Air',4000)
  at(5,'bind',1,19,'AAFizz',true,true)
  for(let t=5;t<159;t++){
    if(t===7)at(t,'order',1,2,104,16,94)
    for(const c of calls.filter(r=>+r.tick===t)){
      at(t,'emit',1,c.seq,'string',c.selector,1,c.effect)
      sample(t,'emit',c.seq,c)
      if(c.slot!=='17')continue
      const shot=launches[+c.shot-1]
      at(t,'launch',1,c.shot,'string',shot.selector,2,...decode(shot.targetXYZ))
      sample(t,'launch',c.shot,c)
      at(t,'birth',1,c.shot,100+(+c.shot),...decode(shot.birthXYZ_WXYZ+' '+shot.birthVelocity+' '+shot.birthTargetXYZ))
    }
    at(t,'health',2,4000,false,false)
    sample(t,'poll',0)
    elapsed=Math.min(duration,f(elapsed+f(.1)))
  }
  at(159,'end')
  return rows
}
const rows=trace()
const clean=rows.filter(r=>/^(spawn|order|health|end)(\||$)/.test(r.marker))
function change(prefix,index,value){
  const i=rows.findIndex(r=>r.marker.startsWith(prefix))
  assert(i>=0,prefix)
  return rows.with(i,{...rows[i],marker:rows[i].marker.split('|').with(index,value).join('|')})
}

test('T454 separates 60 ordered requests, 12 births and the fractional-to-held transition',()=>{
  assert.equal(rows.length,3027)
  const events=compareEvents(job,rows,rows)
  const a=events.charge.reference
  assert.equal(events.first,null)
  assert.equal(commonDifference(job,clean,rows),null)
  assert.equal(compareEvents(ordinary.job,clean,clean).different,0)
  assert.deepEqual([a.effects,a.births,a.exact,a.target,a.polls,a.hold,a.held],[60,12,12,12,154,27,true])
  assert.deepEqual([a.firstDispatch.phase,a.firstLaunch.phase],['42340001','42400001'])
  assert.equal(a.firstLaunch.birth,launches[0].birthXYZ_WXYZ)
  assert.equal(a.firstLaunch.velocity,'00000000 00000000 00000000')
  assert.notEqual(a.firstLaunch.birth.split(' ').slice(3).join(' '),launches[0].predictedWXYZ)
  for(const s of [16,17,18]){
    const g=a.groups[s],n=s===17?12:24
    assert.deepEqual([g.calls,g.linked,g.ordered,g.controls,g.positions,g.directions],Array(6).fill(n))
  }
  assert.equal(activation({job,events}).length,0)
  assert.equal(activation({job,events},true).filter(r=>r.state==='matched').length,6)
  const reads=[job.model,job.clip].map(path=>({path,reads:1}))
  const arms=[ordinary,observed].map(arm=>({job:arm.job,events,live:true,reads:{reference:reads,candidate:reads}}))
  const summary=neutral=>chargeSummary(arms,[{probe:job.id,sameLiveBehavior:neutral}])
  assert(summary(true).active)
  assert(!summary(false).active)
  arms[0].reads.candidate=reads.slice(0,1)
  assert(!summary(true).active)
})

test('T454 attributes a divergent left parent only to the consumer of that branch',()=>{
  const other=change('point|1|15|emit|2|',5,'112.00001')
  const events=compareEvents(job,rows,other)
  const {first,charge}=events
  assert.deepEqual([first.tick,first.stage,first.slot,first.field,first.input.serial,first.input.phase],
    [20,'point',15,'x',2,'42340001'])
  assert.deepEqual(first.path,[0,1,7,10,11,14,15])
  assert.equal(charge.consumers['emit/18'].different,1)
  assert.equal(charge.consumers['emit/16'].different,0)
  assert.equal(charge.consumers['launch/17'].different,0)
  assert.equal(charge.candidate.exact,12)
  assert.equal(commonDifference(job,clean,other),null)
  const credits=activation({job,events},true)
  assert.deepEqual(credits.filter(c=>c.state==='different').map(c=>c.scope),['Turret_Left_Muzzle at emitter request'])
})

test('T454 rejects altered phase, selector, component, order and a missing birth',()=>{
  for(const [prefix,index,value,field] of [
    ['clock|1|emit|1|',5,'1.5','seconds'],
    ['emit|1|1|',4,'Turret_Left_Muzzle','selector'],
    ['emit|1|2|',6,'other','effect'],
    ['point|1|16|emit|1|',9,'-0','forwardY'],
    ['named|1|emit|2|',4,'0','x'],
    ['birth|1|1|',7,'0','w']
  ]){
    const events=compareEvents(job,rows,change(prefix,index,value))
    assert.equal(events.first.field,field)
    if(field==='seconds')assert.equal(events.charge.candidate.groups[16].controls,23)
    if(field==='w')assert.equal(events.charge.candidate.exact,11)
  }
  const i=rows.findIndex(r=>r.marker.startsWith('birth|1|1|'))
  const missing=rows.with(i,{tick:'21',marker:'absent|1|1'})
  assert.equal(compareEvents(job,rows,missing).charge.candidate.births,11)
  assert.throws(()=>compareEvents(job,rows.toSpliced(i,1),rows))
  const badOrder=change('order|',3,'112')
  assert.throws(()=>compareEvents(job,badOrder,rows))
  assert.equal(commonDifference(job,clean,badOrder).stage,'order')
})

test('T454 withholds launch credit when the label, selector or resolved position is unavailable',()=>{
  for(const other of [
    change('bind|',3,'OtherWeapon'),
    change('launch|1|1|',4,'Turret_Right_Muzzle'),
    change('named|1|launch|1|',4,'0'),
    change('birth|1|1|',7,'NaN')
  ]){
    const events=compareEvents(job,rows,other)
    assert(events.first)
    const status=activation({job,events},true).find(c=>c.stage==='birth')
    assert.equal(status.state,'unobserved')
  }
  const zero=change('point|1|15|emit|2|',9,'-0')
  const delta=compareEvents(job,rows,zero).first
  assert.deepEqual([delta.field,delta.slot],['forwardY',15])
  assert.equal(delta.candidate.split('|')[9],'-0')
})
