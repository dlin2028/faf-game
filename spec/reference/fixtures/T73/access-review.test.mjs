import assert from 'node:assert/strict'
import test from 'node:test'
import { compareAccess } from './access-review.mjs'

const compare = (a,b) => compareAccess(a,'batch1',b,'batch2')
test('same local role, different root, unchanged relative path', () => {
  const row = compare('read batch1\\x\n','read batch2\\x\n')
  assert.deepEqual(row.localized,[1,1])
  assert.equal(row.first,null)
  assert.deepEqual(row.changes,[])
  assert.equal(compare('read batch1\\x\n','read batch2\\y\n').paths.gained,1)
  assert.equal(compare('read batch10\\x\n','read batch20\\x\n').paths.lost,1)
})
test('stat repeats, changed order, changed operation and hidden cancellation', () => {
  const pair = compare('read x\nstat x\n','read x\nstat x\nstat x\n')
  assert.equal(pair.first,3)
  assert.equal(pair.firstWithInitialStats,null)
  assert.equal(pair.firstWithoutStats,null)
  assert.equal(pair.changes[0].after,2)
  const swap = compare('read x\nmap x\n','map x\nread x\n')
  assert.equal(swap.firstOperand,null)
  assert.equal(swap.firstWithEqualCounts,1)
  assert.equal(swap.firstWithoutStats,1)
  assert.equal(swap.firstDistinct,1)
  assert.deepEqual(swap.changes,[])
  const changed = compare('read x\n','map x\n')
  assert.equal(changed.firstOperand,null)
  assert.deepEqual(changed.changes.map(x => [x.before,x.after]),[[1,0],[0,1]])
  const cancel = compare('read x\nread x\nread y\n','read x\nread y\nread y\n')
  assert.equal(cancel.first,2)
  assert.deepEqual(cancel.before,cancel.after)
  assert.equal(cancel.changes.length,2)
  assert.equal(cancel.ordered.read.distinct,null)
  assert.equal(cancel.paths.changed,2)
})
test('reject incomplete or unknown access rows', () => {
  assert.throws(() => compare('read x','read y\n'),/unfinished/)
  assert.throws(() => compare('seek x\n','read x\n'),/bad access/)
})
test('repeated reads of the same model do not imply a new file', () => {
  const model = 'read sample\\content\\test.scm\n'
  const pair = compare(model.repeat(5),model.repeat(6))
  assert.deepEqual(pair.changes,[{id:1,op:'read',type:'content-scm',before:5,after:6}])
  assert.equal(pair.firstWithoutStats,6)
  assert.equal(pair.ordered.read.distinct,null)
  assert.deepEqual(pair.paths,{lost:0,gained:0,changed:1})
})
