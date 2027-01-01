import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { syrtis124Pins } from '../tools/neroxis-field.mjs'
import { verifySevenFieldPlayback } from './helpers/seven-field-playback.mjs'

const file=name=>new URL('../spec/reference/fixtures/'+name,import.meta.url)
const data=name=>JSON.parse(readFileSync(file(name+'.json')))
const records=name=>table(file('T635/'+name+'.tsv'))

verifySevenFieldPlayback('T635',syrtis124Pins,[121,122,123,124],29)

test('T635 excludes the interrupted Independent nine-player output and verifies the complete rerun',()=>{
  const rows=records('interrupted')
  assert.deepEqual(rows.map(r=>r.file),['state.txt','checks.txt','lanes.csv','blueprint.txt','sync.bin'])
  const completed=records('trial-readers').find(r=>r.name==='nine'&&r.source==='reference'&&r.kit==='independent')
  const previous=data('T615/readers').find(r=>r.name==='nine'&&r.source==='reference'&&r.kit==='independent')
  assert.deepEqual([+completed.states,+completed.checks,+completed.desyncs],[17706,355,0])
  const keys=['states_sha256','checks_sha256','lanes_sha256','registry_sha256','sync_sha256']
  for(const [i,r] of rows.entries()){
    assert.deepEqual([r.case,r.writer,r.reader],['nine','reference','independent'])
    assert.equal(r.baselineSHA256,previous.files[r.file].sha256)
    assert.equal(r.baselineSHA256,completed[keys[i]])
    assert.equal(r.baselineSHA256===r.observedSHA256,r.file!=='sync.bin')
    if(r.file!=='sync.bin')assert.equal(+r.observedBytes,+r.prefix)
  }
  const sync=rows.at(-1)
  assert.deepEqual([+sync.baselineBytes,+sync.observedBytes,+sync.prefix,+sync.suffix],
    [14407943,14374248,11074249,3298682])
  assert.equal(+sync.baselineBytes - +sync.observedBytes,33695)
})
