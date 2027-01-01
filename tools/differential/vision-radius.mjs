import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { hashFile } from '../files.mjs'
import { diagnoseVisionRadius } from './candidate.mjs'
import { lines, table } from './cases.mjs'
import { compareEvents, compareStreams } from './compare.mjs'
import { report, readBatch } from './report.mjs'

const lanes=['state','checks','views','entries']

// Both directories are candidate outputs. The injected scenario never
// goes through the ordinary admission path or updates the coverage ledger.
export function compareRadius(trial,diagnostic,control,out){
  assert(trial.live && trial.events.different===0 && !trial.overlay)
  assert.equal(trial.job.id,'vision-655-p')
  assert(diagnostic.sensitivityOnly)
  assert.deepEqual([diagnostic.id,diagnostic.pin,diagnostic.original,diagnostic.replay,diagnostic.manifest],
    [trial.job.id,trial.candidate,trial.job.digest,trial.replay,trial.manifest])
  assert.notEqual(diagnostic.original,diagnostic.diagnostic)
  const dirs=[join(control,trial.job.id),join(out,'reduced-radius')]
  const samples=dirs.map(dir=>table(join(dir,'events.tsv')))
  const delta=compareEvents(trial.job,...samples)
  const data=dirs.map(dir=>Object.fromEntries(lanes.map(k=>[k,lines(join(dir,k+'.txt'))])))
  const streams=compareStreams(...data,trial.job.cap)
  const hashes=Object.fromEntries([...lanes,'events'].map(k=>{
    const name=k+(k==='events'?'.tsv':'.txt')
    return [k,dirs.map(dir=>hashFile(join(dir,name)).sha256)]
  }))
  return {sensitivityOnly:true,original:diagnostic.original,diagnostic:diagnostic.diagnostic,
    replay:trial.replay,manifest:trial.manifest,candidate:trial.candidate,native:diagnostic.native,
    desyncs:diagnostic.outcomes.desyncs,hashes,streams,
    observer:delta.byStage.observer,sight:delta.byStage.sight,first:delta.first,different:delta.different}
}

if(import.meta.main){
  const args=process.argv.slice(2)
  assert.equal(args.length,6,'Use WORK KIT PIN BIN VERIFIED_CONTROL FRESH_OUTPUT')
  const [work,kit,bin,control,out]=[0,1,3,4,5].map(i=>resolve(args[i]))
  const pin=args[2]
  const {trials,pairs}=report(readBatch(control,work))
  assert.deepEqual(trials.map(t=>t.job.id),['vision-655-a','vision-655-p'])
  assert(pairs.length===1 && pairs[0].sameLiveBehavior)
  assert(trials.every(t=>t.live && !t.events.different && t.candidate===pin && !t.overlay))
  const changed=await diagnoseVisionRadius({work,kit,pin,bin,out})
  const result=compareRadius(trials[1],changed,control,out)
  console.log(JSON.stringify(result,null,2))
  assert(result.different>0 && result.sight.different>0 && result.streams.checks.live.different>0 &&
    result.native>0 && result.desyncs.length>0,'vision sensitivity control survived')
}
