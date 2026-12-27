import assert from 'node:assert/strict'
import {isDeepStrictEqual as equal} from 'node:util'
import plan from './plan.json' with {type:'json'}
export {plan}
const {base,cases,probe,historical,predictions}=plan

export function schedule(s) {
  assert.deepEqual(cases[s.shift - 1],s)
  assert.equal(s.request,base.request+s.shift)
  const erase=base.erase.map(t=>t+s.shift)
  const credit=erase.map(t=>t+1)
  const phase=erase.includes(probe)?'erasure':credit.includes(probe)?'credit':'neither'
  assert.equal(phase,s.phase)
  return {erase,credit,phase,move:base.move+s.shift,work:base.work+s.shift}
}

export function classify(rows) {
  assert(rows.length<=cases.length)
  const observed=[historical.unequal]
  for(const [i,r] of rows.entries()) {
    const s=cases[i], expected=schedule(s)
    assert.equal(r.id,s.id)
    assert.equal(r.admitted,true)
    for(const k of ['phase','move','work','erase']) assert.deepEqual(r[k],expected[k],s.id+' '+k)
    for(const k of ['inventory','offer']) assert.deepEqual(r[k],expected.erase,s.id+' '+k)
    for(const k of ['mass','energy']) assert.deepEqual(r[k],expected.credit,s.id+' '+k)
    assert.deepEqual(r.checks,base.liveChecks,s.id+' ordered check beats')
    assert.deepEqual(r.unequal,base.liveChecks.filter(t=>r.unequal.includes(t)),s.id+' invalid check keys')
    observed.push(r.unequal)
  }
  const rejectedAt={}
  const remaining=[]
  for(const [name,pattern] of Object.entries(predictions)) {
    const i=observed.findIndex((v,j)=>!equal(v,pattern[j]))
    if(i>=0) rejectedAt[name]=i===0?'T91':cases[i-1].id
    else remaining.push(name)
  }
  const next=remaining.length?cases[rows.length]:null
  const predicted=Object.fromEntries(remaining.map(name=>[name,predictions[name][rows.length+1]]))
  return {remaining,rejectedAt,stop:!remaining.length,next:next?.id??null,predicted:next?predicted:null}
}
