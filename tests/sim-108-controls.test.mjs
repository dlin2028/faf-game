import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { clip } from '../spec/v2/evaluate.mjs'
import { simulationFrames, scaled } from './helpers/attachment-frames.mjs'
import { table } from './helpers/weapon-models.mjs'

const before=simulationFrames('sim-107')
const after=simulationFrames('sim-108')
const aircraft=name=>table('T507/'+name)
const ships=name=>table('T503/union-'+name)
const word=Buffer.alloc(4)
function bits(x) {
  word.writeFloatBE(x)
  return word.toString('hex')
}
const packed=row=>row.map(bits).join(' ')

test('T511 retains the nine measured aircraft and ship interventions exactly',()=>{
  const changes=new Map(table('../../reproduction/sim-108-changes').map(r=>[r.path.slice(7),r]))
  const selected=aircraft('files').filter(r=>['small','observed','wing'].includes(r.layer))
  selected.push(...table('T503/files').filter(r=>r.layer==='union'))
  assert.equal(changes.size,9)
  for(const r of selected){
    const bytes=after.bytes(r.path)
    assert.equal(bytes.length,+r.bytes)
    assert.equal(hash('sha256',bytes),r.sha256)
    assert.equal(changes.get(r.path).sha256,r.sha256)
    assert(!before.bytes(r.path).equals(bytes))
    changes.delete(r.path)
  }
  assert.equal(changes.size,0)
})

test('T511 revises only the measured aircraft controls and preserves the guarded control',()=>{
  const rows=Object.groupBy(aircraft('corrections'),r=>r.unit)
  for(const [unit,n] of [['daa0206',3],['xea0002',13],['xsa0402',2],['xea3204',0]]){
    const path='/units/'+unit+'/'+unit+'_lod0.scm'
    const past=before.rig(unit), current=after.rig(unit)
    const changes=new Map((rows[unit]??[]).map(r=>[+r.slot,r]))
    assert.equal(changes.size,n)
    assert.equal(past.length,current.length)
    if(!n) assert.deepEqual(after.bytes(path),before.bytes(path))
    for(const [i,b] of current.entries()){
      const a=past[i], row=changes.get(i)
      if(!row){
        assert.deepEqual(b,a)
        continue
      }
      assert.equal(hash('sha256',before.bytes(path)),row.priorModelSHA256)
      assert.equal(a.name,row.generatedSelector)
      assert.equal(b.name,a.name)
      assert.equal(a.parent,+row.priorParent)
      assert.equal(b.parent,+row.parent)
      assert.equal(packed(a.rest),row.priorXYZ_WXYZ)
      assert.equal(packed(b.rest),row.requiredXYZ_WXYZ)
      changes.delete(i)
    }
    assert.equal(changes.size,0)
  }
  for(const r of aircraft('witness')){
    assert.equal(packed(scaled(r.unit,after.rig(r.unit)[r.slot].rest)),r.scaledXYZ_WXYZ)
  }
})

test('T511 independent reconstruction rejects a partially restored parent chain',()=>{
  const path='/units/xea0002/xea0002_lod0.scm'
  const plane=JSON.parse(edition('sim-108').meshes.split('\n').find(line=>line.includes('"'+path+'"')))
  const changes=aircraft('corrections').filter(r=>r.unit==='xea0002'&&r.parent!==r.priorParent)
  assert.equal(changes.length,9)
  for(const r of changes){
    const joint=plane.joints[r.slot]
    assert.equal(joint[1],+r.parent)
    joint[1]=+r.priorParent
    assert.throws(()=>encodeMesh(plane),/Incomplete aircraft waterline hierarchy/)
    joint[1]=+r.parent
  }
  assert.deepEqual(encodeMesh(plane),after.bytes(path))
})

test('T511 preserves the prior channels and appends 32 ordered ship controls with exact signed poses',()=>{
  const chosen=ships('chosen')
  const inputs=new Map(ships('inputs').map(r=>[r.refSha256,r]))
  const samples=new Map(ships('values').map(r=>[r.refSha256,r]))
  const groups=Map.groupBy(chosen,r=>inputs.get(r.refSha256).clip)
  assert.equal(groups.size,6)
  assert.equal(chosen.length,32)
  let count=0, constants=0
  for(const [path,rows] of groups){
    const a=clip(before.bytes(path)),b=clip(after.bytes(path))
    assert.equal(a.seconds,b.seconds)
    assert.equal(a.frames,b.frames)
    assert.deepEqual(b.tracks,a.tracks.concat(rows.map(r=>r.selector)))
    for(let i=0;i<a.tracks.length;i++){
      for(let t=0;t<a.frames;t++) assert.deepEqual(b.key(i,t),a.key(i,t))
    }
    let previous=-1
    for(const r of rows){
      const index=b.tracks.indexOf(r.selector)
      assert.equal(index,+r.appendIndex)
      assert(+r.slot>previous)
      previous=+r.slot
      const points=after.rig(r.id)
      assert.equal(points[r.slot].parent,+r.parent)
      const source=inputs.get(r.refSha256), values=samples.get(r.refSha256)
      assert.equal(packed(points[r.slot].rest),source.restXYZ_WXYZ)
      assert.equal(+values.frames,b.frames)
      const axes=['X','Y','Z','QW','QX','QY','QZ'].map(k=>values[k].split(','))
      for(const axis of axes){
        if(axis.length===1) constants++
        else assert.equal(axis.length,b.frames)
      }
      for(let t=0;t<b.frames;t++){
        assert.equal(packed(b.key(index,t)),axes.map(col=>col.length===1?col[0]:col[t]).join(' '))
        count++
      }
      samples.delete(r.refSha256)
      inputs.delete(r.refSha256)
    }
  }
  assert.equal(inputs.size,0)
  assert.equal(samples.size,0)
  assert.equal(constants,53)
  assert.equal(count,30904)
})
