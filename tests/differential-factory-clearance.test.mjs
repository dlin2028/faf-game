import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import test from 'node:test'
import {familyCases,generate} from '../tools/differential/cases.mjs'
import {reduceIndustry,checkIndustryPlan} from '../tools/differential/industry.mjs'
import {activateIndustry,inspectIndustry} from '../tools/differential/industry-observations.mjs'
import {clearanceTrace} from '../tools/differential/clearance-trace.mjs'
import {clearanceSlots} from '../tools/differential/factory-clearance.mjs'
import {syrtisKind,yardLab,yardPins,yardMounts} from '../tools/differential/actor-lab.mjs'

function table(trial,name,packed=false){
  const filename=name+'.tsv'+(packed?'.gz':'')
  const raw=readFileSync(new URL('../spec/reference/fixtures/T'+trial+'/'+filename,import.meta.url))
  const [head,...body]=(packed?gunzipSync(raw):raw).toString('utf8').trimEnd().split(/\r?\n/)
  const fields=head.split('\t')
  return body.map(row=>{
    const data=row.split('\t')
    assert.equal(data.length,fields.length)
    return Object.fromEntries(fields.map((key,i)=>[key,data[i]]))
  })
}

const family=name=>familyCases(name).map(option=>generate(option).job)
const sum=(rows,key)=>rows.reduce((s,x)=>s+Number(x[key]),0)
const decode=words=>words.split(' ').map(s=>Buffer.from(s,'hex').readFloatBE())
const plan=(name,role,probe)=>family(name).find(t=>t.batch.endsWith(role)&&t.probe===probe)

for(const [trial,name,count,totals]of [
  [722,'factoryClearance',4,[2204,48,48,53212,36225,18304]],
  [725,'supportProduction',16,[7916,174,174,311068,282135,186952]],
  [726,'factoryArrival',4,[3004,64,64,58812,50747,24854]],
  [731,'yardClearance',4,[3804,80,80,285748,58982,26576]],
  [732,'orbitalRecovery',4,[6004,124,124,96220,87181,51102]]
]){
  test('T'+trial+' ties each ordinary and observed script to both playback results',()=>{
    const cases=family(name)
    const arms=table(trial,'arms'),readers=table(trial,'readers'),loads=table(trial,'loads')
    const index=rows=>new Map(rows.map(r=>[r.id,r]))
    const refs=index(arms),installed=index(readers)
    assert.deepEqual([cases.length,arms.length,refs.size,readers.length,installed.size],Array(5).fill(count))
    assert.deepEqual(['states','checks','stored','entries','events','points'].map(k=>sum(readers,k)),totals)
    const tails=table(trial,'suffix')
    assert.equal(tails.length,4*count)
    for(const {id,digest,cap,probe}of cases){
      const r=refs.get(id),x=installed.get(id)
      assert.equal(r.script,digest)
      assert.equal(+r.seed,9821)
      assert.equal(+r.cap,cap)
      assert.equal(x.pin,'ea3f45076a09f772b5335263b6bf126d3f652f417e29a736cc63603fe392ef14')
      for(const key of ['script','replay','manifest','states','entries','stored','events']){
        assert.equal(x[key],r[key],id+'/'+key)
      }
      assert.equal(+x.states,cap+1)
      assert.equal(+r.views,cap+1)
      assert.equal(+x.stored,1+Math.floor(cap/50))
      assert.equal(x.checks,r.computed)
      assert.equal(x.checks,x.stored)
      assert.deepEqual([x.live,x.native,x.warnings,x.strict,x.unresolved],['1','0','1,1,1','0','1,2'])
      assert.equal(+x.ordered,Number(!(trial===732&&probe)))
      assert.equal(+x.points>0,probe)
      const files=loads.filter(t=>t.id===id&&!/^\/units\/(?:uel|url)0001\//.test(t.path))
      assert.deepEqual(files.map(t=>t.path.split('/').at(-1)+'#'+t.reads).sort(),r.actions.split(',').sort())
      const late=tails.filter(t=>t.id===id)
      assert.deepEqual(late.map(t=>t.stream).sort(),['checks','entries','state','views'])
      assert(late.some(t=>+t.rows>0))
      for(const t of late)assert(+t.rows===0?t.first==='-':+t.first>cap)
    }
  })
}

test('T725 isolates the chosen support site and keeps its enabling headquarters',()=>{
  const cases=family('supportProduction')
  const untested=table(684,'operations').filter(r=>r.untested.split(',').includes('factory'))
  const exercised=new Set()
  for(const job of cases.filter(t=>!t.probe)){
    checkIndustryPlan(job)
    const sites=job.sites
    assert.deepEqual(sites.map(t=>t.role),['steady','steady','pause','pause'])
    assert.deepEqual(sites.map(t=>t.x),[562,610,658,706])
    for(const site of sites){
      const support=site.role==='pause'
      if(support){
        assert(untested.some(t=>t.id===site.source))
        assert(!exercised.has(site.source))
        exercised.add(site.source)
      }
      const pair=reduceIndustry({job},site.source)
      assert.deepEqual(pair.map(t=>t.probe),[false,true])
      for(const option of pair){
        assert.equal(syrtisKind(option.id),'industry')
        const {job:small}=generate(option)
        assert.deepEqual(small.sites,support?[sites[0],sites[1],site]:[site])
        assert.equal(small.cap,job.cap)
        assert.throws(()=>generate({...option,short:true}))
      }
    }
    assert.throws(()=>reduceIndustry({job},'uea0000'))
    const drift=structuredClone(job)
    drift.sites[2].rally[0]++
    assert.throws(()=>reduceIndustry({job:drift},sites[2].source),/stale/)
  }
  assert.equal(exercised.size,16)
  const sites=table(725,'sites'),holds=table(725,'holds')
  assert.deepEqual([sites.length,holds.length],[32,240])
  for(const s of sites){
    assert.deepEqual([s.birth,s.firstFocus,s.attach,s.firstGrowth],['13','13','14','15'])
    assert.equal(s.done,s.releasedFocus)
    assert.equal(+s.free,+s.done+1)
    if(!exercised.has(s.source))continue
    const rows=holds.filter(t=>t.source===s.source)
    assert.deepEqual(rows.map(t=>+t.t),Array.from({length:15},(_,i)=>31+i))
    assert(rows.every(x=>x.focus===s.product&&x.parent===s.factory&&x.fraction===s.heldValue))
    assert.equal(s.regrowth,'46')
  }
})

function census(job) {
  const site=job.sites[0]
  const rows=[]
  const mark=(tick,...args)=>rows.push({tick:String(tick),marker:args.join('|')})
  mark(5,'spawn',1,site.source,1,site.x,job.y,job.z)
  for(const x of table(722,'economy').filter(r=>r.branch===site.role)){
    const t=+x.t,product=x.fraction!=='-'
    if(t===5||t%20===0)mark(t,'grant',1000,t===5?1000000:0)
    mark(t,'census',1,site.source,1,false,x.paused,x.focus,1)
    if(product)mark(t,'census',2,site.target,decode(x.fraction)[0],x.underConstruction,false,-1,x.parent)
    mark(t,'frame',product?2:1)
    for(const [tick,id,op]of job.orders)if(tick===t)mark(t,'order',1,id,op,site.target,true)
  }
  mark(job.cap-1,'end')
  return rows
}

test('T722 requires growth and an unbroken factory link through every hold',()=>{
  const job=plan('factoryClearance','pause',false)
  const rows=census(job)
  const inspect=right=>inspectIndustry(job,rows,right,()=>({field:'census'})).summary.sites[0]
  const expected=inspect(rows).reference
  assert(expected.finished&&expected.interrupted)
  assert.deepEqual([expected.firstWork,expected.heldSamples,expected.resumed,expected.complete],[15,15,226,430])
  const broken=structuredClone(rows)
  const sample=broken.find(r=>r.tick==='217'&&r.marker.startsWith('census|2|'))
  sample.marker=sample.marker.replace(/\|1$/,'|2')
  assert(!inspect(broken).candidate.interrupted)
  const stuck=structuredClone(rows)
  for(const row of stuck)if(row.marker.startsWith('census|2|')){
    const fields=row.marker.split('|')
    fields[3]='0'
    row.marker=fields.join('|')
  }
  assert(!inspect(stuck).candidate.finished)
  const changed=structuredClone(job)
  changed.orders[2][0]++
  assert.throws(()=>inspectIndustry(changed,rows,rows),/stale/)
  assert.throws(()=>reduceIndustry({job},'xsb0201'),/one site/)
})

test('T722 requires the right product, socket and all callback points in order',()=>{
  const job=plan('factoryClearance','steady',true)
  const rows=[]
  const emit=(...fields)=>rows.push({tick:'13',marker:fields.join('|')})
  emit('spawn',1,'xsb0201',1,322,job.y,186)
  emit('start',1,2,'FactoryBuild')
  emit('join',2,-2,1,'Attachpoint')
  const {factory,product}=clearanceSlots(false)
  for(const id of [1,2]){
    emit('sample',id,'attach',0,0,0,1,0,0,0)
    if(id===1)emit('angle',id,'attach',0,0,0)
    else emit('lift',id,'attach','absent',0,2)
    for(const slot of id===1?factory:product)emit('point',id,slot,0,0,0,0,0,1)
  }
  assert.equal(clearanceTrace(job,rows).summary.attached,13)
  const mutate=(i,marker)=>rows.with(i,{tick:'13',marker})
  assert.throws(()=>clearanceTrace(job,mutate(2,'join|2|-2|1|attachpoint')))
  assert.throws(()=>clearanceTrace(job,mutate(2,'join|3|-2|1|Attachpoint')))
  assert.throws(()=>clearanceTrace(job,mutate(5,'point|1|12|0|0|0|0|0|1')))
  assert.throws(()=>clearanceTrace(job,rows.slice(0,-1)))
})

test('T726 counts only observed rollout and distinguishes first waypoints from arrival',()=>{
  const job=plan('factoryArrival','steady',true)
  const [steady]=job.sites
  function effects(overrides={}){
    const clearance={attached:13,move:415,detached:415,unblocked:426,east:true,
      releaseReads:[415],clearanceReads:[415,425],arrival:{stable:183},...overrides}
    const industry={reference:{clearance},sites:[{...steady,reference:{finished:true}}]}
    const result={}
    const byStage={release:{rows:1,different:0},motion:{rows:11,different:0}}
    activateIndustry(job,{industry,byStage,points:{}},(unit,operation,stage,scope,counts)=>{result[unit]=counts})
    return result
  }
  assert.deepEqual([effects().xsb0201.rows,effects().xsl0202.rows],[1,12])
  for(const k of ['attached','move','detached','unblocked']){
    const x=effects({[k]:null})
    assert(!x.xsb0201&&!x.xsl0202,k)
  }
  assert(!effects({arrival:{stable:9}}).xsl0202)
  const prefix=table(726,'prefix')
  assert.equal(prefix.length,4)
  for(const p of prefix)for(const key of ['events','state','entries','views','checks'])
    assert.equal(new Set(p[key].split('/')).size,1)
  const approach=table(726,'arrival')
  assert.deepEqual(approach.map(t=>[+t.stop,+t.stablePolls]),[[565,183],[580,168]])
  for(const r of approach){
    assert.deepEqual(decode(r.issued),job.clearance.rally)
    assert.deepEqual(decode(r.getter),[322,36.9140625,191])
    assert(+r.residualIssued<1&&+r.residualGetter>16&&+r.closestGetter<+r.closestIssued)
  }
  assert.equal(approach[0].final,approach[1].final)
  const end=table(726,'contact548')
  assert.equal(end.length,20)
  assert.equal(end.filter(r=>r.worldWXYZ==='-').length,4)
  assert.equal(end.filter(r=>r.exactPreFoot==='true').length,16)
})

test('T731 uses only the screened yard with the default rally and actual attach point',()=>{
  const name='industry-clearance-731-steady-p'
  const pins=table(731,'yard-inputs')
  assert.deepEqual([...Object.values(yardPins),yardMounts].sort(),pins.map(r=>r.sha256).sort())
  assert.throws(()=>yardLab('.',undefined,name),/YARD_FIELD/)
  assert.throws(()=>yardLab('.','syrtis',name),/YARD_FIELD/)
  assert.throws(()=>yardLab('.',undefined,name.replace('731','722')),/Unknown/)
  assert.throws(()=>syrtisKind(name))
  assert(table(731,'syrtis-rejected').every(p=>+p.minimumDepth<+p.requiredDepth))
  assert(table(731,'yard-depth').every(p=>+p.minDepth>=1.5&&+p.propDistance>0))
  for(const job of family('yardClearance')){
    assert.equal(job.layer,'Water')
    assert.equal(job.field,'yard')
    assert.deepEqual(job.orders[0],[12,1,'factory'])
    assert(!job.orders.some(t=>t[2]==='rally'))
    assert.equal(job.cap,950)
  }
  const paired=table(731,'paired')
  const events=table(731,'orders')
  for(const [i,r]of paired.entries()){
    const branch=events.filter(t=>t.branch===r.branch)
    const reads=branch.filter(t=>t.stage==='read'&&t.args.startsWith('1|exit|'))
    const exits=branch.filter(t=>t.stage==='exit')
    assert.deepEqual(reads.map(t=>+t.tick),[13,690+15*i])
    assert.equal(exits.length,2)
    for(const [j,request]of reads.entries()){
      const [,spin,x,y,z]=exits[j].args.split('|').map(Number)
      assert.equal(x,+request.args.split('|')[2])
      assert.notEqual(x,214+5.1)
      assert.deepEqual([spin,x,y,z],[0,219.28160095214844,25,178.52000427246094])
    }
    assert.deepEqual([r.release,r.firstMotion,r.firstExceed,r.unblock].map(Number),
      [690,693,702,703].map(t=>t+15*i))
  }
  assert.equal(paired[0].finalXYZWXYZ,paired[1].finalXYZWXYZ)
})

test('T732 separates commanded death and loss from the four differing shell slots',()=>{
  const pairs=table(732,'paired')
  assert.deepEqual(pairs.map(t=>[t.trigger,+t.kill,+t.birth,+t.done,+t.release]),[
    ['permitted',230,231,1224,1276],['scripted',180,181,1174,1226]])
  const stages=table(732,'pose-stages',true)
  const samples=table(732,'pose-shells',true)
  const differences=table(732,'differences')
  assert.equal(differences.length,16)
  assert.equal(new Set(samples.map(t=>[t.branch,t.id,t.t,t.slot].join('/'))).size,3592)
  for(const s of samples){
    const r=stages[+s.stage-1]
    assert.equal(r.k,s.stage)
    assert(['297','298'].includes(r.g))
    assert.equal(r.slot,s.slot)
    assert.equal(r.parent,'1')
    assert(+s.slot>=3&&+s.slot<=6)
    assert.equal(decode(s.observedXYZForward).length,6)
  }
  for(const x of differences){
    const rows=samples.filter(r=>r.branch===x.branch&&r.id===x.owner&&r.slot===x.slot)
    assert.equal(+x.count,rows.length)
    assert.equal(x.expected,rows[0].observedXYZForward)
    assert.equal(x.firstRow,rows[0].pointRow)
    assert.notEqual(x.measured,x.expected)
  }
  const reads=table(732,'pose-reads')
  for(const p of pairs){
    const rows=reads.filter(t=>t.branch===p.branch)
    assert.deepEqual(rows.map(r=>[r.id,r.selector,+r.t]),[
      ['1','Attachpoint01',39],['2','0',+p.kill],['1','Attachpoint01',+p.release-18]])
    assert.equal(rows[0].xyz,rows[2].xyz)
    assert(rows.every(r=>r.pollMatches.split(',').includes(r.t)))
  }
})
