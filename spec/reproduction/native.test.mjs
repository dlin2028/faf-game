import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import pins from './pins.json' with {type:'json'}
import {records} from '../reference/audit.mjs'

const read=name=>records(readFileSync(new URL(name+'.tsv',import.meta.url),'utf8'),name)
const observations={captures:read('captures'),readers:read('readers'),warnings:read('warnings')}
const plans={
  A16:{end:4123,production:'184,69',models:38,content:61},
  A11:{end:18371,production:'1375,165,316,345,324,311,318,308',models:137,content:208}
}
const hash=/^[a-f0-9]{64}$/
const stages=['production','first','confirm']
function validate({captures,readers,warnings}){
  assert.notEqual(pins.production,pins.reproduction)
  const label=row=>row.case+'/'+row.capture
  assert.deepEqual(captures.map(label),Object.keys(plans).flatMap(k=>stages.map(s=>k+'/'+s)))
  assert.equal(new Set(captures.map(r=>r.replay_sha256)).size,6)
  const list=(r,kind)=>label(r)+'/'+kind
  const endpoints=r=>r.capture==='confirm'?['own']:['own','peer']
  assert.deepEqual(readers.map(r=>list(r,r.reader)),captures.flatMap(r=>endpoints(r).map(k=>list(r,k))))
  assert.deepEqual(warnings.map(r=>list(r,r.role)),captures.flatMap(r=>['server',...endpoints(r)].map(k=>list(r,k))))
  for (const row of captures){
    const {end,production,models,content}=plans[row.case]
    const own=row.capture==='production'?'production':'reproduction'
    const peer=own==='production'?'reproduction':'production'
    const first=captures.find(r=>r.case===row.case)
    const count=end+1,checks=Math.ceil(count/50)
    assert.equal(row.manifest_sha256,pins[own])
    assert.match(row.replay_sha256,hash)
    for(const field of ['match_sha256','server_states_sha256','server_checks_sha256']){
      assert.match(row[field],hash)
      assert.equal(row[field],first[field])
    }
    assert.deepEqual([row.initial,row.strict_recheck],[row.capture==='first'?'source-label':'pass','pass'])
    assert.deepEqual([+row.end,row.winner,row.built,+row.states,+row.checks,+row.reports],
      [end,'2',production,count,checks,checks])
    assert.ok(+row.advances>=count && +row.advances<=count+98 && +row.on_beat<=checks && +row.on_beat>=1)
    assert.ok(+row.bytes>0)
    const playback=readers.filter(r=>label(r)===label(row))
    for(const r of playback){
      assert.equal(r.manifest_sha256,pins[r.reader==='own'?own:peer])
      assert.equal(r.replay_sha256,row.replay_sha256)
      assert.deepEqual([r.status,r.registry,+r.models,+r.content,+r.end,+r.reader_states,+r.reader_checks],
        ['0','5334',models,content,end,count+2,Math.ceil((count+2)/50)])
      assert.deepEqual([r.live_equal,r.checks_equal,r.shutdown_equal],['true','true','true'])
      for(const k of ['states_sha256','checks_sha256']){
        assert.match(r[k],hash)
        assert.equal(r[k],playback[0][k])
      }
    }
  }
  const groups=['preferences','missingMesh','selector','checksum','aiFault','locationLookup','discardedObject','otherFault','otherWarning']
  for(const w of warnings){
    assert.equal(groups.reduce((s,k)=>s+Number(w[k]),0),+w.total)
    assert.deepEqual([w.checksum,w.missingMesh,w.selector],['0','0','0'])
    assert.equal(+w.total,w.case==='A11'?152:w.role==='server'?5:7)
  }
}

test('two independent trees transfer four recordings with complete live and shutdown agreement',()=>validate(observations))
for(const [field,change] of [
  ['identical installation',d=>d.readers[1].manifest_sha256=pins.production],
  ['reused capture',d=>d.captures[1].replay_sha256=d.captures[0].replay_sha256],
  ['lost error',d=>d.captures[1].initial='pass'],
  ['wrong match',d=>d.captures[1].match_sha256=d.captures[3].match_sha256],
  ['wrong server sample',d=>d.captures[1].server_states_sha256='a'.repeat(64)],
  ['missing refresh',d=>d.captures.pop()],
  ['wrong timing',d=>d.captures[0].advances='4123'],
  ['missing report',d=>d.captures[0].reports='82'],
  ['wrong reader',d=>d.readers[1].reader='own'],
  ['shutdown difference',d=>d.readers[1].states_sha256='0'.repeat(64)],
  ['wrong registry',d=>d.readers[3].registry='5333'],
  ['invented reads',d=>d.readers[5].models='0'],
  ['missed warning',d=>d.warnings.pop()]
])test('reject '+field,()=>{
  const data=structuredClone(observations)
  change(data)
  assert.throws(()=>validate(data),{name:'AssertionError'})
})
