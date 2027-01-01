import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout } from 'node:timers/promises'
import { withStableKit } from '../tools/differential/stable-kit.mjs'
import { runSeries } from '../tools/differential/candidate.mjs'
import { repeat } from '../tools/differential/repeat.mjs'
import { table } from '../tools/differential/tables.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'

function temporary(t) {
  const dir=mkdtempSync(join(tmpdir(),'faf-group-'))
  t.after(()=>rmSync(dir,{force:true,recursive:true}))
  mkdirSync(join(dir,'content'))
  const file=join(dir,'content','sample')
  writeFileSync(file,'original')
  return {dir,file}
}

test('one installation check before and after both runs, repeated on a fresh invocation',async t=>{
  const {dir}=temporary(t)
  const log=[]
  for(let i=0;i<2;i++){
    const result=await withStableKit(dir,()=>log.push('scan'),async (scan,stable)=>{
      assert.equal(scan,1+4*i)
      for(const item of ['first','second']){stable();log.push(item)}
      return 'ok'
    })
    assert.equal(result,'ok')
  }
  assert.deepEqual(log,['scan','first','second','scan','scan','first','second','scan'])
})

test('a restored file in a nested directory invalidates the group',async t=>{
  const {dir,file}=temporary(t)
  const verify=()=>assert.equal(readFileSync(file,'utf8'),'original')
  await assert.rejects(withStableKit(dir,verify,async (_,stable)=>{
    writeFileSync(file,'temporary')
    writeFileSync(file,'original')
    await setTimeout(35)
    stable()
  }),/Installation changed/)
  verify()
})

test('failed opening, playback or closing checks do not release the result',async t=>{
  const {dir}=temporary(t)
  for(const expected of [['open'],['open','run'],['open','run','close']]){
    const seen=[]
    const step=what=>{seen.push(what);if(what===expected.at(-1))throw new Error('stop '+what)}
    await assert.rejects(withStableKit(dir,()=>step(seen.length?'close':'open'),
      async ()=>step('run')),new RegExp('stop '+expected.at(-1)))
    assert.deepEqual(seen,expected)
  }
})

test('grouped mode rejects offline comparisons, overlays and per-batch providers',async()=>{
  await assert.rejects(repeat({grouped:true}),/requires rerun/)
  for(const key of ['kit','layer','pin','bin','quarantine']){
    const batch={cases:[],work:'work',out:'out',[key]:true}
    await assert.rejects(runSeries({batches:[batch],kit:'kit',pin:'1'.repeat(64),bin:'tools'}),/grouped batch option/)
  }
})
const load=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const totals=(rows,fields)=>fields.map(k=>rows.reduce((n,r)=>n+Number(r[k]),0))

test('T651 checks both batch modes against the same recordings',()=>{
  const cases=load('T651/paired'),baseline=load('T639/recordings')
  assert.equal(cases.length,4)
  assert.equal(new Set(cases.map(t=>t.case)).size,4)
  assert.deepEqual(totals(cases,['markers']),[7465])
  assert.deepEqual(cases.map(t=>[+t.baseViews,+t.groupViews,+t.baseEntries,+t.groupEntries]),
    [[19,21,954,1048],[23,16,1138,809],[23,23,58,58],[22,22,55,55]])
  for(const r of cases){
    const row=baseline.find(t=>t.id===r.case)
    assert(row)
    assert.equal(r.replay,row.replaySHA256)
    assert.equal(r.cap,row.cap)
    assert.equal(r.markers,row.markers)
    for(const k of ['state','checks','views','entries','events','order'])assert.match(r[k],/^[0-9a-f]{64}$/)
  }
})

test('T654 rejects a missing end marker on either side',()=>{
  const complete=[{tick:'3199',marker:'end'}],job={kind:'industry',cap:3200}
  for(const r of load('T654/cuts')){
    const cut=[{tick:r.tick,marker:'point|3|43|146.'}]
    for(const [a,b]of [[cut,complete],[complete,cut]])assert.throws(()=>compareEvents(job,a,b),/missing end event/)
  }
})

test('T654 preserves both short attempts and the full industry replay streams',()=>{
  const rows=load('T654/trials'),cuts=load('T654/cuts')
  assert.deepEqual(totals(rows,['states','checks','views','entries','markers']),
    [22108,450,22108,446044,499188])
  assert.equal(rows.length,8)
  assert.equal(new Set(rows.map(r=>r.id)).size,8)
  const prior=load('T639/recordings')
  for(const r of rows){
    const p=prior.find(t=>t.id===r.id)
    assert(p)
    assert.equal(r.replaySHA256,p.replaySHA256)
    assert.equal(r.scriptSHA256,p.scriptSHA256)
    assert.equal(r.pin,'932f47521000a8becbfbd7c6dd5d810820f9f8a56f9317f560d648c1f18d52e6')
    assert.equal(+r.end,+p.cap-1)
    assert.equal(r.views,p.states)
    for(const k of ['states','checks','entries','markers'])assert.equal(r[k],p[k])
    for(const k of ['state','check','view','entry','events'])assert.match(r[k+'SHA256'],/^[0-9a-f]{64}$/)
  }
  assert.deepEqual(cuts.map(r=>[+r.attempt,r.id,+r.tick,+r.equalPrefix,+r.freshBytes]),
    [[1,'industry-advance-shield-p',2660,4735485,5081071],
     [2,'industry-advance-air-p',2700,13198334,14847914]])
  for(const r of cuts){
    const t=rows.find(t=>t.id===r.id)
    assert.equal(+r.equalPrefix+1,+r.bytes)
    assert.equal(r.freshSHA256,t.eventsSHA256)
    assert.notEqual(r.interruptedSHA256,r.freshSHA256)
    assert.notEqual(r.interruptedLogSHA256,r.freshLogSHA256)
  }
})
