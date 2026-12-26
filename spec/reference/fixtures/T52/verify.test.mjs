import assert from 'node:assert/strict'
import {test} from 'node:test'
import {checkMatch,checkRevision,checkSeats} from './verify.mjs'

const sum='a'.repeat(64)
const schedule={case:'A29',group:'1',label:'001',limit:'112000',watchdog:'21600'}
const run={...schedule,server_ms:'6000',reader_ms:'3001',report_lag_min:'0',report_lag_max:'3',
  same_beat_reports:'1',last_report_after:'103',boundary:'-'}
const outcomes={case:'A29',group:'1',label:'001',manifest_sha256:sum,capture_bytes:'1802',capture_sha256:'b'.repeat(64),
  lanes_bytes:'10000',lanes_sha256:'c'.repeat(64),dump_bytes:'10440',dump_sha256:'d'.repeat(64),
  frames:'105',sync_bytes:'9600',reader_beats:'108',end:'105',result_checks:'true',strict:'true',combined:'true'}
const fresh={case:'A29',last:'105',advances:'106',reports:'3',live_states:'106',live_checks:'3',verdict:'pass',
  winner:'2',replay_sha256:outcomes.capture_sha256,match_sha256:'e'.repeat(64),seats:'4'}
const players=['victory 10','defeat -10','defeat -10','defeat -10'].map((result,i)=>({
  case:'A29',army:String(i+1),team:String(2+i%2),result,beat:String(90+i)
}))
const previous={...fresh,last:'149',winner:'3',replay_sha256:'f'.repeat(64)}
const comparison={case:'A29',prior:'sim-11',prior_sha256:sum,prior_replay:previous.replay_sha256,
  match_sha256:fresh.match_sha256,old_end:'149',old_win:'3',new_end:'105',new_win:'2',
  live_states:'106',prior_states_only:'44',new_states_only:'0',changed_states:'3',first_state:'99',
  live_checks:'3',prior_checks_only:'0',new_checks_only:'0',changed_checks:'1',first_check:'100'}

function verify({run,outcomes,fresh,players,comparison}){
  checkMatch(run,outcomes,fresh,schedule,sum)
  checkSeats(players,fresh)
  checkRevision(comparison,previous,fresh,'sim-11',sum)
}
const specimen={run,outcomes,fresh,players,comparison}
test('a losing member can be on the winning team and not every beat needs a sync frame',()=>verify(specimen))
test('a result boundary is never a strict or combined pass',()=>{
  const d=structuredClone(specimen)
  d.fresh.verdict='boundary'
  d.fresh.advances=d.fresh.last
  d.run.boundary='result-boundary'
  d.outcomes.combined=d.outcomes.strict='false'
  verify(d)
  d.outcomes.combined='true'
  assert.throws(()=>verify(d))
})
for(const [label,edit] of [
  ['late result',d=>d.players[0].beat='106'],
  ['missing army',d=>d.players.pop()],
  ['army order',d=>d.players.reverse()],
  ['unresolved army',d=>d.players[0].result=''],
  ['absent winner',d=>d.players[0].result='defeat -10'],
  ['substituted team',d=>d.players[1].team='2'],
  ['enemy winner',d=>d.players[3].result='victory 10'],
  ['different winner',d=>d.fresh.winner='3'],
  ['missing result',d=>d.outcomes.result_checks='false'],
  ['different match',d=>d.fresh.match_sha256=sum],
  ['other recording',d=>d.outcomes.capture_sha256='c'.repeat(64)],
  ['wrong provider',d=>d.outcomes.manifest_sha256='c'.repeat(64)],
  ['old capture',d=>d.comparison.prior_replay=d.outcomes.capture_sha256],
  ['changed end',d=>d.outcomes.end='104'],
  ['incorrect check interval',d=>d.comparison.first_check='99'],
  ['extra sample',d=>d.comparison.prior_checks_only='1'],
  ['incorrect first state',d=>d.comparison.first_state='105'],
  ['invented count',d=>d.comparison.changed_checks='0'],
  ['overdue first report',d=>d.run.report_lag_min='1'],
  ['overdue report',d=>d.run.report_lag_max='128'],
  ['missing first report',d=>d.run.same_beat_reports='0'],
  ['double use of last report',d=>d.run.last_report_after='106'],
  ['unproven short capture',d=>d.run.boundary='result-boundary'],
  ['invalid duration',d=>d.run.reader_ms='21600001'],
  ['incorrect stop',d=>d.run.limit='28000'],
  ['inconsistent group',d=>d.outcomes.group='2'],
  ['reversed label',d=>d.run.label='100'],
  ['noncanonical value',d=>d.outcomes.capture_bytes='01802'],
  ['truncated sync',d=>d.outcomes.dump_bytes='10439'],
  ['extra frames',d=>d.outcomes.frames='109'],
  ['missing shutdown states',d=>d.outcomes.reader_beats='106'],
  ['empty stream',d=>d.outcomes.sync_bytes='0'],
  ['tampered digest',d=>d.outcomes.lanes_sha256='-']
])test('reject '+label,()=>{
  const d=structuredClone(specimen)
  edit(d)
  assert.throws(()=>verify(d),{name:'AssertionError'})
})
