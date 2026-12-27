import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { manifestSha256 } from './policy.mjs'

const pin = s => {
  assert.equal(typeof s, 'string')
  assert.match(s, /^[0-9a-f]{64}$/)
  return s
}
const nonnegative = n => {
  assert(Number.isSafeInteger(n) && n >= 0)
  return n
}
const sum = a => a.reduce((n,x) => n + nonnegative(x), 0)
const validate = (n, m) => { assert.equal(n,m); return n }
const reduce = (x,y) => nonnegative(y) - nonnegative(x)

function compare(row) {
  const {before:a,after:b,comparison:c} = row
  assert.match(row.field,/^A(?:0[1-9]|[1-4]\d|5[0-4])$/)
  assert.match(row.group,/^[1-8]$/)
  assert.match(row.label,/^00[1-8]$/)
  assert.equal(c.review,'candidate-matched')
  assert.equal(c.strict,a.strict?'retained-success':'improved')
  assert.deepEqual(c.changed,[])
  assert.deepEqual(c.newWarnings,[])
  for (const ok of [c.liveEqual,c.tailEqual,c.resultsEqual,b.strict,b.combined,b.placement]) assert.equal(ok,true)
  assert.equal(typeof a.strict,'boolean')
  assert([0,1].includes(b.pending))
  const live = nonnegative(b.end) + 1
  const checks = Math.ceil(live/50)
  const tail = Math.ceil((live+2)/50) - checks
  const totals = {states:live,digests:checks,tail_states:2,tail_digests:tail}
  for (const [key,n] of Object.entries(totals)) {
    assert.deepEqual(c.lanes[key],{common:n,count:0,first:null,left:0,right:0,firstBefore:null,firstAfter:null})
  }
  for (const v of [a,b]) {
    assert.equal(v.status,'verified')
    assert.equal(v.outcomes,true)
    assert.equal(v.registry.registrations,5334)
    assert.equal(v.frames,live+2)
    assert.deepEqual(v.states,{live,tail:2,differences:0,first:null})
    assert.deepEqual(v.checks,{live:checks,tail,differences:0,first:null})
    assert.equal(v.coverage.total,v.reports.length)
    assert.equal(v.roles.length,v.armies.length)
    assert.equal(v.terminal.length,v.armies.length)
  }
  for (const key of ['end','roles','armies','winner','builds','terminal','registry','logs','dump','laneFile','frames','syncBytes']) {
    assert.deepEqual(b[key],a[key])
  }
  assert.deepEqual(b.coverage,{total:checks,covered:checks,missing:[],extra:[],duplicate:[],
    outOfOrder:[],different:[],wrongSource:[],badTiming:[]})
  assert(b.advances>=live && b.advances<=checks*50)
  b.reports.forEach((r,i) => {
    assert.equal(r.beat,i*50)
    assert.equal(r.priorAdvances,r.beat)
    assert.equal(r.source,0)
    assert.match(r.digest,/^[a-f0-9]{32}$/)
  })
  const x=a.access.operations, y=b.access.operations
  for (const key of ['packages','generation','content','models']) assert.deepEqual(b.access[key],a.access[key])
  for (const key of ['map','list','listed','open']) assert.equal(y[key],x[key])
  return [row.field,row.group,row.label,pin(row.matchSha256),pin(a.capture.sha256),pin(b.capture.sha256),
    nonnegative(b.capture.bytes),c.strict,nonnegative(a.advances),nonnegative(b.advances),b.pending,
    live,checks,2,tail,nonnegative(b.reports.length),b.reports.at(-1).priorAdvances,
    b.armies.length,sum(b.builds),nonnegative(b.frames),nonnegative(b.syncBytes),pin(b.laneFile.sha256),
    pin(b.dump.sha256),reduce(x.read,y.read),reduce(x.stat,y.stat),nonnegative(b.elapsedMs.server),
    nonnegative(b.elapsedMs.reader)].join('\t')
}

export function screen(root) {
  const review=JSON.parse(readFileSync(join(root,'summary.json')))
  assert.equal(review.manifestSha256,manifestSha256)
  assert.equal(review.full,true)
  assert.equal(review.cases,54)
  assert.equal(review.records.length,54)
  assert.equal(new Set(review.records.map(r=>r.field)).size,54)
  const rows=['case group label match_sha256 control_sha256 replay_sha256 bytes transition old_advances advances pending live_states live_checks later_states later_checks exact_reports last_report_after armies builds frames sync_bytes lanes_sha256 dump_sha256 read_delta stat_delta server_ms reader_ms'.replaceAll(' ','\t')]
  for (const rec of review.records) {
    assert.match(rec.field,/^A\d\d$/)
    const data=readFileSync(join(root,rec.field+'.json'))
    validate(data.length,rec.receipt.bytes)
    validate(hash('sha256',data),rec.receipt.sha256)
    const row=JSON.parse(data)
    for (const key of ['field','group','label','matchSha256']) validate(row[key],rec[key])
    validate(row.comparison.review,rec.review)
    validate(row.comparison.strict,rec.strict)
    rows.push(compare(row))
  }
  return rows.join('\n')+'\n'
}

if (import.meta.main) process.stdout.write(screen(process.argv[2]))
