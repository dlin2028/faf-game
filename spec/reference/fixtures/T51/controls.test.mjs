import assert from 'node:assert/strict'
import {test} from 'node:test'
import {read} from '../T33/revision.mjs'

const table=id=>read(import.meta.url,id)
const controls=table('controls')
const players=table('outcomes')
const production=table('../../../reproduction/captures').filter(r=>r.capture==='production')
const readers=table('../../../reproduction/readers').filter(r=>r.capture==='production'&&r.reader==='own')
const boundary=table('../T49/captures').find(r=>r.trial==='l25b11'&&r.case==='A21')
const digest=/^[a-f0-9]{64}$/

function verify(rows,outcomes){
  assert.deepEqual(rows.map(r=>r.case),['A16','A11','A21'])
  assert.deepEqual(outcomes.map(r=>[r.case,Number(r.army)]),rows.flatMap(r=>
    Array.from({length:r.case==='A16'?2:8},(_,i)=>[r.case,i+1])))
  assert.deepEqual(outcomes.map(r=>+r.last_event),[
    4093,4041,18341,8189,18341,18289,18341,17093,18341,15437,
    12273,6861,12273,12221,12273,10821,12273,8837
  ])
  assert.deepEqual(rows.map(r=>+r.sync_bytes),[614953,9912460,6944585])
  assert.deepEqual(rows.map(r=>+r.models),[38,137,93])
  for(const row of rows){
    const short=row.case==='A21'
    const input=short?boundary:production.find(r=>r.case===row.case)
    for (const field of ['manifest_sha256','match_sha256','bytes','advances','winner','reports'])
      assert.equal(row[field],input[field])
    assert.equal(row.producer,short?'sim-11':'sim-24')
    assert.equal(row.recording_sha256,input.replay_sha256)
    assert.equal(row.strict,short?'short':'pass')
    const end=Number(short?input.last:input.end)
    assert.equal(+row.end,end)
    assert.equal(+row.live_states,end+1)
    assert.equal(+row.live_checks,Math.ceil((end+1)/50))
    assert.equal(+row.live_checks,+row.reports)
    assert.equal(+row.reader_beats,end+3)
    assert.equal(row.registry,'5334')
    assert.equal(row.frames,row.reader_beats)
    assert.equal(+row.dump_bytes,+row.sync_bytes+8*row.frames)
    assert.ok(+row.csv_bytes>0)
    for (const key of ['dump','csv','live_states','live_checks','reader_states','reader_checks'])
      assert.match(row[key+'_sha256'],digest)
    if(!short){
      const original=readers.find(r=>r.case===row.case)
      assert.equal(row.live_states_sha256,input.server_states_sha256)
      assert.equal(row.live_checks_sha256,input.server_checks_sha256)
      assert.equal(row.reader_states_sha256,original.states_sha256)
      assert.equal(row.reader_checks_sha256,original.checks_sha256)
    }else{
      assert.equal(boundary.strict,'short')
      assert.equal(boundary.observation,'result-boundary')
      assert.equal(+row.advances,end)
    }
    const results=outcomes.filter(r=>r.case===row.case)
    assert.equal(results.length,+row.armies)
    for(const army of results){
      assert.equal(+army.team,(+army.army-1)%2+2)
      assert.equal(army.live,army.team===row.winner?'victory 10':'defeat -10')
      assert.equal(army.playback,army.live)
      assert.ok(+army.last_event>=0&&+army.last_event<=end)
    }
  }
}

test('eighteen independent army reports match, the short file is still short',()=>verify(controls,players))
for(const [what,kind,index,key] of [
  ['invented end',0,2,'end'],['different live data',0,0,'live_states_sha256'],
  ['different shutdown data',0,1,'reader_states_sha256'],['missing read',0,1,'models'],
  ['truncated frame',0,2,'dump_bytes'],['unknown placement',0,2,'frames'],['short success',0,2,'strict'],
  ['different capture',0,2,'recording_sha256'],['earlier command',0,0,'advances'],
  ['missing report',0,2,'reports'],['late victory',1,0,'last_event'],['wrong seat',1,4,'army'],
  ['different outcome',1,12,'playback'],['different live outcome',1,1,'live']
])test('reject '+what,()=>{
  const pair=structuredClone([controls,players])
  pair[kind][index][key]='-'
  assert.throws(()=>verify(...pair),{name:'AssertionError'})
})
