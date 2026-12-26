import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

const expected=[['A29',1100],['A52',91],['A07',2],['A28',2]]
const read=(id,name)=>{
 const file=join(import.meta.dirname,id.toLowerCase()+'-'+name+'.tsv')
 const [header,...body]=readFileSync(file,'utf8').trimEnd().split(/\r?\n/).map(row=>row.split('\t'))
 return body.map(row=>{
   assert.equal(row.length,header.length)
   return Object.fromEntries(header.map((k,i)=>[k,row[i]]))
 })
}
const data=expected.map(([id])=>Object.fromEntries(['requests','actors','reads','observed','statuses','logged',
 'model-queries','prior','lookups','controls','targets','order','error-order','sequence'].map(k=>[k,read(id,k)])))
const unique=rows=>{assert.equal(rows.length,1);return rows[0]}
const same=(a,b)=>a.model===b.model&&a.selector===b.selector
const counted=rows=>rows.reduce((sum,row)=>sum+Number(row.calls),0)
function census(all){
 const seen=[]
 for(const [i,[id,n]] of expected.entries()){
   const d=all[i],obs=unique(d.observed)
   assert.deepEqual([obs.case,+obs.errors,+obs.unresolved,+obs.invalid],[id,n,0,0])
   assert.equal(+unique(d.statuses.filter(x=>x.status==='error')).count,n)
   assert.equal(+unique(d.statuses.filter(x=>x.status==='miss')).count,+obs.ordinary_misses)
   assert.equal(d.order.filter(x=>x.reader==='selector').length,n)
   assert.equal(counted(d.requests),n)
   assert.equal(counted(d.logged),n)
   const sequence=d['error-order'].map(({group})=>d.requests[Number(group)-1])
   assert.equal(sequence.length,n)
   for(const r of d.requests){
     assert.equal(r.status,'error')
     assert.equal(r.case,id)
     assert.equal(sequence.filter(x=>x===r).length,+r.calls)
     const owner=unique(d.actors.filter(a=>a.model===r.model))
     assert.deepEqual([r.unit,r.control],[owner.unit,owner.test])
     for(const role of ['reader','t16-plain','observer']){
       const access=unique(d.reads.filter(a=>a.role===role&&a.model===r.model))
       assert(access.source==='sim-26'&&Number(access.reads)>0)
     }
     const old=d.prior.filter(t=>same(t,r))
     const fresh=d['model-queries'].filter(t=>same(t,r))
     const controls=d.lookups.filter(t=>same(t,r))
     const earlier=seen.find(t=>same(t,r))
     if(old.length){
       assert.equal(fresh.length+controls.length,0)
       for(const row of old){
         assert.deepEqual([row.case,row.unit,row.control],[id,r.unit,r.control])
         if(row.source.startsWith('T59/')){
           assert(earlier)
           assert.deepEqual([row.source,row.source_case,row.index,row.status],
             ['T59/'+earlier.id.toLowerCase()+'-model-queries.tsv',earlier.id,earlier.index,'hit'])
         }
       }
       if(earlier)assert(old.some(row=>row.source_case===earlier.id&&row.source.startsWith('T59/')))
       continue
     }
     assert(!earlier)
     const q=unique(fresh)
     assert.equal(q.status,'hit')
     assert(/^(0|[1-9]\d*)$/.test(q.index)&&+q.index<+owner.bound)
     assert.equal(controls.length,2)
     assert.equal(unique(d.targets.filter(t=>same(t,r))).index,q.index)
     for(const provider of ['sim-26','reference']){
       const lookup=unique(controls.filter(t=>t.provider===provider))
       const hit=provider==='reference'
       assert.deepEqual([lookup.test,lookup.unit,lookup.api,lookup.arg,lookup.status,lookup.index,lookup.logged,lookup.calls],
         [r.control,r.unit,'cfunc_EntityIsValidBoneL','2',hit?'hit':'miss',hit?q.index:'-',String(hit),'1'])
       for(const observer of ['true','false']){
         const arm=unique(d.controls.filter(c=>c.test===r.control&&c.provider===provider&&c.observer===observer))
         assert.equal(arm.recording_sha256,owner.recording_sha256)
         assert.equal(arm.validity,observer==='true'?String(hit):'-')
       }
     }
   }
   for(const row of [...d.prior,...d.lookups,...d['model-queries']])assert(d.requests.some(t=>same(t,row)))
   for(const q of d['model-queries'])seen.push({...q,id})
 }
 return seen
}
test('Rebuild the ordered four-case census from the published rows',()=>{
 const newlyMeasured=census(data)
 const requests=data.flatMap(d=>d.requests),controls=data.flatMap(d=>d.controls)
 assert.equal(new Set(requests.map(r=>r.model+'\t'+r.selector)).size,27)
 assert.equal(new Set(requests.map(r=>r.unit)).size,22)
 assert.equal(newlyMeasured.length,17)
 assert.equal(new Set(newlyMeasured.map(r=>r.model)).size,15)
 assert.equal(counted(requests.filter(r=>newlyMeasured.some(q=>same(q,r)))),432)
 assert.equal(counted(requests.filter(r=>r.log_actor==='-')),117)
 assert.equal(counted(requests),1195)
 assert.equal(controls.length,20)
 assert.equal(controls.filter(r=>r.exit==='1').length,8)
 assert.equal(data.reduce((n,d)=>n+Number(unique(d.observed).rows),0),19833704)
 assert.equal(data.reduce((n,d)=>n+Number(unique(d.observed).ordinary_misses),0),6554)
})
const mutations={
 'duplicate an observed actor':d=>d[0].actors.push(d[0].actors[0]),
 'erase a positive read':d=>d[0].reads[0].reads='0',
 'classify a negative test as a failure':d=>d[0].requests[0].status='miss',
 'cross histories':d=>[d[2],d[3]]=[d[3],d[2]],
 'transfer an actor between histories':d=>d[3].requests[0].case='A07',
 'cite a different slot for the same repeated pair':d=>d[1].prior.find(t=>t.source_case==='A29').index='0',
 'duplicate an earlier lookup under the later field':d=>d[1].lookups.push(d[0].lookups.find(t=>t.unit==='uea0104')),
 'use a different model for the same name':d=>d[0].lookups.find(t=>t.selector==='Contrail_Right').model='other',
 'remove the first ordered failure':d=>d[0]['error-order'].shift(),
 'duplicate a measured target':d=>{const x=d.find(e=>e.targets.length);x.targets.push(x.targets[0])},
 'change the validity spelling':d=>d.find(e=>e.lookups.length).lookups[0].selector+='x',
 'probe twice':d=>d.find(e=>e.lookups.length).lookups[0].calls='2',
 'assign an unmeasured slot':d=>d.find(e=>e.lookups.length).lookups.find(r=>r.provider==='sim-26').index='0',
 'swap provider identities':d=>d.find(e=>e.lookups.length).lookups.find(r=>r.provider==='sim-26').provider='reference',
 'change the control replay':d=>d.find(e=>e.controls.length).controls[0].recording_sha256='0'.repeat(64)
}
for(const [name,mutate] of Object.entries(mutations)){
 test('Reject attempts to '+name,()=>{
   const altered=structuredClone(data)
   mutate(altered)
   assert.throws(()=>census(altered),assert.AssertionError)
 })
}
