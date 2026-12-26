import assert from 'node:assert/strict'
import {test} from 'node:test'
import {load,validateFresh,validateHistory,validateStop} from '../../T33/reports.mjs'
import {read} from '../../T33/revision.mjs'

const local=file=>read(import.meta.url,file)
const edition=['sim-24','9d3963ad0fd1de2f8a1f44db0ea141a36bb185e20279a5558d25d5a28f59358e']
const input={...load(import.meta.url),stop:local('stopped'),warnings:local('stopped-warnings')}
const options={cases:['A11','A14','A30'],donor:edition,fresh:edition,paths:14}

function check(d){
  validateHistory(d,options)
  const mounted=new Set([...local('../a30-model-queries'),...local('../../T48/a11-model-queries')].map(r=>r.model))
  mounted.add('/units/xsa0203/xsa0203_lod1.scm')
  assert.deepEqual(new Set(d.reads.map(r=>r.model)),mounted)
  assert.deepEqual(d.reads.map(r=>+r.operations),[
     0,0,0,0,0,0,0,1,0,0,0,0,0,1, 0,0,0,1,0,0,0,1,0,0,0,0,1,1,
     0,0,0,1,0,0,1,0,0,0,0,0,0,1, 0,1,1,0,0,0,1,0,0,0,0,0,1,0,
     0,1,2,1,1,1,1,1,0,0,1,2,1,1, 0,1,1,1,2,1,1,1,0,0,0,0,1,1
  ])
  assert.deepEqual(d.history.map(r=>[+r.mismatches,r.end]),
    [[0,'16559'],[330,'-'],[0,'17923'],[314,'17071'],[129,'24195'],[425,'-']])
  assert.deepEqual(d.differences.filter(r=>r.baseline==='server').map(r=>[+r.different,r.first]),[
    [0,'-'],[0,'-'],[16498,'62'],[330,'100'],[0,'-'],[0,'-'],
    [15767,'62'],[314,'100'],[6473,'17725'],[129,'17750'],[21109,'62'],[425,'100']
  ])
  assert.deepEqual(d.historyWarnings.map(r=>+r.selector),[3,0,142,11,486,444])
  assert.deepEqual(d.historyWarnings.map(r=>+r.missingMesh),[160,0,8,0,313,0])
  validateFresh(d.fresh,d.freshWarnings,['A11','A14'])
  assert.deepEqual(d.fresh.map(r=>[+r.winner,+r.last,+r.advances,r.verdict]),[[2,18371,18372,'pass'],[2,17071,17072,'pass']])
  assert.deepEqual(d.freshWarnings.map(r=>+r.selector),[0,0,11,11])
  validateStop(d.stop,d.warnings,{id:'A30',manifest:edition[1],limit:28000,defeated:[2,6,8]})
  assert.deepEqual(d.warnings.map(r=>+r.selector),[627,627])
}

test('two fresh passes, one capped trial and six historical readings',()=>check(input))
for(const [label,edit] of [
  ['moved observer',d=>d.history[2].scope='all'],
  ['lost actor read',d=>d.reads[7].operations='0'],
  ['new end',d=>d.history[5].end='24484'],
  ['changed timing',d=>d.differences[16].first='17724'],
  ['unexpected next beat',d=>d.fresh[0].last='18372'],
  ['missing participant',d=>d.stop[0].active='1,3,5,7'],
  ['duplicate seat',d=>d.stop[0].active='1,1,3,4,5,7'],
  ['invented win',d=>d.stop[0].reason='victory'],
  ['short stop',d=>d.stop[0].limit='27999'],
  ['borrowed match',d=>d.stop[0].match_sha256=d.fresh[1].match_sha256],
  ['wrong case',d=>d.stop[0].case='A29'],
  ['missing shutdown sample',d=>d.stop[0].tail_states='2'],
  ['manufactured report',d=>d.stop[0].missing='-'],
  ['changed report',d=>d.stop[0].different='27000'],
  ['changed warning',d=>d.warnings[0].total='0'],
  ['omitted warning',d=>d.warnings.pop()],
]){
  test('reject '+label,()=>{
    const d=structuredClone(input)
    edit(d)
    assert.throws(()=>check(d),{name:'AssertionError'})
  })
}
