import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { syrtis132Pins } from '../tools/neroxis-field.mjs'
import { verifySevenFieldPeers } from './helpers/seven-field-playback.mjs'

verifySevenFieldPeers('T744',syrtis132Pins)
const rows = path => table(new URL('../spec/reference/fixtures/'+path+'.tsv',import.meta.url))

test('T744 plays all four retained T688 order streams on each relocated field setup', () => {
  const fresh = rows('T744/moves')
  const trials = rows('T688/trials')
  const readers = rows('T688/readers')
  assert.equal(fresh.length,8)
  for (const id of ['m02','m05']) for (const writer of ['host','guest']) {
    const trial = trials.find(r => r.id===id)
    const reference = readers.filter(r => r.id===id && r.writer===writer)
    const copies = fresh.filter(r => r.id===id && r.writer===writer)
    assert.equal(reference.length,2)
    assert.deepEqual(copies.map(r=>r.reader),['player','independent'])
    for (const r of copies) {
      assert.equal(r.manifest,syrtis132Pins[r.reader])
      assert.match(r.receipt,/^[a-f0-9]{64}$/)
      assert.deepEqual([r.role,r.commands,+r.orders,r.move,r.finish,r.end],
        [trial.player,trial.commandsSha256,1,trial.move,trial.finish,trial.end])
      for (const prev of reference) {
        assert.equal(r.recording,prev.pre)
        assert.equal(r.recording,prev.post)
        for (const k of ['states','checks','state','reports','lanes','registry','sync']) assert.equal(r[k],prev[k])
      }
    }
  }
})
