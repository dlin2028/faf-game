import assert from 'node:assert/strict'
import {test} from 'node:test'
import {loadHistory,validateHistory} from '../../T33/reports.mjs'
import {read,validateRevision} from '../../T33/revision.mjs'

const files=name=>read(import.meta.url,name)
const sim28=['sim-28','991f8ef7a85106761037c8c305099297ead419e60292966c80e7baa0983d6428']
const prior=files('../../T53/matches/history')
const previous=files('../../T53/matches/readers')
const old=files('../e09-mounts')
const earlier=files('../../T53/matches/reads')
const data={...loadHistory(import.meta.url),mounts:files('mounts'),readers:files('readers')}
const ranges=group=>group.map(h=>({case:h.scope,match_sha256:h.recording_sha256,last:String(+h.states-1)}))

function verify(d) {
  validateHistory(d,{cases:['A09'],donor:sim28,fresh:sim28,paths:6})
  assert.deepEqual(d.history,prior)
  assert.deepEqual(d.reads,earlier)
  assert.deepEqual(d.historyWarnings.map(r=>[+r.total,+r.selector,+r.checksum]),[[85,0,40],[334,0,238]])
  assert.deepEqual(d.differences.filter(r=>r.baseline==='server').map(r=>[+r.first,+r.different]),
    [[11533,2003],[11550,40],[62,11919],[100,238]])
  assert.deepEqual(d.mounts.map(r=>[r.model,r.read_count]),earlier.slice(0,6).map(r=>[r.model,r.operations]))
  for(const row of d.mounts) {
    assert.equal(row.old_sha256,old.find(r=>r.model===row.model)?.donor_sha256)
    assert.match(row.new_sha256,/^[a-f0-9]{64}$/)
  }
  const path='/units/ueb2304/ueb2304_lod0.scm'
  assert.deepEqual(d.mounts.filter(r=>r.old_sha256!==r.new_sha256).map(r=>r.model),[path])
  assert.deepEqual(d.reads.filter(r=>r.model===path).map(r=>r.operations),['1','0'])
  validateRevision(ranges(prior),ranges(d.history),d.readers)
  assert.deepEqual(d.readers.map(r=>r.old_sha256),previous.map(r=>r.new_sha256))
  assert.deepEqual(d.readers.map(r=>[r.first,+r.different,+r.equal]),
    [['11543',1996,11543],['11550',40,231],['-',0,13350],['-',0,267]])
}

test('same total mismatches can hide a different A09 trajectory',()=>verify(data))
for(const [field,alter] of Object.entries({
  warning:d=>d.historyWarnings[0].selector='1',
  recording:d=>d.history[0].recording_sha256='a'.repeat(64),
  read:d=>d.reads[9].operations='1',
  mount:d=>d.mounts[1].new_sha256='e'.repeat(64),
  reader:d=>d.readers[2].old_sha256='f'.repeat(64),
  check:d=>d.readers[1].different='39',
  end:d=>d.history[0].end='13536',
  early:d=>d.readers[0].first='11542',
})) test('reject a changed E09 '+field,()=>{
  const changed=structuredClone(data)
  alter(changed)
  assert.throws(()=>verify(changed),assert.AssertionError)
})
