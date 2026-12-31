import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from './helpers/weapon-models.mjs'

test('T496 keeps the historical verdict separate from current states and checks',()=>{
  const old=table('T246/sim-103'), current=table('T246/sim-104'), counts=table('T496/counts')
  assert.deepEqual([old.length,current.length,counts.length],[54,54,54])
  const cases=[]
  for(const [i,r] of counts.entries()){
    const {historicalMismatches:a,...first}=old[i]
    const {historicalMismatches:b,...second}=current[i]
    assert.deepEqual(first,second)
    assert.deepEqual([r.case,r.states,r.checks,r.verdict103,r.verdict104],
      [first.case,first.states,first.checks,a,b])
    for(const digest of [r.stateTextSHA256,r.checkTextSHA256])assert.match(digest,/^[a-f0-9]{64}$/)
    if(a!==b || r.sameLines!=='1') cases.push([r.case,+r.reported103,+r.reported104,
      +r.lastReport103,+r.lastReport104,+a,+b,+r.sameLines,+first.end])
    else assert.deepEqual([r.reported103,r.lastReport103],[r.reported104,r.lastReport104])
  }
  assert.deepEqual(cases,[
    ['A07',178,178,8950,8950,177,178,1,8947],
    ['A42',134,135,6750,6800,134,134,0,6791]
  ])
  assert.equal(current.reduce((n,r)=>n+Number(r.historicalMismatches),0),11247)
})

test('T496 repeats the atlas and private stock recordings without changing timing or outcomes',()=>{
  for(const [set,states,checks,strict] of [['T288',606376,12150,46],['T289',659136,13210,47]]){
    const rows=table(set+'/sim-104')
    assert.deepEqual(rows,table(set+'/sim-103'))
    assert.equal(new Set(rows.map(r=>r.recordingSHA256)).size,54)
    assert.deepEqual(['states','checks','matchedBeatResult','strictSource'].map(k=>
      rows.reduce((n,r)=>n+Number(r[k]),0)),[states,checks,277,strict])
    for(const r of rows) {
      assert.deepEqual([r.liveMatch,r.readerMatch,r.sameEvents,r.end,r.matchedBeatResult],
        ['1','1','1',r.referenceEnd,r.referenceResults])
      for(const key of ['stateDiff','stateMissing','checkDiff','checkMissing','desyncs'])
        assert.equal(r[key],'0')
    }
  }
})
