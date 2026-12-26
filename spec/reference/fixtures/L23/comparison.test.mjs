import assert from 'node:assert/strict'
import test from 'node:test'
import baseline from '../L22/readback.json' with {type:'json'}
import inputs from './receipts.json' with {type:'json'}
import evidence from './comparison.json' with {type:'json'}

const {results,comparisons}=evidence
const [memory,prefetch,getter]=results
const codes=rows=>rows.map(r=>r.arm)

test('the memory-only control reproduces the failed playback before adding new facilities',()=>{
  assert.deepEqual(codes(results),['S','R','RP'])
  assert.deepEqual(memory.events,baseline.events)
  assert.deepEqual(memory.checks,baseline.checks)
  assert.deepEqual(memory.access,baseline.access)
  assert.equal(memory.warnings,baseline.warnings-3)
  assert.equal(memory.exit,1)
  for(const row of results){
    assert.equal(row.binary,inputs.receipts.find(r=>r.id===row.arm).binary)
    assert.deepEqual(row.stages,{
      initializations:1,prefetchKinds:row.arm==='S'?0:1,handles:0,getterReads:row.arm==='RP'?1:0,failed:[]
    })
    assert.equal(row.gameOver,true)
    assert.equal(row.ended,false)
    assert.equal(row.crash,false)
  }
})

test('both prefetch variants match every report but retain the shorter span and lack of a script end marker',()=>{
  for(const row of [prefetch,getter]){
    assert.equal(row.exit,0)
    assert.equal(row.warnings,2)
    assert.deepEqual(row.aiLists,[5,12,23])
    assert.deepEqual(row.checks,{
      checkFile:true,stateFile:true,stored:12,computed:12,equal:12,different:[],missing:[],extra:[],
      withoutState:[],firstDifference:null,startup:'equal',observedStates:583,lastState:582,
      absentStates:3,firstAbsentState:583,exactCheckCoverage:true,allChecksEqual:true,expectedStateSpan:false
    })
    assert.equal(row.events.frames,583)
    assert.equal(row.events.syncBytes+row.events.frames*8,264287)
    assert.deepEqual(row.events.desyncs,[])
    assert.deepEqual(row.events.results,[[378,2,'defeat'],[552,1,'victory']])
    assert.deepEqual(row.events.gameEnded,[])
  }
  assert.deepEqual(prefetch.events,getter.events)
})

test('the four-way review separates sample values, coverage and reordered disk accesses',()=>{
  assert.deepEqual(comparisons.map(r=>[r.from,r.to]),[['B','S'],['S','R'],['R','RP']])
  for(const [i,row] of comparisons.entries()){
    const same=i!==1
    assert.equal(row.identicalSync,same)
    assert.equal(row.identicalLanes,same)
    assert.equal(row.registry.baseline,3778)
    assert.equal(row.registry.variant,3778)
    assert.equal(row.registry.firstDifferentRow,null)
    for(const [kind,n,changed,first] of [['states',[586,583,583][i],583,0],['checks',12,11,50]]){
      const summary=row[kind]
      assert.deepEqual(summary.files,[true,true])
      assert.equal(summary.matched+summary.changed,n)
      assert.equal(summary.firstChange,same?null:first)
      assert.equal(summary.changed,same?0:changed)
      assert.equal(summary.removed,!same&&kind==='states'?3:0)
      assert.equal(summary.added,0)
    }
    const track=row.access
    assert.equal(track.removedRows,0)
    assert.equal(track.addedRows,[0,190,11][i])
    assert.equal(track.newKinds,[0,154,0][i])
    assert.equal(track.multiplicityChanges,[0,3,11][i])
    assert.equal(track.firstDifferentRow,[3,3,17][i])
    assert.equal(track.variant,Object.values(results[i].access.operations).reduce((n,c)=>n+c,0))
  }
})
