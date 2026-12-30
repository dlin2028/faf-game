import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'

const path=name=>new URL('../spec/reference/fixtures/T'+name,import.meta.url)
const rows=name=>table(path(name+'.tsv'))

test('A restored plume stream and a matching checksum require separate verification on S28',()=>{
  const [before,plume,both]=rows('458/replay')
  const installed=rows('441/sim-100').find(r=>r.case==='S28')
  for(const a of [before,plume,both]){
    for(const k of ['recordingSHA256','manifestSHA256','states','checks','referenceEnd','referenceResults'])
      assert.equal(a[k],installed[k])
  }
  assert.deepEqual([before.firstState,before.firstCheck,before.matchedBeatResult],['23958','8150','4'])
  for(const a of [plume,both]){
    assert.deepEqual([+a.states,+a.checks,+a.matchedBeatResult,+a.end],[31284,626,8,31283])
    assert.equal(+a.stateDiff+ +a.stateMissing+ +a.counterDifferences,0)
    assert.equal(a.stateRows,a.referenceRows)
    assert.equal(a.checkRows,a.referenceCheckRows)
  }
  assert.deepEqual([plume.groups,plume.firstCheck,+plume.checkDiff,+plume.verifiedReports],['341','8150',1,625])
  assert.equal(plume.stateSHA256,both.stateSHA256)
  assert.equal(plume.syncSHA256,both.syncSHA256)
  assert.notEqual(plume.checksSHA256,both.checksSHA256)
  assert.deepEqual([both.groups,both.positiveReads,both.firstCheck,+both.desyncs,+both.verifiedReports],
    ['341,411','1,7','-',0,626])
  assert.equal(both.status,'exact')
  assert.equal(both.readerStreamMatch,'1')
})

test('The T463 comparisons use the same four native inputs and two one-action layers',()=>{
  const inputs=rows('463/pair/native'),cases=rows('463/comparison')
  assert.equal(inputs.length,4)
  assert.equal(cases.length,12)
  for(const r of rows('463/pair/pins').filter(r=>r.file.endsWith('.tsv'))){
    assert.match(r.file,/^[a-zA-Z0-9-]+\.tsv$/)
    const body=readFileSync(path('463/pair/'+r.file),'utf8').replaceAll('\r\n','\n')
    assert.equal(Buffer.byteLength(body),+r.bytes)
    assert.equal(hash('sha256',body),r.sha256,r.file)
  }
  for(const input of inputs){
    const arms=cases.filter(r=>r.case===input.case)
    assert.deepEqual(arms.map(a=>a.arm),['sim-101','parent','all'])
    for(const a of arms){
      const fail=a.arm==='sim-101'&&input.case.startsWith('turn')
      const markers=fail&&input.case.endsWith('-p')
      assert.equal(a.scriptSHA256,input.scriptSHA256)
      assert.equal(a.replaySHA256,input.recordingSHA256)
      assert.deepEqual([+a.states,+a.checks,+a.views,+a.entries,+a.reads],[161,4,161,1926,1])
      assert.deepEqual([+a.unequalStates,+a.unequalViews,+a.unequalEntries],Array(3).fill(fail?3:0))
      assert.deepEqual([+a.unequalChecks,+a.nativeMismatches,+a.strict],[0,0,0])
      assert.equal(a.firstLive,fail?'11':'-')
      assert.equal(+a.unequalMarkers,markers?17:0)
      assert.equal(a.firstMarker,markers?'8':'-')
    }
  }
  assert.deepEqual(rows('463/intervention').map(r=>r.slots),['17','17,25,57'])
})
