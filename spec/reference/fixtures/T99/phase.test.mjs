import test from 'node:test'
import assert from 'node:assert/strict'
import {classify,plan} from './phase.mjs'

function row(id,unequal) {
  const first=id==='q183'
  const erase=Array.from({length:14},(_,j)=>(first?270:269)+3*j)
  const credit=erase.map(t=>t+1)
  const checks=[0,50,100,150,200,250,300,350]
  const phase=first?'erasure':'credit'
  const phases=checks.map(beat=>beat===300?{beat,phase,ordinal:11}:
    {beat,phase:beat<200?'waiting':beat<300?'moving':'complete'})
  return {id,admitted:true,move:first?184:183,work:first?268:267,phase,phases,erase,
    inventory:[...erase],offer:[...erase],mass:credit,energy:[...credit],checks,unequal,observedUnequal:[...unequal]}
}

test('only a lone change at 300 releases q182',()=>{
  assert.equal(classify([]).next,'q183')
  assert.deepEqual(classify([row('q183',[300])]),{
    remaining:['erasure','activeAt300'],rejectedAt:{erasureAt250Only:'q183'},
    next:'q182',stop:false,predicted:{erasure:[],activeAt300:[300]},
  })
  for(const beat of [null,0,50,100,150,200,250,350]) {
    const first=row('q183',beat===null?[]:[beat])
    const verdict=classify([first])
    assert.deepEqual(verdict.remaining,beat===null?['erasureAt250Only']:[])
    assert.equal(verdict.next,null)
    assert.equal(verdict.stop,true)
    assert.throws(()=>classify([first,row('q182',[])]))
  }
  assert.throws(()=>classify([row('q182',[])]))
})

test('the held payment separates the surviving rules',()=>{
  for(const [change,expected] of [[[],['erasure']],[[300],['activeAt300']],[[250],[]]]) {
    const verdict=classify([row('q183',[300]),row('q182',change)])
    assert.deepEqual(verdict.remaining,expected)
    assert.equal(verdict.next,null)
    assert.equal(verdict.stop,true)
  }
  assert.deepEqual(Object.keys(plan.historicallyRejected),['fixed250','credit','either'])
})

test('invalid phase, admission, coverage and child disagreement cannot release a case',()=>{
  for(const key of Object.keys(row('q183',[]))) {
    const first=row('q183',[300])
    if(Array.isArray(first[key])) first[key].pop()
    else first[key]=null
    assert.throws(()=>classify([first]),assert.AssertionError,key)
  }
  for(const bad of [[250,300],[300,300],[305]]) assert.throws(()=>classify([row('q183',bad)]))
  const first=row('q183',[300])
  first.phases[5].phase='working'
  assert.throws(()=>classify([first]))
})
