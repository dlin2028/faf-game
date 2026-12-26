import assert from 'node:assert/strict'
import {test} from 'node:test'
import {load,validate,validateFresh} from '../../T33/reports.mjs'
import {read,validateRevision} from '../../T33/revision.mjs'

const files=name=>read(import.meta.url,name)
const replacement=['sim-25','019ae12b137f6ee5ee38a309c392af83f75181fdf01e348b0898cdc694908800']
const spec={cases:['A09'],donor:replacement,fresh:replacement,paths:6}
const actual={
  runs:load(import.meta.url),before:files('before'),warnings:files('before-warnings'),
  revision:files('revision'),mounts:files('mounts'),readers:files('readers')
}
const earlier=files('../../T45/matches/history').filter(r=>r.case==='A09')
const reads=files('../../T45/matches/reads').filter(r=>r.case==='A09'&&r.scope==='overlay')

function verify({runs,before,warnings,revision,mounts,readers}){
  validate(runs,spec)
  validateFresh(before,warnings,spec.cases)
  validateRevision(before,runs.fresh,revision)
  const [old]=before,[now]=runs.fresh
  assert.notEqual(old.replay_sha256,now.replay_sha256)
  for(const row of [old,now]){
    assert.deepEqual([row.verdict,row.winner,row.last,row.live_states,row.covered,row.built],
      ['pass','2','13347','13348','267','981,144,251,263,250,226,254,177'])
  }
  assert.deepEqual(revision.map(r=>[r.lane,+r.equal,+r.different]),[['state',13348,0],['digests',267,0]])
  assert.deepEqual(runs.history.map(h=>[h.scope,+h.mismatches,+h.end]),[['overlay',36,13307],['all',238,13347]])
  assert.deepEqual(runs.historyWarnings.map(w=>+w.selector),[1,0])
  assert.deepEqual(runs.differences.filter(r=>r.baseline==='server').map(r=>+r.first),[11533,11550,62,100])
  assert.deepEqual(runs.reads.slice(0,6),reads)
  assert.deepEqual(mounts.map(x=>[x.model,x.read_count]),reads.map(x=>[x.model,x.operations]))
  for(const r of mounts) for(const s of [r.old_sha256,r.new_sha256])assert.match(s,/^[0-9a-f]{64}$/)
  const path='/units/ueb2304/ueb2304_lod0.scm'
  assert.deepEqual(mounts.filter(r=>r.old_sha256!==r.new_sha256).map(r=>r.model),[path])
  assert.deepEqual(runs.reads.filter(r=>r.model===path).map(r=>r.operations),['1','0'])
  assert.deepEqual(readers.map(r=>[r.case,r.lane,r.first,+r.different,+r.lost]),[
    ['overlay','state','11539',1771,208],['overlay','digests','11550',36,4],
    ['all','state','-',0,0],['all','digests','-',0,0]
  ])
  const ranges=group=>group.map(h=>({case:h.scope,match_sha256:h.recording_sha256,last:String(+h.states-1)}))
  validateRevision(ranges(earlier),ranges(runs.history),readers)
}
test('the isolated reader changes while whole installations agree on Lacuna Basin',()=>verify(actual))
for (const [what,edit] of [
  ['recording',v=>v.before[0].replay_sha256=v.runs.fresh[0].replay_sha256],
  ['report',v=>v.runs.fresh[0].covered='266'],
  ['winner',v=>v.before[0].winner='3'],
  ['fresh state',v=>v.revision[0].different='1'],
  ['first change',v=>v.readers[0].first='11533'],
  ['extra mount',v=>v.mounts[0].new_sha256='0'.repeat(64)],
  ['read count',v=>v.runs.reads[3].operations='0'],
  ['new warning',v=>v.runs.historyWarnings[0].selector='0'],
  ['checks',v=>v.readers[3].old_sha256='f'.repeat(64)],
  ['truncation',v=>v.readers[0].lost='0']
])test('reject changed '+what,()=>{
  const copy=structuredClone(actual)
  edit(copy)
  assert.throws(()=>verify(copy),{name:'AssertionError'})
})
