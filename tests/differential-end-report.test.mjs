import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sha256 } from '../tools/files.mjs'
import { table } from '../tools/differential/tables.mjs'
import { advanceCount, candidateLead, startupCounts } from '../tools/differential/end-report.mjs'

const file=name=>new URL('../spec/reference/fixtures/T616/'+name+'.tsv',import.meta.url)
const rows=name=>table(file(name))

test('T616 binds the run-ahead limit to the individual launch',()=>{
  assert.equal(candidateLead(['--replay','input']),10)
  for(const limit of [1,5,10])assert.equal(candidateLead(['--lead',String(limit)]),limit)
  for(const args of [['--lead','0'],['--lead','-1'],['--lead','11'],['--lead'],
    ['--lead','1','--lead','2'],['--lead=1']])assert.throws(()=>candidateLead(args))
})

test('T616 requires the reviewed diagnostic commands, orders and reports',()=>{
  const closure={profile:'advance-eof',endGame:false,finalAdvance:true}
  const records=[{name:'SetCommandSource'},{name:'Advance',delta:1},{name:'VerifyChecksum'},{name:'Advance',delta:49}]
  const header={armies:[1,2].map(i=>({setup:{ArmyName:'ARMY_'+i,Team:i+1}}))}
  const stream={delta:50,sha256:'x'},reports=[{beat:0,digest:'A'},{beat:50,digest:'B'}]
  const read=fields=>advanceCount({closure,container:{encoding:'raw'},header,records,stream,reports,...fields},
    {replay:'x'},['0 A','50 B'])
  assert.equal(read({}),50)
  for(const bad of [{closure:{...closure,endGame:true}},{closure:{...closure,finalAdvance:false}},
    {header:{armies:header.armies.toReversed()}},{stream:{...stream,delta:49}},
    {stream:{...stream,sha256:'y'}},{container:{encoding:'zstd'}},
    {records:records.with(0,{name:'IssueCommand'})},{records:records.slice(0,-1)},
    {reports:reports.concat(reports)},{reports:[{beat:0,digest:'B'}]}])assert.throws(()=>read(bad))
})

test('T616 resolves only the 28 reviewed reference warning pairs',()=>{
  const prior=rows('startup')
  assert.equal(sha256(readFileSync(file('startup'))),'903d8b7ca242b1c31a9509f3e17ce7bc3294abadd5b9d49749b9f4f0bf272627')
  assert.equal(prior.length,28)
  assert.equal(new Set(prior.map(r=>r.case)).size,28)
  for(const r of prior){
    const source={id:r.case,replaySHA256:r.replaySHA256,writer:{faults:1},reader:{faults:1}}
    assert.deepEqual(startupCounts(source,r.manifestSHA256),[1,1])
    assert.deepEqual(startupCounts(source,'different'),[null,null])
    for(const key of ['id','replaySHA256']){
      assert.deepEqual(startupCounts({...source,[key]:'different'},r.manifestSHA256),[null,null])
    }
    assert.deepEqual(startupCounts({...source,reader:{faults:2}},r.manifestSHA256),[1,null])
  }
})

test('T616 limiting the producer changes only unconsumed views in the two controlled reads',()=>{
  const pilot=rows('pilot'),original=rows('control')
  assert.equal(pilot.length,4)
  const ordinary=pilot.filter(t=>t.batch==='ordinary')
  assert.deepEqual(ordinary.map(t=>t.case),['personal-494-uel0001-retry-a','personal-494-uel0001-retry-p'])
  for(const [i,x]of ordinary.entries()){
    const y=pilot.find(t=>t.batch==='constrained'&&t.case===x.case)
    assert.deepEqual([x.observedLead,x.observedViews,x.observedEntries],['10','10','100'])
    assert.deepEqual([y.observedLead,y.observedViews,y.observedEntries],['1','1','10'])
    assert.deepEqual([x.sourceViews,x.sourceEntries],i===0?['9','90']:['4','40'])
    for(const k of Object.keys(x)){
      if(!['batch','observedLead','observedViews','observedEntries'].includes(k))assert.equal(x[k],y[k],k)
    }
    assert.deepEqual([x.strict,x.suffix,x.missing,x.unknown,x.extraFaults,x.unresolved],['0','1','0','0','0','2'])
    assert.equal(+x.final,+x.advances+2)
    assert.equal(+x.states,+x.final+1)
    assert.equal(+x.views,+x.states)
    if(i===0)for(const r of original){
      assert.deepEqual([x.replay,x.advances,x.final,x.states,x.checks,x.views,x.entries],
        [r.recording_sha256,r.advances,r.final_consumed,r.states,r.checks,r.consumed_views,r.consumed_entries])
      assert.deepEqual([x.stateSHA256,x.checkSHA256,x.viewSHA256,x.entrySHA256],
        [r.states_lf_sha256,r.checks_lf_sha256,r.consumed_views_lf_sha256,r.consumed_entries_lf_sha256])
    }
  }
})

test('T616 retains each strict verdict and all missing reports alongside the consumed stream evidence',()=>{
  const original=table(new URL('../spec/reference/fixtures/T614/recordings.tsv',import.meta.url))
  const strict=JSON.parse(readFileSync(new URL('../spec/reference/fixtures/T614/sim-120.json',import.meta.url))).comparison
  const records=rows('consumed')
  assert.equal(sha256(readFileSync(file('consumed'))),'6dfeb26068589221e58fa78dd3033e1e0cfc6cfc4c0df159849a9de00faf8043')
  assert.equal(records.length,1918)
  const byId=new Map(original.map(t=>[t.id,t]))
  const counts={strict:0,suffix:0,missing:0}
  let longer=0
  const fields=['states','checks','views','entries']
  const totals=[0,0,0,0],extra=[0,0]
  for(const r of records){
    const t=byId.get(r.case)
    assert(t,r.case)
    byId.delete(r.case)
    assert.equal(r.replay,t.replaySHA256)
    assert.equal(r.strict,t.strict)
    assert.equal(+r.final,+r.advances+2)
    assert.equal(+r.states,+r.final+1)
    assert.equal(+r.views,+r.states)
    assert.equal(+r.checks,Math.floor(+r.final/50)+1)
    for(const [i,k]of fields.entries()){
      totals[i]+=+r[k]
      assert(+r[k]>=+(k==='views'?t.states:t[k]))
    }
    for(const k of ['manifest','stateSHA256','checkSHA256','viewSHA256','entrySHA256'])
      assert.match(r[k],/^[a-f0-9]{64}$/)
    assert.deepEqual([r.unknown,r.extraFaults,r.unresolved],['0','0','2'])
    assert.equal(+r.missing,+t.checks- +t.stored)
    for(const side of ['source','observed']){
      assert.equal(+r[side+'Lead'],10)
      assert(+r[side+'Views']>=0 && +r[side+'Views']<=10)
    }
    const views=+r.observedViews- +r.sourceViews
    const entries=+r.observedEntries- +r.sourceEntries
    extra[0]+=Math.abs(views)
    extra[1]+=Math.abs(entries)
    if(+r.missing){
      counts.missing++
      assert.equal(r.reasons,'missing reports')
      assert.equal(r.strict+r.suffix,'00')
    }else if(r.strict==='1'){
      counts.strict++
      assert.deepEqual([views,entries,r.reasons,r.suffix],[0,0,'no view suffix','0'])
    }else{
      counts.suffix++
      assert.deepEqual([r.reasons,r.suffix],['-','1'])
      assert.notEqual(views,0)
      assert(views*entries>=0)
      if(views<0)longer++
    }
  }
  assert.equal(byId.size,0)
  assert.deepEqual(counts,{strict:24,suffix:1884,missing:10})
  assert.equal(longer,3)
  assert.deepEqual(totals,[956999,20494,956999,12331528])
  assert.equal(counts.strict,strict.strict)
  assert.deepEqual(extra,[strict.metrics.views.tailDifferences,strict.metrics.entries.tailDifferences])
})
