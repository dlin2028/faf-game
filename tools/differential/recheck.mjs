import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readBatch, report } from './report.mjs'

const change=(a,b)=>a ? b?'matched':'regressed' : b?'recovered':'different'

function indexed({verified,batch}) {
  const {pin,overlay,cases,engine,tools}=verified
  assert.match(pin,/^[0-9a-f]{64}$/)
  assert.match(engine,/^[0-9a-f]{40}$/)
  assert(tools.length && tools.every(t=>t.name && t.bytes>0 && /^[0-9a-f]{64}$/.test(t.sha256)))
  assert(!overlay,'use an installed batch')
  const ids=new Set(cases)
  assert(ids.size && ids.size===cases.length,'empty or duplicate job')
  const grouped=new Map(),byId=new Map()
  for(const pair of batch.pairs){
    for(const id of [pair.ordinary,pair.probe]){
      assert(id && ids.has(id) && !grouped.has(id),'unpaired or repeated job')
      grouped.set(id,pair)
    }
  }
  for(const t of batch.trials){
    const {id,probe}=t.job
    assert(ids.delete(id) && grouped.has(id),'missing or repeated arm')
    assert.equal(grouped.get(id)[probe?'probe':'ordinary'],id)
    assert.equal(t.candidate,pin)
    assert(!t.overlay,'intervention in installed batch')
    byId.set(id,t)
  }
  assert(!ids.size,'missing trial')
  return {byId,grouped}
}

function scores(t) {
  const {streams,events,scheduled,outcomes}=t
  const field=k=>streams[k].live
  const stage=k=>events.byStage[k]??{rows:0,different:0}
  return {
    live:t.live, ordered:events.different===0, tails:t.tails, strict:t.strict,
    stateDiff:field('state').rows, checkDiff:field('checks').rows,
    viewDiff:field('views').rows, entryDiff:field('entries').rows,
    eventDiff:events.different, pointDiff:stage('point').different,
    native:t.native, missing:scheduled.missing, outcomes:outcomes.matchedResults,
    firstLive:t.first, firstEvent:events.first
  }
}

// An earlier load failure did not produce a comparable trial. Retain the
// full current score without inventing observations for the other side.
export function firstComparison(after) {
  const {byId,grouped}=indexed(after)
  const rows=[]
  for(const [id,t] of byId){
    const counts=Object.fromEntries(Object.entries(t.streams).map(([k,s])=>[k,s.live.reference]))
    rows.push({id,probe:t.job.probe,neutral:grouped.get(id).sameLiveBehavior===true,
      counts,events:t.events.reference,before:null,after:scores(t),live:'new',ordered:'new',strict:'new'})
  }
  return {rows,totals:{jobs:rows.length,nonNeutral:rows.filter(r=>!r.neutral).length,new:rows.length}}
}

export function recheck(before,after) {
  const a=indexed(before),b=indexed(after)
  const first=before.verified,last=after.verified
  assert.notEqual(first.pin,last.pin,'same installation')
  assert.equal(first.engine,last.engine)
  assert.deepEqual(first.tools,last.tools)
  assert.deepEqual(new Set(first.cases),new Set(last.cases),'different case sets')
  const rows=[]
  for(const [id,x] of a.byId){
    const y=b.byId.get(id)
    const l=a.grouped.get(id),r=b.grouped.get(id)
    assert.equal(l.key,r.key,'different pair for '+id)
    for(const key of ['job','replay','manifest','scheduled'])assert.deepEqual(x[key],y[key],id+' '+key)
    assert.deepEqual(x.outcomes.expectedResults,y.outcomes.expectedResults)
    const counts=Object.fromEntries(Object.entries(x.streams).map(([k,s])=>{
      assert.equal(s.live.reference,y.streams[k].live.reference)
      return [k,s.live.reference]
    }))
    assert.equal(x.events.reference,y.events.reference)
    const old=scores(x),current=scores(y)
    const neutral=l.sameLiveBehavior===true && r.sameLiveBehavior===true
    rows.push({id,probe:x.job.probe,neutral,counts,events:x.events.reference,
      before:old,after:current,live:change(old.live,current.live),
      ordered:change(old.ordered,current.ordered),strict:change(old.strict,current.strict)})
  }
  const totals=key=>Object.fromEntries(['matched','recovered','regressed','different']
    .map(status=>[status,rows.filter(r=>r[key]===status).length]))
  return {before:first.pin,after:last.pin,engine:last.engine,rows,
    totals:{jobs:rows.length,nonNeutral:rows.filter(r=>!r.neutral).length,
      live:totals('live'),ordered:totals('ordered'),strict:totals('strict')}}
}

export function compareInstallations(work,oldRoot,newRoot) {
  const run=root=>({
    verified:JSON.parse(readFileSync(join(root,'verified.json'),'utf8')),
    batch:report(readBatch(root,work))
  })
  return recheck(run(oldRoot),run(newRoot))
}

if(import.meta.main) {
  const args=process.argv.slice(2)
  assert.equal(args.length,3,'Use recheck.mjs WORK PRIOR_BATCH CURRENT_BATCH')
  console.log(JSON.stringify(compareInstallations(...args)))
}
