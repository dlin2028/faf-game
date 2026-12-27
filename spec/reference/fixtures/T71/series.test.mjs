import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../T33/revision.mjs'
import {loadSeries,verifySeries} from '../T52/verify.mjs'

const data=loadSeries(import.meta.url)
const prior=read(import.meta.url,'../T52/fresh')
const sum=(rows,k)=>rows.reduce((n,r)=>n+Number(r[k]),0)

function verify(d) {
  assert.deepEqual(verifySeries(d,30,prior),{
    games:54, armies:277, winners:{2:53,3:1}, passed:44, incomplete:10, boundary:0,
    states:615796, checks:12344, reports:12338, covered:12336, frames:615904, built:85217,
    changedWinner:1, changedEnd:5,
  })
  const {fresh,compare,runs,armies}=d
  assert.deepEqual(fresh.filter(r=>r.verdict!=='pass').map(r=>[r.case,r.missing,r.extra]),[
    ['A48','13150','-'],['A31','10000','-'],['A39','-','6700'],['A32','13250','-'],
    ['A47','6750','-'],['A34','10850','-'],['A17','10750','-'],['A02','13200','-'],
    ['A04','7900','-'],['A38','-','9300'],
  ])
  assert.equal(armies.filter(r=>r.result==='victory 10').length,138)
  assert.equal(armies.filter(r=>r.result==='defeat -10').length,139)
  assert.equal(sum(runs,'same_beat_reports'),644)
  assert.equal(Math.max(...runs.map(r=>Number(r.report_lag_max))),94)
  const columns=['live_states','prior_states_only','new_states_only','changed_states',
    'live_checks','prior_checks_only','new_checks_only','changed_checks']
  assert.deepEqual(columns.map(k=>sum(compare,k)),[610052,4096,5744,50570,12229,81,115,1013])
  const changed=compare.filter(r=>+r.changed_states || +r.changed_checks || r.old_end!==r.new_end)
  assert.deepEqual(changed.map(r=>[r.case,+r.old_end,+r.new_end,+r.old_win,+r.new_win,
    +r.first_state,+r.changed_states,+r.first_check,+r.changed_checks]),[
    ['A29',39383,45127,2,3,14399,24985,14400,500],
    ['A30',24283,24159,2,2,17881,6279,17900,126],
    ['A52',23655,20563,2,2,11977,8587,12000,172],
    ['A07',13891,13483,2,2,9492,3992,9500,80],
    ['A28',14343,13871,2,2,7145,6727,7150,135],
  ])
  for(const [role,total,other] of [['server',2024,565],['reader',2097,638]]){
    const rows=d['fresh-warnings'].filter(r=>r.role===role)
    assert.deepEqual(rows.filter(r=>+r.selector).map(r=>[r.case,+r.selector]),[['A29',60]])
    const keys=['total','preferences','missingMesh','selector','checksum','aiFault',
      'locationLookup','discardedObject','otherFault','otherWarning']
    assert.deepEqual(keys.map(k=>sum(rows,k)),[total,54,0,60,0,37,103,1184,21,other])
  }
}

test('T71 accounts for every result, report exception and cross-edition divergence',()=>verify(data))
for(const [name,mutate] of [
  ['wrong prior recording',d=>d.compare[0].prior_replay=d.fresh[0].replay_sha256],
  ['foreign outcome',d=>d.outcome[0].capture_sha256=d.outcome[1].capture_sha256],
  ['omitted field',d=>d.fresh.pop()],
  ['false strict acceptance',d=>d.outcome.find(r=>r.strict==='false').combined='true'],
  ['changed missing report',d=>d.fresh.find(r=>r.case==='A31').missing='9950'],
  ['omitted army',d=>d.armies.pop()],
  ['hidden winner change',d=>d.compare[0].new_win='2'],
  ['incorrect first state',d=>d.compare[0].first_state='14398'],
  ['misattributed warning',d=>d['fresh-warnings'].reverse()],
  ['extra late report',d=>d.runs[0].same_beat_reports='6'],
]){
  test('T71 rejects '+name,()=>{
    const copy=structuredClone(data)
    mutate(copy)
    assert.throws(()=>verify(copy),assert.AssertionError)
  })
}
