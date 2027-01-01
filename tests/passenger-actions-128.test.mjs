import assert from 'node:assert/strict'
import test from 'node:test'
import { passengerInputs, secondSinkInputs } from '../generators/model/consumer-controls.mjs'
import { inventory } from './helpers/attachment-frames.mjs'
import { table } from './helpers/weapon-models.mjs'
import { checkChanges } from './helpers/passenger-actions.mjs'

test('T667 replaces the four landing controls and extends just one sinking action', () => {
  const landing = table('T666/inputs')
  const sinking = table('T648/inputs272').map(r => ({
    ...r, model:'/units/urs0201/urs0201_lod0.scm', clip:'/units/urs0201/urs0201_asink03.sca',
    op:r.mode, previous:'-1', priorSha256:'-', secondsBits:r.duration,
  }))
  assert.deepEqual([landing.length,sinking.length], [40,16])
  const outputs = checkChanges(128, [...landing,...sinking])
  assert.equal(outputs.size, 5)
  assert.equal(outputs.get('272').tracks.length, 26)
  const fold = outputs.get('403')
  const foot = fold.tracks.indexOf('Right_Foot')
  assert(foot >= 0)
  assert(!outputs.get('404').tracks.includes('Right_Foot'))
  let reversals = 0
  for (let i = 1; i < fold.frames; i++) {
    const a = fold.key(foot,i-1).slice(3), b = fold.key(foot,i).slice(3)
    if (a.reduce((v,x,j) => v + x * b[j],0) < -1e-6) reversals++
  }
  assert.equal(reversals, 34)
})

test('T667 rejects changed landing and sinking selectors, clocks and sample order', () => {
  for (const [build,keys,values] of [
    [passengerInputs,'T666/inputs','T666/values'],
    [secondSinkInputs,'T648/inputs272','T648/channels272'],
  ]) {
    const run = (target, mutate) => build((key,fixtures) => {
      const rows = fixtures ? table(key) : inventory(key)
      return key === target ? mutate(rows) : rows
    })
    assert.doesNotThrow(() => run())
    assert.throws(() => run(keys, rows => rows.slice(1)))
    assert.throws(() => run(keys, rows => [rows[1],...rows.slice(1)]))
    assert.throws(() => run(values, rows => rows.toReversed()))
    for (const [key,val] of [['frames','0'],['parent','99'],['refSha256','-']]) {
      assert.throws(() => run(keys, rows => [{...rows[0],[key]:val},...rows.slice(1)]))
    }
  }
})
