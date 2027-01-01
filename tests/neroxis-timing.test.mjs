import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { reportWindow } from '../tools/neroxis-timing.mjs'

function observation(suite,variant,source){
  const fixture=ext=>new URL('../spec/reference/fixtures/T'+suite+'/'+variant+ext,import.meta.url)
  const receipt=JSON.parse(readFileSync(fixture('.json')))
  const writer=receipt[source]
  const {end,advances,rawHeaderBytes:header,replay:{bytes}}=writer
  const reports=[],checks=[]
  if(suite===602){
    for(const [i,t]of table(fixture('.tsv')).entries()){
      const beat=+t.beat,priorAdvances=+t[source],digest=t.check
      checks.push({beat,digest})
      reports.push({beat,digest,priorAdvances,source:writer.source,offset:header+4+7*priorAdvances+23*i})
    }
  }else{
    for(const r of table(fixture('-live.tsv'))){
      if(+r.beat%50===0)checks.push({beat:+r.beat,digest:r[source+'_check']})
    }
    for(const r of table(fixture('-reports.tsv'))){
      const digest=r[source]
      const a=r[source+'_prior_advances'],offset=r[source+'_offset']
      if(digest==='-'){
        assert.deepEqual([a,offset],['-','-'])
        continue
      }
      reports.push({beat:+r.beat,digest,priorAdvances:+a,source:writer.source,offset:+offset})
    }
  }
  assert.equal(reports.length,writer.stored)
  assert.equal(checks.length,writer.serverChecks)
  return {end,advances,header,bytes,reports,checks}
}

const variants=[
  [531,'default','norush'],[537,'teams','rematch','ffa'],[539,'six'],
  [541,'five','sixseed','open'],[548,'seven','eight'],
  [602,'nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen']
]

test('T634 accounts for 38 native writer receipts while keeping all four final omissions',()=>{
  let count=0,reports=0,maximumLag=0
  const missing=[]
  for(const [suite,...names]of variants){
    for(const name of names)for(const source of ['reference','player']){
      const x=observation(suite,name,source)
      const result=reportWindow(x)
      count++
      reports+=result.stored
      maximumLag=Math.max(maximumLag,result.maximumLag)
      if(!result.complete)missing.push([name,source,result.missing,result.availableLag,result.lastPrior])
    }
  }
  assert.deepEqual([count,reports,maximumLag],[38,10614,93])
  assert.deepEqual(missing,[
    ['teams','reference',8800,7,8763],['teams','player',8800,7,8762],
    ['six','reference',11250,5,11215],['six','player',11250,5,11216]
  ])
})

test('T634 a short interval before the end does not force a missing report',()=>{
  for(const source of ['reference','player']){
    const r=reportWindow(observation(602,'nine',source))
    assert(r.complete)
    assert.deepEqual([r.required,r.lastPrior,r.subsequentAdvances],[17700,17702,2])
    const d=reportWindow(observation(531,'default',source))
    assert(d.complete)
    assert.equal(d.required,6250)
  }
})

test('T634 rejects interior gaps, invalid commands and falsified checks',()=>{
  const x=observation(537,'teams','player')
  const change=fn=>{
    const y=structuredClone(x)
    fn(y)
    assert.throws(()=>reportWindow(y))
  }
  change(t=>{t.reports.splice(10,1);t.bytes-=23})
  change(t=>t.reports[2].beat=50)
  change(t=>t.reports[2].source=1)
  change(t=>t.reports[2].digest='0'.repeat(32))
  change(t=>t.reports[2].offset++)
  change(t=>t.checks.pop())
  change(t=>{t.advances=8899;t.bytes+=7*(8899-x.advances)})
  change(t=>t.reports.at(-1).priorAdvances=t.advances)
  change(t=>{t.reports[1].priorAdvances=149;t.reports[1].offset=t.header+4+7*149+23})
})

test('T634 both fresh games store all checks and preserve the earlier live streams and timed results',()=>{
  const fixture=name=>new URL('../spec/reference/fixtures/T634/'+name,import.meta.url)
  const current=JSON.parse(readFileSync(fixture('writers.json')))
  const expected=[
    ['teams',537,8807,8820,8800,31,16,69840,'53663c4ad8f61baa972220c9f02b773c11ff11c385f4f5e8361622c318f67d18'],
    ['six',539,11255,11267,11252,26,18,88727,'6817e93623cd827c1755fb6fb7b728d2060402b87d8662ceafe9e4a8dbd7983e']
  ]
  assert.equal(current.length,expected.length)
  for(const [i,[variant,suite,end,advances,last,unchanged,maximum,bytes,sha256]]of expected.entries()){
    const before=observation(suite,variant,'player')
    const earlier=JSON.parse(readFileSync(new URL('../spec/reference/fixtures/T'+suite+'/'+variant+'.json',import.meta.url)))
    const row=current[i]
    assert.deepEqual([row.variant,row.suite,row.end,row.advances,row.replay],[variant,suite,end,advances,{bytes,sha256}])
    assert.equal(row.manifestSHA256,'ee0a1f082a6efe31ad91d0a84afcebc2f6fcf0737af3bef804ffa4e817a7f0c9')
    assert.equal(row.header.bytes+row.commands.bytes,bytes)
    assert.equal(row.extraAdvances,advances-before.advances)
    assert.equal(row.states,end+1)
    assert.equal(row.readerStates,end+3)
    assert.equal(row.checks,before.checks.length)
    assert.equal(row.field,earlier.field)
    const prior=earlier.player
    const reader=earlier.readers.playerSelf
    assert.deepEqual([row.writer,row.reader,row.faults.server,row.faults.reader],
      [prior.exeSHA256,reader.exeSHA256,prior.faults,reader.faults])
    assert.deepEqual([row.seed,row.players,row.matchSHA256,row.serverState,row.serverChecks],
      [prior.seed,prior.players,prior.matchSHA256,prior.stateSHA256,prior.checkSHA256])
    assert.deepEqual(row.header,{bytes:prior.rawHeaderBytes,sha256:prior.rawHeaderSHA256})
    for(const source of Object.values(earlier.readers)){
      assert.equal(source.sync.lastBeat,end)
      assert.deepEqual(source.sync.players,row.timings)
    }
    for(const [file,label]of [['state.txt','state'],['checks.txt','check'],['sync.bin','sync'],['lanes.csv','lanes']]){
      assert.equal(row.trace[file].sha256,reader[label+'SHA256'])
    }
    const reports=table(fixture(variant+'.tsv')).map(t=>{
      assert.equal(+t.subsequentAdvances,advances-Number(t.priorAdvances))
      return {source:+t.source,beat:+t.beat,offset:+t.offset,priorAdvances:+t.priorAdvances,digest:t.digest}
    })
    const summary=reportWindow({end,advances,bytes,header:row.header.bytes,checks:before.checks,reports})
    assert.deepEqual(summary,row.timing)
    assert.deepEqual([summary.complete,summary.lastPrior,summary.maximumLag],[true,last,maximum])
    const moved=before.reports.filter((r,j)=>r.offset!==reports[j].offset)
    assert.equal(before.reports.length-moved.length,unchanged)
    assert.equal(row.unchangedPositions,unchanged)
    assert.deepEqual(row.diagnostic,{
      states:{live:row.states,tail:2,differences:0,first:null},
      checks:{live:row.checks,tail:0,differences:0,first:null},
      reports:{total:reports.length,covered:reports.length,missing:[],extra:[],duplicate:[],outOfOrder:[],different:[],wrongSource:[],badTiming:[]}
    })
  }
})
