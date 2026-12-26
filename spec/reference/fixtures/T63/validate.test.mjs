import test from 'node:test'
import assert from 'node:assert/strict'
import {load,validate,checkMeasurements,checkCitations} from './validate.mjs'

const {db} = load('A30')
const check = data=>validate('A30',data)
test('A30 preserves the closed sim-29 trial and both historical failures',()=>check(db))

const changes = {
  'wrong recording':d=>d.trial[0].recording_sha256=d.history[0].recording_sha256,
  'wrong generation':d=>d.trial[0].manifest_sha256=d.history[0].manifest_sha256,
  'missing terminal command':d=>d.commands[0].terminal='false',
  'failed outcome receipt':d=>d.receipt[0].outcome='false',
  'missing frame':d=>d.receipt[0].frames--,
  'different outcome file':d=>d.receipt[0].dump_sha256=d.receipt[0].lanes_sha256,
  'wrong army result':d=>d.outcomes[1].result='victory 10',
  'changed last result beat':d=>d.outcomes[2].beat--,
  'missing report':d=>d.reports.pop(),
  'early report':d=>d.reports[1].prior_advances='49',
  'missing same-beat report':d=>d.reports[0].prior_advances='1',
  'changed check status':d=>d.reports.at(-1).status='missing',
  'wrong end beat':d=>d.playback[2].game_end--,
  'wrong focus':d=>d.playback[1].focus='0',
  'different tool':d=>d.playback[1].binary_sha256=d.playback[0].binary_sha256,
  'missing shutdown state':d=>d.playback[2].states--,
  'observer failure':d=>d.streams[2].exit='1',
  'different live states':d=>d.streams[0].live_states_sha256=d.streams[0].checks_sha256,
  'different checks':d=>d.streams[2].checks_sha256=d.streams[0].live_states_sha256,
  'different shutdown':d=>d.streams[3].shutdown_states_sha256='-',
  'different registration':d=>d.streams[1].registry_sha256='-',
  'uncounted startup warning':d=>d.warnings[3].startup='0',
  'altered warning order':d=>d.order.find(r=>r.reader==='selector').observer='otherFault',
  'removed unrelated fault':d=>d.warnings[0].otherFault='0',
  'extra access':d=>d.access[1].stat++,
  'unreported access difference':d=>d['access-differences'].push({role:'observer',operation:'map',source:'content',group:'units',original:'1',repeated:'2'}),
  'hidden historical failure':d=>d.history[0].exit='0',
  'wrong historical comparison':d=>d['history-differences'][1].missing='0',
  'invented model read':d=>d['history-models'].find(r=>r.fresh_reads==='0').fresh_reads='1',
  'invented historical actor':d=>d['history-events'][0].log_actor='uea0305',
  'crossed warning ordinal':d=>d['history-events'].at(-1).warning_ordinal=d['history-events'][5].warning_ordinal,
  'invalid operation':d=>d.observed[0].invalid='1',
  'ordinary miss counted as an error':d=>d.observed[0].ordinary_misses--,
  'incorrect total':d=>d.statuses[0].count++,
  'dropped error':d=>d['error-order'].pop(),
  'changed grouping':d=>d['error-order'][0].group=d['error-order'].at(-1).group,
  'hidden unresolved actor':d=>d.observed[0].unresolved='1',
  'incorrect unit':d=>d.requests[0].unit=d.requests.at(-1).unit,
  'incorrect native actor':d=>d.requests[0].reported='-',
  'missing stack caller':d=>d.requests.at(-1).log_api='-',
  'wrong caller':d=>d.requests.at(-1).api=d.requests[0].api,
  'wrong argument':d=>d.requests[0].arg++,
  'wrong rule':d=>d.requests[0].rule='test',
  'wrong case':d=>d.requests[0].selector=d.requests[0].selector.toUpperCase(),
  'repeated actor':d=>d.actors.push(d.actors[0]),
  'missing model read':d=>d.reads.pop(),
  'wrong model provider':d=>d.reads[0].source='reference',
  'changed reads':d=>d.reads[0].reads++,
  'missing call':d=>d.logged[0].calls--,
  'duplicate query':d=>d['model-queries'].push(d['model-queries'][0]),
  'changed slot':d=>d.targets[0].index++,
  'coordinated slot change':d=>{
    const {model} = d.targets[0]
    for (const r of [...d.targets,...d.lookups,...d['model-queries']]) {
      if (r.model===model && r.index!=='-') r.index='0'
    }
  },
  'negative index':d=>d['model-queries'][0].index='-1',
  'out-of-bounds slot':d=>d['model-queries'][0].index='2147483648',
  'changed test':d=>d.targets[0].test='-',
  'invented positive control':d=>d.lookups.find(r=>r.provider==='sim-29').status='hit',
  'incorrect validity log':d=>d.lookups.find(r=>r.provider==='reference').logged='false',
  'control called twice':d=>d.lookups[0].calls='2',
  'control lost actor read':d=>d['control-reads'][0].reads='0',
  'control hid warning':d=>d['control-details'][0].otherWarning++,
  'control hid extra stat':d=>d['control-details'].at(-1).stat--,
  'control input mismatch':d=>d.controls[1].recording_sha256=d.trial[0].recording_sha256,
  'different control status':d=>d.controls[0].exit='-',
  'different control coverage':d=>d.coverage[0].reports='3',
  'hidden provider difference':d=>d.runs[0].first_state_difference='-',
  'late provider difference dropped':d=>d.samples.at(-1).providers_state='true',
  'control missing sample':d=>d.samples.pop(),
  'control changed state':d=>d.samples[20].reference_state='false',
  'control changed check':d=>d.samples[50].sim_check='false',
  'removed negative arm':d=>d.controls.splice(d.controls.findIndex(r=>r.provider==='sim-29'),1)
}
for (const [reason,mutate] of Object.entries(changes)) {
  test('rejects '+reason,()=>{
    const copy = structuredClone(db)
    mutate(copy)
    assert.throws(()=>check(copy),assert.AssertionError)
  })
}

test('a prior miss stays negative and excludes a new query',()=>{
  const result = db['model-queries'][0]
  const miss = {...result,index:'-',status:'miss'}
  const previous = {...db,prior:[miss],'model-queries':[]}
  assert.deepEqual(checkMeasurements(previous,[miss]),[miss])
  assert.throws(()=>checkMeasurements(previous,[result]),assert.AssertionError)
  assert.throws(()=>checkMeasurements(db,[miss]),assert.AssertionError)
  assert.throws(()=>checkMeasurements(db,[result]),assert.AssertionError)
})

test('an independent result must agree on actor, control and zero-based slot',()=>{
  const result = db['model-queries'][0]
  const compare = row=>checkMeasurements(db,[row],{concurrent:true})
  assert.deepEqual(compare(result),[result])
  assert.deepEqual(compare({...result,model:'-'}),[])
  assert.throws(()=>compare({...result,tests:'-'}),assert.AssertionError)
  assert.throws(()=>compare({...result,index:String(+result.index+1)}),assert.AssertionError)
  assert.throws(()=>compare({...result,status:'miss',index:'-'}),assert.AssertionError)
})

test('a citation needs both a matching control and an independent failed call',()=>{
  const q = db['model-queries'][0]
  const request = db.requests.find(r=>r.model===q.model)
  const call = {...request,case:'other'}
  const citation = {case:call.case,unit:call.unit,model:call.model,selector:call.selector,
    control:call.control,source:'T63/a30-model-queries.tsv',source_case:'A30',index:q.index,status:q.status}
  checkCitations(db,[citation],[call])
  assert.throws(()=>checkCitations(db,[citation],[]),assert.AssertionError)
  assert.throws(()=>checkCitations(db,[citation],[{...call,unit:'-'}]),assert.AssertionError)
  assert.throws(()=>checkCitations(db,[{...citation,status:'miss',index:'-'}],[call]),assert.AssertionError)
})
