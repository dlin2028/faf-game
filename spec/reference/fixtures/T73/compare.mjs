import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {existsSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {combined,differences,manifestSha256,schedule} from './policy.mjs'
import {assess,capture,identity,outcomes,privateTools,projectApi,reason,record} from './support.mjs'

const byLine=text=>text.trimEnd().split(/\r?\n/)
const noDifferences=lane=>!lane.count && !lane.left && !lane.right

function streams(live,playback) {
  const rows={}
  for (const key of ['states','digests']) {
    rows[key]=byLine(live[key])
    rows['tail_'+key]=byLine(playback[key]).slice(rows[key].length)
  }
  return rows
}

export function compare(before,after) {
  const lanes={}
  for (const key of ['states','digests','tail_states','tail_digests']) {
    const windows=differences(before.rows[key],after.rows[key])
    const index=windows.first
    lanes[key]={...windows,
      firstBefore:index===null?null:Number(before.rows[key][index].split(' ')[0]),
      firstAfter:index===null?null:Number(after.rows[key][index].split(' ')[0])}
  }
  const changed=[]
  for (const key of ['end','armies','winner','builds','terminal','roles','registry','logs','dump','laneFile']) {
    if (!isDeepStrictEqual(before[key],after[key])) changed.push(key)
  }
  const newWarnings=[]
  for (const role of ['server','reader']) {
    for (const [name,count] of Object.entries(after.logs[role])) {
      const prior=before.logs[role][name]??0
      if (count>prior) newWarnings.push({role,name,prior,count})
    }
  }
  const strict=before.strict ? (after.strict?'retained-success':'regressed')
    : (after.strict?'improved':'retained-rejection')
  const liveEqual=noDifferences(lanes.states) && noDifferences(lanes.digests)
  const tailEqual=noDifferences(lanes.tail_states) && noDifferences(lanes.tail_digests)
  const resultsEqual=!changed.some(k=>['end','armies','winner','builds','terminal','roles','registry'].includes(k))
  return {strict,changed,lanes,liveEqual,tailEqual,resultsEqual,newWarnings}
}

function batch(api,ctx,dir,group,gated,tools) {
  const {plan,timeoutSeconds,cases}=ctx.schedule
  const toolDir=join(dir,'tools')
  assert.deepEqual(api.json(dir,'plan'),plan)
  assert.deepEqual(api.json(dir,'timing'),{timeoutSeconds})
  assert.deepEqual(api.json(dir,'tools'),tools)
  for (const p of tools) api.fileMatches(api.checkedFile(toolDir,p.name),p)
  const experiment=identity(group)
  if (gated) assert.deepEqual(api.json(dir,'experiment'),experiment)
  else assert.ok(!existsSync(join(dir,'experiment.json')))
  const summary=api.json(dir,'summary')
  const {records,outcomes,placements}=summary
  const labels=cases.map(t=>t.label)
  for (const rows of gated?[records,outcomes,placements]:[records,outcomes]) {
    assert.deepEqual(rows.map(r=>r.label),labels)
  }
  const passed=api.batchPasses(records,outcomes) && (!gated || combined(records,outcomes,placements,labels))
  assert.deepEqual(summary,{...(gated?{experiment,placements}:{}),manifestSha256,records,outcomes,passed})
  return {...ctx,dir,toolDir,gated,summary}
}

async function observe(api,ctx,item,i) {
  const {dir,gated,summary}=ctx
  const {request,label}=item
  const base=join(dir,label)
  assert.deepEqual(api.json(base,'input'),{...request,manifestSha256})
  assert.ok(item.match.equals(readFileSync(api.checkedFile(base,'match.lua'))))
  const recording=capture(api,base,request,false)
  const {verdict,barrier,boundary,live,playback,diagnostic,access,registry}=assess(api,ctx,item,base,recording)
  assert.deepEqual(api.json(base,'verdict'),verdict)
  assert.deepEqual(summary.records[i],verdict)
  if (gated) {
    assert.deepEqual(api.json(base,'placement'),barrier)
    assert.deepEqual(summary.placements[i],barrier)
  } else assert.ok(!existsSync(join(base,'placement.json')))
  const close=await outcomes(api,base,item)
  assert.deepEqual(api.json(base,'outcomes'),close)
  assert.deepEqual(summary.outcomes[i],close)
  const logs=['server','reader'].map(role=>api.text(join(base,role),'game.log'))
  const roles=api.roles(logs[0],item)
  assert.deepEqual(roles,api.roles(logs[1],item))
  const {stream,pin}=recording
  api.fileMatches(recording.replay,pin)
  assert.deepEqual(Object.keys(stream.counts).sort(),['Advance','SetCommandSource','VerifyChecksum'])
  assert.equal(stream.counts.SetCommandSource,1)
  assert.equal(stream.records[0].name,'SetCommandSource')
  assert.equal(stream.records[0].source,0)
  assert.equal(stream.records.at(-1).name,'Advance')
  assert.ok(stream.records.every(r=>r.source===0 && (r.name!=='Advance'||r.delta===1)))
  const {players,stats,lastBeat}=live.result
  const armies=request.players.map(p=>{
    const result=players.find(x=>x.army===p.army)
    assert.equal(result.team,p.team)
    return {army:p.army,team:p.team,result:result.result}
  })
  const winner=[...new Set(armies.filter(p=>p.result==='victory 10').map(p=>p.team))]
  const builds=request.players.map(p=>stats.find(s=>s.name===p.name).general.built.count)
  const reports=stream.reports.map(({beat,source,priorAdvances,digest})=>({beat,source,priorAdvances,digest}))
  const {states,checks,reports:coverage,logs:errors}=diagnostic
  const strict=verdict.passed
  const paired=coverage.missing.length+coverage.extra.length===1 &&
    !coverage.different.length && !coverage.duplicate.length && !coverage.outOfOrder.length &&
    !coverage.wrongSource.length && !coverage.badTiming.length
  const last=50*Math.floor(lastBeat/50)
  const deliveryFailure=paired && (
    (coverage.missing[0]===last && verdict.error==='Missing or differing VerifyChecksum at beat '+last) ||
    (coverage.extra[0]===last+50 && verdict.error==='Extra live digest or VerifyChecksum'))
  return {
    strict,strictReason:verdict.error??null,boundary:!!boundary,outcomes:close.passed,outcomeReason:close.error??null,
    placement:barrier?.passed??null,placementReason:barrier?.error??null,pending:barrier?.pending??null,
    combined:strict && close.passed && (!gated || barrier.passed),deliveryFailure,
    end:lastBeat,roles,armies,winner,builds,terminal:close.players??null,
    access,registry,logs:errors,capture:pin,states,checks,reports,coverage,advances:stream.counts.Advance,
    dump:close.dump??null,laneFile:close.lanes??null,frames:close.frames??null,syncBytes:close.syncBytes??null,
    elapsedMs:{server:live.elapsedMs,reader:playback.elapsedMs},rows:streams(live,playback)
  }
}

const omitRows=({rows,...evidence})=>evidence

function unverified(api,dir,label,gated) {
  const file=(name)=>{
    try {
      const entry=api.json(join(dir,label),name)
      return entry.label===label && typeof entry.passed==='boolean'?entry.passed:null
    } catch {
      return null
    }
  }
  return {status:'unverified',strict:file('verdict'),outcomes:file('outcomes'),placement:gated?file('placement'):null}
}

async function reopen(api,ctx,item,i) {
  if (!ctx.failure) {
    try {
      return {status:'verified',...await observe(api,ctx,item,i)}
    } catch (error) {
      return {...unverified(api,ctx.dir,item.label,ctx.gated),reason:reason(error)}
    }
  }
  return {...unverified(api,ctx.dir,item.label,ctx.gated),reason:ctx.failure}
}

export function conclusion(before,after) {
  if (before.status!=='verified' || after.status!=='verified') return {review:'incomplete'}
  const changes=compare(before,after)
  const control=before.outcomes && (before.strict || before.deliveryFailure || before.boundary) &&
    before.states.differences===0 && before.checks.differences===0
  const noNewFaults=changes.newWarnings.every(w=>w.name==='preferences'||w.name==='otherWarning')
  const ok=control && after.combined && changes.liveEqual && changes.resultsEqual && noNewFaults
  return {review:ok?'candidate-matched':'requires-review',...changes}
}

async function review(args) {
  assert.equal(process.versions.node.split('.')[0],'24')
  assert.ok(args.length===7 && /^(?:all|[1-8])$/.test(args[6]),
    'compare.mjs PROJECT SIM30 PRIVATE_T69_BUILD T71_INPUT T73_INPUT NEW_REVIEW_DIR all|1..8')
  const [project,root,build,old,newer,out]=args.slice(0,6).map(p=>{
    assert.match(p,/^[a-z]:[\\/][ -~]+$/i)
    return resolve(p)
  })
  assert.equal(new Set([project,root,build,old,newer,out].map(p=>p.toLowerCase())).size,6)
  const api=await projectApi(project)
  const manifest=api.recheck(root,manifestSha256)
  const altered=privateTools(api,build)
  const all=args[6]==='all'
  const groups=all?Array.from({length:8},(_,i)=>String(i+1)):[args[6]]
  const records=[]
  api.freshDirectory(out,[project,root,build,old,newer,import.meta.dirname])
  for (const group of groups) {
    const spec=schedule(api,group,manifest.scenarios)
    const ctx={root,manifest,schedule:spec}
    const open=(parent,gated)=>{
      const dir=all?join(parent,'batch'+group):parent
      try {
        return batch(api,ctx,dir,group,gated,gated?altered:api.pins)
      } catch (error) {
        return {dir,gated,failure:reason(error)}
      }
    }
    const left=open(old,false),right=open(newer,true)
    for (const [i,item] of spec.cases.entries()) {
      const before=await reopen(api,left,item,i)
      const after=await reopen(api,right,item,i)
      const result=conclusion(before,after)
      const tag={group,label:item.label,field:item.profile.case,matchSha256:item.request.matchSha256}
      const receipt={...tag,before:omitRows(before),after:omitRows(after),comparison:result}
      record(out,tag.field,receipt)
      records.push({...tag,receipt:api.hashFile(api.checkedFile(out,tag.field+'.json')),
        review:result.review,strict:result.strict??null,tailsMatch:result.tailEqual??null,
        before:before.combined??null,after:after.combined??null})
      console.log(tag.field,result.review,result.strict??'-')
    }
  }
  api.recheck(root,manifestSha256)
  assert.equal(new Set(records.map(row=>row.field)).size,records.length)
  if (all) assert.equal(records.length,54)
  const count=predicate=>records.filter(predicate).length
  const summary={groups,manifestSha256,full:all,cases:records.length,
    unverified:count(r=>r.review==='incomplete'),reviewNeeded:count(r=>r.review==='requires-review'),
    candidateMatched:count(r=>r.review==='candidate-matched'),shutdownChanges:count(r=>r.tailsMatch===false),
    controlCombined:count(r=>r.before===true),candidateCombined:count(r=>r.after===true),
    strictTransitions:Object.fromEntries(['improved','regressed','retained-success','retained-rejection']
      .map(status=>[status,count(r=>r.strict===status)]))}
  record(out,'summary',{...summary,records})
  console.log(summary)
  return summary.candidateMatched===summary.cases
}

if (import.meta.main) {
  try {
    if (!await review(process.argv.slice(2))) process.exitCode=1
  } catch (error) {
    console.error(reason(error))
    process.exitCode=1
  }
}
