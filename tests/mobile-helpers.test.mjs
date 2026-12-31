import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { helperEvidence } from '../tools/differential/helper-roles.mjs'
import { activation } from '../tools/differential/report.mjs'
import { mobileSummary } from '../tools/differential/mobile-observations.mjs'

const fixture=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const data=name=>fixture('T609/'+name)
const inputs=familyCases('mobileHelpers')
const [ordinary,probe]=inputs.map(c=>generate(c).job)
const products=fixture('T605/observed').filter(r=>r.group==='7')
const builder=data('builder'),links=data('links'),poses=data('poses'),points=data('points'),arms=data('arms')
const decode=hex=>{
  const n=Buffer.from(hex,'hex').readFloatBE()
  return Object.is(n,-0)?'-0':String(n)
}

test('T609 generates two screened scripts while retaining all original group 7 commands',()=>{
  const receipts=data('reference')
  for(const [i,input] of inputs.entries()){
    const {job,script}=generate(input)
    const origin=familyCases('mobileBuilders').find(c=>c.id===receipts[i].origin)
    const original=generate(origin)
    assert.deepEqual(job,{...original.job,helpers:true,id:receipts[i].id,digest:receipts[i].scriptSHA256})
    assert.equal(script.replace(/\nlocal function living[\s\S]*?(?=local function run\(\))/,'')
      .replace('\n        helpers(lanes,all)',''),original.script)
  }
  for(const change of [{id:probe.id},{group:8},{helpers:false},{probe:1},{seed:17}])
    assert.throws(()=>generate({...inputs[0],...change}))
})

// Expand just the measured helper observations. Other lanes use synthetic
// work fractions and incidental positions to isolate the admission rules.
function sample(job){
  const rows=[]
  let t=5
  const mark=(...v)=>rows.push({tick:String(t),marker:v.join('|')})
  const includes=r=>+r.start<=t&&+r.end>=t
  const active=id=>r=>r.entity===id&&+r.from<=t&&+r.through>=t
  function observe(id,slots){
    if(!job.probe)return
    const body=poses.find(active(id))
    const clock=arms.find(r=>r.entity===id&&+r.tick===t)
    mark('pose',id,...(body?body.bodyXYZ_WXYZ.split(' ').map(decode):[1,2,3,1,0,0,0]))
    mark('clock',id,false,...(clock?[decode(clock.heading),decode(clock.pitch)]:['-','-']),...Array(6).fill('-'))
    const samples=points.filter(active(id))
    for(const slot of slots){
      const p=samples.find(r=>+r.slot===slot)
      const values=p?p.observedXYZ_forward.split(' ').map(decode):[1,2,3,0,0,1]
      mark('point',id,slot,...values)
      if(+id>=12&&slot===1)mark('named',id,'Muzzle_01',...values)
    }
  }
  for(const [i,s] of job.supports.entries())mark('spawn',1+i,s.id,1,...s.spawn,0,'Land')
  for(const l of job.lanes)mark('spawn',2+l.lane,l.id,1,...l.spawn,l.rate5,'Land')
  for(;t<359;t++){
    if(t===10)for(const l of job.lanes)
      mark('build',2+l.lane,l.lane,l.product,...l.site,l.rate9,true,true,true)
    mark('bank',200,300,4,5,1,2)
    mark('support',1,1000)
    mark('support',2,1000)
    for(const [i,l] of job.lanes.entries()){
      const p=products[i],seen=t>=+p.firstSeen,working=seen&&t<+p.completion
      const shared=i===1&&t>=16&&t<=29
      const fraction=Math.max(0,Math.min(1,(t-p.firstPositive+1)/(p.completion-p.firstPositive+1)))
      const state=seen?[p.productEntity,p.product,1,...p.center.split(','),fraction,working,600,shared?p.helpers:'-']:
        [-1,'-',-1,'-','-','-','-','-','-','-']
      mark('work',p.actorEntity,l.lane,t<9?l.rate5:l.rate9,working,working?p.productEntity:-1,+seen,...state)
      observe(p.actorEntity,l.route.map(p=>p.slot))
    }
    const b=builder.find(includes)
    mark('helpers',b.pods,b.uef,b.cybran,b.bots,b.next,b.slot,b.returning)
    const selected=links.filter(includes)
    for(const role of ['pod','anchor','bot'])for(const l of selected.filter(r=>r.role===role)){
      if(l.status==='absent'){mark('link',l.owner,l.role,l.index,l.status);continue}
      mark('link',l.owner,l.role,l.index,l.status,l.entity,l.unit,l.army,l.layer,l.parent,l.attached,
        l.ownerField,l.spawned,l.focus,l.guard,l.paused,l.queue,l.command)
      observe(l.entity,[0,1])
    }
  }
  mark('end')
  return rows
}
const a=sample(ordinary),p=sample(probe)
const native=data('native').filter(r=>r.id===ordinary.id).flatMap(r=>
  Array.from({length:+r.count},(_,i)=>(+r.first+i)+' e '+(+r.entity).toString(16).padStart(8,'0')+' 0000000000000000')
).sort((x,y)=>parseInt(x)-parseInt(y))
function check(job,left,right=left,a=native,b=a){
  const events=compareEvents(job,left,right)
  events.helper=helperEvidence(job,events,{entries:a},{entries:b})
  return {job,events,live:true}
}
function changed(rows,t,prefix,field,value){
  const i=rows.findIndex(r=>+r.tick===t&&r.marker.startsWith(prefix))
  assert(i>=0)
  return rows.with(i,{...rows[i],marker:rows[i].marker.split('|').with(field,value).join('|')})
}

test('T609 tracks compacted bots by entity and separates shared focus from independent work',()=>{
  assert.deepEqual([a.length,p.length],[4611,19769])
  assert.equal(commonDifference(ordinary,a,p),null)
  const base=check(ordinary,a),observed=check(probe,p)
  assert.equal(mobileSummary([base,observed],[]),undefined)
  assert.deepEqual(activation(observed),[])
  for(const row of [base,observed]){
    const r=row.events.mobileBuilders.reference
    assert.equal(r.helpers.first,null)
    assert.deepEqual([r.lanes[1].status,r.lanes[1].attributed],['shared',0])
    assert.deepEqual(activation(row,true).map(v=>[v.id,v.mechanic,v.rows]),[
      ['zxa0003','pod-anchor',352],['ura0001o','build-bot',40],['ura0002o','build-bot',52],['ura0003o','build-bot',40]
    ])
    assert.deepEqual(activation({...row,live:false},true),[])
  }
  const {points,named}=observed.events.mobileBuilders.candidate.helpers
  assert.deepEqual([points,named],[5212,132])
  assert.equal(observed.events.points['ura0002o/1'].rows,52)
  assert.equal(observed.events.points['zxa0003/0'].rows,352)
})

test('T609 resolves ordered parents and the body offset through the transition back to slot 19',()=>{
  const controls=Map.groupBy(data('controls'),r=>r.entity)
  for(const [id,route] of controls){
    const path=id==='4'?[0,3,19]:id==='5'?[0,3,12,18,26,28,40]:[0,1]
    for(const [i,r] of route.entries()){
      assert.deepEqual([+r.slot,+r.parent],[path[i],path[i-1]??-1])
      const local=r.localXYZ_WXYZ.split(' ').slice(0,3).map(decode)
      assert.deepEqual(local.map(x=>Math.fround(x*decode(r.scaleBits))),r.scaledXYZ.split(' ').map(x=>+decode(x)))
    }
  }
  for(let t=7;t<=358;t++){
    const at=id=>r=>+r.entity===id&&+r.from<=t&&+r.through>=t
    const xyz=id=>poses.find(at(id)).bodyXYZ_WXYZ.split(' ').slice(0,3).map(x=>+decode(x))
    const [x,y,z]=xyz(7)
    assert.deepEqual(xyz(8),[x,Math.fround(y+0.25),z])
    const socket=points.find(r=>at(4)(r)&&r.slot==='19').observedXYZ_forward.split(' ').map(decode)
    assert.equal([x,y,z].every((n,i)=>n===+socket[i]),t>=58)
  }
})

test('T609 rejects invalid focus, compaction, return, owner or lifetimes even for equal inputs',()=>{
  for(const [t,prefix,k,value] of [[23,'link|5|bot|2|',13,'-1'],[55,'link|5|bot|1|',5,'12'],
    [38,'helpers|',7,'false'],[57,'link|4|pod|',9,'7'],[58,'link|7|anchor|',9,'4'],
    [18,'work|4|',5,'-1'],[40,'link|5|bot|1|',12,'-1']]){
    const bad=check(ordinary,changed(a,t,prefix,k,value))
    assert.equal(bad.events.mobileBuilders.reference.helpers.first.tick,t)
    assert.deepEqual(activation(bad),[])
  }
  const missing=native.filter(r=>!r.startsWith('65 e 0000000d '))
  for(const [x,y] of [[native,missing],[missing,native]])assert.deepEqual(activation(check(ordinary,a,a,x,y)),[])
})

test('T609 compares signed bodies, held anchors, arm readings and the named and numeric muzzle separately',()=>{
  for(const [t,prefix,k,value] of [[55,'pose|13|',5,'0'],[310,'point|8|1|',3,'0'],
    [15,'point|12|0|',6,'-0'],[25,'named|14|',4,'99'],[58,'point|4|19|',3,'0'],
    [35,'clock|4|',3,'99'],[7,'pose|7|',5,'3f800000']]){
    const other=changed(p,t,prefix,k,value)
    const row=check(probe,p,other)
    assert.equal(row.events.first.tick,t)
    assert.equal(row.events.mobileBuilders.candidate.helpers.first.tick,t)
    assert.deepEqual(activation(row,true),[])
  }
})
