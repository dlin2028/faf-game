import assert from 'node:assert/strict'
import test from 'node:test'
import {load,validate,verify} from './verify.mjs'

const original=load()

test('compare both historical readers with the original and fresh controls',()=>{
  const {fresh,fields}=verify(original)
  assert.deepEqual([fresh.games,fresh.passed,fresh.armies,fresh.states,fresh.checks,fresh.reports],
    [2,2,16,40928,820,820])
  assert.deepEqual(fields,[
    {case:'A30',mismatches:120,unpairedChecks:8,selector:6,changedResultBeats:7},
    {case:'A14',mismatches:0,unpairedChecks:0,selector:0,changedResultBeats:0}
  ])
})

for(const [what,mutate] of Object.entries({
  'missing comparison':d=>d.differences.pop(),
  'duplicated reader':d=>d.files[2]=d.files[1],
  'swapped modes':d=>d.history.reverse(),
  'foreign recording':d=>d.history[0].recording_sha256=d.fresh[0].replay_sha256,
  'wrong provider':d=>d.history[0].manifest_sha256=d.outcome[0].manifest_sha256,
  'wrong prior match':d=>d.compare[0].match_sha256=d.compare[1].match_sha256,
  'foreign registry':d=>d.files[2].registry_sha256='0'.repeat(64),
  'wrong registry count':d=>d.history[2].registry='5333',
  'invalid file hash':d=>d.files[0].state_sha256='00',
  'changed overlay trajectory':d=>d.files[2].digests_sha256='f'.repeat(64),
  'unchanged replacement model':d=>d.models[0].new_sha256=d.models[0].old_sha256,
  'duplicate control ordinal':d=>d.models[1].ordinal='1',
  'changed model reads':d=>d.reads[1].operations='0,0,0,0,0,0,0,0,0,0',
  'missing access':d=>d.reads.pop(),
  'wrong historical comparison length':d=>d.differences[2].common='23856',
  'missing tail':d=>d.differences[2].lost='428',
  'changed first difference':d=>d.differences[2].first='17880',
  'unpaired row counted as difference':d=>d.differences[2].different='5978',
  'split maximal span':d=>d.differences[2].intervals='17881-17899,17900-23857',
  'unaligned check interval':d=>d.differences[3].intervals='17899-23849',
  'wrong tail count':d=>d.files[2].states='23856',
  'wrong end':d=>d.history[1].end='24283',
  'wrong native exit':d=>d.history[0].status='0',
  'wrong native mismatch count':d=>d.history[1].mismatches='119',
  'changed warning total':d=>d['history-warnings'][1].total='110',
  'wrong selector class':d=>{d['history-warnings'][0].selector='5';d['history-warnings'][0].otherFault='2'},
  'different residual warning counts':d=>d.residual[0].multiplicities='1,1,4',
  'incorrect attribution':d=>d.residual[2].prior_spelling='1',
  'missing residual warning evidence':d=>d.residual.pop(),
  'wrong residual ordering':d=>d.residual[3].same_sequence='false',
  'missing original report':d=>d.coverage[1].missing='24250',
  'mistakenly paired report':d=>d.coverage[1].unpaired='-',
  'missing mismatch warning':d=>d.coverage[1].warnings='17950-23850',
  'changed report timing':d=>d.coverage[1].same_beat='10',
  'wrong fresh timing':d=>d.runs[1].report_lag_max='20',
  'wrong fresh end':d=>d.outcome[0].end='24283',
  'changed team':d=>d.armies[0].team='3',
  'bad fresh comparison':d=>d.compare[0].changed_states='5977',
  'unexpected old baseline':d=>d.compare[0].prior='sim-28'
}))test('reject '+what+' by relationship independently of pin',()=>{
  const altered=structuredClone(original)
  mutate(altered)
  assert.throws(()=>validate(altered),assert.AssertionError)
})

for(const [what,mutate] of Object.entries({
  'consistent digest substitution':d=>d.files.filter(r=>r.case==='A14').forEach(r=>r.digests_sha256='7'.repeat(64)),
  'altered output receipt':d=>d.outcome[0].dump_sha256='f'.repeat(64),
  'altered army timing':d=>d.armies[0].beat='23824',
  'substituted model hash':d=>d.models[0].new_sha256='a'.repeat(64),
  'substituted duration':d=>d.runs[0].server_ms='668909',
  'additional column':d=>d.files[0].extra='1'
}))test('freeze exact evidence against '+what,()=>{
  const altered=structuredClone(original)
  mutate(altered)
  assert.throws(()=>verify(altered),assert.AssertionError)
})
