import assert from 'node:assert/strict'
import {test} from 'node:test'
import {loadHistory,validateHistory} from '../../T33/reports.mjs'
import {read,validateRevision} from '../../T33/revision.mjs'

const files=name=>read(import.meta.url,name)
const replacement=['sim-27','53682efaedb6f08057b43cd58f333f3b739c350f071c67e2945feecf57b7f4cf']
const spec={cases:['A09'],donor:replacement,fresh:replacement,paths:6}
const input={runs:loadHistory(import.meta.url),mounts:files('mounts'),readers:files('readers')}
const earlier=files('../../T50/matches/history')
const paths=files('../../T50/matches/reads').filter(r=>r.scope==='overlay')
const old=files('../d09-mounts')
const ranges=group=>group.map(h=>({case:h.scope,match_sha256:h.recording_sha256,last:String(+h.states-1)}))

function verify({runs,mounts,readers}){
  validateHistory(runs,spec)
  assert.deepEqual(runs.history.map(h=>[h.scope,+h.mismatches,h.end]),[['overlay',40,'-'],['all',238,'13347']])
  assert.deepEqual(runs.historyWarnings.map(w=>[+w.selector,+w.total]),[[1,89],[0,334]])
  assert.deepEqual(runs.differences.filter(r=>r.baseline==='server').map(r=>[+r.first,+r.different]),
    [[11533,2003],[11550,40],[62,11919],[100,238]])
  assert.deepEqual(runs.reads.slice(0,6),paths)
  assert.deepEqual(mounts.map(x=>[x.model,x.read_count]),paths.map(x=>[x.model,x.operations]))
  for(const r of mounts){
    assert.equal(r.old_sha256,old.find(o=>o.model===r.model)?.donor_sha256)
    assert.match(r.new_sha256,/^[0-9a-f]{64}$/)
  }
  const part='/units/ueb2304/ueb2304_lod0.scm'
  assert.deepEqual(mounts.filter(r=>r.old_sha256!==r.new_sha256).map(r=>r.model),[part])
  assert.deepEqual(runs.reads.filter(r=>r.model===part).map(r=>r.operations),['1','0'])
  assert.deepEqual(readers.map(r=>[r.case,r.lane,r.first,+r.different,+r.added]),[
    ['overlay','state','11541',1769,229],['overlay','digests','11550',36,4],
    ['all','state','-',0,0],['all','digests','-',0,0]
  ])
  validateRevision(ranges(earlier),ranges(runs.history),readers)
}
test('D09 changes the historical override and leaves both whole runs equal',()=>verify(input))
for(const [label,edit] of [
  ['first difference',d=>d.readers[0].first='11533'],
  ['control SHA',d=>d.mounts[3].old_sha256='0'.repeat(64)],
  ['previous mount',d=>d.mounts[0].new_sha256='f'.repeat(64)],
  ['newer control read',d=>d.runs.reads[9].operations='1'],
  ['unused report',d=>d.runs.notices[0].missing_warnings='13500'],
  ['different whole command output',d=>d.readers[3].new_sha256='f'.repeat(64)],
  ['recorded end',d=>d.runs.history[0].end='13536'],
  ['slot count',d=>d.runs.historyWarnings[0].selector='0'],
  ['additional states',d=>d.readers[0].added='228']
]){
  test('reject changed '+label,()=>{
    const d=structuredClone(input)
    edit(d)
    assert.throws(()=>verify(d),{name:'AssertionError'})
  })
}
