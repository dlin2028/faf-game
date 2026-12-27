import assert from 'node:assert/strict'
import {isDeepStrictEqual as equal} from 'node:util'
import plan from './plan.json' with {type:'json'}
export {plan}

const {cases,liveChecks,probe,predictedUnequalChecks:rules,releaseHeldIf}=plan

export function schedule(s) {
  assert.deepEqual(s,cases.find(c=>c.id===s.id))
  const q=s.request
  assert.equal(s.id,'q'+q)
  assert.equal(q,133+s.shift)
  assert.equal(s.move,q+1)
  assert.equal(s.work,q+85)
  assert.deepEqual(s.erase,Array.from({length:14},(_,j)=>q+87+3*j))
  assert.deepEqual(s.credit,s.erase.map(t=>t+1))
  const events=s.phase==='erasure'?s.erase:s.credit
  assert.equal(events[s.ordinal-1],probe)
  return s
}

export function phases({move,work,erase,mass}) {
  return liveChecks.map(beat=>{
    const loss=erase.indexOf(beat), payment=mass.indexOf(beat)
    if(loss>=0) return {beat,phase:'erasure',ordinal:loss+1}
    if(payment>=0) return {beat,phase:'credit',ordinal:payment+1}
    const phase=beat<move?'waiting':beat<work?'moving':beat<mass.at(-1)?'working':'complete'
    return {beat,phase}
  })
}

export function classify(rows) {
  assert(rows.length<=cases.length)
  const rejectedAt={}
  let next=cases[0].id
  for(const [i,row] of rows.entries()) {
    const s=schedule(cases[i])
    assert.equal(next,s.id,'held case is closed')
    assert.equal(row.id,s.id)
    assert.equal(row.admitted,true)
    for(const key of ['phase','move','work','erase']) assert.deepEqual(row[key],s[key],s.id+' '+key)
    for(const key of ['inventory','offer']) assert.deepEqual(row[key],s.erase,s.id+' '+key)
    for(const key of ['mass','energy']) assert.deepEqual(row[key],s.credit,s.id+' '+key)
    assert.deepEqual(row.phases,phases(row))
    assert.deepEqual(row.phases.find(x=>x.beat===probe),{beat:probe,phase:s.phase,ordinal:s.ordinal})
    assert.deepEqual(row.checks,liveChecks)
    assert(Array.isArray(row.unequal)&&row.unequal.length<=1,'extra unequal check')
    assert.deepEqual(row.unequal,liveChecks.filter(t=>row.unequal.includes(t)))
    assert.deepEqual(row.observedUnequal,row.unequal,'child readers disagree')
    for(const [name,prediction] of Object.entries(rules)) {
      if(!equal(prediction[s.id],row.unequal)) rejectedAt[name]??=s.id
    }
    next=row.id===releaseHeldIf.case && equal(row.unequal,releaseHeldIf.unequal)?cases[i+1].id:null
  }
  const remaining=Object.keys(rules).filter(k=>!Object.hasOwn(rejectedAt,k))
  const predicted=next?Object.fromEntries(remaining.map(k=>[k,rules[k][next]])):null
  return {remaining,rejectedAt,stop:next===null,next,predicted}
}
