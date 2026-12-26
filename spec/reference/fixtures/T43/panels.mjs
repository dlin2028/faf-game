import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {records} from '../../audit.mjs'

const table=(where,name)=>records(readFileSync(new URL(name+'.tsv',where),'utf8'),name)
export const readPanel=url=>Object.fromEntries(['captures','intervals','warnings'].map(file=>[file,table(url,file)]))
const byCapture=r=>[r.trial,r.case]
const digest=/^[0-9a-f]{64}$/
const number=s=>{
  assert.match(s,/^(?:0|[1-9]\d*)$/)
  assert.ok(Number.isSafeInteger(+s))
  return Number(s)
}
const samples=states=>Math.ceil(states/50)
function differences(value,start,count,stride) {
  const list=value==='-' ? [] : value.split(',').map(number)
  for(const [i,k] of list.entries()){
    assert.ok(k>=start && k<start+count*stride && k%stride===0)
    if(i)assert.ok(k>list[i-1])
  }
  return list
}
export function validatePanel({captures,intervals,warnings},schedule,previous=[]) {
  const all=schedule.flatMap(([tag,edition,lead,ids])=>ids.map(id=>[tag,'A'+String(id).padStart(2,'0'),'sim-'+edition,String(lead)]))
  assert.deepEqual(captures.map(r=>[...byCapture(r),r.edition,r.lead_ms]),all)
  const keys=captures.map(byCapture)
  assert.deepEqual(intervals.map(byCapture),keys)
  assert.deepEqual(warnings.map(r=>[...byCapture(r),r.role]),keys.flatMap(key=>['server','reader'].map(role=>[...key,role])))
  const base=new Map(previous.map(r=>[r.case,r]))
  const counts={pass:0,extra:0,missing:0,short:0}
  const stats={states:0,checks:0,reports:0,covered:0,counts}
  for (const [i,row] of captures.entries()) {
    const pair=intervals[i]
    const name=row.case
    const tag=row.trial
    if(tag==='orig'){
      assert(!base.has(name))
      base.set(name,row)
    }
    const reference=base.get(name)
    assert.ok(reference)
    for(const field of ['edition','manifest_sha256','match_sha256','last','winner','built']){
      assert.equal(row[field],reference[field],field)
    }
    for(const field of ['manifest_sha256','match_sha256','replay_sha256'])assert.match(row[field],digest)
    assert.ok(number(row.bytes)>0)
    const earlier=tag==='orig' ? ['sim-11','sim-17'].includes(row.edition) :
      ['l20a','l20b','l150a','l20c'].includes(tag)
    assert.equal(row.receipt,earlier?'digest':'size+digest')
    assert.deepEqual([row.server,row.reader],['0','0'])
    const end=number(row.last),n=end+1,scheduled=samples(n)
    const advances=number(row.advances)
    assert.equal(number(row.advances_beyond_result),advances-end)
    assert.ok(advances>=end && advances<end+100)
    const reports=number(row.reports),last=number(row.last_report)
    assert.equal(last,(reports-1)*50)
    const offset=number(row.last_after)
    assert.ok(last<=offset && offset<advances && offset<=last+127 && (last!==0 || offset===0))
    const missed=differences(row.missing,0,scheduled,50)
    const extra=differences(row.extra,scheduled*50,reports,50)
    assert.ok(!extra.length || !missed.length)
    assert.equal(number(row.covered),scheduled-missed.length)
    assert.equal(reports,scheduled-missed.length+extra.length)
    assert.deepEqual(missed,Array.from({length:missed.length},(_,j)=>last+50*(j+1)))
    assert.deepEqual(extra,Array.from({length:extra.length},(_,j)=>(scheduled+j)*50))
    const boundary=advances===end
    if(boundary){
      assert.ok(end>0 && end%50!==0)
      assert.equal(reports,scheduled)
    }
    assert.equal(row.strict,boundary?'short':missed.length?'missing':extra.length?'extra':'pass')
    assert.equal(row.observation,boundary?(earlier?'retrospective':'result-boundary'):'-')
    assert.deepEqual([pair.live_states,pair.live_checks,pair.reader_states,pair.reader_checks].map(number),
      [n,scheduled,n+2,samples(n+2)])
    for(const lane of ['prior_live','own_live','prior_reader']){
      assert.equal(pair[lane+'_state_diff'],'-')
      assert.equal(pair[lane+'_check_diff'],'-')
    }
    differences(pair.tail_state_diff,n,2,1)
    differences(pair.tail_check_diff,scheduled*50,samples(n+2)-scheduled,50)
    for(const w of warnings.slice(2*i,2*i+2)){
      assert.equal(w.checksum,'0')
      const groups=['preferences','missingMesh','selector','checksum','aiFault','locationLookup','discardedObject','otherFault','otherWarning']
      assert.equal(number(w.total),groups.reduce((sum,key)=>sum+number(w[key]),0))
    }
    counts[row.strict]++
    stats.states+=n
    stats.checks+=scheduled
    stats.reports+=reports
    stats.covered+=number(row.covered)
  }
  return stats
}
