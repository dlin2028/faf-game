import assert from 'node:assert/strict'
import test from 'node:test'
import {load,validate} from './validate.mjs'
for(const id of process.argv[2]?[process.argv[2]]:['A30','A29']){
 const {db}=load(id)
 test(id+' preserves the original comparison',()=>validate(id,db))
 const mutations={
  'missing observer':d=>d.playback.splice(1,1),
  'repeated role':d=>d.playback[2].role='reader',
  'reader length':d=>d.playback[2].states--,
  'reader result':d=>d.playback[1].ended=String(id==='A29'),
  'wrong field':d=>d.trial[0].field='other',
  'wrong manifest':d=>d.trial[0].manifest_sha256=d.trial[0].recording_sha256,
  'uncounted startup':d=>d.warnings[2].startup='0',
  'wrong model notices':d=>d.warnings[0].missingMesh--,
  'unaccounted miss':d=>d.observed[0].ordinary_misses++,
  'invalid result':d=>d.observed[0].invalid++,
  'lost error':d=>d.requests[0].calls--,
  'crossed actor':d=>d.requests[0].unit='other',
  'missing read':d=>d.reads.pop(),
  'unequal read counts':d=>d.reads[0].reads++,
  'unverified carrier':d=>d.reads[0].source='reference',
  'wrong warning caller':d=>d.logged[0].api='unknown',
  'misaligned selector':d=>d.requests[0].selector='unknown',
  'missing prior measurement':d=>d.prior.splice(0,d.prior.length),
  'missing control':d=>d.controls.pop(),
  'incomplete control sample':d=>d.samples.pop(),
  'observer changed a state':d=>d.samples[0].reference_state='false',
  'observer changed a check':d=>d.samples[0].sim_check='false',
  'duplicated fresh lookup':d=>d.targets.push(d.targets[0]),
  'mismatched validity':d=>d.controls[1].validity='-',
  'changed registration':d=>d.counts[0].count++,
  'wrong control source':d=>d.controls[0].recording_sha256=d.trial[0].recording_sha256,
  'control beyond bounds':d=>d['model-queries'][0].index='999999999',
  'crossed case':d=>d.trial[0].case=id==='A29'?'A30':'A29',
  'changed end':d=>d.trial[0].stopped=String(id!=='A29'),
  'incorrect tail':d=>d.trial[0].reader_tail=String(id==='A29'?2:3),
  'missing beat':d=>d.reports.shift(),
  'same beat changed':d=>d.reports[2].prior_advances='-',
  'wrong terminal report':d=>d.reports.at(-1).status=id==='A29'?'matched':'missing',
  'changed replay digest':d=>d.trial[0].recording_sha256=d.trial[0].manifest_sha256,
  'changed sample size':d=>d.trial[0].live_states--,
  'mislabeled verdict':d=>d.trial[0].verdict=id==='A29'?'passed':'absent',
 }
 for(const [reason,mutate] of Object.entries(mutations)){
   test(id+' rejects '+reason,()=>{
    const copy=structuredClone(db)
    mutate(copy)
    assert.throws(()=>validate(id,copy),assert.AssertionError)
   })
 }
}
