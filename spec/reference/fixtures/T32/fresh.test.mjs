import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../../audit.mjs'

const file = name => readFileSync(new URL(name+'.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
const rows = name => records(file(name),name)
const base = rows('../T25/sim-11/trials').find(r=>r.case==='006')
const history = rows('historical')
const pair = rows('fresh')

function verify(data) {
  assert.deepEqual(data.map(r=>r.provider),['sim-11','sim-12'])
  assert.equal(data[0].recording_sha256,base.recording_sha256)
  assert.notEqual(data[1].recording_sha256,base.recording_sha256)
  assert.equal(base.passed,'true')
  assert.equal(base.reader_tail,'2')
  for (const row of data) {
    const prior = history.find(r=>r.provider===row.provider)
    assert.equal(row.manifest_sha256,prior.manifest_sha256)
    assert.equal(row.match_sha256,data[0].match_sha256)
    for (const key of Object.keys(row).filter(k=>k.endsWith('_sha256')))assert.match(row[key],/^[0-9a-f]{64}$/)
    assert.deepEqual([row.states,row.checks,row.end,row.winner,row.reports],
      [base.states,base.checks,base.last,base.winner,base.covered])
    assert.equal(row.model_reads,'1')
    assert.equal(row.server_selectors,'0')
    assert.equal(row.reader_selectors,'0')
    for (const name of ['state','check','reader_state','reader_check']) {
      const key=name+'_sha256'
      assert.equal(row[key],data[0][key])
    }
    assert.equal(row.check_sha256,row.reader_check_sha256)
    assert.notEqual(row.state_sha256,row.reader_state_sha256)
  }
}

test('sleeve rematch repeats both streams and the strict check interval',()=>{
  assert.equal(createHash('sha256').update(file('fresh')).digest('hex'),
    '31c2444de020dcc7b08cc855a41d1012d98b2711dca609f39fd004a1a6bb386d')
  verify(pair)
  for(const [key,value] of [['reports','232'],['server_selectors','1'],['model_reads','0'],
    ['match_sha256','0'.repeat(64)],['state_sha256','1'.repeat(64)],['reader_check_sha256','2'.repeat(64)]]){
    assert.throws(()=>verify([pair[0],{...pair[1],[key]:value}]),assert.AssertionError)
  }
})
