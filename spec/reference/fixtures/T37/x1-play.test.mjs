import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {records} from '../../audit.mjs'

const source=file=>readFileSync(new URL(file+'.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
const table=file=>records(source(file),file)
const controls=table('../T36/summary').filter(r=>r.view==='four' && r.arm==='empty')
const testCases=table('x1-play')

function validate(rows) {
  assert.equal(controls.length,6)
  assert.equal(rows.length,12)
  for(const ref of controls){
    const pair=rows.filter(r=>r.trial===ref.trial)
    assert.deepEqual(pair.map(r=>r.arm),['model','both'])
    for(const r of pair){
      assert.equal(r.army,ref.army)
      assert.equal(r.recording_sha256,ref.replay_sha256)
      assert.equal(r.status,'0')
      assert.equal(r.model,'true')
      assert.equal(r.walk,String(r.arm==='both'))
      assert.equal(r.live_states,ref.common)
      assert.equal(r.states,ref.states)
      assert.equal(r.checks,ref.checks)
      assert.equal(r.registry,'5334')
      for(const key of ['control_views','reader_views'])assert.ok([+r.states,+r.states+1].includes(+r[key]))
      assert.equal(r.control_views,pair[0].control_views)
      assert.ok(+r.live_entries>+r.live_states)
      assert.equal(r.live_entries,pair[0].live_entries)
      for(const k of ['state_deltas','check_deltas','view_deltas','entry_deltas','mismatches'])assert.equal(r[k],'0')
    }
  }
}

test('X1 and its paired walk restore all six seat controls',()=>{
  validate(testCases)
  assert.equal(createHash('sha256').update(source('x1-play')).digest('hex'),
    'fc1bcf47ab4a4637f66670607d212643ef351157ede8c9cfe16a57ed410d30ba')
  for(const [key,value] of [['walk','true'],['army','0'],['live_states','563'],['control_views','552'],
    ['registry','5333'],['entry_deltas','1'],['mismatches','1'],['recording_sha256','ff'.repeat(32)]]) {
    const sample=structuredClone(testCases)
    sample[0][key]=value
    assert.throws(()=>validate(sample),assert.AssertionError)
  }
})
