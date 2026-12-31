import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'

const fixture=name=>table(new URL('../spec/reference/fixtures/'+name,import.meta.url))
const cases=(set,v)=>fixture('T'+set+'/sim-'+v+'.tsv')
const columns=(rows,...names)=>names.map(key=>rows.reduce((sum,r)=>sum+Number(r[key]),0))
const revisions=[
  [104,11249,11247,[],[]],
  [109,11248,11247,['A32'],[]],
  [112,11248,11247,['A07'],['A07','A42']],
  [113,11248,11246,['A07'],['A07']],
  [114,11249,11248,[],['A42']],
  [115,11248,11246,['A07'],['A07']],
  [116,11248,11247,['A07'],['A07','A42']],
  [117,11247,11246,['A07','A32'],['A07']],
  [118,11248,11247,['A07'],['A07','A32']],
  [119,11248,11246,['A07'],['A07']],
  [120,11248,11246,['A07'],['A07']]
]

test('T601 distinguishes historical suffixes, verdicts and paired T246 state agreement',()=>{
  const history=fixture('T601/historical.tsv')
  const base=cases(246,104)
  const known=fixture('T520/historical.tsv').filter(r=>r.edition==='104')
  assert.equal(base.length,54)
  assert.equal(history.length,revisions.length*base.length)
  assert.deepEqual(history.slice(0,54),known)
  for(const [v,lines,verdict,suffixes,verdicts] of revisions){
    const observed=cases(246,v)
    const rows=history.filter(r=>+r.edition===v)
    assert.deepEqual(rows.map(r=>r.case),base.map(r=>r.case))
    assert.deepEqual(columns(rows,'lines','verdict'),[lines,verdict])
    const changed=k=>rows.filter((r,i)=>r[k]!==known[i][k]).map(r=>r.case)
    assert.deepEqual(changed('linesSHA256'),suffixes)
    assert.deepEqual(changed('verdict'),verdicts)
    for(const r of rows){
      assert.match(r.linesSHA256,/^[a-f0-9]{64}$/)
      assert.ok(Number.isInteger(+r.last)&&+r.last>0&&+r.last%50===0)
    }
    assert.deepEqual(observed,base.map((r,i)=>({...r,historicalMismatches:rows[i].verdict})))
    assert.equal(observed.filter(r=>r.status==='aligned-end').length,25)
    assert.equal(observed.filter(r=>r.status==='aligned-eof').length,29)
    assert.deepEqual(columns(observed,'comparedStates','comparedChecks','sameBeatAndResult','sameEvents'),
      [566688,11360,117,54])
    assert.deepEqual(columns(observed,'statesDifferent','checksDifferent','tailStatesDifferent','tailChecksDifferent'),
      [0,0,0,0])
  }
})

test('T601 retains T288 source limitations and all live and terminal comparisons',()=>{
  const base=cases(288,104)
  assert.equal(new Set(base.map(r=>r.recordingSHA256)).size,54)
  for(const v of [109,111,112,113,114,115,116,117,118,119,120]){
    const rows=cases(288,v)
    assert.deepEqual(rows,base)
    assert.deepEqual(columns(rows,'states','checks','matchedBeatResult','sameEvents','desyncs'),
      [606376,12150,277,54,0])
    assert.deepEqual(columns(rows,'strictSource','liveMatch','readerMatch'),[46,54,54])
  }
})
