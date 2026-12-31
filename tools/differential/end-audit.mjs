import assert from 'node:assert/strict'
import { compareStreams } from './compare.mjs'

// Opt in only for the reviewed advance-at-EOF family. A producer suffix
// explains a strict difference without changing the original verdict.
export function auditAdvanceEnd(reference,candidate,trial,review){
  const {profile,advances,limits={},startupWarnings=[],fault=null}=review
  assert.equal(profile,'advance-eof')
  assert(Number.isSafeInteger(advances)&&advances>=0&&Number.isSafeInteger(advances+2))
  assert(Object.keys(limits).every(k=>k==='reference'||k==='candidate'))
  const {job,strict,live,tails,native,scheduled,events,outcomes,warnings}=trial
  assert(Number.isSafeInteger(job.cap)&&job.cap>=0)
  const streams=compareStreams(reference,candidate,job.cap)
  assert.deepEqual(streams,trial.streams,'different stream comparison')
  const expectedTick=advances+2
  const reasons=[],sides={}
  for(const [name,data] of Object.entries({reference,candidate})){
    const limit=Object.hasOwn(limits,name)?limits[name]:10
    assert(Number.isSafeInteger(limit)&&limit>=0&&limit<=10,'producer lead limit')
    const lastState=data.state.length-1,lastView=data.views.length-1
    const lead=lastView-lastState
    const expectedChecks=Math.floor(lastState/50)+1
    const missingChecks=Math.max(0,expectedChecks-data.checks.length)
    const extraChecks=Math.max(0,data.checks.length-expectedChecks)
    const missingViews=Math.max(0,-lead)
    sides[name]={lastState,lastView,lead,limit,missingViews,missingChecks,extraChecks}
    if(lastState!==expectedTick)reasons.push(name+' end tick')
    if(missingChecks||extraChecks)reasons.push(name+' check schedule')
    if(missingViews||lead>limit)reasons.push(name+' view coverage')
  }

  // compareStreams verifies each lane count and binds every ordered entry
  // to a view. Its first difference per stream is in ascending tick order.
  const overlap=Math.min(reference.views.length,candidate.views.length)
  const first={}
  for(const [name,{live,tail}] of Object.entries(streams)){
    const delta=live.first??tail.first
    if(!delta)continue
    first[name]=delta
    if(name==='state'||name==='checks'||delta.tick<overlap)reasons.push(name+' difference')
  }
  const extraViews=Math.abs(reference.views.length-candidate.views.length)
  if(!extraViews)reasons.push('no view suffix')

  const extraFaults=Array.from(warnings,(count,i)=>{
    const startup=startupWarnings[i]??(count===0?0:null)
    return Number.isSafeInteger(count)&&[0,1].includes(startup)&&count>=startup?count-startup:null
  })
  if(extraFaults.length!==3||extraFaults.some(n=>n!==0)||fault!==null)reasons.push('fault or unknown attribution')
  if(native!==0)reasons.push('native checks')
  if(scheduled.missing.length)reasons.push('missing reports')
  if(events.different!==0)reasons.push('markers')
  if(outcomes.matchedResults!==true)reasons.push('outcomes')
  if(live!==true)reasons.push('live comparison')
  return {
    suffixOnly:!reasons.length,reasons,expectedTick,sides,first,extraViews,
    strict,live,tails,native,scheduled,outcomes,markerDifferences:events.different,warnings,extraFaults,fault
  }
}
