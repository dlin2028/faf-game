import assert from 'node:assert/strict'
import {test} from 'node:test'
import {validateHistory,loadHistory} from '../../T33/reports.mjs'
import {read} from '../../T33/revision.mjs'

const original=loadHistory(import.meta.url)
const models=read(import.meta.url,'../models-extra').map(r=>r.vpath)
const version=['sim-21','419a5f04497a059d571c9a605cd211952c5de0b1dd22d08062cab8a5aab4ed60']
const settings={cases:['A30','A29'],donor:version,fresh:version,paths:2}
function verify(data){
  validateHistory(data,settings)
  assert.deepEqual(data.reads.slice(0,2).map(r=>r.model),models)
  assert.deepEqual(data.reads.map(r=>+r.operations),[0,2,31,2,5,19,1,18])
  assert.deepEqual(data.history.map(r=>[+r.mismatches,r.end]),[[0,'24483'],[424,'24431'],[0,'-'],[518,'-']])
  assert.deepEqual(data.differences.filter(r=>r.baseline==='server').map(r=>[+r.different,r.first]),
    [[0,'-'],[0,'-'],[21059,'62'],[424,'100'],[0,'-'],[0,'-'],[25856,'62'],[519,'100']])
  assert.deepEqual(data.historyWarnings.map(r=>+r.selector),[659,427,2246,1036])
  assert.deepEqual(data.historyWarnings.map(r=>+r.missingMesh),[146,0,4756,0])
}

test('two projectile files preserve the old streams under override and the whole provider diverges',()=>verify(original))
for(const [what,edit] of [
  ['manufactured position',d=>d.notices[3].prior_advances='28000'],
  ['removed warning gap',d=>d.notices[3].missing_warnings='-'],
  ['cutoff presented as end',d=>d.history[2].end='28001'],
  ['missing shutdown observation',d=>d.history[2].states='28003'],
  ['wrong baseline',d=>d.history[2].old_end='27999'],
  ['crossed historical source',d=>d.history[1].recording_sha256=d.history[2].recording_sha256],
  ['miscounted read',d=>d.reads[0].operations='1'],
  ['wrong agent',d=>d.differences[4].baseline='reader'],
  ['missing sample',d=>d.differences[12].different='25855']
])test('reject '+what,()=>{
  const data=structuredClone(original)
  edit(data)
  assert.throws(()=>verify(data),{name:'AssertionError'})
})
