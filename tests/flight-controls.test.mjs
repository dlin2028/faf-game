import assert from 'node:assert/strict'
import test from 'node:test'
import { hash } from 'node:crypto'
import { receivingInputs } from '../generators/model/consumer-controls.mjs'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { clip, model } from '../spec/v2/evaluate.mjs'
import { inventory, simulationFrames } from './helpers/attachment-frames.mjs'
import { checkActionChanges } from './helpers/signed-actions.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const before=simulationFrames('sim-98'),now=simulationFrames('sim-99')
const source=(name,root)=>root ? table(name) : inventory(name)
const actions=new Map(inventory('actions').map(r=>[r.group,r]))

test('Flight and activation preserve the signed samples for all 57 corrected controls',()=>{
  const plan=receivingInputs(source,true)
  const groups=['89','120','191','192','265']
  const bindings=plan.bindings.filter(r=>groups.includes(plan.sources.get(r.clip)))
  assert.equal(bindings.length,57)
  assert.deepEqual(groups.map(g=>bindings.filter(r=>plan.sources.get(r.clip)===g).length),[6,6,11,12,22])
  checkActionChanges(before,now,{...plan,bindings},actions)
  const walk=actions.get('263').clip
  assert(now.bytes(walk).equals(before.bytes(walk)))
})

test('Both UEA0104 leg channels require their own complete signed takeoff sequence',()=>{
  const path=actions.get('120').clip
  const bytes=now.bytes(path),c=clip(bytes)
  const entry={vpath:path,version:bytes.readUInt32LE(4),frame_count:c.frames,duration_seconds:c.seconds}
  checkSca(entry,bytes,'sim-99')
  assert.throws(()=>checkSca(entry,bytes,'sim-98'),/rotation sign/)
  for(const name of ['Lug6','Lug7']){
    const i=c.tracks.indexOf(name)
    assert(i>=0)
    const copy=Buffer.from(bytes)
    copy[copy.readUInt32LE(28)+36+28*i]^=1
    assert.throws(()=>checkSca(entry,copy,'sim-99'),/signed rotation channel mismatch/)
  }
})

test('S24 applies activation before walk at the first unequal state',()=>{
  const bodies=table('T447/S24-15022-body')
  const locals=table('T447/S24-15022-locals')
  const contacts=table('T447/S24-15022-contacts')
  assert.equal(bodies.length,4)
  assert.equal(locals.length,100)
  const id='url0402'
  for(const b of bodies){
    const rig=b.variant==='reference'?now:before
    const body=decode(b.XYZ_WXYZ)
    const layers=[[rig.action(id,'aactivate'),+b.phase265]]
    if(b.beat==='15022'){
      assert.equal(+b.phase263,1.2549890279769897)
      layers.push([rig.action(id,'a001'),+b.phase263])
    }
    const at=r=>r.variant===b.variant&&r.beat===b.beat
    const rows=locals.filter(at)
    assert.equal(rows.length,25)
    for(const row of rows){
      const slot=+row.slot
      assert.equal(rig.rig(id)[slot].parent,+row.parent)
      assert.deepEqual(rig.evaluate(id,slot,body,layers.slice(0,1)).local,decode(row.after265XYZ_WXYZ))
      assert.deepEqual(rig.evaluate(id,slot,body,layers).local,decode(row.beforePlantXYZ_WXYZ))
    }
    const points=contacts.filter(at)
    assert(points.length>0)
    for(const p of points){
      assert.deepEqual(rig.evaluate(id,+p.slot,body,layers).world,decode(p.beforePlantWorldXYZ_WXYZ))
    }
  }
})

test('The independent ferry marker adds only a single stationary root',()=>{
  const path='/meshes/game/ferry_lod0.scm'
  assert.equal(before.bytes(path),null)
  const bytes=now.bytes(path)
  assert.equal(hash('sha256',bytes),'ce4ca0fc9a3841d3817d5ce2a51e77f960477c6f74d8392b2abdeec2309988dc')
  const points=model(bytes)
  assert.equal(points.length,1)
  assert.equal(points[0].parent,-1)
  assert.deepEqual(points[0].rest,decode('00000000 00000000 00000000 3f7fffff 33800000 00000000 00000000'))
})
