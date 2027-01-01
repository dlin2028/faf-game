import assert from 'node:assert/strict'
import test from 'node:test'
import { remainingPassengerInputs } from '../generators/model/consumer-controls.mjs'
import { inventory } from './helpers/attachment-frames.mjs'
import { table } from './helpers/weapon-models.mjs'
import { checkChanges } from './helpers/passenger-actions.mjs'

test('T674 verifies every changed local reading and preserves all other bindings', () => {
  const controls = table('T671/inputs')
  assert.equal(controls.length,22)
  const result = checkChanges(129,controls)
  assert.equal(result.size,4)
  for (const group of ['74','75']) {
    const {tracks} = result.get(group)
    assert.equal(tracks.at(-1),'Left_Arm_B01')
    assert(!tracks.includes('Right_Exhaust') && !tracks.includes('Left_Exhaust'))
  }
  for (const group of ['239','240']) {
    const {tracks} = result.get(group)
    assert.deepEqual(tracks.slice(-2),['Head','Left_Arm_B01'])
    assert.equal(tracks.filter(t => t === 'Head').length,1)
  }
})

test('T674 rejects the wrong arm, a duplicate binding and a mistimed release', () => {
  const run = (target, mutate) => remainingPassengerInputs((key,fixtures) => {
    const rows = fixtures ? table(key) : inventory(key)
    return key === target ? mutate(rows) : rows
  })
  assert.doesNotThrow(() => run())
  const key = 'T671/inputs'
  assert.throws(() => run(key, rows => rows.slice(0,-1)))
  for (const [field,value] of [['slot','5'],['parent','91'],['frames','0'],['op','omit'],['previous','6']]) {
    assert.throws(() => run(key, rows => rows.map(r =>
      r.group === '240' && r.slot === '6' ? {...r,[field]:value} : r)),field)
  }
  assert.throws(() => run('T671/values', rows => rows.toReversed()))
})
