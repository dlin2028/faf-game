import test from 'node:test'
import assert from 'node:assert/strict'
import { compareStreams } from '../tools/differential/compare.mjs'
import { auditAdvanceEnd } from '../tools/differential/end-audit.mjs'

const word='0123456789abcdef'
const ticks=n=>Array.from({length:n},(_,i)=>i)
const view=(tick,count=2)=>tick+' '+count+' 0 0 0 0 0'+(' '+word).repeat(7)
function sample(lead,last=52){
  const views=ticks(last+1+lead)
  return {
    state:ticks(last+1).map(t=>t+' '+word),
    checks:ticks(Math.floor(last/50)+1).map(i=>i*50+' '+word+word),
    views:views.map(t=>view(t)),
    entries:views.flatMap(t=>['00000001','00000002'].map(id=>[t,'c',id,word].join(' ')))
  }
}
const review={profile:'advance-eof',advances:50,startupWarnings:[1,1,1]}
function result(a,b){
  const cap=48,streams=compareStreams(a,b,cap)
  const live=Object.values(streams).every(s=>!s.live.different)
  const tails=Object.values(streams).every(s=>!s.tail.different)
  return {job:{cap},streams,live,tails,strict:live&&tails,native:0,warnings:[1,1,1],
    outcomes:{matchedResults:true,unresolved:[1,2]},scheduled:{received:1,missing:[]},events:{different:0}}
}
const audit=(a,b,opts={})=>auditAdvanceEnd(a,b,result(a,b),{...review,...opts})

test('T616 isolates a whole-view suffix in either direction without upgrading strict',()=>{
  const one=sample(1),ten=sample(10)
  for(const [a,b] of [[one,ten],[ten,one]]){
    const t=result(a,b),original=structuredClone(t)
    const r=auditAdvanceEnd(a,b,t,review)
    assert.equal(r.suffixOnly,true)
    assert.deepEqual([r.expectedTick,r.extraViews,r.first.views.tick,r.first.entries.tick],[52,9,54,54])
    assert.deepEqual([r.strict,r.live,r.tails,r.native],[false,true,false,0])
    assert.deepEqual(r.outcomes,t.outcomes)
    assert.deepEqual(t,original)
  }
  const same=audit(one,one)
  assert.equal(same.strict,true)
  assert.equal(same.suffixOnly,false)
  const empty=sample(1)
  empty.entries.splice(-2)
  empty.views[53]=view(53,0)
  assert.equal(audit(sample(0),empty).suffixOnly,true)
})

test('T616 compares shared post-cap and unconsumed rows, including entry order',()=>{
  for(const [stream,index] of [['state',52],['checks',1],['views',53],['entries',106]]){
    const b=sample(3)
    b[stream][index]=b[stream][index].slice(0,-1)+'0'
    const r=audit(sample(1),b)
    assert.equal(r.live,true)
    assert.equal(r.suffixOnly,false)
    assert(r.reasons.includes(stream+' difference'))
  }
  const b=sample(3)
  b.entries.splice(106,2,...b.entries.slice(106,108).reverse())
  assert.equal(audit(sample(1),b).suffixOnly,false)
})

test('T616 requires the actual end, all scheduled checks and consumption coverage on both sides',()=>{
  assert.equal(audit(sample(1),sample(3,53)).suffixOnly,false)
  assert.equal(audit(sample(1,51),sample(3,51)).suffixOnly,false)
  for(const mode of ['missingChecks','extraChecks']){
    const a=sample(1),b=sample(3)
    for(const x of [a,b])mode==='missingChecks'?x.checks.pop():x.checks.push('100 '+word+word)
    const r=audit(a,b)
    assert.equal(r.suffixOnly,false)
    assert.equal(r.sides.reference[mode],1)
  }
  const r=audit(sample(-1),sample(1))
  assert.equal(r.suffixOnly,false)
  assert.equal(r.sides.reference.missingViews,1)
  const bad=sample(2),good=sample(1)
  bad.entries.push('55 c 00000001 '+word)
  assert.throws(()=>audit(good,bad))
  const stale=sample(2),t=result(good,stale)
  stale.entries[106]=stale.entries[106].slice(0,-1)+'0'
  assert.throws(()=>auditAdvanceEnd(good,stale,t,review),/different stream comparison/)
})

test('T616 applies each lead independently and excludes other recording endings',()=>{
  for(const [side,a,b] of [['reference',1,2],['candidate',2,1]]){
    const opts={limits:{[side]:1}}
    assert.equal(audit(sample(a),sample(b),opts).suffixOnly,true)
    assert.equal(audit(sample(b),sample(a),opts).suffixOnly,false)
  }
  assert.equal(audit(sample(1),sample(11)).suffixOnly,false)
  assert.throws(()=>audit(sample(1),sample(2),{profile:'end-game'}))
  assert.throws(()=>audit(sample(1),sample(2),{limits:{reference:11}}))
})

test('T616 preserves faults, native failures, missing reports and marker or result differences',()=>{
  const a=sample(1),b=sample(3)
  const fault={tick:54}
  const failed=audit(a,b,{fault})
  assert.equal(failed.suffixOnly,false)
  assert.deepEqual(failed.fault,fault)
  assert.equal(audit(a,b,{startupWarnings:[1,1]}).suffixOnly,false)
  const clean={...result(a,b),warnings:[0,0,0]}
  assert.equal(auditAdvanceEnd(a,b,clean,{...review,startupWarnings:[]}).suffixOnly,true)
  for(const fields of [{native:1},{warnings:[1,2,1]},{warnings:[1,1,2]},
    {scheduled:{received:0,missing:[0]}},{events:{different:1}},{outcomes:{matchedResults:false}}]){
    const t={...result(a,b),...fields}
    const r=auditAdvanceEnd(a,b,t,review)
    assert.equal(r.suffixOnly,false)
    for(const key of ['warnings','scheduled','native','outcomes'])assert.deepEqual(r[key],t[key])
  }
})
