import assert from 'node:assert/strict'

// Pinned headless server, source 0, unit advances and checks every 50 ticks.
// This diagnoses the recording after playback. It cannot admit a missing check.
export function reportWindow({end,advances,header,bytes,checks,reports}){
  for(const n of [end,advances,header,bytes])assert(Number.isSafeInteger(n)&&n>=0)
  assert(advances>end&&header>0&&bytes>header)
  assert.equal(checks.length,Math.floor(end/50)+1,'Computed check count')
  assert(reports.length>0&&reports.length<=checks.length,'Stored report count')
  const opening=header+4
  assert.equal(bytes,opening+7*advances+23*reports.length,'Unaccounted command bytes')
  let previous=0,maximumLag=0
  for(const [i,check]of checks.entries()){
    const beat=i*50
    assert.equal(check.beat,beat,'Computed beat')
    assert.match(check.digest,/^[0-9a-f]{32}$/)
    const report=reports[i]
    if(!report){
      assert.equal(i,checks.length-1,'Multiple missing reports')
      assert(advances<=beat+98,'Missing report outside the issue limit')
      continue
    }
    const {source,priorAdvances:a,offset}=report
    assert.equal(source,0,'Unexpected command source')
    assert.equal(report.beat,beat,'Skipped or repeated report')
    assert.equal(report.digest,check.digest,'Stored and computed checks disagree')
    assert(Number.isSafeInteger(a)&&a>=previous&&a<advances,'Report needs a following advance')
    if(beat===0)assert.equal(a,0,'Opening report')
    else assert(a>=beat&&a<=beat+98,'Report outside the issue limit')
    assert.equal(offset,opening+7*a+23*i,'Unexpected report offset')
    maximumLag=Math.max(maximumLag,a-beat)
    previous=a
  }
  const complete=reports.length===checks.length
  const last=reports.at(-1),required=checks.at(-1).beat
  return {complete,required,computed:checks.length,stored:reports.length,
    missing:complete?null:required,advanceLimit:advances-1,availableLag:advances-1-required,
    lastBeat:last.beat,lastPrior:last.priorAdvances,lastOffset:last.offset,
    subsequentAdvances:advances-last.priorAdvances,maximumLag}
}
