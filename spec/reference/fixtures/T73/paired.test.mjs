import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { manifestSha256 } from './policy.mjs'

function table(name) {
  const text=readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
  const [head,...body]=text.trimEnd().split('\n').map(line=>line.split('\t'))
  assert.equal(new Set(head).size,head.length)
  return body.map(fields=>{
    assert.equal(fields.length,head.length)
    return Object.fromEntries(head.map((k,i)=>[k,fields[i]]))
  })
}
const measured=table('paired.tsv')
const base=table('../T71/fresh.tsv')
const outcome=table('../T71/outcome.tsv')
const total=(key,rows=measured)=>rows.reduce((s,r)=>s+Number(r[key]),0)

function check(rows) {
  assert.equal(rows.length,54)
  assert.equal(new Set(rows.map(r=>r.case)).size,54)
  assert.equal(new Set(rows.map(r=>r.replay_sha256)).size,54)
  for (const [i,r] of rows.entries()) {
    const f=base[i], o=outcome[i]
    for (const k of ['case','group','label']) assert.equal(r[k],o[k])
    for (const k of ['case','match_sha256','live_states','live_checks']) assert.equal(r[k],f[k])
    assert.equal(r.control_sha256,f.replay_sha256)
    assert.equal(r.control_sha256,o.capture_sha256)
    assert.notEqual(r.replay_sha256,r.control_sha256)
    assert.match(r.replay_sha256,/^[0-9a-f]{64}$/)
    assert.equal(o.manifest_sha256,manifestSha256)
    assert.equal(r.transition,({incomplete:'improved',pass:'retained-success'})[f.verdict])
    assert.equal(r.old_advances,f.advances)
    assert.equal(r.later_states,f.tail_states)
    assert.equal(r.later_checks,f.tail_checks)
    assert.equal(r.armies,f.seats)
    assert.equal(+r.builds,f.built.split(',').reduce((s,n)=>s+Number(n),0))
    for (const k of ['frames','sync_bytes','lanes_sha256','dump_sha256']) assert.equal(r[k],o[k])
    assert.equal(+r.live_states,+o.end+1)
    assert.equal(+r.frames,+r.live_states+2)
    const checks=Math.ceil(+r.live_states/50)
    assert.equal(+r.exact_reports,checks)
    assert.equal(+r.last_report_after,(checks-1)*50)
    assert.ok(+r.advances>=+r.live_states && +r.advances<=checks*50)
    assert.match(r.pending,/^[01]$/)
    for (const k of ['bytes','server_ms','reader_ms']) assert.match(r[k],/^[1-9]\d*$/)
    for (const k of ['read_delta','stat_delta']) assert.match(r[k],/^-?\d+$/)
  }
}

test('all producer pairs join the ordinary match, replay and result identities',()=>{
  check(measured)
  assert.equal(measured.filter(r=>r.transition==='improved').length,10)
  assert.equal(measured.filter(r=>r.advances!==r.old_advances).length,50)
  assert.equal(measured.filter(r=>r.read_delta!=='0'||r.stat_delta!=='0').length,41)
  assert.equal(measured.filter(r=>+r.advances===50*Number(r.live_checks)).length,6)
  assert.equal(total('pending'),40)
  assert.equal(total('live_states'),615796)
  assert.equal(total('later_states'),108)
  assert.equal(total('exact_reports'),12344)
  assert.equal(total('later_checks'),4)
  assert.equal(total('armies'),277)
  assert.equal(total('builds'),85217)
  assert.equal(total('sync_bytes'),233987050)
  assert.equal(total('old_advances'),615963)
  assert.equal(total('advances'),615972)
  assert.equal(total('server_ms'),12159422)
  assert.equal(total('reader_ms'),12596093)
  const bytes=readFileSync(new URL('paired.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
  assert.equal(hash('sha256',bytes),'d89c8029c3a3d37db15b1d74e5567894c097966196de4972f1ee590e08466adc')
})

test('a changed flag, substituted recording or delayed report cannot repair a loss',()=>{
  const x=measured.findIndex(r=>r.transition==='improved')
  assert(x>0)
  const r=measured[x]
  for(const patch of [{transition:'retained-success'},{replay_sha256:r.control_sha256},
    {dump_sha256:measured[0].dump_sha256},{exact_reports:String(+r.exact_reports-1)},
    {advances:String(50*Number(r.live_checks)+1)},{last_report_after:String(+r.last_report_after+1)}]) {
    assert.throws(()=>check(measured.with(x,{...r,...patch})),assert.AssertionError)
  }
  assert.throws(()=>check(measured.slice(1)),assert.AssertionError)
})

test('the independent replay, result and access scanners agree with all paired receipts',()=>{
  const independent=table('independent-check.tsv')
  const schedule=table('../T71/runs.tsv')
  assert.equal(independent.length,54)
  assert.equal(total('rows71',independent),1378382)
  assert.equal(total('rows73',independent),1378377)
  assert.equal(total('late',independent),11694)
  assert.equal(total('ordinary',independent),12338)
  assert.equal(independent.filter(t=>t.rows71!==t.rows73).length,39)
  assert.equal(independent.filter(t=>+t.readKeysChanged||+t.statKeysChanged).length,44)
  for (const [i,v] of independent.entries()) {
    const m=measured[i], b=base[i], r=schedule[i]
    assert.equal(v.field,m.case)
    assert.equal(v.field,r.case)
    assert.equal(v.end,b.last)
    assert.equal(v.frames,m.frames)
    assert.equal(v.updates,m.armies)
    assert.equal(v.ordinary,b.reports)
    assert.equal(v.missing,b.missing)
    assert.equal(v.extra,b.extra)
    assert.equal(v.gated,m.exact_reports)
    assert.equal(+v.late,+b.reports - Number(r.same_beat_reports))
    assert.equal(v.maxDelay,r.report_lag_max)
    assert.equal(v.statDelta,m.stat_delta)
    assert.equal(v.readDelta,m.read_delta)
    assert.equal(+v.rows73-Number(v.rows71),+v.statDelta+Number(v.readDelta))
    assert(+v.firstRow>0 && +v.firstUniqueMap>0 && +v.firstUniqueStat>0)
  }
  const raw=readFileSync(new URL('independent-check.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
  assert.equal(hash('sha256',raw),'50dee786919f5bae891fffa2f1887c4600c338cd61a581ca744e84c0a1912f81')
})
