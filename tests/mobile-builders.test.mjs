import test from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { sha256 } from '../tools/files.mjs'
import { actorLab, matchSeed, stem } from '../tools/differential/actor-lab.mjs'
import { generate, familyCases, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { mobileRoster } from '../tools/differential/mobile-builders.mjs'
import { mobileSummary } from '../tools/differential/mobile-observations.mjs'
import { activation } from '../tools/differential/report.mjs'

const cases=familyCases('mobileBuilders')
const jobs=cases.map(c=>generate(c).job)
const [ordinary,probe]=jobs

test('T605 pins group/arm order, T113 inputs, routes, support and distinct products',()=>{
  assert.deepEqual(cases,[...familyCases('mobilePilot'),...familyCases('mobileRest')])
  assert.equal(jobs.length,22)
  assert.equal(sha256(jobs.map(j=>j.id+' '+j.digest).join('\n')),
    'c6214c39547de52eb0c529c249f67a097e19b2483e44e22d87912d8b14bb31a4')
  const repo=resolve(import.meta.dirname,'..')
  const trial=table(resolve(repo,'spec/reference/fixtures/T113/inputs.tsv')).find(r=>r.trial==='03-clock-33')
  const {files}=actorLab(repo,'flat',ordinary.id)
  assert.deepEqual(files,{'match.lua':trial.match,[stem+'.scmap']:trial.field,
    [stem+'_scenario.lua']:trial.scenario,[stem+'_save.lua']:trial.save})
  for(const [i,j] of jobs.entries()) {
    assert.deepEqual([j.group,j.probe,j.cap,j.build,matchSeed(j.id),j.seed],[1+(i>>1),!!(i%2),360,10,9821,9821])
    assert.deepEqual(j.supports.map(s=>s.spawn),j.group<5?[[56,16,104]]:[[48,16,96],[48,16,116]])
    assert.equal(j.lanes.length,j.group===1?3:4)
    const {script}=generate(cases[i])
    assert.equal(script.includes('GetBoneDirection'),j.probe)
    assert.match(script,/if allowed and valid then IssueBuildMobile\(\{u\},l.site,l.product,\{\},false\)/)
    assert.doesNotMatch(script,/IssueGuard|GetPositionXYZ\(-1\)|GetBoneDirection\(-1\)/)
    for(const l of j.lanes) {
      assert.deepEqual(l.spawn,[52+24*l.lane,16,96])
      assert.deepEqual(l.site,[56+24*l.lane,16,96])
      assert(l.range>=4)
      for(const r of l.route) {
        assert.equal(r.localXYZ_WXYZ.split(' ').length,7)
        assert(r.slot>=0&&r.parent<r.slot)
      }
    }
  }
  for(const bad of [{id:probe.id},{probe:1},{group:0},{group:11},{field:'slope'},{seed:4},{cap:361}])
    assert.throws(()=>generate({...cases[0],...bad}))
})

test('T605 separates generator gaps, T598 coverage, Air helpers and XEL0209 radar',()=>{
  const {lanes,prior,excluded}=mobileRoster()
  assert.equal(lanes.filter(l=>l.product.endsWith('b1101')).length,42)
  assert.equal(lanes.filter(l=>l.id.includes('_')).length,25)
  assert.equal(lanes.filter(l=>l.rate5!==l.rate9).length,4)
  assert.equal(lanes.flatMap(l=>l.opening).length,23)
  assert.deepEqual(lanes.filter(l=>l.alternate.length).map(l=>l.id),['xsl0208','xsl0309'])
  assert.deepEqual(lanes.filter(l=>l.origins.includes(-1)).map(l=>l.id),['ual0105','ual0208','ual0309'])
  assert.deepEqual(prior.map(l=>l.prior),['T312:uab1101','T308:urb1101','T594:url0402-assisted'])
  assert.equal(excluded.length,7)
  assert.equal(excluded.flatMap(l=>l.products.split(',')).length,10)
  const r=lanes.at(-1)
  assert.deepEqual([r.group,r.lane,r.id,r.product,r.arm,r.route.map(p=>p.slot)],
    [11,4,'xel0209','ueb3101',[0,6,0],[0,6,8,14]])
})

// Synthetic markers with deliberately non-consecutive entity IDs.
function samples(job) {
  const rows=[]
  let t=5
  const mark=(...v)=>rows.push({tick:String(t),marker:v.join('|')})
  for(const [i,s] of job.supports.entries())mark('spawn',6+i,s.id,1,...s.spawn,0,'Land')
  for(const l of job.lanes)mark('spawn',20+l.lane*2,l.id,1,...l.spawn,l.rate5,'Land')
  for(;t<job.cap-1;t++) {
    if(t===10)for(const l of job.lanes)
      mark('build',20+l.lane*2,l.lane,l.product,...l.site,l.rate9,true,true,true)
    mark('bank',200,300,4,5,1,2)
    for(const [i] of job.supports.entries())mark('support',6+i,1000)
    for(const l of job.lanes) {
      const id=20+l.lane*2,product=50+l.lane
      const active=t>=12&&t<16
      const state=t<12?[-1,'-',-1,'-','-','-','-','-','-','-']:
        [product,l.product,1,l.site[0]+0.5,16,96.5,Math.min(1,(t-12)/4),active,600,'-']
      mark('work',id,l.lane,t<9?l.rate5:l.rate9,active,active?product:-1,Number(t>=12),...state)
      if(!job.probe)continue
      mark('pose',id,...l.spawn,1,0,0,0)
      const seconds=t<11||t>17?0:1
      mark('clock',id,false,...(l.arm.length?[0,0]:['-','-']),...(l.alternate.length?[0,0]:['-','-']),
        ...(l.opening.length?[seconds,1,seconds,t<17?1:-1]:['-','-','-','-']))
      for(const p of l.route)mark('point',id,p.slot,...l.spawn,0,0,1)
    }
  }
  mark('end')
  return rows
}
const a=samples(ordinary),p=samples(probe)
const edit=(rows,prefix,change)=>rows.map(r=>{
  if(!r.marker.startsWith(prefix))return r
  const v=r.marker.split('|')
  change(v,+r.tick)
  return {...r,marker:v.join('|')}
})

test('T605 attributes positive work before the clear-focus completion and observes clocks separately',()=>{
  assert.equal(commonDifference(ordinary,a,p),null)
  const events=compareEvents(probe,p,p)
  const facts=events.mobileBuilders.reference.lanes
  assert.deepEqual(facts.map(f=>f.entity),['22','24','26'])
  for(const f of facts) {
    assert.deepEqual([f.firstSight,f.firstPositive,f.firstProgress,f.completion],[12,13,13,16])
    assert.deepEqual([f.growth,f.attributed,f.status],[4,3,'complete'])
  }
  const c=facts[1].clock
  assert.deepEqual([c.arm.samples,c.alternate.absent,c.advance,c.reverse,c.holdWithRate],[354,354,1,1,351])
  assert.equal(activation({job:probe,events}).length,0)
  assert.equal(activation({job:probe,events},true).length,10)
  const last=jobs.at(-1),r=samples(last)
  assert.equal(compareEvents(last,r,r).mobileBuilders.reference.lanes[3].product,'ueb3101')
})

test('T605 isolates the first unequal slot, controller and previous reading without work differences',()=>{
  const q=edit(p,'point|24|12|',(v,t)=>{if(t===17)v[4]='16.000001'})
  const events=compareEvents(probe,p,q)
  const d=events.first
  assert.deepEqual([d.tick,d.stage,d.field,d.entity,d.id,d.lane,d.slot,d.path,d.previous.tick],
    [17,'point','y','24','uel0105',2,12,[0,3,4,5,12],'16'])
  assert.match(d.input.clock,/^clock\|24\|/)
  assert.equal(events.points['uel0105/12'].different,1)
  assert.equal(commonDifference(ordinary,a,q),null)
  const altered=edit(q,'work|24|',(v,t)=>{if(t===14)v[13]='0.6'})
  const mismatch=commonDifference(ordinary,a,altered)
  assert.deepEqual([mismatch.tick,mismatch.field,mismatch.lane,mismatch.id],[14,'fraction',2,'uel0105'])
  const shifted=compareEvents(probe,p,altered)
  assert.deepEqual(Object.values(shifted.mobileBuilders.builders).map(c=>c.different),[0,1,0])
})

test('T605 rejects equal but idle, ambiguous, unfocused, replaced, shared and off-site evidence',()=>{
  const absent=['-1','-','-1','-','-','-','-','-','-','-']
  for(const [status,update] of Object.entries({
    ambiguous:v=>v.splice(6,11,'2',...absent),
    unobserved:v=>v.splice(6,11,'0',...absent),
    stalled:v=>{v[13]='0';v[14]='true'},
    unattributed:v=>{v[5]='-1'},
    replaced:(v,t)=>{if(t>=15)v[7]='77'},
    shared:v=>{v[16]='88:uea0003'},
    'wrong-site':v=>{v[10]='80'},
    'wrong-army':v=>{v[9]='2'},
    lost:(v,t)=>{if(t===358)v.splice(6,11,'0',...absent)}
  })) {
    const r=edit(a,'work|22|',(v,t)=>{if(t>=12)update(v,t)})
    const events=compareEvents(ordinary,r,r)
    assert.equal(events.mobileBuilders.reference.lanes[0].status,status)
    assert.deepEqual(activation({job:ordinary,events}).map(e=>e.state),['unobserved','matched','matched'])
  }
  const denied=edit(edit(a,'work|22|',v=>v.splice(6,11,'0',...absent)),'build|22|',v=>{v[9]=v[10]='false'})
  assert.equal(compareEvents(ordinary,denied,denied).mobileBuilders.reference.lanes[0].status,'placement-rejected')
})

test('T605 rejects dropped, duplicated and reordered markers, tampered plans and spurious issue credit',()=>{
  const at=p.findIndex(r=>r.marker.startsWith('point|24|3|'))
  const changed=structuredClone(p)
  changed.splice(at,2,changed[at+1],changed[at])
  for(const q of [p.toSpliced(at,1),p.toSpliced(at,0,p[at]),changed,
    edit(p,'build|22|',v=>{v[9]='false'}),edit(p,'point|22|',v=>{v[3]='NaN'})])
    assert.throws(()=>compareEvents(probe,p,q))
  const modified=structuredClone(probe)
  modified.lanes[0].id='url0105'
  assert.throws(()=>compareEvents(modified,p,p))
})

test('T605 keeps missing reads and failed clocks distinct from equal zero values',()=>{
  const missing=edit(p,'point|24|12|',v=>v.fill('-',3))
  const errors=edit(missing,'clock|24|',(v,t)=>{if(t===15)v.fill('error',7)})
  const events=compareEvents(probe,errors,errors)
  const builder=events.mobileBuilders.candidate.lanes[1]
  assert.equal(builder.clock.opening.errors,1)
  assert.equal(builder.clock.opening.samples,353)
  assert.equal(builder.missing[12],354)
  assert.equal(events.points['uel0105/12'],undefined)
  assert.equal(activation({job:probe,events},true).filter(e=>e.state==='unobserved').length,1)
  const changed=compareEvents(probe,p,missing)
  assert.equal(changed.points['uel0105/12'].different,354)
  assert.equal(changed.first.field,'x')
})

test('T605 reports a neutral paired scope separately from untested and non-neutral work',()=>{
  const trials=[{job:ordinary,events:compareEvents(ordinary,a,a),live:true},
    {job:probe,events:compareEvents(probe,p,p),live:true}]
  const pair={ordinary:ordinary.id,probe:probe.id,sameLiveBehavior:true}
  const summary=mobileSummary(trials,[pair])
  assert.deepEqual([summary.eligible,summary.attempted,summary.matchedComplete,summary.actors.at(-1).status],
    [43,3,3,'untested'])
  assert.equal(mobileSummary(trials,[{...pair,sameLiveBehavior:false}]).matchedProgress,0)
  assert.equal(mobileSummary(trials.slice(1),[pair]).actors[0].status,'missing-arm')
})
