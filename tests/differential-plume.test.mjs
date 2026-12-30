import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents, commonDifference } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { plumeSummary } from '../tools/differential/plume-observations.mjs'

const fixture=name=>table(new URL('../spec/reference/fixtures/T460/pair/'+name+'.tsv',import.meta.url))
const family=familyCases('plume')
const [ordinary,{job,script}]=family.map(generate)
const points=fixture('points'),clocks=fixture('clocks'),calls=fixture('calls')
const shots=fixture('plumes'),areas=fixture('areas')
const decode=s=>s.split(' ').map(v=>Buffer.from(v,'hex').readFloatBE())

test('T460 pins the one-actor land kill, retained model and actual death action',()=>{
  assert.deepEqual(family.map(o=>o.probe),[false,true])
  assert.deepEqual([job.unit,job.at,job.cap,job.model],['xrl0403',65,200,'/units/xrl0404/xrl0404_lod0.scm'])
  assert.deepEqual(job.actions.map(a=>a.group),[341,342,343])
  assert.deepEqual(fixture('native').map(r=>[r.id,r.scriptSHA256,r.changedStates,r.changedChecks,r.reports]),
    [ordinary.job,job].map(j=>[j.id,j.digest,'0','0','5']))
  const [scope]=fixture('through-cap')
  assert.deepEqual([scope.states,scope.views,scope.checks,scope.entries,scope.differences],['201','201','5','1676','-'])
  for(const j of [ordinary.job,job])assert.deepEqual(fixture('reads').filter(r=>r.id===j.id&&+r.reads>0)
    .map(r=>r.path),[j.model,j.actions[0].path])
  assert.doesNotMatch(ordinary.script,/CreateProjectile|GetBoneDirection|_G\./)
  assert(script.indexOf('_G.DamageArea=function')<script.indexOf('import('))
  for(const edit of [{at:66},{field:'beach'},{probe:false},{unit:'xrl0404'}])
    assert.throws(()=>generate({...family[1],...edit}))
})

test('T460 uses five ordered draws and keeps the vertical offset out of launch direction',()=>{
  const f=Math.fround
  for(const p of shots){
    const source=calls[+p.read-1]
    const body=decode(clocks.find(c=>c.stage==='launch'&&c.ordinal===p.launch).bodyXYZ_WXYZ)
    const v=decode(source.observedXYZ).map((x,i)=>f(x-body[i]))
    const length=f(Math.sqrt(v.map(x=>f(x*x)).reduce((a,b)=>f(a+b))))
    const reciprocal=f(1/length),draw=decode(p.randomFive)
    const direction=v.map((x,i)=>{
      const base=f(x*reciprocal)
      if(i===1)return f(base+f(draw[i]*f(0.3)))
      return f(f(base+f(draw[i]*f(0.6)))-f(0.3))
    })
    assert.deepEqual(direction,decode(p.directionXYZ))
    v[1]=f(v[1]+decode(p.yOffset)[0])
    assert.deepEqual(v,decode(p.displacementXYZ))
    assert.deepEqual(v.map((x,i)=>f(x+body[i])),decode(p.birthXYZ_WXYZ).slice(0,3))
    assert.equal(f(-1-draw[3]),decode(p.predictedAcceleration)[0])
    assert.equal(f(1+f(3*draw[4])),decode(p.predictedSpeed)[0])
  }
})

// All plume and TreeForce reads use measured points. For this synthetic
// grammar test repeat the preceding poll between published checkpoints.
// Only the five plume draws are supplied as values.
function trace(){
  const rows=[]
  let t=5,read=0,draw=0
  const at=(...v)=>rows.push({tick:String(t),marker:v.map(x=>Object.is(x,-0)?'-0':x).join('|')})
  const random=[]
  for(const s of shots)decode(s.randomFive).forEach((v,i)=>random[+s.drawCount-2+i]=v)
  function advance(to){
    while(draw<to)at('draw',1,++draw,read,'-','-',random[draw]??0.5)
  }
  at('spawn',1,job.unit,'Land',112,16,80,110000)
  at('bind',1,43,true,true,true)
  for(const c of clocks){
    t=+c.tick
    const n=+c.ordinal,key=c.stage
    const s=shots[n-1]
    if(key==='read'){
      const r=calls[n-1]
      if(n===1){advance(1);at('stage',1,'DeathThread',read,draw)}
      advance(+r.drawCount)
      at('read',1,++read,r.api,'string',r.selector,r.slot,draw,...decode(r.observedXYZ))
    }else if(key==='launch'){
      advance(+s.drawCount)
      at('launch',1,n,read,draw,job.projectile,...decode(s.displacementXYZ+' '+s.directionXYZ))
    }else if(key==='area'){
      const a=areas[n-1]
      advance(+a.drawCount)
      at('area',1,n,read,draw,a.type,...decode(a.radius+' '+a.strength+' '+a.XYZ))
    }
    at('pose',1,key,n,...decode(c.bodyXYZ_WXYZ))
    for(const role of ['awake','walk','death']){
      const clock=role==='death'&&c.phase!=='-'?decode(c.deathSecondsDurationFractionRate):['-','-','-','-']
      at('clock',1,key,n,role,...clock)
    }
    const slot=key==='read'?calls[n-1].slot:key==='launch'?s.slot:key==='area'?areas[n-1].slot:null
    const route=slot===null?[...job.route]:[]
    if(slot!==null)for(let k=slot==='-'?0:+slot;k>=0;k=job.parents[k])route.unshift(k)
    assert.equal(route.length,+c.points)
    for(const [k,index] of route.entries()){
      const p=points.findLast(p=>+p.tick<=t&&+p.slot===index)
      if(key==='poll'&&+p.tick===t)assert.equal(+p.event0,+c.poseEvent0+4+k)
      at('point',1,p.slot,key,n,...decode(p.observedXYZ+' '+p.observedForward))
    }
    if(key==='before'){at('kill',1,1,'Land');at('stage',1,'OnKilled',read,draw)}
    if(key==='launch'){
      at('birth',1,n,s.projectile,...decode(s.birthXYZ_WXYZ+' '+s.birthVelocity))
      advance(+s.drawCount+2)
    }
    if(key==='poll')for(const p of shots.filter(v=>+v.nextTick===t))
      at('next',1,p.launch,p.projectile,...decode(p.nextXYZ_WXYZ+' '+p.nextVelocity))
  }
  advance(73)
  at('stage',1,'CreateWreckage',read,draw)
  at('stage',1,'OnDestroy',read,draw)
  t=94
  at('gone',1)
  t=199
  at('end')
  return rows
}

const rows=trace()
const clean=rows.filter(r=>/^(spawn|kill|gone|end)(\||$)/.test(r.marker))
function changed(prefix,index,value){
  const i=rows.findIndex(r=>r.marker.startsWith(prefix))
  assert(i>=0,prefix)
  return rows.with(i,{...rows[i],marker:rows[i].marker.split('|').with(index,value).join('|')})
}

test('T460 links all eight births, later velocities, repeated foot hits and five draws per plume',()=>{
  const events=compareEvents(job,rows,rows)
  const a=events.plume.reference
  assert.deepEqual([rows.length,events.byStage.point.rows,a.readings,a.draws,a.gone],[1035,640,16,73,94])
  assert.deepEqual(a.shots.map(s=>s.slot),[0,1,4,10,1,4,10,33])
  assert.deepEqual(a.areas.map(h=>h.slot),[undefined,4,1,10,7,3,6,12,12])
  assert(a.areas.slice(1).every(h=>h.linked))
  for(const [i,s] of a.shots.entries()){
    assert.equal(s.phase,decode(shots[i].phase)[0])
    assert.deepEqual(s.draws,[-2,-1,0,1,2].map(d=>d+s.draw))
    assert(s.linked&&s.birth.slice(-3).every(v=>+v===0)&&s.next.slice(-3).some(v=>+v!==0))
  }
  assert.deepEqual(a.phases.slice(-4),[[90,decode('4295ffff')[0]],[91,75],[92,75],[93,75]])
  assert.equal(commonDifference(job,clean,rows),null)
  assert.equal(compareEvents(ordinary.job,clean,clean).first,null)
  assert.deepEqual(activation({job,events}),[])
  const reads=[job.model,job.actions[0].path].map(path=>({path,reads:1}))
  const arms=[ordinary.job,job].map(job=>({job,events,live:true,reads:{reference:reads,candidate:reads}}))
  const summary=neutral=>plumeSummary(arms,[{probe:job.id,sameLiveBehavior:neutral}])
  assert(summary(true).launches&&summary(true).impacts)
  assert(!summary(false).launches)
  arms[0].reads.candidate=reads.slice(0,1)
  assert(!summary(true).launches)
})

test('T460 localizes a changed parent, direction, draw, birth, delayed velocity or area center',()=>{
  for(const [prefix,index,field] of [
    ['point|1|10|read|15|',5,'x'],['launch|1|5|',9,'vx'],['draw|1|26|',6,'value'],
    ['birth|1|7|',7,'w'],['next|1|7|',11,'vx'],['area|1|9|',8,'x']
  ]){
    const events=compareEvents(job,rows,changed(prefix,index,'-0'))
    assert.equal(events.first.field,field)
    if(prefix.startsWith('point')){
      assert.deepEqual(events.first.path,[0,10])
      assert.equal(events.first.input.phase,decode('4295ffff')[0])
      assert.equal(events.first.input.serial,15)
    }
    if(prefix.startsWith('area'))assert.equal(events.plume.candidate.areas[8].linked,false)
  }
  const missing=rows.findIndex(r=>r.marker.startsWith('area|1|9|'))
  assert.throws(()=>compareEvents(job,rows.toSpliced(missing,1),rows))
  assert.throws(()=>compareEvents(job,changed('read|1|15|',2,14),rows))
  assert.throws(()=>compareEvents(job,rows.toSpliced(-2,1),rows))
  assert.equal(commonDifference(job,clean,changed('kill|',2,0)).stage,'kill')
})
