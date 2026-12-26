import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../../T33/revision.mjs'
import {loadSeries,verifySeries} from '../../T52/verify.mjs'

const baseline=read(import.meta.url,'../../T53/matches/baseline')
const left=loadSeries(new URL('../../T53/matches/index',import.meta.url))
const right=loadSeries(import.meta.url)
const expected={
  games:1,armies:8,winners:{2:1,3:0},passed:1,incomplete:0,boundary:0,
  states:13348,checks:267,reports:267,covered:267,frames:13350,built:2546,changedWinner:0,changedEnd:0,
}

function control(data,previous,series) {
  assert.deepEqual(verifySeries(data,series,previous),expected)
  const [{replay_sha256:record,...before}]=previous
  const [{replay_sha256:current,...after}]=data.fresh
  assert.notEqual(record,current)
  assert.deepEqual(before,after)
  const [d]=data.compare
  assert.deepEqual([d.changed_states,d.changed_checks,d.old_end,d.new_end],['0','0','13347','13347'])
  assert.deepEqual(data['fresh-warnings'].map(w=>[w.selector,w.missingMesh,w.total]),[['0','0','97'],['0','0','96']])
}

function pair(a,b) {
  control(a,baseline,27)
  control(b,a.fresh,28)
  assert.deepEqual(a.armies,b.armies)
  assert.deepEqual(a['fresh-warnings'],b['fresh-warnings'])
  const comparable=({manifest_sha256,capture_sha256,...rest})=>rest
  assert.deepEqual(a.outcome.map(comparable),b.outcome.map(comparable))
  assert.deepEqual([a,b].map(x=>[x.runs[0].report_lag_max,x.runs[0].same_beat_reports,x.runs[0].last_report_after]),
    [['21','4','13305'],['19','2','13306']])
}

test('A09 preserves states and results with different captured command timing',()=>pair(left,right))
for(const [key,mutate] of Object.entries({
  revision:d=>d.compare[0].prior='sim-26',
  checks:d=>d.compare[0].changed_checks='1',
  armies:d=>d.armies[2].beat='13316',
  cap:d=>d.runs[0].limit='56000',
  timing:d=>d.runs[0].same_beat_reports='4',
  stream:d=>d.outcome[0].lanes_sha256='f'.repeat(64),
  sync:d=>d.outcome[0].dump_sha256='f'.repeat(64),
  commands:d=>d.fresh[0].replay_sha256=left.fresh[0].replay_sha256,
}))test('A09 rejects a changed '+key,()=>{
  const altered=structuredClone(right)
  mutate(altered)
  assert.throws(()=>pair(left,altered),assert.AssertionError)
})
