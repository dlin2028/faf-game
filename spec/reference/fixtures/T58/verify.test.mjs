import assert from 'node:assert/strict'
import { test } from 'node:test'
import { load, validate } from './verify.mjs'

const original = load()
test('all retained T58 observations', () => validate(original))

const mutations = {
  'wrong engine reader': d => { d.data.tools[1].sha256 = d.data.tools[0].sha256 },
  'wrong walk digest': d => { d.data.walk.sha256 = '0'.repeat(64) },
  'wrong root': d => { d.data.fields[3].readers[2].binding = d.data.roots[0].sha256 },
  'repeated file': d => { d.changes[8] = d.changes[7] },
  'unplanned path': d => { d.changes[17][0] = '../units/substitute.scm' },
  'changed candidate bytes': d => { d.data.freeze.candidate[0].old.bytes++ },
  'second swap': d => { d.data.roots[2].swap.push(d.changes.at(-1)[0]) },
  'wrong discovery set': d => { d.data.fields[2].phase = 'discovery' },
  'reordered field': d => { d.data.fields.reverse() },
  'omitted holdout': d => { d.data.fields.pop() },
  'different input': d => { d.data.fields[2].readers[2].input = d.data.fields[2].t52.sha256 },
  'changed header': d => { d.data.fields[0].capture.header.bytes++ },
  'missed scheduled report': d => { d.data.fields[0].capture.arrival.pop() },
  'report before check': d => { d.data.fields[2].capture.arrival[2][1] = 99 },
  'last reader row missing': d => { d.data.fields[2].readers[0].complete.states.rows-- },
  'registry incomplete': d => { d.data.fields[4].readers[3].access.registry-- },
  'metadata mistaken for a read': d => { d.data.fields[0].readers[0].access.changedReads = 0 },
  'walk did not load': d => { d.data.fields[0].readers[0].access.walk = 0 },
  'different owner': d => { d.data.fields[1].changedEntries[0].owner = 5 },
  'different update family': d => { d.data.fields[5].changedEntries[0].family = 0 },
  'other records differ': d => { d.data.fields[5].readers[2].view.otherRecords = '0'.repeat(64) },
  'hidden checksum failure': d => { d.data.fields[3].readers[3].exit = 0 },
  'suppressed warning': d => { d.data.fields[0].capture.warnings.session = 0 },
  'unexpected missing mesh': d => { d.data.fields[5].readers[1].warnings.mesh++ },
  'absent sample': d => { d.samples.pop() },
  'duplicated beat': d => { d.samples[96] = d.samples[95] },
  'wrong state': d => { d.samples[62][5] = d.samples[62][3] },
  'replaced check': d => { d.samples[178][6] = d.samples[178][4] },
  'falsely consistent pair': d => { d.samples[86][3] = d.samples[86][6] = '0'.repeat(16) },
  'changed comparison total': d => { d.comparisons[1][5] = '0' }
}
for (const [name, change] of Object.entries(mutations)) {
  test('rejects ' + name, () => {
    const altered = structuredClone(original)
    change(altered)
    assert.throws(() => validate(altered), {code:'ERR_ASSERTION'})
  })
}
