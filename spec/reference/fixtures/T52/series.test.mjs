import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../T33/revision.mjs'
import {loadSeries,verifySeries} from './verify.mjs'

const data = loadSeries(import.meta.url)
const prior = read(import.meta.url, '../T33/fresh')
const earlier = read(import.meta.url, '../T53/matches/baseline')
const sum = (rows,k) => rows.reduce((n,r) => n + Number(r[k]), 0)

function verify(d) {
  assert.deepEqual(verifySeries(d, 26, prior), {
    games:54, armies:277, winners:{2:54,3:0}, passed:45, incomplete:9, boundary:0,
    states:614148, checks:12310, reports:12307, covered:12304, frames:614256, built:86115,
    changedWinner:0, changedEnd:53,
  })
  const {fresh,compare,runs,armies} = d
  assert.deepEqual(fresh.filter(r=>r.case==='A09'), earlier)
  assert.deepEqual(fresh.filter(r=>r.verdict!=='pass').map(r=>[r.case,r.missing,r.extra]), [
    ['A48','13150','-'],['A35','10350','-'],['A39','-','6700'],['A32','13250','-'],
    ['A47','6750','-'],['A02','13200','-'],['A04','7900','-'],['A38','-','9300'],['A43','-','9100'],
  ])
  assert.equal(armies.filter(r=>r.result==='victory 10').length,141)
  assert.equal(armies.filter(r=>r.result==='defeat -10').length,136)
  assert.ok(compare.every(r=>r.first_state==='62' && r.first_check==='100'))
  assert.deepEqual(compare.filter(r=>r.old_end===r.new_end).map(r=>[r.case,r.old_end,r.changed_states]),
    [['A37','4187','4009']])
  const columns=['live_states','prior_states_only','new_states_only','changed_states',
    'live_checks','prior_checks_only','new_checks_only','changed_checks']
  assert.deepEqual(columns.map(k=>sum(compare,k)),[585464,50976,28684,546399,11735,1019,575,10912])
  assert.equal(Math.max(...runs.map(r=>Number(r.report_lag_max))),90)
  for (const role of ['server','reader']) {
    const warnings=d['fresh-warnings'].filter(r=>r.role===role)
    assert.deepEqual(warnings.filter(r=>r.selector!=='0').map(r=>[r.case,+r.selector]),
      [['A29',1100],['A30',634],['A52',91],['A07',2],['A14',11],['A28',2]])
    assert.deepEqual(['selector','missingMesh','aiFault','otherFault','checksum'].map(k=>sum(warnings,k)),
      [1840,0,54,15,0])
  }
  for (const id of ['A30','A14']) {
    const [trial]=read(import.meta.url,'../T57/'+id.toLowerCase()+'-trial')
    const game=fresh.find(r=>r.case===id)
    const run=runs.find(r=>r.case===id)
    const warning=d['fresh-warnings'].find(r=>r.case===id && r.role==='server')
    assert.equal(game.replay_sha256,trial.recording_sha256)
    assert.equal(game.last,trial.last_beat)
    for (const k of ['match_sha256','advances','live_states','live_checks','reports','missing'])
      assert.equal(game[k],trial[k])
    assert.equal(run.same_beat_reports,trial.same_beat)
    assert.equal(warning.selector,trial.server_selector_errors)
  }
}

test('T52 accounts for both strict and outcome receipts on every field',()=>verify(data))

for (const [name,mutate] of [
  ['foreign capture',d=>d.outcome[0].capture_sha256=d.outcome[1].capture_sha256],
  ['substituted plan',d=>d.fresh[1].match_sha256=d.fresh[2].match_sha256],
  ['omitted group',d=>d.runs.shift()],
  ['duplicate army',d=>d.armies[0]=d.armies[1]],
  ['missing result',d=>d.outcome[0].result_checks='false'],
  ['false success',d=>d.outcome.find(r=>r.strict==='false').combined='true'],
  ['different ending',d=>d.compare[1].old_end=d.compare[1].new_end],
  ['omitted sample',d=>d.compare[0].prior_checks_only='0'],
  ['hidden state divergence',d=>d.compare[0].first_state='63'],
  ['longer watchdog',d=>d.runs[1].watchdog='21600'],
  ['reordered warnings',d=>d['fresh-warnings'].reverse()],
  ['unreported boundary',d=>d.runs[0].boundary='result-boundary'],
]) {
  test('T52 rejects ' + name,()=>{
    const copy=structuredClone(data)
    mutate(copy)
    assert.throws(()=>verify(copy),assert.AssertionError)
  })
}
