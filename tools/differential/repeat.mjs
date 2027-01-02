import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { checkedFile, fileMatches, freshDirectory, sha256 } from '../files.mjs'
import { runBatch, runSeries, verifyBatchTools } from './candidate.mjs'
import { loadCases } from './plan.mjs'
import { generate } from './cases.mjs'
import { readBatch, report } from './report.mjs'
import { firstComparison, recheck } from './recheck.mjs'

const read = path => JSON.parse(readFileSync(path,'utf8'))
const save = (path,value) => writeFileSync(path,JSON.stringify(value,null,2)+'\n',{flag:'wx'})

function fields(value,names) {
  assert.deepEqual(Object.keys(value).sort(),names.toSorted(),'invalid batch plan fields')
}

export function batchPlan(plan,base,pin,launch) {
  fields(plan,['before','batches'])
  assert.match(plan.before,/^[a-f0-9]{64}$/)
  assert.match(pin,/^[a-f0-9]{64}$/)
  assert.notEqual(plan.before,pin,'same installation')
  assert(Array.isArray(plan.batches) && plan.batches.length,'empty batch plan')
  const used = new Set()
  const batches=plan.batches.map(entry=>{
    const added=Object.hasOwn(entry,'firstRun')
    const keys=['work','cases']
    if(!launch)keys.push('currentBatch')
    fields(entry,['name',...keys,added?'firstRun':'priorBatch'])
    if(added)assert.equal(entry.firstRun,true,'invalid first run')
    else keys.push('priorBatch')
    const {name}=entry
    assert.match(name,/^[a-z][a-z0-9-]{0,63}$/)
    assert(!used.has(name),'duplicate batch '+name)
    used.add(name)
    const paths=added?{name,firstRun:true}:{name}
    for(const key of keys){
      assert(typeof entry[key]==='string' && entry[key].trim(),'missing '+key)
      paths[key]=resolve(base,entry[key])
    }
    return paths
  })
  assert(batches.some(b=>!b.firstRun),'need a prior installation comparison')
  return batches
}

export function progress(before,after,batches,completed) {
  const rows=completed.flatMap(({name,delta})=>delta.rows.map(r=>({batch:name,...r})))
  const incomplete=batches.slice(completed.length).map(({name,ids})=>({name,ids}))
  const totals={jobs:rows.length,nonNeutral:rows.filter(r=>!r.neutral).length,
    incomplete:incomplete.reduce((n,b)=>n+b.ids.length,0)}
  const added=rows.filter(r=>r.before===null)
  if(added.length)totals.new=added.length
  for(const metric of ['live','ordered','strict']){
    totals[metric]={matched:0,recovered:0,regressed:0,different:0}
    if(added.length)totals[metric].new=0
    for(const r of rows){
      assert.equal(r.before===null,r[metric]==='new','inconsistent first run')
      assert(Object.hasOwn(totals[metric],r[metric]))
      totals[metric][r[metric]]++
    }
  }
  return {before,after,totals,incomplete,rows}
}

function inputs(batches) {
  const used=new Set()
  for(const batch of batches){
    batch.options=loadCases(batch.cases)
    batch.ids=batch.options.map(r=>r.id)
    for(const id of batch.ids){
      assert(!used.has(id),'duplicate trial '+id)
      used.add(id)
    }
  }
}

function checked(batch,root,pin) {
  const verified=read(join(root,'verified.json'))
  assert.equal(verified.pin,pin,batch.name+' manifest')
  assert.equal(verified.overlay,null,'expected an installed batch')
  verifyBatchTools(verified)
  assert.deepEqual(new Set(verified.cases),new Set(batch.ids),batch.name+' cases')
  const data=readBatch(root,batch.work)
  const byId=new Map(batch.options.map(o=>[o.id,generate(o).job]))
  for(const {record,ref} of data){
    const {job}=record
    assert.deepEqual(job,byId.get(job.id),job.id)
    const bytes=readFileSync(checkedFile(ref,'manifest.json'))
    assert.equal(sha256(bytes),record.manifest,job.id+' reference manifest')
    const source=JSON.parse(bytes)
    assert.deepEqual([source.id,source.digest,source.variant,source.cap,source.replaySHA256],
      [job.id,job.digest,job.field,job.cap,record.replay],job.id+' reference identity')
    fileMatches(checkedFile(batch.work,source.replay),{bytes:source.replayBytes,sha256:record.replay})
  }
  return {verified,data}
}

export async function repeat({plan,kit,pin,bin,out,grouped=false,logsync=false}) {
  if(grouped || logsync)assert(bin,'grouped or synchronous logging requires rerun')
  const source=read(plan)
  const batches=batchPlan(source,dirname(plan),pin,!!bin)
  inputs(batches)
  const roots=batches.flatMap(b=>[b.cases,b.work,...(b.firstRun?[]:[b.priorBatch]),...(bin?[]:[b.currentBatch])])
  const dir=freshDirectory(out,[kit,...roots,...(bin?[bin]:[])])
  const completed=[],current=[]
  let runs
  if(grouped){
    try {
      const jobs=batches.map(batch=>{
        if(!batch.firstRun)checked(batch,batch.priorBatch,source.before)
        return {work:batch.work,out:join(dir,'batch-'+batch.name),cases:batch.options}
      })
      runs=await runSeries({batches:jobs,kit,pin,bin,logsync})
    } catch(error) {
      save(join(dir,'incomplete.json'),progress(source.before,pin,batches,completed))
      throw new Error('Unfinished installation group',{cause:error})
    }
  }
  for(const [i,batch] of batches.entries()){
    const {name,work,options}=batch
    try {
      const old=batch.firstRun?null:checked(batch,batch.priorBatch,source.before)
      const first=old&&report(old.data)
      const path=bin ? join(dir,'batch-'+name) : batch.currentBatch
      const run=grouped ? runs[i] : bin && await runBatch({work,kit,pin,bin,out:path,cases:options,logsync})
      const next=checked(batch,path,pin)
      const last=run || report(next.data)
      const after={verified:next.verified,batch:last}
      const delta=batch.firstRun?firstComparison(after):recheck({verified:old.verified,batch:first},after)
      if(bin)save(join(path,'report.json'),last)
      current.push(...next.data)
      completed.push({name,delta})
      console.log(name,JSON.stringify(delta.totals))
    } catch(error) {
      save(join(dir,'incomplete.json'),progress(source.before,pin,batches,completed))
      throw new Error('Unfinished batch '+name,{cause:error})
    }
  }
  const data=report(current)
  const delta=progress(source.before,pin,batches,completed)
  assert.equal(delta.totals.jobs,data.trials.length)
  return {data,delta}
}
