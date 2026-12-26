import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../T33/revision.mjs'
import installed from '../../../forms/sim-30/edition.json' with {type:'json'}

const rows = path => read(import.meta.url,path)
const runs = rows('../T06/runs')
const controls = [
  ['A29','T59','sim-26'],
  ['A28','T59','sim-26'],
  ['A30','T63','sim-29']
].flatMap(([trial,series,prior])=>{
  const input = name => rows('../'+series+'/'+trial.toLowerCase()+'-'+name)
  const observed = input('controls').filter(r=>r.observer==='true')
  const groups = Map.groupBy(input('model-queries'),r=>r.tests)
  return [...groups.keys()].sort().map(key=>({
    trial, key, queries:groups.get(key), input:runs.find(r=>r.test===key),
    ref:observed.find(r=>r.test===key && r.provider==='reference'),
    before:observed.find(r=>r.test===key && r.provider===prior),
  }))
})

function validate(measured,coverage) {
  assert.equal(controls.length,7)
  assert.equal(measured.length,20)
  assert.equal(coverage.length,controls.length)
  let next=0
  for (const [i,{trial,key,queries,input,ref,before}] of controls.entries()) {
    const result = coverage[i]
    assert.deepEqual([result.case,result.control,result.new_names],[trial,key,String(queries.length)])
    assert.deepEqual([ref.validity,before.validity],['true','false'])
    assert.deepEqual([result.checked_states,result.altered_states,result.first_state,result.last_state],
      ['61','56','5','60'])
    assert.deepEqual([result.changed_checks,result.first_check],['1','50'])
    assert.deepEqual([result.changed_from_prior_states,result.changed_from_prior_checks],['0','0'])
    const sparse=key==='final3'
    assert.deepEqual([result.reported_beats,result.missing_beats,result.native_mismatches],
      sparse ? ['0','50','0'] : ['0,50','-','1'])
    for (const query of queries) {
      const row=measured[next++]
      assert.deepEqual([row.case,row.test,row.model,row.selector,row.verified_slot],
        [trial,key,query.model,query.selector,query.index])
      assert.equal(row.manifest_sha256,installed.manifest_sha256)
      assert.equal(row.recording_sha256,input.replay_sha256)
      assert.equal(row.recording_sha256,ref.recording_sha256)
      assert.equal(row.recording_sha256,before.recording_sha256)
      assert.deepEqual([row.clean_reads,row.observer_reads,row.ended,row.registry],['1','1','False','5334'])
      assert.deepEqual([row.states,row.checks,row.reports],['61','2',sparse ? '1' : '2'])
      for (const field of ['registry','states','checks','reports','ended']) {
        assert.equal(row[field],ref[field])
        assert.equal(row[field],before[field])
      }
      assert.equal(+row.warnings,+input.reader_warnings + Number(row.mismatches))
      assert.equal(+row.warnings+1,+before.warnings)
      assert.deepEqual([row.clean_status,row.observer_status,row.mismatches],Array(3).fill(result.native_mismatches))
      assert.deepEqual([row.first_state_vs_reference,row.first_check_vs_reference],[result.first_state,result.first_check])
    }
  }
  assert.equal(next,measured.length)
}

const verified=rows('verified'), coverage=rows('coverage')
test('seven sim-30 controls resolve all twenty new slots and retain the measured differences',()=>{
  validate(verified,coverage)
})
for(const [name,mutate] of [
  ['incomplete selection',v=>v.pop()],
  ['changed slot',v=>v[3].verified_slot='11'],
  ['substituted trial',v=>v[0].case='A30'],
  ['unread model',v=>v[0].observer_reads='0'],
  ['different replay',v=>v[0].recording_sha256=v[4].recording_sha256],
  ['different installation',v=>v[0].manifest_sha256=v[0].recording_sha256],
  ['false agreement',(_,c)=>c[0].altered_states='0'],
  ['false change from previous build',(_,c)=>c[0].changed_from_prior_checks='1'],
  ['invented report',(_,c)=>c[2].missing_beats='-'],
  ['unreported observer failure',v=>v[8].observer_status='1']
]){
  test('lookup results reject '+name,()=>{
    const [v,c]=structuredClone([verified,coverage])
    mutate(v,c)
    assert.throws(()=>validate(v,c),assert.AssertionError)
  })
}
