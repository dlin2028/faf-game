import assert from 'node:assert/strict'
import {test} from 'node:test'
import {load,verify} from './verify.mjs'

const evidence=load()
const find=(rows,operation)=>rows.find(r=>r.operation===operation)
const row=(table,id,edition='sim-26')=>table.find(r=>r.case===id && r.edition===edition)

test('reconcile every field, event, role and original group',()=>{
  assert.deepEqual(verify(evidence),{games:108,logs:216,events:75394})
  const balanced=row(evidence.roles,'A04')
  assert.deepEqual([balanced.same_total,balanced.same_counts,balanced.same_order],['true','false','false'])
  assert.deepEqual([balanced.reader_prefix,balanced.server_suffix],['2','2'])
  assert.equal(row(evidence.roles,'A51').order,'8,7,6,5,4,3,2,1')
  for(const [edition,extra,events] of [['sim-11',15,35],['sim-26',19,41]]){
    const differences=evidence.roles.filter(r=>r.edition===edition && +r.server_suffix)
    assert.equal(differences.length,extra)
    assert.equal(differences.reduce((n,r)=>n+Number(r.server_suffix),0),events)
  }
})

test('distinguish faults under the same group and keep unresolved details explicit',()=>{
  const op=name=>find(evidence.operations,name)
  assert.equal(op('OnAdjacentTo').group,'otherWarning')
  assert.equal(op('OnAdjacentTo').server_26,'188')
  assert.equal(op('OnNotAdjacentTo').reader_26,'15')
  assert.equal(op('GetNumCategoryFactories').group,'aiFault')
  assert.equal(op('GetNumCategoryFactories').server_26,'1')
  assert.equal(op('ParseEntityCategory').context,'EngineerTryRepair')
  assert.equal(op('find').reason,'nil-string-argument')
  assert.equal(op('AssignUnitsToPlatoon').reason,'unspecified-fault')
  const selector=evidence.codes.find(c=>c.key==='Buildpoint_Center')
  assert.deepEqual([selector.operation,selector.actor,selector.reader_26],['unnamed-call','-','34'])
})

for(const [label,edit,reason] of [
  ['omitted field',d=>d.roles.pop()],
  ['duplicate field',d=>d.roles[2]=d.roles[0],/completed games/],
  ['missing reader',d=>d.order.pop()],
  ['duplicate role',d=>d.order[1]=d.order[0]],
  ['wrong manifest',d=>d.roles[1].manifest_sha256=d.roles[0].manifest_sha256,/completed games/],
  ['wrong match',d=>d.roles[2].match_sha256=d.roles[0].match_sha256,/completed games/],
  ['wrong recording',d=>d.roles[1].replay_sha256=d.roles[0].replay_sha256,/completed games/],
  ['reversed starting slots',d=>row(d.roles,'A51').order='1,2,3,4,5,6,7,8',/completed games/],
  ['changed winner',d=>d.roles[0].winner='3',/completed games/],
  ['different final beat',d=>d.roles[0].last='9244',/completed games/],
  ['hidden recording failure',d=>row(d.roles,'A13','sim-11').verdict='pass',/completed games/],
  ['absent event',d=>d.order[0].codes=d.order[0].codes.slice(0,-3),/missing events/],
  ['invented event',d=>d.order[0].codes+=',1',/excess events/],
  ['unknown code',d=>d.order[0].codes=d.order[0].codes.replace(/^\d+/,'999'),/unknown code/],
  ['changed trial group',d=>d.order[0].codes=d.order[0].codes.replace(/^\d+/,'1'),/retained groups/],
  ['altered code count',d=>d.codes[0].server_11='1',/code totals/],
  ['omitted field count',d=>d.counts.pop(),/per-field counts/],
  ['invented field count',d=>d.counts[0].reader_11='0',/per-field counts/],
  ['concealed fault',d=>find(d.codes,'OnAdjacentTo').kind='notice',/screened definitions/],
  ['invented actor',d=>find(d.codes,'unnamed-call').actor='ueb1201',/screened definitions/],
  ['unsupported diagnosis',d=>find(d.codes,'AssignUnitsToPlatoon').reason='bad-argument',/screened definitions/],
  ['extra data column',d=>d.codes[0].message='extra'],
  ['omitted operation',d=>d.operations.pop(),/operation totals/],
  ['unreported callback',d=>find(d.operations,'OnNotAdjacentTo').reader_26='0',/operation totals/],
  ['unsupported unclassified count',d=>d.operations.find(r=>r.kind==='unclassified').server_26='1',/operation totals/],
  ['missing unclassified category',d=>d.operations=d.operations.filter(r=>r.kind!=='unclassified'),/operation totals/],
  ['equal totals flagged as equal counts',d=>row(d.roles,'A04').same_counts='true',/role comparison/],
  ['incorrect comparison',d=>d.roles[0].same_order='true',/role comparison/],
  ['incorrect server suffix',d=>row(d.roles,'A04').server_suffix='0',/role comparison/],
  ['reader reordered after startup',d=>swap(d.order[1]),/role order after preferences/],
  ['both roles reordered together',d=>{swap(d.order[0]);swap(d.order[1])},/observed order/]
])test('reject '+label,()=>{
  const data=structuredClone(evidence)
  edit(data)
  assert.throws(()=>verify(data),reason??{name:'AssertionError'})
})

function swap(record) {
  const runs=record.codes.split(',')
  const a=runs.at(-2),b=runs.at(-1)
  assert.notEqual(a,b)
  runs.splice(-2,2,b,a)
  record.codes=runs.join(',')
}
