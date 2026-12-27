import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import batches from './batches.json' with {type:'json'}
import {read} from '../T33/revision.mjs'
import {validateFresh} from '../T33/reports.mjs'

const digest=/^[a-f0-9]{64}$/
const flag=value=>String(Boolean(value))
const id=n=>'A'+String(n).padStart(2,'0')
const identity=(n)=>JSON.parse(readFileSync(new URL('../../../forms/sim-'+n+'/edition.json',import.meta.url))).manifest_sha256
const rowKey=r=>[r.case,r.group,r.label]
const comparisons=new Map([[26,11],[27,26],[28,27],[29,26],[30,26],[31,30],[32,31],[34,32]])

function count(token,min=0,max=Number.MAX_SAFE_INTEGER) {
  assert.match(token,/^(?:0|[1-9]\d*)$/)
  const n=Number(token)
  assert.ok(Number.isSafeInteger(n) && n>=min && n<=max)
  return n
}

export function seriesPlan(series) {
  const prior=comparisons.get(series)
  assert.ok(prior)
  const full=series===26||series>=30
  const groups=full?batches:series===29?[[30,14]]:[[9]]
  const all=groups.flat().sort((a,b)=>a-b)
  assert.deepEqual(all,full?Array.from({length:54},(_,i)=>i+1):series===29?[14,30]:[9])
  if(full) {
    assert.equal(groups.length,8)
    assert.deepEqual(groups[0],[29])
    assert.ok(groups.every(g=>g.length>0))
  }
  const schedule=groups.flatMap((group,i)=>group.map((n,j)=>({
    case:id(n),group:String(i+1),label:String(j+1).padStart(3,'0'),
    limit:n===29?'112000':'28000',watchdog:n===29?'21600':'7200'
  })))
  return {prior,schedule}
}

export function checkMatch(run,outcome,r,expected,manifest) {
  assert.deepEqual(rowKey(run),rowKey(expected))
  assert.deepEqual(rowKey(outcome),rowKey(expected))
  assert.equal(r.case,expected.case)
  assert.equal(run.limit,expected.limit)
  assert.equal(run.watchdog,expected.watchdog)
  for(const name of ['server_ms','reader_ms'])count(run[name],1,1000*count(run.watchdog))
  const end=count(r.last,1,count(run.limit)-1)
  const reports=count(r.reports,1)
  const advances=count(r.advances,end,end+99)
  assert.equal(run.report_lag_min,'0')
  const lag=count(run.report_lag_max,0,127)
  const same=count(run.same_beat_reports,1,reports)
  assert.equal(lag===0,same===reports)
  const last=count(run.last_report_after,0,advances-1)
  const missed=new Set((r.missing??'-').split(',').map(Number))
  let lastBeat=Math.floor(end/50)*50
  while(missed.has(lastBeat))lastBeat-=50
  if(r.extra && r.extra!=='-')lastBeat=count(r.extra.split(',').at(-1))
  assert.ok(lastBeat>=0 && last>=lastBeat && last-lastBeat<=lag)
  assert.equal(r.verdict==='boundary',advances===end)
  assert.equal(run.boundary,r.verdict==='boundary'?'result-boundary':'-')
  assert.ok(['pass','incomplete','boundary'].includes(r.verdict))
  assert.equal(outcome.manifest_sha256,manifest)
  assert.equal(outcome.capture_sha256,r.replay_sha256)
  for(const k of ['manifest_sha256','capture_sha256','lanes_sha256','dump_sha256'])assert.match(outcome[k],digest)
  for(const k of ['capture_bytes','lanes_bytes'])count(outcome[k],1)
  assert.equal(outcome.result_checks,'true')
  assert.equal(count(outcome.end),end)
  const beats=count(outcome.reader_beats)
  assert.equal(beats,end+3)
  const frames=count(outcome.frames,1,beats)
  assert.equal(count(outcome.dump_bytes),count(outcome.sync_bytes,frames)+8*frames)
  assert.equal(outcome.strict,flag(r.verdict==='pass'))
  assert.equal(outcome.combined,flag(outcome.strict==='true' && outcome.result_checks==='true'))
}

export function checkSeats(rows,r) {
  assert.equal(rows.length,count(r.seats,2))
  const winning=new Set()
  for(const [i,row] of rows.entries()){
    assert.equal(row.case,r.case)
    assert.equal(count(row.army),i+1)
    assert.equal(count(row.team),2+i%2)
    count(row.beat,0,count(r.last))
    if(row.result==='victory 10')winning.add(row.team)
    else assert.equal(row.result,'defeat -10')
  }
  assert.deepEqual([...winning],[r.winner])
}

function interval(common,removed,added,changed,first,a,b,stride) {
  const prior=Math.floor(a/stride)+1
  const later=Math.floor(b/stride)+1
  const both=Math.min(prior,later)
  assert.deepEqual([common,removed,added].map(x=>count(x)),[both,prior-both,later-both])
  const delta=count(changed,0,both)
  if(!delta)assert.equal(first,'-')
  else assert.equal(count(first,0,(both-delta)*stride)%stride,0)
}

export function checkRevision(d,previous,now,tag,manifest) {
  assert.equal(d.case,previous.case)
  assert.equal(d.case,now.case)
  assert.equal(d.prior,tag)
  assert.equal(d.prior_sha256,manifest)
  assert.equal(d.prior_replay,previous.replay_sha256)
  assert.notEqual(d.prior_replay,now.replay_sha256)
  assert.equal(d.match_sha256,now.match_sha256)
  assert.equal(d.match_sha256,previous.match_sha256)
  assert.deepEqual([d.old_end,d.old_win,d.new_end,d.new_win],[previous.last,previous.winner,now.last,now.winner])
  const a=count(d.old_end),b=count(d.new_end)
  interval(d.live_states,d.prior_states_only,d.new_states_only,d.changed_states,d.first_state,a,b,1)
  interval(d.live_checks,d.prior_checks_only,d.new_checks_only,d.changed_checks,d.first_check,a,b,50)
}

export function loadSeries(url) {
  return Object.fromEntries(['fresh','fresh-warnings','outcome','armies','runs','compare'].map(name=>[name,read(url,name)]))
}

export function verifySeries(data,series,previous) {
  const {schedule,prior}=seriesPlan(series)
  const ids=schedule.map(s=>s.case)
  const manifest=identity(series)
  const earlier=prior===11?'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7':identity(prior)
  const {fresh,outcome,runs,armies,compare}=data
  for(const table of [outcome,runs,compare])assert.deepEqual(table.map(r=>r.case),ids)
  const short=runs.filter(r=>r.boundary==='result-boundary').map(r=>r.case)
  validateFresh(fresh,data['fresh-warnings'],ids,112000,short)
  assert.deepEqual(armies.map(a=>a.case),fresh.flatMap(r=>Array(+r.seats).fill(r.case)))
  const winners={2:0,3:0}
  const totals={games:fresh.length,armies:armies.length,winners,passed:0,incomplete:0,boundary:0,
    states:0,checks:0,reports:0,covered:0,frames:0,built:0,changedWinner:0,changedEnd:0}
  for(const [i,r] of fresh.entries()){
    checkMatch(runs[i],outcome[i],r,schedule[i],manifest)
    checkSeats(armies.filter(a=>a.case===r.case),r)
    const earlierGames=previous.filter(g=>g.case===r.case)
    assert.equal(earlierGames.length,1)
    checkRevision(compare[i],earlierGames[0],r,'sim-'+prior,earlier)
    winners[r.winner]++
    totals[r.verdict==='pass'?'passed':r.verdict]++
    totals.states+=+r.live_states
    totals.checks+=+r.live_checks
    totals.reports+=+r.reports
    totals.covered+=+r.covered
    totals.frames+=+outcome[i].frames
    totals.built+=r.built.split(',').map(Number).reduce((a,b)=>a+b,0)
    totals.changedWinner+=Number(compare[i].old_win!==r.winner)
    totals.changedEnd+=Number(compare[i].old_end!==r.last)
  }
  return totals
}
