import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { syrtis132Pins } from '../tools/neroxis-field.mjs'
import { verifySevenFieldAI } from './helpers/seven-field-playback.mjs'

verifySevenFieldAI('T744',syrtis132Pins,[130,131,132],6)
const rows = path => table(new URL('../spec/reference/fixtures/'+path+'.tsv',import.meta.url))

test('T744 preserves both writers and both readers for the T742 AI settings', () => {
  const now = rows('T744/settings-readers')
  const old = rows('T742/readers')
  const id = r => [r.name,r.source,r.kit].join('/')
  const order = (a,b) => id(a).localeCompare(id(b)) || Number(a.army ?? 0)-Number(b.army ?? 0)
  assert.equal(now.length,8)
  const outcomes = name => rows(name).sort(order)
  assert.deepEqual(outcomes('T744/settings-outcomes'),outcomes('T742/outcomes'))
  const drop = ({manifest,launch,access,log,changedReads,...rest}) => rest
  assert.deepEqual(now.map(drop).sort(order), old.map(drop).sort(order))
  const total = field => now.reduce((sum, row) => sum + Number(row[field]), 0)
  assert.deepEqual(['changedReads','warnings','faults','desyncs'].map(total),[0,152,12,0])
  assert.deepEqual(['states','checks','reports'].map(total),[99648,1996,1996])
  for (const row of now) {
    assert.equal(row.manifest,syrtis132Pins[row.kit])
    for (const k of ['launch','access','log']) assert.match(row[k],/^[a-f0-9]{64}$/)
    assert.equal(row.changedReads,'0')
    assert.equal(+row.warnings,row.name === 'norush' ? 8 : 30)
  }
})
