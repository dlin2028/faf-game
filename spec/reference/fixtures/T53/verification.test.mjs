import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {records} from '../../audit.mjs'
import {edition as forms,changesBetween} from '../../../forms/editions.mjs'

const input=id=>readFileSync(new URL(id,import.meta.url),'utf8')
const table=id=>records(input(id+'.tsv'),id)
const verified=table('verified-sim-27')
const edition=JSON.parse(input('../../../forms/sim-27/edition.json'))
test('one new joint displaces exactly two panel bindings',()=>{
  const prior=forms('sim-26')
  const delta=changesBetween(prior,forms('sim-27')).trimEnd().split('\n').map(JSON.parse)
  assert.equal(delta.length,1)
  const [next]=delta
  assert.equal(next.path,'/units/ueb2304/ueb2304_lod0.scm')
  const before=JSON.parse(prior.meshes.split('\n').find(line=>line.includes(next.path)))
  assert.equal(before.joints[5][0],'Lug5')
  assert.equal(before.joints[8][0],'Lug8')
  before.joints[5]=['Turret_Muzzle_Left03',...before.joints[9].slice(1)]
  for(const index of [12,13]){
    const part=before.parts[index]
    assert.equal(part[0],'block')
    assert.equal(part[4],5)
    part[4]=8
  }
  assert.deepEqual(next,before)
})

const recording=table('../T06/runs').find(r=>r.test==='final1')
for(const script of ['validate-d09']){
  test('retained evidence passes '+script,async()=>{await import('./'+script+'.mjs')})
}

function check(rows) {
  assert.deepEqual(rows.map(r=>r.case),['D09'])
  for(const row of rows) {
    const name=row.case.toLowerCase()
    const earlier=table(name+'-controls').filter(r=>r.observer==='true')
    assert.deepEqual(new Set(earlier.map(r=>r.validity)),new Set(['false','true']))
    const queries=table(name+'-model-queries')
    assert.equal(queries.length,1)
    const [target]=queries
    assert.deepEqual([target.kind,target.index,target.status],['string','5','hit'])
    assert.deepEqual([row.test,row.model,row.selector,row.verified_slot],[target.tests,target.model,target.selector,target.index])
    assert.equal(row.recording_sha256,recording.replay_sha256)
    assert.equal(row.manifest_sha256,edition.manifest_sha256)
    assert.equal(row.registry,'5334')
    assert.deepEqual([row.states,row.checks,row.reports,row.ended],['61','2','2','False'])
    assert.deepEqual([row.clean_reads,row.observer_reads,row.clean_status,row.observer_status],['1','1','1','1'])
    assert.deepEqual([row.warnings,row.mismatches,row.first_state_vs_reference,row.first_check_vs_reference],['8','1','5','50'])
  }
}
test('the third left attachment resolves without hiding a previous simulation difference',()=>check(verified))
for(const field of [...Object.keys(verified[0])]) {
  test('reject an incorrect verification field '+field,()=>{
    const rows=structuredClone(verified)
    rows[0][field]='-'
    assert.throws(()=>check(rows))
  })
}
