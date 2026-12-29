import assert from 'node:assert/strict'
import test from 'node:test'
import { simulationFrames } from './helpers/attachment-frames.mjs'
import { model } from '../spec/v2/evaluate.mjs'
import { perturb, sensitivity } from '../tools/differential/sensitivity.mjs'

const {bytes}=simulationFrames('sim-95')

for (const [actor,slot] of [['ura0302',0],['uel0208',5],['uel0208',13]]) {
  const unit='/units/'+actor+'/'+actor+'_lod0.scm'
  test(actor+' slot '+slot+' sensitivity changes just one local component on a copy',()=>{
    const source=bytes(unit), original=Buffer.from(source)
    const {changed,value,replacement}=perturb(source,slot,actor)
    const joints=model(source)
    assert.equal(value,joints[slot].rest[1])
    assert.equal(replacement,Math.fround(value+0.125))
    assert.equal(model(changed)[slot].rest[1],replacement)
    assert(source.equals(original))
    assert(!changed.equals(source))
    const position=source.readUInt32LE(8)+108*slot+68
    original.writeFloatLE(replacement,position)
    assert(changed.equals(original))
    assert.throws(()=>perturb(source,slot,actor.toUpperCase()),/unsupported/)
    assert.throws(()=>perturb(source,slot+1,actor),/unsupported/)
    const renamed=Buffer.from(source)
    const at=renamed.readUInt32LE(renamed.readUInt32LE(8)+108*slot+92)
    renamed[at]^=32
    assert.throws(()=>perturb(renamed,slot,actor))
  })
}

test('A measured service point can differ without a corresponding live failure',()=>{
  const unit='/units/uel0208/uel0208_lod0.scm'
  const change={unit,slot:13,control:null,digest:'variant'}
  const clean={live:{different:false}}
  const streams={state:clean,checks:clean,entries:clean,views:clean}
  const control={job:{kind:'service',id:'sample'},candidate:'kit',replay:'recording',manifest:'case',
    live:true,events:{different:0},streams,overlay:null}
  const reads={candidate:[{provider:'diagnostic',path:unit}]}
  const variant={...control,overlay:change.digest,reads}
  const first={tick:5,entity:1,stage:'point',slot:13,field:'y'}
  const point={first,different:1,rows:10}
  const events={different:1,first,points:{'uel0208/13':point}}
  const found=sensitivity(control,{...variant,events},change)
  assert.equal(found.state,'detected')
  assert.equal(found.first,first)
  assert.equal(found.firstLive,null)
  assert.equal(found.slotSamples,point)
  assert.equal(sensitivity(control,variant,change).state,'survived')
  assert.equal(sensitivity(control,{...variant,reads:{candidate:[]}},change).state,'unobserved')
  assert.equal(sensitivity({...control,live:false},variant,change).state,'control-failed')
  for (const key of ['candidate','replay','manifest','overlay'])
    assert.throws(()=>sensitivity(control,{...variant,[key]:'other'},change))
})
