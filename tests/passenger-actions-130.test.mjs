import assert from 'node:assert/strict'
import test from 'node:test'
import { supportFoldInputs } from '../generators/model/consumer-controls.mjs'
import { inventory } from './helpers/attachment-frames.mjs'
import { table } from './helpers/weapon-models.mjs'
import { checkChanges } from './helpers/passenger-actions.mjs'

const counts=new Map([['160',7],['254',8]])

test('T684 changes only the measured support commander fold paths',()=>{
  const controls=[...table('T680/inputs'),...table('T687/inputs')]
  const results=checkChanges(130,controls)
  assert.equal(results.size,2)
  for(const [group,n]of counts)assert.equal(controls.filter(t=>t.group===group).length,n)
  const uef=results.get('160'),cybran=results.get('254')
  assert.deepEqual([uef.frames,uef.tracks.length,uef.tracks[12]],[51,13,'Head'])
  assert.deepEqual([cybran.frames,cybran.tracks.length,cybran.tracks.includes('Head')],[18,21,false])
  assert.deepEqual(cybran.tracks.slice(2,10),[
    'Right_Thigh','Right_Knee','Right_Leg','Right_Foot02',
    'Left_Thigh','Left_Knee','Left_Leg','Left_Foot02'
  ])
})

function collect(selector,mutate){
  return supportFoldInputs((key,fixtures)=>{
    const data=fixtures?table(key):inventory(key)
    return key===selector?mutate(data):data
  })
}

test('T684 resolves inherited actions through the base regardless of preset order',()=>{
  const base=collect()
  const ids=new Set(['uel0301','url0301'])
  const selected=inventory('actions').filter(r=>counts.has(r.group))
  assert.equal(selected.length,15)
  const reversed=collect('actions',rows=>rows.toReversed())
  const parents=collect('actions',rows=>rows.filter(t=>!counts.has(t.group)||ids.has(t.id)))
  for(const result of [base,reversed,parents]){
    assert.equal(result.bindings.length,15)
    assert.deepEqual(result.bindings,base.bindings)
    assert.deepEqual(result.values,base.values)
    assert.deepEqual([...result.sources.keys()],['/units/uel0301/uel0301_afold.sca','/units/url0301/url0301_afold01.sca'])
  }
  for(const id of ids)assert.throws(()=>collect('actions',rows=>rows.filter(r=>r.id!==id)),/Missing base action/)
})

test('T684 rejects changed clocks, parents, selector order and an extra head control',()=>{
  const change=(name,field,value)=>collect(name,rows=>rows.with(0,{...rows[0],[field]:value}))
  for(const name of ['T680/inputs','T687/inputs']){
    for(const [field,value] of [['selector','Head'],['parent','7'],['secondsBits','00000000'],['scaleBits','00000000']]){
      assert.throws(()=>change(name,field,value))
    }
    assert.throws(()=>collect(name,rows=>rows.toReversed()))
    assert.throws(()=>collect(name,rows=>rows.slice(1)))
  }
  assert.throws(()=>collect('T687/inputs',rows=>rows.concat(table('T687/head-inputs'))))
  assert.throws(()=>collect('T687/values',rows=>rows.toReversed()))
})
