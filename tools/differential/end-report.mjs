import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkedFile, sha256 } from '../files.mjs'
import { readReplay } from '../replay.mjs'
import { compareCase } from './compare.mjs'
import { auditAdvanceEnd } from './end-audit.mjs'
import { readBatch } from './report.mjs'
import { lines, table } from './tables.mjs'

const json=file=>JSON.parse(readFileSync(file,'utf8'))
const load=root=>Object.fromEntries(['state','checks','views','entries'].map(k=>[k,lines(join(root,k+'.txt'))]))
const allowed=new Set(['Advance','SetCommandSource','VerifyChecksum'])

const previous=table(new URL('../../spec/reference/fixtures/T616/startup.tsv',import.meta.url))

export function startupCounts(source,manifest) {
  const {id,replaySHA256}=source
  const match=previous.filter(r=>r.case===id && r.manifestSHA256===manifest && r.replaySHA256===replaySHA256)
  assert(match.length<=1,'ambiguous startup evidence')
  const [history]=match
  return ['writer','reader'].map(side=>{
    const observed=source[side]
    if(observed.startupWarnings!==undefined)return observed.startupWarnings
    if(history?.status!=='verified' || history[side+'ExtraFaults']!=='0' ||
        history[side+'Faults']!==String(observed.faults))return null
    return Number(history[side+'StartupWarnings'])
  })
}

export function advanceCount(recording,trial,checks) {
  const {closure,container,stream,records,header,reports}=recording
  assert.equal(container.encoding,'raw')
  assert.equal(stream.sha256,trial.replay)
  assert(closure.profile==='advance-eof' && closure.finalAdvance && !closure.endGame,'wrong ending')
  assert(records.length && records.at(-1).name==='Advance' && records.every(t=>allowed.has(t.name)))
  assert.deepEqual(header.armies.map(a=>[a.setup.ArmyName,a.setup.Team]),[['ARMY_1',2],['ARMY_2',3]])
  const advances=records.reduce((n,r)=>n+(r.name==='Advance'?r.delta:0),0)
  assert.equal(advances,stream.delta)
  const seen=new Set()
  for(const r of reports){
    assert(!seen.has(r.beat),'duplicate checksum')
    seen.add(r.beat)
    assert.equal(checks[r.beat/50],r.beat+' '+r.digest)
  }
  return advances
}

function prefixes(data,through) {
  return Object.fromEntries(Object.entries(data).map(([key,rows])=>{
    const kept=rows.filter(row=>parseInt(row,10)<=through)
    const digest=sha256(kept.length ? kept.join('\n')+'\n' : '')
    return [key,{rows:kept.length,sha256:digest,extra:rows.length-kept.length}]
  }))
}

export function candidateLead(args) {
  const lead=args.indexOf('--lead')
  assert(!args.some(k=>k.startsWith('--lead=')))
  if(lead<0)return 10
  assert.equal(args.lastIndexOf('--lead'),lead,'duplicate lead')
  assert.match(args[lead+1],/^(?:[1-9]|10)$/,'unsupported lead')
  return Number(args[lead+1])
}

function readWarning(dir,count) {
  const faults=lines(join(dir,'engine.log')).filter(l=>/Fault in file |Fault running lua script|Failed to run .* script/i.test(l))
  assert.equal(faults.length,count,'changed warning count')
  return faults.filter(l=>l.includes('SessionInit.lua') && l.includes('GetPreference')).length
}

function auditEntry(entry,prior,work) {
  const {dir,ref,record}=entry
  const trial=compareCase(entry)
  // The batch adds exercises after comparison. Check every serialized
  // comparison field, including outcomes, marker details and input reads.
  for(const [key,value] of Object.entries(JSON.parse(JSON.stringify(trial)))){
    assert.deepEqual(value,prior[key],key)
  }
  const {job,manifest,replay,candidate}=trial
  const source=json(join(ref,'manifest.json'))
  assert.equal(source.writer.stoppedBy,'--stop-beat')
  assert.equal(source.replay,'private/'+job.id+'/writer/output/game.scfareplay')
  const input=readReplay(readFileSync(checkedFile(work,source.replay)),{profile:'advance-eof',diagnostic:true})
  const left=load(ref),right=load(dir)
  const advances=advanceCount(input,trial,left.checks)
  assert.deepEqual(record.reports,input.reports.map(({beat,digest})=>({beat,digest})))
  const limits={candidate:candidateLead(json(join(dir,'launch.json')).args)}
  const startupWarnings=startupCounts(source,manifest)
  startupWarnings.push(readWarning(dir,record.warnings))
  const audit=auditAdvanceEnd(left,right,trial,{profile:'advance-eof',advances,limits,startupWarnings,fault:record.fault})
  const reference=prefixes(left,audit.sides.reference.lastState)
  const observed=prefixes(right,audit.sides.candidate.lastState)
  const equal=Object.keys(reference).every(k=>reference[k].sha256===observed[k].sha256)
  if(audit.suffixOnly)assert(equal)
  return {id:job.id,manifest,replay,candidate,advances,reference,observed,equal,...audit}
}

export function endReport(root,work) {
  const batch=readBatch(root,work)
  const {trials}=json(join(root,'report.json'))
  assert.equal(batch.length,trials.length)
  return batch.map((entry,i)=>auditEntry(entry,trials[i],work))
}

if(import.meta.main){
  const [root,work,extra]=process.argv.slice(2)
  assert(root && work && !extra,'Expected BATCH WORK')
  console.log(JSON.stringify(endReport(resolve(root),resolve(work))))
}
