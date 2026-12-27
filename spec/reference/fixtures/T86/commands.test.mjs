import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hash} from 'node:crypto'

function table(name,header) {
  const [head,...rows]=readFileSync(new URL(name+'.tsv',import.meta.url),'utf8')
    .trimEnd().split(/\r?\n/).map(line=>line.split('\t'))
  if(header)assert.deepEqual(head,header.split(' '))
  return rows.map(cells=>{
    assert.equal(cells.length,head.length)
    return Object.fromEntries(head.map((key,i)=>[key,cells[i]]))
  })
}
const prefix='../T81/'
const before=table(prefix+'fresh'),after=table('fresh')
const sizes=[table(prefix+'outcome'),table('outcome')]
const times=[table(prefix+'runs'),table('runs')]
const comparisons=table('compare')
const delivery=table('delivery','case end header_bytes common moved first_moved payload first_payload sim31_only sim32_only later31 later32 input_sha256')
const presence=table('presence','edition model level reader_loads selector server_errors reader_errors')

function validate(rows){
  assert.equal(rows.length,54)
  let shared=0,moved=0,equal=0,late=0,gains=0
  for(const [i,r] of rows.entries()){
    const a=before[i], b=after[i], d=comparisons[i]
    const end=Math.min(+a.last,+b.last)
    assert([a,b,d,...sizes.map(x=>x[i]),...times.map(x=>x[i])].every(x=>x.case===r.case))
    assert.equal(r.end,String(end))
    assert.equal(a.match_sha256,b.match_sha256)
    const inputs=Buffer.alloc(4+7*end)
    inputs.set([1,4,0,0])
    inputs.fill(Buffer.from([0,7,0,1,0,0,0]),4)
    assert.equal(hash('sha256',inputs),r.input_sha256)
    for(const [j,t] of [a,b].entries()){
      const bytes=Number(sizes[j][i].capture_bytes)
      assert.equal(String(bytes-7*t.advances-23*t.reports-4),r.header_bytes)
      assert(+r.header_bytes>0)
    }
    const live=Math.floor(end/50)+1
    const short=t=>t.missing!=='-'&&Number(t.missing)<=end
    const missing=new Set([a,b].filter(short).map(t=>t.missing))
    assert.equal(r.common,String(live-missing.size))
    assert.equal(r.sim31_only,short(b)&&!short(a)?b.missing:'-')
    assert.equal(r.sim32_only,short(a)&&!short(b)?a.missing:'-')
    for(const [t,cell] of [[a,r.later31],[b,r.later32]]){
      assert.equal(cell,String(+t.reports-live+Number(short(t))))
    }
    assert.equal(r.payload,d.changed_checks)
    assert.equal(r.first_payload,d.first_check)
    assert.equal(r.case==='A29'?615:0,+r.payload)
    assert(Number.isInteger(+r.moved)&&+r.moved>0&&+r.moved<+r.common)
    assert(+r.first_moved>0&&+r.first_moved%50===0&&+r.first_moved<=end)
    assert(+r.first_moved/50 + +r.moved<=live)
    if(a.last===b.last&&a.advances===b.advances){
      equal++
      if(a.reports===b.reports&&times[0][i].last_report_after!==times[1][i].last_report_after)late++
    }
    shared+=Number(r.common)
    moved+=Number(r.moved)
    gains+=Number(r.sim32_only!=='-')
  }
  assert.deepEqual([shared,moved,equal,late,gains],[12334,10066,35,24,5])
}

function checkModels(rows){
  const changes=table('../T85/ordinary-models'),earlier=table('../T79/requests')
  assert.equal(rows.length,14)
  for(const [i,r] of rows.entries()){
    const m=changes[i%7],first=i<7
    const q=m.level==='0'&&earlier.find(e=>e.unit===m.model.toLowerCase())
    const count=q?first?q.calls:'0':'-'
    const reads=q?m.model==='XSL0303'?2:!first&&m.model==='URA0104'?7:1:0
    assert.deepEqual(r,{edition:first?'sim-31':'sim-32',model:m.model,level:m.level,reader_loads:String(reads),
      selector:q?q.selector:'-',server_errors:count,reader_errors:count})
  }
}
test('the paired reports account for all recorded bytes and shared delivery',()=>validate(delivery))
test('warning names and model loads have different scopes',()=>checkModels(presence))
test('reject changed timing, authority, coverage and model evidence',()=>{
  for(const [index,col,value] of [[0,'input_sha256','0'.repeat(64)],[2,'header_bytes','3'],
      [0,'moved','664'],[0,'payload','614'],[0,'first_payload','14399'],[0,'later32','85'],
      [3,'first_moved','0'],[0,'sim31_only','50']]){
    const x=structuredClone(delivery)
    x[index][col]=value
    assert.throws(()=>validate(x),assert.AssertionError)
  }
  for(const [index,col,value] of [[0,'server_errors','0'],[8,'reader_loads','1'],[10,'reader_loads','1'],[12,'selector','-']]){
    const x=structuredClone(presence)
    x[index][col]=value
    assert.throws(()=>checkModels(x),assert.AssertionError)
  }
})
