import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {read} from '../../T33/revision.mjs'
import {checkMatch,checkSeats,loadSeries,verifySeries} from '../../T52/verify.mjs'

const sha=text=>createHash('sha256').update(text).digest('hex')
const hash=/^[0-9a-f]{64}$/
const pin='6fd1a7d6466b724b78c1b71a409d3dd260a5c3a26880d75c3b1ab7994aa5997b'
const table=name=>read(import.meta.url,name)
const cases=['A30','A14']
const scopes=['overlay','all']
const roles=['old-live','old-reader',...scopes,'fresh-live','fresh-reader']
const readers=roles.filter(role=>!role.endsWith('-live'))
const lanes=['state','digests']
const previous=loadSeries(new URL('../../T52/',import.meta.url))
const needed=['history','history-warnings','files','differences','models','reads','coverage','residual']
const controls=[...table('../a30-model-queries'),...table('../../T53/d09-model-queries')]
const baseModels=table('../../../../forms/reproduction/results')
const registry=table('../../T02/registry')
const registryHash=sha(registry.map(r=>r.ordinal+' '+r.identifier+'\r\n').join(''))

export function load() {
  const extra=Object.fromEntries(needed.map(name=>[name,table(name)]))
  return {...loadSeries(import.meta.url),...extra}
}

function edition(n) {
  const path='../../../../forms/sim-'+n+'/'
  const metadata=JSON.parse(readFileSync(new URL(path+'edition.json',import.meta.url)))
  const results=table(path+'results')
  assert.equal(metadata.name,'sim-'+n)
  assert.equal(metadata.altered,results.length)
  const byPath=new Map(baseModels.map(row=>[row.path,row.sha256]))
  for(const row of results)byPath.set(row.path,row.sha256)
  assert.equal(byPath.size,metadata.matched)
  return {manifest:metadata.manifest_sha256,byPath}
}
const old=edition(26),current=edition(29)

function one(rows,match) {
  const selected=rows.filter(match)
  assert.equal(selected.length,1)
  return selected[0]
}

function validateModels(models) {
  assert.equal(controls.length,10)
  assert.equal(new Set(controls.map(q=>q.model)).size,10)
  assert.equal(registry.length,5334)
  assert.deepEqual(models,controls.map(({model,status},i)=>{
    assert.match(model,/_lod0\.scm$/)
    assert.equal(status,'hit')
    const old_sha256=old.byPath.get(model)
    const new_sha256=current.byPath.get(model)
    assert.match(old_sha256,hash)
    assert.match(new_sha256,hash)
    assert.notEqual(old_sha256,new_sha256)
    return {ordinal:String(i+1),old_sha256,new_sha256}
  }))
}

function baseline(id,earlier) {
  const ref=key=>table('../'+id.toLowerCase()+'-'+key)
  const trial=one(ref('trial'),r=>r.case===id)
  const reader=one(ref('playback'),r=>r.role==='reader')
  const {fresh,runs,outcome,armies}=earlier
  const group=id==='A30'?'2':'4'
  checkMatch(runs,outcome,fresh,{case:id,group,label:'001',limit:'28000',watchdog:'7200'},old.manifest)
  checkSeats(armies,fresh)
  assert.equal(trial.manifest_sha256,old.manifest)
  assert.equal(reader.manifest_sha256,old.manifest)
  assert.equal(trial.recording_sha256,fresh.replay_sha256)
  assert.equal(reader.recording_sha256,fresh.replay_sha256)
  assert.equal(reader.game_end,fresh.last)
  assert.equal(reader.states,outcome.reader_beats)
  assert.equal(reader.mismatches,'0')
  assert.equal(reader.registry,String(registry.length))
  assert.equal(trial.last_beat,fresh.last)
  for(const role of ['server','reader']){
    const {startup,...counts}=one(ref('warnings'),r=>r.role===role)
    assert.equal(startup,'0')
    assert.equal(counts.selector,trial.server_selector_errors)
    assert.deepEqual({case:id,...counts},one(earlier['fresh-warnings'],r=>r.role===role))
  }
  for(const key of ['match_sha256','advances','live_states','live_checks','reports','missing'])
    assert.equal(trial[key],fresh[key])
  assert.equal(fresh.verdict,'pass')
  const results=ref('outcomes')
  assert.deepEqual(results,armies.map(({case:field,army,result,beat})=>({
    case:field,army,result,beat,game_end:fresh.last,frames:outcome.frames
  })))
  const lookup=ref('reads').filter(r=>r.role==='reader')
  const requested=ref('requests').map(r=>r.model)
  assert.deepEqual(new Set(lookup.map(r=>r.model)),new Set(requested))
  const reports=ref('reports')
  assert.equal(reports.length,+fresh.reports)
  for(const [i,r] of reports.entries()){
    assert.equal(r.beat,String(i*50))
    assert.equal(r.status,'matched')
    assert.ok(+r.prior_advances>=+r.beat && +r.prior_advances-(+r.beat)<128)
  }
  assert.equal(reports.filter(r=>r.beat===r.prior_advances).length,+runs.same_beat_reports)
  assert.equal(Math.max(...reports.map(r=>r.prior_advances-r.beat)),+runs.report_lag_max)
  assert.equal(reports.at(-1).prior_advances,runs.last_report_after)
  const schedule=sha(reports.map(r=>r.beat+'\t'+r.prior_advances+'\n').join(''))
  return {lookup,schedule}
}

function indexByCase(rows,id) {
  return Object.fromEntries(Object.entries(rows).map(([key,items])=>{
    const selected=items.filter(r=>r.case===id)
    return [key,['fresh','runs','outcome','compare'].includes(key)?selected[0]:selected]
  }))
}

function validateFiles(d,before) {
  const {files,fresh}=d
  for(const file of files) {
    const source=file.role.startsWith('old-')?before.fresh:fresh
    const reader=readers.includes(file.role)
    const states=Number(source.live_states)+(reader?Number(source.tail_states):0)
    assert.equal(file.states,String(states))
    assert.equal(file.checks,String(Math.ceil(states/50)))
    assert.match(file.state_sha256,hash)
    assert.match(file.digests_sha256,hash)
    assert.equal(file.registry_sha256,reader?registryHash:'-')
  }
}

function span(first,last) {
  return first>last?'-':first===last?String(first):first+'-'+last
}

function validatePairs({differences,files,compare}) {
  // These two fields have a single changed suffix, or agree on every shared row.
  // The independent live comparison fixes the first possible change.
  const expected=[]
  for(const [i,a] of files.entries())for(const b of files.slice(i+1)){
    const crossed=a.role.startsWith('old-')!==b.role.startsWith('old-')
    for(const lane of lanes) {
      const state=lane==='state'
      const step=state?1:50
      const count=state?'states':'checks'
      const x=Number(a[count]),y=Number(b[count]),common=Math.min(x,y)
      const first=crossed?compare[state?'first_state':'first_check']:'-'
      const different=first==='-'?0:common-Number(first)/step
      assert.ok(Number.isInteger(different)&&different>=0&&different<=common)
      const intervals=different?span(Number(first),(common-1)*step):'-'
      assert.equal(a[lane+'_sha256']===b[lane+'_sha256'],x===y&&different===0)
      if(a.role==='old-live'&&b.role==='fresh-live')
        assert.equal(compare['changed_'+count],String(different))
      expected.push({case:a.case,before:a.role,after:b.role,lane,common:String(common),
        lost:String(x-common),added:String(y-common),different:String(different),first,intervals})
    }
  }
  assert.deepEqual(differences,expected)
}

function validateCoverage(d,before,source) {
  for(const c of d.coverage) {
    const recording=c.role==='fresh-reader'?d:before
    const {fresh,runs}=recording
    const pair=one(d.differences,r=>r.before===(recording===d?'fresh-live':'old-live') &&
      r.after===c.role && r.lane==='digests')
    assert.equal(fresh.missing,'-')
    assert.equal(fresh.extra,'-')
    assert.equal(c.missing,fresh.missing)
    assert.equal(c.reports,fresh.live_checks)
    assert.equal(c.reports,fresh.reports)
    assert.equal(c.paired,pair.common)
    assert.equal(c.unpaired,span(Number(c.paired)*50,(Number(c.reports)-1)*50))
    assert.equal(c.different,pair.intervals)
    assert.equal(c.warnings,c.different)
    assert.equal(c.same_beat,runs.same_beat_reports)
    assert.equal(c.max_lag,runs.report_lag_max)
    assert.equal(c.last_report_after,runs.last_report_after)
    assert.match(c.schedule_sha256,hash)
    assert.equal(c.schedule_sha256===source.schedule,recording===before)
  }
}

function validateReads(rows,lookup) {
  // The earlier read table covers only models implicated in failed calls.
  const oldCounts=rows[0].operations.split(',')
  for(const r of lookup) {
    const i=controls.findIndex(q=>q.model===r.model)
    assert.ok(i>=0)
    assert.equal(oldCounts[i],r.reads)
  }
  const changed=rows.at(-1).operations
  for(const r of rows.slice(1))assert.equal(r.operations,changed)
  for(const r of rows){
    const values=r.operations.split(',')
    assert.equal(values.length,controls.length)
    for(const n of values)assert.match(n,/^(0|[1-9]\d*)$/)
  }
}

function validateHistory(d,before) {
  const {fresh,history}=d
  const reference=one(d['fresh-warnings'],w=>w.role==='reader')
  for(const [i,h] of history.entries()){
    const file=one(d.files,r=>r.role===h.scope)
    const pair=one(d.differences,r=>r.before==='old-live'&&r.after===h.scope&&r.lane==='digests')
    assert.equal(h.recording_sha256,before.fresh.replay_sha256)
    assert.equal(h.manifest_sha256,h.scope==='overlay'?old.manifest:current.manifest)
    assert.equal(h.old_end,before.fresh.last)
    assert.equal(h.end,fresh.last)
    assert.equal(h.registry,String(registry.length))
    assert.equal(h.states,file.states)
    assert.equal(h.checks,file.checks)
    assert.equal(h.mismatches,pair.different)
    assert.equal(h.status,h.mismatches==='0'?'0':'1')
    const {role,total,...categories}=reference
    const expected=String(Number(total)+Number(h.mismatches))
    assert.deepEqual(d['history-warnings'][i],{
      ...categories,scope:h.scope,checksum:h.mismatches,total:expected
    })
  }
}

function validateResidual(d) {
  const warnings=[...d['history-warnings'],...d['fresh-warnings']]
  const pattern=d.residual[0].multiplicities
  const counts=pattern==='-'?[]:pattern.split(',')
  for(const token of counts)assert.match(token,/^[1-9]\d*$/)
  const calls=String(counts.reduce((n,s)=>n+Number(s),0))
  for(const [i,row] of d.residual.entries()){
    assert.equal(row.calls,warnings[i].selector)
    assert.equal(row.calls,calls)
    assert.equal(row.multiplicities,pattern)
    assert.equal(row.prior_spelling,'0')
    assert.equal(row.same_sequence,'true')
  }
}

function checkField(d,before) {
  const id=d.fresh.case
  const source=baseline(id,before)
  validateFiles(d,before)
  validatePairs(d)
  validateCoverage(d,before,source)
  validateReads(d.reads,source.lookup)
  validateHistory(d,before)
  validateResidual(d)
  let changedResultBeats=0
  for(const [i,seat] of d.armies.entries()) {
    const oldSeat=before.armies[i]
    assert.equal(seat.result,oldSeat.result)
    changedResultBeats+=Number(oldSeat.beat!==seat.beat)
  }
  const same=d.compare.changed_states==='0'
  for(const name of ['lanes_sha256','dump_sha256'])
    assert.equal(d.outcome[name]===before.outcome[name],same)
  if(same)assert.equal(d.fresh.built,before.fresh.built)
  return {case:id,mismatches:+d.history[0].mismatches,unpairedChecks:+d.coverage[1].reports-Number(d.coverage[1].paired),
    selector:+d['history-warnings'][0].selector,changedResultBeats}
}

export function validate(data) {
  const fresh=verifySeries(data,29,previous.fresh)
  validateModels(data.models)
  for(const [name,order,key] of [
    ['history',scopes,'scope'],['history-warnings',scopes,'scope'],
    ['files',roles,'role'],['reads',readers,'role'],['coverage',readers,'role'],['residual',roles.slice(2),'role']
  ])assert.deepEqual(data[name].map(r=>[r.case,r[key]]),cases.flatMap(id=>order.map(role=>[id,role])))
  const pairs=roles.length*(roles.length-1)*lanes.length/2
  assert.deepEqual(data.differences.map(r=>r.case),cases.flatMap(id=>Array(pairs).fill(id)))
  const fields=cases.map(id=>checkField(indexByCase(data,id),indexByCase(previous,id)))
  return {fresh,fields}
}

export function verify(data) {
  const result=validate(data)
  assert.equal(sha(JSON.stringify(data)),pin)
  return result
}

if(import.meta.main)console.log(JSON.stringify(verify(load())))
