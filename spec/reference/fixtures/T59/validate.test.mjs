import assert from 'node:assert/strict'
import test from 'node:test'
import {load,validate} from './validate.mjs'
for(const id of process.argv[2]?[process.argv[2]]:['A29','A52','A07','A28']){
 const {db}=load(id)
 test(id+' preserves the original comparison',()=>validate(id,db))
 const mutations={
  'missing observer':d=>d.playback.splice(1,1),
  'repeated role':d=>d.playback[2].role='reader',
  'reader length':d=>d.playback[2].states--,
  'wrong position':d=>d.sequence[0].label='999',
  'crossed batch':d=>d.sequence[0].batch='9',
  'changed limit':d=>d.sequence[0].limit='1',
  'failed plain exit':d=>d.receipts[2].exit='1',
  'failed observer exit':d=>d.receipts[3].exit='1',
  'missing observer shutdown':d=>d.receipts[3].states_sha256=d.receipts[0].states_sha256,
  'recorded state mismatch':d=>d.receipts[1].first_state='15',
  'recorded registry mismatch':d=>d.receipts[2].first_registry='133',
  'changed check stream':d=>d.receipts[3].checks_sha256=d.receipts[3].states_sha256,
  'changed reported checksum timeline':d=>d.sequence[0].reports_sha256='0'.repeat(64),
  'changed call order digest':d=>d.sequence[0].errors_sha256='0'.repeat(64),
  'wrong operation count with conserved total':d=>{d.statuses[0].count=String(+d.statuses[0].count-1);d.statuses[1].count=String(+d.statuses[1].count+1)},
  'reader result':d=>d.playback[1].ended='false',
  'wrong field':d=>d.trial[0].field='other',
  'wrong manifest':d=>d.trial[0].manifest_sha256=d.trial[0].recording_sha256,
  'uncounted startup':d=>d.warnings[2].startup='0',
  'wrong model notices':d=>d.warnings[0].missingMesh--,
  'out of order category':d=>d.order.find(r=>r.reader!=='selector').observer='selector',
  'altered access':d=>d.access[1].models--,
  'unrecorded extra read':d=>d.access[1].read++,
  'unrecorded missing stat':d=>d.access[1].stat--,
  'altered argument':d=>d.requests[0].arg++,
  'altered rule':d=>d.requests[0].rule='test',
  'wrong outcome beat':d=>d.outcomes[1].beat++,
  'wrong army result':d=>d.outcomes[0].result='defeat -10',
  'extra command':d=>d.commands[0].commands='1',
  'unterminated recording':d=>d.commands[0].terminal='false',
  'unaccounted miss':d=>d.observed[0].ordinary_misses++,
  'invalid result':d=>d.observed[0].invalid++,
  'lost error':d=>d.requests[0].calls--,
  'lost ordered request':d=>d['error-order'].shift(),
  'crossed actor':d=>d.requests[0].unit='other',
  'missing read':d=>d.reads.pop(),
  'unequal read counts':d=>d.reads[0].reads++,
  'unverified carrier':d=>d.reads[0].source='reference',
  'wrong warning caller':d=>d.logged[0].api='unknown',
  'lost stack caller':d=>d.stack[0].log_name='unknown',
  'wrong stack binding':d=>d.stack.at(-1).native_binding='unknown',
  'wrong stack count':d=>d.stack[0].calls++,
  ...(id==='A29'?{
   'hidden HideBone frame':d=>d.stack.find(r=>r.log_name==='HideBone').log_name='-',
   'invented beam caller':d=>d.stack.find(r=>r.log_name==='-').log_name='CreateTrail'
  }:{}),
  'misaligned selector':d=>d.requests[0].selector='unknown',
  ...(db.prior.length?{'missing prior measurement':d=>d.prior.splice(0,d.prior.length)}:{}),
  ...(db.controls.length?{
   'missing control':d=>d.controls.pop(),
   'incomplete control sample':d=>d.samples.pop(),
   'observer changed a state':d=>d.samples[0].reference_state='false',
   'observer changed a check':d=>d.samples[0].sim_check='false',
   'duplicated fresh lookup':d=>d.targets.push(d.targets[0]),
   'mismatched validity':d=>d.controls[1].validity='-',
   'changing a negative control':d=>d.lookups.find(q=>q.provider==='sim-26').status='hit',
   'reference control failed':d=>d['model-queries'][0].status='miss',
   'wrong control exit':d=>d.controls[0].exit='-',
   'changing a logged result':d=>d.lookups[0].logged='-',
   'changed registration':d=>d.counts[0].count++,
   'wrong control source':d=>d.controls[0].recording_sha256=d.trial[0].recording_sha256,
   'control beyond bounds':d=>d['model-queries'][0].index='999999999',
  }:{}),
  'crossed case':d=>d.trial[0].case=id==='A29'?'A52':'A29',
  'changed end':d=>d.trial[0].stopped='true',
  'incorrect tail':d=>d.trial[0].reader_tail='3',
  'missing beat':d=>d.reports.shift(),
  'same beat changed':d=>d.reports[2].prior_advances='-',
  'wrong terminal report':d=>d.reports.at(-1).status='missing',
  'changed replay digest':d=>d.trial[0].recording_sha256=d.trial[0].manifest_sha256,
  'changed sample size':d=>d.trial[0].live_states--,
  'mislabeled verdict':d=>d.trial[0].verdict='absent',
 }
 for(const [reason,mutate] of Object.entries(mutations)){
   test(id+' rejects '+reason,()=>{
    const copy=structuredClone(db)
    mutate(copy)
    assert.throws(()=>validate(id,copy),assert.AssertionError)
   })
 }
}
