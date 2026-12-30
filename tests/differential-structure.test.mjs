import assert from 'node:assert/strict'
import test from 'node:test'
import { join, rotate } from '../spec/v2/evaluate.mjs'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents, commonDifference } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { structureSummary } from '../tools/differential/structure-observations.mjs'

const fixture=name=>table(new URL('../spec/reference/fixtures/T457/'+name+'.tsv',import.meta.url))
const family=familyCases('structure')
const [ordinary,observed]=family.map(generate)
const {job}=observed
const controls=fixture('controls'),calls=fixture('consumers'),endpoints=fixture('pair/dispatch')
const stages=Map.groupBy(fixture('pair/stages'),r=>r.id)
const decode=s=>s.split(' ').map(w=>Buffer.from(w,'hex').readFloatBE())
const encode=xs=>xs.map(v=>{const b=Buffer.alloc(4);b.writeFloatBE(v);return b.toString('hex')}).join(' ')

test('T457 pins both flat runs and every actual model load, with early probe-only hooks',()=>{
  assert.deepEqual(family.map(r=>r.probe),[false,true])
  const native=fixture('pair/native'),reads=fixture('pair/models')
  assert.deepEqual(native.map(r=>[r.id,r.scriptSHA256]),[ordinary,observed].map(r=>[r.job.id,r.job.digest]))
  for(const row of native){
    assert.deepEqual([row.writerStates,row.changedStates,row.writerChecks,row.changedChecks,row.reports,row.wrong],
      ['101','0','3','0','3','0'])
    assert.deepEqual(reads.filter(r=>r.job===row.id&&+r.reads>0).map(r=>r.path),job.actors.map(a=>a.model))
  }
  const [scope]=fixture('pair/through-cap')
  assert.deepEqual([scope.states,scope.checks,scope.views,scope.entries,scope.differences],['101','3','101','1412','-'])
  assert.doesNotMatch(ordinary.script,/GetBoneDirection|_G\[name\]|IsValidBone/)
  assert(observed.script.indexOf('_G[name]=function')<observed.script.indexOf('import('))
  assert.match(observed.script,/GetGameTick\(\)<99/)
  assert.deepEqual(job.actors.map(a=>a.labels.length),[37,15,12,13,15])
  assert.equal(job.actors[0].count,41)
  assert.equal(job.actors[2].labels[9],'Smoke_Left_05')
  for(const change of [{probe:false},{field:'beach'},{cap:101},{actors:job.actors.slice(1)}])
    assert.throws(()=>generate({...family[1],...change}))
})

test('T457 signed static composition recovers all 92 measured positions and directions',()=>{
  assert.equal(controls.length,92)
  let xyz=0,forward=0,samples=0
  for(const r of controls){
    const points=stages.get(r.id),p=points[+r.slot]
    assert.deepEqual([p.slot,p.parent],[r.slot,r.parent])
    const [scale]=decode(r.scale)
    const local=decode(r.restXYZ_WXYZ).map((x,i)=>i<3?Math.fround(x*scale):x)
    assert.equal(encode(local),r.localXYZ_WXYZ)
    const parent=r.slot==='0'?p.bodyXYZ_WXYZ:points[0].observedXYZ+' '+points[0].composedWXYZ
    assert.equal(parent,p.parentXYZ_WXYZ)
    const world=join(local,decode(parent))
    assert.equal(encode(world),p.observedXYZ+' '+p.composedWXYZ)
    assert.equal(encode(rotate([0,0,1],world.slice(3))),p.observedForward)
    xyz+=p.observedXYZ!==p.projectedSim100XYZ
    forward+=p.observedForward!==p.projectedSim100Forward
    samples+=+p.samples
  }
  assert.deepEqual([xyz,forward,samples],[86,90,520])
})

// Reconstruct the event grammar using screened static measurements.
// The optional historical projection is independent of installed replays.
function trace(projected=false){
  const rows=[]
  const at=(tick,...args)=>rows.push({tick:String(tick),marker:args.map(x=>Object.is(x,-0)?'-0':x).join('|')})
  const xyz=p=>projected?p.projectedSim100XYZ:p.observedXYZ
  function frame(t,id,n,role,slots){
    const points=stages.get(id),{entity,bodyXYZ_WXYZ}=points[0]
    at(t,'pose',entity,n,role,...decode(bodyXYZ_WXYZ))
    for(const slot of slots){
      const p=points[slot]
      at(t,'point',entity,slot,n,role,...decode(xyz(p)+' '+(projected?p.projectedSim100Forward:p.observedForward)))
    }
  }
  at(5,'hooks',true,true,true)
  let n=0
  for(const {id,x,count,labels} of job.actors){
    const points=stages.get(id),{entity}=points[0]
    at(5,'place',id,1,x,16,80,0,0,0,1)
    for(const r of calls.filter(c=>c.id===id)){
      at(5,'dispatch',entity,++n,id,r.operation,1,r.effect)
      for(const role of ['source','destination']){
        if(r[role]==='-')continue
        const slot=+r[role+'Slot'],named=r.selectorKind==='name'
        at(5,'endpoint',entity,n,role,id,named?'string':'number',r[role],slot)
        frame(5,id,n,role,slot?[0,slot]:[0])
        if(named)at(5,'named',entity,n,role,...decode(xyz(points[slot])))
      }
    }
    at(5,'spawn',entity,id,'Land',1)
    at(5,'layout',entity,count,false)
    frame(5,id,0,'return',labels.keys())
  }
  for(const t of job.polls)for(const {id,labels} of job.actors)frame(t,id,0,'poll',labels.keys())
  at(99,'end')
  return rows
}

const rows=trace()
const clean=rows.filter(r=>/^(place|spawn|end)(\||$)/.test(r.marker))
function change(prefix,index,value){
  const i=rows.findIndex(r=>r.marker.startsWith(prefix))
  assert(i>=0,prefix)
  return rows.with(i,{...rows[i],marker:rows[i].marker.split('|').with(index,value).join('|')})
}

test('T457 checks each request before spawn, both beam ends and all settled polls',()=>{
  assert.deepEqual([calls.length,endpoints.length,rows.length,clean.length],[101,125,1022,11])
  for(const r of endpoints){
    const c=calls[+r.ordinal-1]
    assert.deepEqual([r.tick,r.id,r.actorSeq,r.selector,r.slot],['5',c.id,c.seq,c[r.role],c[r.role+'Slot']])
    assert.equal(rows[+r.dispatchEvent0].marker,'dispatch|'+[r.entity,r.ordinal,r.id,c.operation,1,c.effect].join('|'))
    assert.equal(rows[+r.endpointEvent0].marker,'endpoint|'+[r.entity,r.ordinal,r.role,r.id,r.kind,r.selector,r.slot].join('|'))
    assert(rows[+r.pointEvent0].marker.startsWith('point|'+[r.entity,r.slot,r.ordinal,r.role,''].join('|')))
    if(r.kind==='number')assert.equal(r.nameEvent0,'-')
    else assert(rows[+r.nameEvent0].marker.startsWith('named|'+[r.entity,r.ordinal,r.role,''].join('|')))
  }
  const events=compareEvents(job,rows,rows)
  assert.equal(commonDifference(job,clean,rows),null)
  assert.equal(compareEvents(ordinary.job,clean,clean).different,0)
  assert.equal(events.first,null)
  assert.deepEqual(['dispatch','endpoint','named','point'].map(k=>events.byStage[k].rows),[101,125,119,520])
  for(const [id,points] of stages)for(const p of points){
    assert.equal(events.points[id+'/'+p.slot].rows,+p.samples)
    for(const [field,t] of [['return5',5],['poll6',6],['poll10',10]]){
      const row=rows[+p[field]]
      assert.equal(row.tick,String(t))
      assert(row.marker.startsWith('point|'+[p.entity,p.slot,0,t===5?'return':'poll',''].join('|')))
    }
  }
  assert.deepEqual(activation({job,events}),[])
  assert.equal(activation({job,events},true).filter(c=>c.state==='matched').length,8)
  const reads=job.actors.map(a=>({path:a.model,reads:1}))
  const arms=[ordinary,observed].map(a=>({job:a.job,events,live:true,reads:{reference:reads,candidate:reads}}))
  const summary=neutral=>structureSummary(arms,[{probe:job.id,sameLiveBehavior:neutral}])
  assert(summary(true).active)
  assert(!summary(false).active)
  arms[0].reads.candidate=reads.slice(1)
  assert(!summary(true).active)
})

test('T457 separates a beam destination change from its source, including a signed-zero change',()=>{
  const changed=change('point|2|0|43|destination|',8,'-0')
  const events=compareEvents(job,rows,changed)
  const {first,structure}=events
  assert.deepEqual([first.tick,first.id,first.input.serial,first.input.role,first.slot,first.field],
    [5,'uac1101',43,'destination',0,'forwardX'])
  assert.deepEqual(first.path,[0])
  assert.equal(structure.consumers['uac1101/name/source'].different,0)
  assert.equal(structure.consumers['uac1101/name/destination'].different,1)
  assert.equal(commonDifference(job,clean,changed),null)
  const historic=compareEvents(job,rows,trace(true))
  assert.equal(Object.values(historic.points).filter(r=>r.different).length,90)
  assert.deepEqual([historic.byStage.point.different,historic.byStage.named.different],[471,118])
  assert.deepEqual([historic.first.tick,historic.first.id,historic.first.selector,historic.first.slot],
    [5,'urb1301','BlinkyLight01',6])
  assert.equal(historic.structure.consumers['urb1301/slot/source'].different,0)
  assert.equal(historic.points['urb1301/1'].different,0)
})

test('T457 exposes changed inputs, missing calls, bad ordinals and truncated polls',()=>{
  const altered=change('place|urb1301|',3,65)
  assert.equal(commonDifference(job,clean,altered).field,'x')
  assert.throws(()=>compareEvents(job,altered,rows))
  assert.throws(()=>compareEvents(job,change('dispatch|1|1|',2,2),rows))
  assert.throws(()=>compareEvents(job,rows.toSpliced(-2,1),rows))
  const missing=rows.filter(r=>!r.marker.startsWith('dispatch|')&&!r.marker.startsWith('endpoint|')&&
    !r.marker.startsWith('named|')&&!/\|(source|destination)\|/.test(r.marker))
  const events=compareEvents(job,missing,missing)
  assert.equal(events.structure.reference.dispatches,0)
  assert(activation({job,events},true).every(c=>c.state==='unobserved'))
  const other=change('dispatch|4|66|',6,'other')
  assert.equal(compareEvents(job,rows,other).first.field,'effect')
})

test('T457 does not credit a named light or one-shot emitter as a persistent root call',()=>{
  const omitted=rows.toSpliced(+endpoints[0].dispatchEvent0,4).map(r=>{
    const fields=r.marker.split('|')
    const index={dispatch:2,endpoint:2,pose:2,point:3,named:2}[fields[0]]
    if(index&&+fields[index]>0)fields[index]--
    return {...r,marker:fields.join('|')}
  })
  const reduced=compareEvents(job,rows,omitted).structure.candidate
  assert.equal(reduced.dispatches,100)
  assert.equal(reduced.counts['urb1301/slot/source'].calls,5)
  assert.equal(reduced.counts['urb1301/name/source'].calls,36)
  const oneShot=change('dispatch|1|1|',4,'CreateEmitterAtBone')
  const extra=compareEvents(job,rows,oneShot).structure.candidate
  assert.equal(extra.counts['urb1301/slot/source'].calls,5)
  assert.equal(extra.additional[0].operation,'CreateEmitterAtBone')
  const late=rows.slice(2,6).map(r=>({tick:'99',marker:r.marker.replace('|1|source','|102|source')
    .replace('dispatch|1|1|','dispatch|1|102|')}))
  assert.throws(()=>compareEvents(job,rows.toSpliced(-1,0,...late),rows))
})
