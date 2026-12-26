import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {records} from '../../audit.mjs'

const input=id=>readFileSync(new URL(id,import.meta.url),'utf8')
const table=id=>records(input(id+'.tsv'),id)
const verified=table('verified-sim-22')
const edition=JSON.parse(input('../../../forms/sim-22/edition.json'))
const recording=table('../T06/runs').find(r=>r.test==='final1')
for(const script of ['validate-a09','validate-b09','b02-validate','validate-b06']){
  test('retained evidence passes '+script,async()=>{await import('./'+script+'.mjs')})
}

function check(rows) {
  assert.deepEqual(rows.map(r=>r.case),['A09','B09'])
  for(const row of rows) {
    const name=row.case.toLowerCase()
    const earlier=table(name+'-controls').filter(r=>r.observer==='true')
    assert.deepEqual(new Set(earlier.map(r=>r.validity)),new Set(['false','true']))
    const [target]=table(name+'-model-queries')
    assert.deepEqual([row.test,row.model,row.selector,row.verified_slot],[target.tests,target.model,target.selector,target.index])
    assert.equal(row.recording_sha256,recording.replay_sha256)
    assert.equal(row.manifest_sha256,edition.manifest_sha256)
    assert.equal(row.registry,'5334')
    assert.deepEqual([row.states,row.checks,row.reports,row.ended],['61','2','2','False'])
    assert.deepEqual([row.clean_reads,row.observer_reads,row.clean_status,row.observer_status],['1','1','1','1'])
    assert.deepEqual([row.warnings,row.mismatches,row.first_state_vs_reference,row.first_check_vs_reference],['8','1','5','50'])
  }
}
test('the new slider and emitter resolve without hiding a previous simulation difference',()=>check(verified))
for(const field of ['case','recording_sha256','clean_reads','observer_status','selector','mismatches','verified_slot']) {
  test('reject an incorrect verification field '+field,()=>{
    const rows=structuredClone(verified)
    rows[0][field]='-'
    assert.throws(()=>check(rows))
  })
}
