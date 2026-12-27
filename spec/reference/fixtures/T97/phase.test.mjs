import test from 'node:test'
import assert from 'node:assert/strict'
import {plan,classify} from './phase.mjs'

const reference=[
  ['q134','neither',135,219,221],
  ['q135','credit',136,220,222],
  ['q136','erasure',137,221,223]
]
function readings(pattern) {
  return reference.slice(0,pattern.length).map(([id,phase,move,work,first],i)=>{
    const ticks=Array.from({length:14},(_,j)=>first+3*j)
    const credit=ticks.map(k=>k+1)
    return {id,phase,admitted:true,move,work,erase:ticks,inventory:[...ticks],offer:[...ticks],
      mass:credit,energy:[...credit],checks:[0,50,100,150,200,250,300,350],unequal:pattern[i]==='1'?[250]:[]}
  })
}

test('T91 already rules out credit alone',()=>{
  assert.deepEqual(classify([]).rejectedAt,{credit:'T91'})
  assert.deepEqual(plan.predictions.credit,[[],[],[250],[]])
  assert.equal(classify([]).next,'q134')
})
test('the full phase pattern distinguishes erasure, either and persistent',()=>{
  for(const [pattern,key] of [['001','erasure'],['011','either'],['111','persistent']]) {
    const result=classify(readings(pattern))
    assert.equal(result.next,null)
    assert.deepEqual(result.remaining,[key])
    assert.equal(result.stop,false)
  }
})
test('the held case is conditional and can disprove each survivor',()=>{
  for(const pattern of ['00','01','11']) {
    const result=classify(readings(pattern))
    assert.equal(result.next,'q136')
    assert.deepEqual(Object.values(result.predicted),[[250]])
    assert.equal(classify(readings(pattern+'0')).stop,true)
  }
  const contradiction=classify(readings('10'))
  assert.equal(contradiction.stop,true)
  assert.equal(contradiction.next,null)
})
test('invalid or missing observations cannot count as agreement',()=>{
  for(const key of ['id','admitted','move','work','phase','inventory','erase','offer','mass','energy','checks','unequal']) {
    const rows=readings('00')
    const r=rows[1]
    if(Array.isArray(r[key])) r[key].push(250)
    else r[key]=null
    if(key==='unequal') r[key].push(250)
    assert.throws(()=>classify(rows),assert.AssertionError,key)
  }
  assert.throws(()=>classify(readings('001').reverse()))
  const altered=readings('00')
  altered[0].checks.reverse()
  assert.throws(()=>classify(altered))
})
