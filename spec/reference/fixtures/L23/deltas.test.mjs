import assert from 'node:assert/strict'
import {test} from 'node:test'
import {delta,markers} from './deltas.mjs'

const row=(i,c,w=16)=>i+' '+c.repeat(w)+'\r\n'
const control={states:row(0,'a')+row(1,'b'),checks:row(0,'a',32)+row(50,'b',32),
  registry:['one','two'],access:['a','b','b','d','c']}

test('adjacent comparisons preserve genuinely equal paired samples',()=>{
  const d=delta(control,control)
  assert.equal(d.states.matched,2)
  assert.equal(d.states.firstChange,null)
  assert.equal(d.checks.changed,0)
  assert.equal(d.registry.firstDifferentRow,null)
  assert.equal(d.access.addedRows,0)
})

test('changes, missing samples, reordered rows and access counts stay distinct',()=>{
  const altered={states:row(0,'c')+row(2,'d'),checks:row(0,'b',32),registry:['two','one'],access:['b','d','d','c','x']}
  const d=delta(control,altered)
  assert.equal(d.states.firstChange,0)
  assert.equal(d.states.firstRemoved,1)
  assert.equal(d.states.firstAdded,2)
  assert.equal(d.checks.firstChange,0)
  assert.equal(d.checks.firstRemoved,50)
  assert.equal(d.registry.firstDifferentRow,0)
  assert.equal(d.registry.removedRows,0)
  assert.deepEqual(d.access,{files:[true,true],baseline:5,variant:5,addedRows:2,removedRows:2,newKinds:1,
    vanishedKinds:1,multiplicityChanges:2,firstDifferentRow:0})
  assert(!JSON.stringify(d).includes('two'))
})

test('missing evidence is distinct from empty files',()=>{
  const d=delta(control,{states:'',checks:null,registry:null,access:[]})
  assert.deepEqual(d.states.files,[true,true])
  assert.deepEqual(d.checks.files,[true,false])
  assert.deepEqual(d.registry,{files:[true,false]})
  assert.equal(d.access.removedRows,5)
})

test('invalid rows do not turn into zero differences',()=>{
  for(const states of [row(3,'g'),row(586,'a'),row(3,'a')+row(3,'b'),row(2,'a')+row(1,'c'),'0 a',row(1,'a',32)])
    assert.throws(()=>delta(control,{...control,states}))
})

test('diagnostic markers count only explicitly reported events and preserve failure order',()=>{
  const stderr=['unrelated private engine text','L23 memory preferences initialized',
    'L23 d3d prefetch resolved handles 0','L23 d3d prefetch resolved handles 3',
    'L23 GetPreference lookup completed','L23 unsupported graphics device request'].join('\n')
  assert.deepEqual(markers(stderr),{initializations:1,prefetchKinds:2,handles:3,getterReads:1,failed:[73]})
  assert.throws(()=>markers('L23 d3d prefetch resolved handles -1'))
})
