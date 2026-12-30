import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'

const path=s=>new URL('../spec/reference/fixtures/T'+s,import.meta.url)
const rows=s=>table(path(s+'.tsv'))
const total=(list,key)=>list.reduce((a,v)=>a+Number(v[key]),0)
const exact=(r,keys)=>{for(const k of keys.split(' ')) assert.equal(+r[k],0,k)}

test('T436 and T439 compare complete natural recordings with original stored report gaps',()=>{
  const recorded=[...rows('436/coverage'),...rows('439/coverage')]
  assert.equal(new Set(recorded.map(r=>r.field)).size,13)
  for(const [set,edition,cases] of [[436,97,['S20','S21']],[436,98,[]],[439,98,['S24']]]){
    const installed=rows(set+'/sim-'+edition)
    assert.deepEqual(installed.filter(r=>!+r.readerMatch).map(r=>r.case),cases)
    assert.equal(installed.length,rows(set+'/coverage').length)
    for(const t of installed){
      const source=recorded.find(s=>s.case===t.case)
      assert.equal(+source.natural,1)
      assert.equal(source.nativeSHA256,t.recordingSHA256)
      assert.equal(+t.referenceEnd+1,+t.states)
      assert.equal(Math.floor(+t.referenceEnd/50)+1,+t.checks)
      assert.equal(t.missingReports,({S20:'20650',S35:'14350'})[t.case]??'-')
      if(!cases.includes(t.case)){
        exact(t,'stateDiff stateMissing checkDiff checkMissing counterDifferences')
        assert.equal(t.matchedBeatResult,t.referenceResults)
      }
    }
  }
  const next=rows('436/sim-98')
  assert.deepEqual(['states','checks','referenceResults','storedReports'].map(k=>total(next,k)),[159240,3189,36,3188])
  const earlier=rows('436/sim-97').filter(t=>t.firstState!=='-')
  assert.deepEqual(earlier.map(r=>[+r.firstState,+r.stateDiff,+r.stateMissing]),[[19571,923,170],[24737,11475,0]])
  for(const arm of rows('438/trials')){
    assert.equal(arm.recordingSHA256,rows(arm.source+'/sim-97').find(r=>r.case===arm.case).recordingSHA256)
    assert.equal(arm.readerMatch,'1')
    assert.equal(arm.layer,'all438')
  }
})

test('T440 and T447 retain the screened file receipts and distinguish full interventions from installed runs',()=>{
  for(const [folder,index] of [['440','S30-30262-pins'],['447','pins']]){
    for(const {file,bytes,sha256} of rows(folder+'/'+index)){
      assert.match(file,/^[a-zA-Z0-9-]+\.(tsv|md)$/)
      const body=readFileSync(path(folder+'/'+file),'utf8').replaceAll('\r\n','\n')
      const original=file.endsWith('.md')?body.trimEnd()+'\r\n':body
      assert.equal(Buffer.byteLength(original),+bytes,file)
      assert.equal(hash('sha256',original),sha256,file)
    }
  }
  const [trial,installed]=rows('440/S30-30262-ordinary')
  assert.equal(trial.replaySHA256,installed.replaySHA256)
  assert.deepEqual([trial.variant,+trial.firstState,+trial.firstCheck],['full435-sim97',30262,30300])
  assert.deepEqual([installed.variant,+installed.sameReaderSync,+installed.matchedTimedResults],['sim98',1,8])
  const inputs=rows('447/url0402-265-foot-inputs')
  assert.equal(new Set(inputs.map(r=>r.slot)).size,22)
  const s24=rows('439/sim-98').find(r=>r.case==='S24')
  const arms=rows('447/S24-15022-interventions-all')
  const removals=rows('447/S24-15022-retirement-all')
  const [ref,prior,flight,feet,early]=arms
  assert.deepEqual(arms.map(r=>r.variant),['reference','sim98','flight447','feet447','early447'])
  assert.deepEqual([s24.firstState,s24.firstCheck,s24.stateDiff,s24.stateMissing,s24.checkDiff,s24.checkMissing],
    ['15022','15150','3194','1090','64','22'])
  for(const a of [prior,flight]){
    assert.equal(a.firstState,s24.firstState)
    assert.equal(a.firstCheck,s24.firstCheck)
    assert.equal(a.unequalStates,s24.stateDiff)
    assert.equal(a.matchedTimedOutcomes,'0')
    assert.deepEqual(removals.filter(r=>r.variant===a.variant).map(r=>+r.removed),[15022,15022])
  }
  for(const a of [feet,early]){
    assert.equal(a.matchedTimedOutcomes,'6')
    exact(a,'unequalStates missingStates unequalChecks missingChecks')
    assert.equal(a.readerSyncSHA256,ref.readerSyncSHA256)
    assert.deepEqual(removals.filter(r=>r.variant===a.variant).map(r=>+r.removed),[15028,15154])
  }
  for(const k of ['readerStateSHA256','readerCheckSHA256','lanesSHA256'])assert.equal(feet[k],ref[k])
})

test('T443 ties the four additional native reports to fresh recordings only',()=>{
  const native=rows('443/native'),stored=rows('443/reports'),installed=rows('443/sim-98')
  assert.equal(new Set(native.map(r=>r.replaySHA256)).size,16)
  for(const [batch,n]of [['T425',62],['T443',66]]){
    const cases=native.filter(r=>r.batch===batch)
    assert.equal(total(cases,'computed'),66)
    assert.equal(total(cases,'stored'),n)
    for(const c of cases){
      const reports=stored.filter(r=>r.replaySHA256===c.replaySHA256)
      assert.equal(reports.length,+c.computed)
      assert.equal(reports.filter(r=>r.stored!=='-').length,+c.stored)
      if(batch==='T443'){
        const score=installed.find(r=>r.id===c.id)
        assert.equal(score.replaySHA256,c.replaySHA256)
        assert.equal(score.manifestSHA256,c.manifestSHA256)
        exact(score,'badStates badChecks badViews badEntries badEvents')
      }
    }
  }
  assert.deepEqual(['states','checks','reports','entries','strict'].map(k=>total(installed,k)),[2928,66,66,44034,1])
})
