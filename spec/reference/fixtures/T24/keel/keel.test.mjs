import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function rows(suffix) {
  const text = readFileSync(new URL('keel-'+suffix+'.tsv',import.meta.url),'utf8').trimEnd()
  const [fields,...data] = text.split(/\r?\n/).map(line => line.split('\t'))
  return data.map(row => {
    assert.equal(row.length,fields.length)
    assert(row.every(v => /^[\w.+-]+$/.test(v)))
    return Object.fromEntries(fields.map((name,i) => [name,row[i]]))
  })
}
const model = 'e58b9a2a348b548f00c35203a4a219e02533740a07c45285ea631b7c0d0d52d0'
const trials = ['empty','plain','turn','settle','settleturn','shift','slant','low','east','back','smallshift','smallslant']
const streams = rows('streams')
const counts = rows('units-check')
const summary = rows('comparisons')
const readers = rows('readers')
const deltas = rows('deltas')

test('The selected model retains public unit observations on all twelve startup trials',() => {
  for (const list of [streams,counts,summary]) assert.deepEqual(list.map(s => s.trial),trials)
  assert.equal(new Set(streams.map(s => s.replay_sha256)).size,12)
  assert.equal(readers.length,24)
  assert.equal(streams.reduce((n,s) => n+Number(s.public_rows),0),675)
  for (const [i,s] of streams.entries()) {
    const c = summary[i]
    const u = counts[i]
    assert.equal(s.ref_public_sha256,s.third_public_sha256)
    assert.equal(s.ref_public_sha256,s.keel_public_sha256)
    assert.equal(s.public_rows,u.observed_unit_rows)
    assert.equal(+s.public_rows,s.trial === 'empty' ? 0 : +c.live_states === 261 ? 81 : 57)
    assert.equal(+c.different_unit_samples,0)
    for (const [key,value] of Object.entries(u)) {
      if (key.startsWith('different_') && key !== 'different_50000000') assert.equal(+value,0)
    }
    const pair = readers.filter(r => r.trial === s.trial)
    assert.deepEqual(pair.map(r => r.reader),['cand4','cand4obs'])
    for (const r of pair) {
      assert.equal(r.single_model_sha256,model)
      assert.equal(+r.carrier_data_ops,s.trial === 'empty' ? 0 : 1)
      assert.equal(r.mismatches,c.different_checks)
      assert.equal(r.live_entries,c.entries)
      assert.equal(+r.exit,s.trial === 'empty' ? 0 : 1)
    }
  }
})

test('One non-unit update and the native discrepancy remain on each carrier trial',() => {
  for (const [i,s] of streams.entries()) {
    const present = s.trial !== 'empty'
    const c = summary[i]
    const expected = present ? +c.live_states - 5 : 0
    const digests = new Set([s.ref_entry_sha256,s.third_entry_sha256,s.keel_entry_sha256])
    assert.equal(digests.size,present ? 3 : 1)
    for (const key of ['different_states','different_views','different_entries']) assert.equal(+c[key],expected)
    assert.equal(+counts[i].different_50000000,expected)
    assert.equal(+c.different_checks,present ? +c.checks-1 : 0)
    assert.deepEqual([c.first_state,c.first_view,c.first_check,c.first_entry],present ? ['5','5','50','5'] : ['-','-','-','-'])
    const list = deltas.filter(r => r.trial === s.trial)
    assert.equal(list.length,present ? 4 : 0)
    if (present) {
      const entry = list.find(r => r.lane === 'entries')
      assert.deepEqual([entry.beat,entry.field,entry.id_hex],['5','e','50000000'])
      assert(list.every(r => r.reference !== r.candidate))
    }
  }
})

test('Decimal text preserves the parent identifier on the two extended model repeats', () => {
  const records = rows('identity')
  assert.deepEqual(records.map(r => r.trial + '.' + r.reader),['settle.cand3id','settle.cand4id','settleturn.cand3id','settleturn.cand4id'])
  for (const r of records) {
    assert.equal(r.parent_decimal,'1342177282')
    assert.equal(r.parent_hex,'50000002')
    assert.equal(BigInt(r.parent_decimal).toString(16),r.parent_hex)
    assert.equal(+r.samples,27)
  }
})
