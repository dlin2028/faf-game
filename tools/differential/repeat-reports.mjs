import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkedFile, sha256 } from '../files.mjs'
import { readReplay } from '../replay.mjs'
import { compareEvents, compareStreams } from './compare.mjs'
import { advanceCount } from './end-report.mjs'
import { readBatch, report } from './report.mjs'
import { lines, table } from './tables.mjs'

const streams=['state','checks','views','entries']
const source=entry=>JSON.parse(readFileSync(join(entry.ref,'manifest.json'),'utf8'))
const load=dir=>Object.fromEntries(streams.map(k=>[k,lines(join(dir,k+'.txt'))]))

// This profile records one check every 50 beats. A missing report
// remains absent even if a second recording supplies the same value.
export function reportSchedule(cap,checks,reports){
  assert(Number.isSafeInteger(cap)&&cap>=0)
  const want=Math.floor(cap/50)+1
  assert(checks.length>=want,'missing computed check')
  const stored=new Map()
  let last=-1,previousAdvance=0
  for(const {beat,digest,priorAdvances} of reports){
    assert(Number.isSafeInteger(beat)&&beat>last&&beat%50===0,'report order')
    assert.match(digest,/^[a-f0-9]{32}$/)
    assert.equal(checks[beat/50],beat+' '+digest,'report value')
    assert(Number.isSafeInteger(priorAdvances)&&priorAdvances>=beat,'report position')
    assert(priorAdvances>=previousAdvance&&(beat!==0||priorAdvances===0),'out of order advances')
    previousAdvance=priorAdvances
    stored.set(beat,priorAdvances)
    last=beat
  }
  return Array.from({length:want},(_,i)=>{
    const beat=50*i
    const [label,digest]=checks[i].split(' ')
    assert.equal(checks[i],label+' '+digest)
    assert.equal(label,String(beat))
    assert.match(digest,/^[a-f0-9]{32}$/)
    return {beat,digest,advance:stored.get(beat)??null}
  })
}

function native(entry,trial,work,meta,data){
  const bytes=readFileSync(checkedFile(work,meta.replay))
  const tape=readReplay(bytes,{profile:'advance-eof',diagnostic:true})
  const advances=advanceCount(tape,trial,data.checks)
  assert.deepEqual(entry.record.reports,tape.reports.map(({beat,digest})=>({beat,digest})))
  const checks=reportSchedule(trial.job.cap,data.checks,tape.reports)
  const missing=checks.filter(r=>r.advance===null).map(r=>r.beat)
  assert.deepEqual(missing,trial.scheduled.missing)
  return {replay:trial.replay,manifest:trial.manifest,provider:trial.candidate,
    advances,checks,missing,strict:trial.strict}
}

function pair(root,work,ids){
  const entries=readBatch(root,work).filter(e=>ids.includes(e.record.job.id))
  assert.deepEqual(entries.map(e=>e.record.job.id).sort(),[...ids].sort(),'missing repeat arm')
  const {trials,pairs}=report(entries)
  assert.equal(pairs.length,1,'different trial inputs')
  const [p]=pairs
  assert(p.ordinary&&p.probe&&p.sameLiveBehavior&&p.reference.events&&p.candidate.events,
    'ordinary and observed runs disagree')
  return new Map(entries.map((entry,i)=>{
    const t=trials[i],id=t.job.id
    assert.equal(t.overlay,null)
    assert(t.live&&!t.events.different&&t.outcomes.matchedResults,
      id+' reader mismatch '+JSON.stringify(t.first??t.events.first))
    const data=load(entry.ref),meta=source(entry)
    const {seed,trial,files,tools,mounts,variant,cap,digest,commit}=meta
    const inputs={seed,trial,files,tools,mounts,variant,cap,digest,commit}
    for(const value of Object.values(inputs))assert.notEqual(value,undefined,'input identity')
    return [id,{inputs,job:t.job,results:t.outcomes,data,markers:table(join(entry.ref,'events.tsv')),
      tape:native(entry,t,work,meta,data)}]
  }))
}

export function compareRepeat(prior,fresh){
  assert.deepEqual(fresh.inputs,prior.inputs,'changed simulation inputs')
  assert.deepEqual(fresh.job,prior.job,'changed scenario')
  assert.deepEqual(fresh.results,prior.results,'changed outcome')
  const {job,data}=prior
  const rows=compareStreams(data,fresh.data,job.cap)
  const events=compareEvents(job,prior.markers,fresh.markers)
  const first=Object.values(rows).map(r=>r.live.first).concat(events.first).filter(Boolean)
    .sort((a,b)=>a.tick-b.tick)[0]
  assert(Object.values(rows).every(r=>!r.live.different)&&!events.different,
    job.id+' repeat differs '+JSON.stringify(first))
  const counts=Object.fromEntries(streams.map(k=>[k,rows[k].live.reference]))
  const later=Object.fromEntries(streams.map(k=>[k,rows[k].tail.first?.tick??null]))
  return {id:job.id,probe:job.probe,cap:job.cap,script:job.digest,
    inputs:sha256(JSON.stringify(prior.inputs)),...counts,markers:events.reference,later,
    prior:prior.tape,repeat:fresh.tape}
}

export function repeatReports(before,original,after,repeat,ordinary,probe){
  const ids=[ordinary,probe]
  assert(ordinary&&probe&&ordinary!==probe)
  const a=pair(before,original,ids),b=pair(after,repeat,ids)
  assert(!a.get(ordinary).job.probe&&a.get(probe).job.probe,'reversed arms')
  const trials=ids.map(id=>compareRepeat(a.get(id),b.get(id)))
  return {complete:trials.every(t=>!t.repeat.missing.length),trials}
}

if(import.meta.main){
  const [before,original,after,repeat,ordinary,probe,...args]=process.argv.slice(2)
  assert(probe&&!args.length,'Expected OLD_BATCH OLD_WORK NEW_BATCH NEW_WORK ORDINARY PROBE')
  const result=repeatReports(resolve(before),resolve(original),resolve(after),resolve(repeat),ordinary,probe)
  console.log(JSON.stringify(result))
  if(!result.complete)process.exitCode=1
}
