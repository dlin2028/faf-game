import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

export const manifestSha256 = '166329b5477172a5136a92857a6bca5661dc4e4d9259612e83e2dd2ae6066de4'
export const binary = '453288d1ec4a8315c3d66db0d8807e52d44f50b408d3ddd18e331313324acea4'
export const flag = '--strict-local-reports'
export const digest = data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')

export function requireReceipt(receipt,objects) {
  assert.equal(digest(receipt),'a9daeacacbe5c959cfb35432f2db8d4179b751486e72ffd334a969bba3d366b6','T69 build changed')
  assert.equal(receipt.binary,binary)
  assert.equal(objects.length,864)
  assert.equal(digest(objects),receipt.objects)
}

export function schedule(api,group,scenarios) {
  assert.match(group,/^[1-8]$/)
  assert.equal(api.atlasManifest(group,'sim-30'),manifestSha256)
  assert.equal(digest(api.pins),'0aac9d5acd673d2b6940265f8c042f03d895763406d57f29f8fab52c7954ae0b')
  const batches=Array.from({length:8},(_,i)=>api.batchPlan(String(i+1)))
  assert.equal(digest(batches),'2a92661164f5c6fb23a82ac93d8f4a58142844b04dcef3247c3f0a25eb5c07c8','Batch edits')
  const plans=batches.map(b=>api.matchPlan(b.plan,scenarios))
  const hashes=plans.map(plan=>plan.map(t=>t.request.matchSha256))
  assert.equal(digest(hashes),'9b69be491521734b027a38c00ba5b37eacf58e929cc1f5347e68a772c38025ea','Changed match')
  const selected=batches[group-1]
  const cases=plans[group-1].map(({request,match},i)=>{
    const profile=api.atlas.find(p=>p.id===selected.plan[i].scenario)
    assert.equal(request.players.length,profile.slots)
    assert.equal(request.seed,4165)
    assert.equal(request.focus,-1)
    assert.equal(request.limit,profile.case==='A29'?112000:28000)
    assert.equal(request.map,'/maps/'+profile.id+'.v0001/'+profile.id+'.scmap')
    assert.equal(api.sha256(match),request.matchSha256)
    return {label:String(i+1).padStart(3,'0'),profile,request,match}
  })
  return {...selected,cases}
}

export const ceiling=end=>50*(Math.floor(end/50)+1)

export function marker(stdout,end) {
  const rows=stdout.split(/\r?\n/).filter(s=>s.includes('T69 closure'))
  assert.equal(rows.length,1,'Expected exactly one T69 marker')
  const m=/^\[\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\] T69 closure beat (0|[1-9]\d*) wait ([01])$/.exec(rows[0])
  assert.ok(m && +m[1]===end,'Invalid closure marker')
  return +m[2]
}

export function placement(stdout,end,stream,live,reader) {
  assert.ok(Number.isSafeInteger(end)&&end>0)
  const pending=marker(stdout,end)
  const n=stream.counts.Advance
  assert.ok(Number.isSafeInteger(n) && n>end && n<=ceiling(end),'Beyond exact issue horizon')
  assert.deepEqual(stream.header.sources,[{id:0,name:'server',timeoutBudget:-1}])
  assert.deepEqual(stream.stream.selected,[0])
  assert.equal(stream.closure.finalAdvance,true)
  assert.equal(stream.closure.endGame,false)
  assert.deepEqual(stream.issues,[])
  const expected=ceiling(end)/50
  assert.equal(stream.counts.SetCommandSource,1)
  assert.equal(stream.counts.VerifyChecksum,expected)
  assert.equal(stream.records.length,1+n+expected)
  assert.equal(stream.records[0].name,'SetCommandSource')
  assert.equal(stream.records[0].source,0)
  assert.equal(stream.records.at(-1).name,'Advance')
  const left=live.trimEnd().split(/\r?\n/), right=reader.trimEnd().split(/\r?\n/)
  assert.equal(left.length,expected)
  assert.equal(right.length,Math.ceil((end+3)/50))
  let prior=0, count=0
  const reports=[]
  for (let i=1;i<stream.records.length;i++) {
    const r=stream.records[i]
    assert.equal(r.source,0)
    assert.equal(r.priorAdvances,prior)
    if (r.name==='Advance') {
      assert.equal(r.delta,1)
      prior++
    } else {
      assert.equal(r.name,'VerifyChecksum')
      assert.equal(r.beat,50*count)
      assert.equal(r.beat,prior,'Report is not at its own advance count')
      assert.match(r.digest,/^[a-f0-9]{32}$/)
      assert.equal(left[count],r.beat+' '+r.digest)
      assert.equal(right[count],left[count])
      assert.deepEqual(stream.reports[count],r)
      reports.push({beat:r.beat,priorAdvances:prior,digest:r.digest})
      count++
    }
  }
  assert.equal(prior,n)
  assert.equal(count,expected)
  assert.equal(count,stream.reports.length)
  return {end,pending,advances:n,ceiling:ceiling(end),reports}
}

export function combined(records,outcomes,placements,labels) {
  const series=[records,outcomes,placements]
  return labels.length>0 && series.every(rows=>rows.length===labels.length &&
    labels.every((label,i)=>label===String(i+1).padStart(3,'0') && rows[i]?.label===label && rows[i].passed===true))
}

export function differences(a,b) {
  let count=0,first=null
  const common=Math.min(a.length,b.length)
  for (let i=0;i<common;i++) if (a[i]!==b[i]) {
    count++
    first??=i
  }
  return {common,count,first,left:a.length-common,right:b.length-common}
}
