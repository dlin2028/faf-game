import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readPanel,validatePanel} from '../T43/panels.mjs'
import {read} from '../T33/revision.mjs'

const schedule=[
  ['orig',11,'default',[13,16,18,21,47]],
  ['orig',17,'default',[2]],
  ['orig',20,'default',[14]],
  ['l25a11',11,25,[18,13,16,47,21]],
  ['l25a17',17,25,[2]],
  ['l25a20',20,25,[14]],
  ['l25b11',11,25,[18,13,16,47,21]],
  ['l25b17',17,25,[2]],
  ['l25b20',20,25,[14]]
]
const results={...readPanel(import.meta.url),times:read(import.meta.url,'durations')}
const original=readPanel(new URL('../T43/facts.test.mjs',import.meta.url))
const outside=read(import.meta.url,'../T42/matches/fresh').find(r=>r.case==='A14')
const key=r=>[r.trial,r.case]
function verify(data){
  const {captures,intervals,warnings,times}=data
  const stats=validatePanel(data,schedule)
  assert.deepEqual(stats,{states:177228,checks:3558,reports:3557,covered:3555,
    counts:{pass:15,extra:2,missing:3,short:1}})
  assert.equal(new Set(captures.map(r=>r.replay_sha256)).size,21)
  assert.deepEqual(captures.slice(0,6),original.captures.slice(0,6))
  assert.deepEqual(intervals.slice(0,6),original.intervals.slice(0,6))
  assert.deepEqual(warnings.slice(0,12),original.warnings.slice(0,12))
  for(const item of ['match_sha256','replay_sha256','case','winner','built','last','advances','reports','missing'])
    assert.equal(captures[6][item],outside[item])
  assert.equal(captures[6].manifest_sha256,'090cb2f066af398c86093e66f2b728be82311e8b07d7a9ae1598b13e153cc965')
  assert.deepEqual(times.map(key),captures.map(key))
  for (const r of times) for(const k of ['server_ms','reader_ms'])assert.match(r[k],/^[1-9]\d*$/)
  const repeated=captures.slice(7)
  assert.deepEqual(repeated.filter(r=>r.strict!=='pass').map(key),[['l25b11','A21']])
  assert.equal(repeated.reduce((n,r)=>n+Number(r.last)+1,0),118152)
  assert.equal(repeated.reduce((n,r)=>n+Number(r.reports),0),2372)
  assert.deepEqual(intervals.filter(r=>r.tail_state_diff!=='-').map(r=>[...key(r),r.tail_state_diff]),[['l25b11','A21','12304']])
  assert.ok(intervals.every(r=>r.tail_check_diff==='-'))
}

test('all fourteen new runs retain the original gameplay, one remains short',()=>verify(results))
for(const [label,change] of [
  ['wrong original',p=>p.captures[0].bytes='777'],
  ['crossed outside case',p=>p.captures[6].replay_sha256='e'.repeat(64)],
  ['changed setup',p=>p.captures[10].match_sha256='f'.repeat(64)],
  ['stale receipt',p=>p.captures[6].receipt='digest'],
  ['missed terminal report',p=>p.captures.at(-1).reports='297'],
  ['false pass',p=>p.captures[18].strict='pass'],
  ['hidden advance',p=>p.captures[18].advances='12304'],
  ['fabricated claim',p=>p.captures[18].observation='-'],
  ['after last advance',p=>p.captures[18].last_after='12303'],
  ['hidden shutdown change',p=>p.intervals[18].tail_state_diff='-'],
  ['missing timer',p=>p.times.pop()],
  ['invalid duration',p=>p.times[18].reader_ms='0']
])test('reject '+label,()=>{
  const copy=structuredClone(results)
  change(copy)
  assert.throws(()=>verify(copy),{name:'AssertionError'})
})
