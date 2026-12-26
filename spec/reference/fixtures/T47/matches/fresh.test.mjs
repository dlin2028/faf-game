import assert from 'node:assert/strict'
import test from 'node:test'
import {validateFresh,validateStop} from '../../T33/reports.mjs'
import {read} from '../../T33/revision.mjs'

const load=name=>read(import.meta.url,name)
const input={finished:load('fresh'),ongoing:load('stopped'),logs:load('fresh-warnings'),warnings:load('stopped-warnings')}
const earlier=load('../../T46/a30-trial')[0]
const edition='419a5f04497a059d571c9a605cd211952c5de0b1dd22d08062cab8a5aab4ed60'
const verify=({finished,logs,ongoing,warnings})=>{
  validateFresh(finished,logs,['A30'])
  const [r]=finished
  assert.equal(r.match_sha256,earlier.match_sha256)
  assert.notEqual(r.replay_sha256,earlier.recording_sha256)
  assert.deepEqual([r.last,r.winner,r.live_states,r.live_checks,r.reports,r.advances,r.verdict],
    ['24431','2','24432','489','489','24432','pass'])
  assert.equal(r.built.split(',').reduce((a,b)=>a+Number(b),0),3862)
  assert.deepEqual(logs.map(w=>[+w.selector,+w.discardedObject,+w.total]),[[427,97,536],[427,97,538]])
  validateStop(ongoing,warnings,{id:'A29',manifest:edition,limit:56000,defeated:[2,6,8]})
  assert.deepEqual(warnings.map(w=>[+w.selector,+w.discardedObject,+w.aiFault,+w.otherFault,+w.total]),
    [[8217,1092,1,4,9346],[8217,1092,1,4,9346]])
}

test('sim-21 completed March of Terns and stopped Outer Beacon with five seats active',()=>verify(input))
for (const [id,alter] of Object.entries({
  field:d=>d.finished[0].match_sha256='0'.repeat(64),
  result:d=>d.finished[0].winner='3',
  last:d=>d.finished[0].last='24483',
  complete:d=>d.finished[0].reports='488',
  fault:d=>d.warnings[0].aiFault='0',
  missing:d=>d.ongoing[0].missing='-',
  stopped:d=>d.ongoing[0].limit='28000',
  seats:d=>d.ongoing[0].active='1,3,4,5',
  episode:d=>d.ongoing[0].replay_sha256=d.ongoing[0].match_sha256.slice(1),
}))test('detect altered T47 '+id,()=>{
  const sample=structuredClone(input)
  alter(sample)
  assert.throws(()=>verify(sample),assert.AssertionError)
})
