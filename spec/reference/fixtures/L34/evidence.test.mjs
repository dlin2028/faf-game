import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const table = file => records(readFileSync(new URL(file, import.meta.url), 'utf8'))
const reads = table('reads.tsv')
const pairs = table('../L39/pairs.tsv')

test('result beats, later moderator echoes and physical EOF stay separate', () => {
  assert.deepEqual(reads.map(r => r.article), pairs.map(r => r.article))
  assert.deepEqual(reads.map(r => r.desktop), ['a005', 'a006', 'a013', 'a014', 'a018', 'a019'])
  for (const [i, r] of reads.entries()) {
    const p = pairs[i]
    assert.equal(r.end, p.end)
    assert(+p.move < +r.defeat && +p.toggle < +r.defeat)
    assert.equal(+r.victory - +r.defeat, 52)
    assert.equal(+r.end - +r.victory, 30)
    assert.equal(+r.rows, +r.end + 3)
    assert.equal(+r.syncFileBytes, +r.syncPayloadBytes + 8 * +r.rows)
    assert.equal(+r.defeatEcho - +r.defeat, 5)
    assert.equal(+r.victoryEcho - +r.victory, 5)
    const longTail = ['a011', 'a012'].includes(r.article)
    assert.equal(+r.finalEcho - +r.end, longTail ? 3 : 2)
    assert.equal(+p.advances - +r.finalEcho, longTail ? 3 : 2)
  }
})

test('access totals exceed unique path counts and can differ within a pair', () => {
  assert.deepEqual(reads.map(r => +r.uniquePaths), [9142, 9143, 9070, 9069, 9070, 9069])
  assert.deepEqual(reads.map(r => +r.hostAccess), [23434, 23436, 23291, 23288, 23291, 23287])
  assert.deepEqual(reads.map(r => +r.hostAccess - +r.guestAccess), [1, 0, 1, 0, 0, -1])
  assert.deepEqual(reads.map(r => +r.syncFileBytes), [48671, 49148, 56861, 56861, 56861, 56384])
  for (const r of reads) assert(Math.min(+r.hostAccess, +r.guestAccess) > +r.uniquePaths)
})
