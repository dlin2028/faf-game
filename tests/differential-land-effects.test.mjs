import test from 'node:test'
import assert from 'node:assert/strict'
import { sha256 } from '../tools/files.mjs'
import { familyCases,generate,table } from '../tools/differential/cases.mjs'
import { commonDifference,compareEvents } from '../tools/differential/compare.mjs'
import { visitEffects } from '../tools/differential/land-effect-observations.mjs'
import { activation } from '../tools/differential/report.mjs'
import { decimal } from './screened-decimal.mjs'

const cases=['landEffects','activeEffects'].flatMap(familyCases)
const samples=cases.map(c=>{
  const {job}=generate(c),rows=[]
  visitEffects(job,({tick,stage,args,bits})=>rows.push({tick,marker:[stage,...args,...bits.map(decimal)].join('|')}))
  return {job,rows}
})
const change=(rows,ordinal,index,value)=>{
  const row=rows[ordinal-1]
  return rows.with(ordinal-1,{...row,marker:row.marker.split('|').with(index,value).join('|')})
}

test('T610 and T611 reproduce both script and event digests with unchanged common observations',()=>{
  const receipts=['T610','T611'].flatMap(t=>table(new URL('../spec/reference/fixtures/'+t+'/reference.tsv',import.meta.url)))
  for(const [i,{job,rows}] of samples.entries()){
    const r=receipts[i]
    assert.deepEqual([job.id,job.digest,rows.length],[r.id,r.scriptSHA256,+r.markers])
    const bytes='tick\tmarker\n'+rows.map(r=>r.tick+'\t'+r.marker+'\n').join('')
    assert.equal(sha256(bytes),r.eventsSHA256,job.id)
    const events=compareEvents(job,rows,rows)
    assert.equal(events.different,0)
    assert.deepEqual(activation({job,events}),[])
    if(!job.probe)continue
    assert.equal(commonDifference(samples[i-1].job,samples[i-1].rows,rows),null)
    const t=events.landEffects.totals
    assert.deepEqual(['draw','group','selected','parent','named','poll','requestOnly']
      .map(k=>t[k]?.rows??0),job.deployment?[141,18,38,74,14,3828,140]:[163,30,55,152,10,0,5])
    const active=activation({job,events},true)
    assert(active.length&&active.every(e=>e.mechanic==='attachment'&&e.state==='matched'))
  }
  for(const patch of [{id:cases[1].id},{deployment:true},{field:'slope'},{probe:1},{cap:180}])
    assert.throws(()=>generate({...cases[0],...patch}))
})

test('T610 distinguishes named calls from selection and contributing parents',()=>{
  const {job,rows}=samples[1]
  const other=change(rows,19,4,'99')
  const events=compareEvents(job,rows,other),d=events.first
  assert.deepEqual([d.tick,d.row,d.id,d.entity,d.field,d.slot,d.choice,d.serial,d.role],
    [5,19,'url0402','1','x',30,'30',6,'selected'])
  assert.deepEqual([d.input.requested,d.input.path],['Exhaust01',[0,30]])
  const {selected,parent,named}=events.landEffects.totals
  assert.deepEqual([selected.different,parent.different,named.different],[1,0,0])
  assert.equal(activation({job,events},true).filter(e=>e.state==='different').length,1)
  for(const [n,k,v] of [[14,6,'Exhaust02'],[18,2,'3'],[20,3,'Exhaust02'],[165,2,'1'],
    [197,2,'0.25'],[198,2,'2'],[199,6,'2'],[200,6,'30'],[207,2,'4']]){
    const bad=change(rows,n,k,v)
    assert.throws(()=>compareEvents(job,bad,bad))
    const mismatch=compareEvents(job,rows,bad)
    assert.equal(mismatch.first.row,n)
    assert(!mismatch.landEffects.aligned)
    assert(!activation({job,events:mismatch},true).some(x=>x.state==='matched'))
  }
  assert.throws(()=>compareEvents(job,rows.toSpliced(19,1),rows))
})

test('T611 separates a poll-only difference, controller changes and actual effect reads',()=>{
  const {job,rows}=samples[3]
  const poll=compareEvents(job,rows,change(rows,48,3,'0'))
  assert.deepEqual([poll.first.tick,poll.first.id,poll.first.stage,poll.first.slot,poll.first.role],
    [5,'url0401','socket',1,'poll'])
  assert(poll.landEffects.aligned)
  assert.deepEqual(poll.first.input.path,[0,1])
  assert.equal(poll.landEffects.totals.poll.different,1)
  assert.equal(poll.landEffects.totals.selected.different,0)
  assert.equal(commonDifference(samples[2].job,samples[2].rows,change(rows,48,3,'0')),null)
  for(const [tick,prefix,k,value] of [[63,'socket|4|34|',2,'33'],[76,'point|8|2|',5,'1'],
    [78,'aim|0|1|1|',5,'-1'],[92,'phase|13|4|',6,'0'],[137,'clock|162|activation|',3,'true']]){
    const n=rows.findIndex(r=>+r.tick===tick&&r.marker.startsWith(prefix))+1
    assert(n,prefix)
    const changed=change(rows,n,k,value)
    assert.equal(compareEvents(job,rows,changed).first.row,n)
    assert.throws(()=>compareEvents(job,changed,changed))
  }
})
