import assert from 'node:assert/strict'
import { table } from '../../tools/differential/tables.mjs'

export function checkRiderFault(ledger) {
  const source = name => table(new URL('../../spec/reference/fixtures/T540/' + name + '.tsv', import.meta.url))
  const events = source('event-hashes')
  const receipts = source('fault-candidate')
  const controls = source('trials').filter(row => row.run === 'walk')
  const ids = new Set(ledger.rows('recordings').map(r => r.id))
  const held = ledger.rows('quarantine')
  assert.equal(controls.length, 2)
  assert.equal(held.length, 2)
  for (const control of controls) {
    assert(!ids.has(control.id))
    const same = r => r.id === control.id && r.run === 'walk'
    const row = held.find(r => r.id === control.id)
    const receipt = receipts.find(same)
    for (const key of ['scriptSHA256','replaySHA256','manifestSHA256','states','checks','views','entries',
      'stored','markers','calls','gone','live','ordered','strict']) {
      assert.equal(row[key], control[key], row.id + ' ' + key)
    }
    for (const key of ['fingerprint','ordinal','before','after']) assert.equal(row[key], receipt[key])
    assert.equal(row.eventsSHA256, events.find(same).reference)
    assert.deepEqual([row.fold,row.live,row.ordered,row.strict], ['335','1','1','0'])
    assert(row.tail.split(',').every(part => +part.split('/')[1] > 500))
  }
}
