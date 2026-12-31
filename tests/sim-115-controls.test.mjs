import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { overlay } from '../spec/reproduction/assemble.mjs'
import { designs } from '../generators/models.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { checkFrames } from '../generators/model/frames.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { clip, interpolate, inv, join } from '../spec/v2/evaluate.mjs'
import { controls, scaled } from './helpers/attachment-frames.mjs'
import { decode, ref, table } from './helpers/weapon-models.mjs'

const sha = bytes=>hash('sha256',bytes)
const expected = new Map()
for (const [file,profile] of [['T560/files'],['T563/files','fullb'],['T566/files','props']]) {
  for (const r of table(file)) if (r.profile===profile) expected.set(r.path,r)
}

const changed = new Map()
const before = edition('sim-114'), current = edition('sim-115')
for (const key of ['meshes','clips']) {
  const old=before[key].trimEnd().split('\n'), next=current[key].trimEnd().split('\n')
  assert.equal(old.length,next.length)
  for(const [i,line] of next.entries()) {
    if (line===old[i]) continue
    const a=JSON.parse(old[i]), b=JSON.parse(line)
    assert.equal(a.path,b.path)
    changed.set(b.path,{a,b})
  }
}

test('T567 changes exactly twelve models and two actions, matching both encoders and every intervention',()=>{
  const files = table('../../reproduction/sim-115-changes')
  assert.equal(files.length,14)
  assert.deepEqual(new Set(changed.keys()),new Set(expected.keys()))
  assert.deepEqual(files,[...expected.values()].map(({path,bytes,sha256})=>
    ({path:'content'+path,bytes,sha256})).sort((a,b)=>a.path<b.path?-1:1))
  const pending=new Set(changed.keys())
  for (const {path,design,lod,count,motion,duration,frames} of designs(ref,'sim-115')) {
    if (!pending.delete(path)) continue
    const {a,b}=changed.get(path)
    const bytes=motion ? writeSCA(frames,duration,motion) : writeSCM(design,surface(design,lod,count),count)
    assert.equal(sha(bytes),expected.get(path).sha256,path)
    assert(bytes.equals(motion ? encodeClip(b) : encodeMesh(b)),path)
    if (motion) {
      assert.equal(b.tracks.length,2)
      assert.deepEqual({...b,tracks:b.tracks.slice(0,1)},a)
    } else {
      assert.equal(lod,0)
      const {propBasis,...base}=b
      assert.deepEqual({...base,joints:a.joints},a)
      assert.deepEqual(b.joints[0],a.joints[0])
      if (path.endsWith('/ueb1101_lod0.scm')) {
        const altered=patch=>({...design,bones:design.bones.with(4,{...design.bones[4],...patch})})
        assert.throws(()=>checkFrames(altered({parent:0}),count),/Invalid production controls/)
        const offset=design.bones[4].local.with(0,1)
        assert.throws(()=>checkFrames(altered({local:offset}),count),/Invalid production controls/)
        assert.equal(design.bones[7].parent,1)
      }
    }
  }
  assert.equal(pending.size,0)
})

test('T567 retains raw local values and only reparents the two measured child groups',()=>{
  const rows=Map.groupBy(table('T562/bindings'),r=>r.unit)
  const reparented=[]
  let slots=0,renamed=0
  for (const [path,{a,b}] of changed) {
    if(!b.joints)continue
    const id=path.split('/')[2]
    for (const [i,joint] of b.joints.entries()){
      const original=a.joints[i]
      if (JSON.stringify(joint)===JSON.stringify(original)) continue
      const [name,parent,,,local,q]=joint, v2=controls[id][i]
      const label=rows.get(id)?.[i]
      assert.equal(parent,+v2.parent)
      assert.equal(name,label?.selector??v2.selector)
      assert.deepEqual([...local,...q],decode(v2.XYZ_WXYZ))
      if(label)assert.deepEqual(scaled(id,[...local,...q]),decode(label.scaledXYZWXYZ))
      if (parent!==original[1])reparented.push([id,i,parent])
      if (name!==original[0]){
        assert.equal(original[0],'Lug'+i)
        renamed++
      }
      slots++
    }
  }
  assert.equal(slots,28)
  assert.equal(renamed,7)
  assert.deepEqual(reparented,[
    ['uab1303',2,1],['uab1303',3,1],['uab1303',4,1],
    ['ueb1101',3,2],['ueb1101',4,2],['ueb1101',5,2],['ueb1101',6,2]
  ])
})

test('T567 preserves all twelve wreck matrices, including signed zero',()=>{
  const props=table('T564/prop-controls')
  assert.equal(props.length,12)
  for(const row of props){
    const {unit,slot,selector}=row
    const {b}=changed.get('/units/'+unit+'/'+unit+'_lod0.scm')
    assert.equal(b.joints[slot][0],selector)
    const exact=[row.inverseAxisX,row.inverseAxisY,row.inverseAxisZ,row.inverseOriginXYZWXYZ]
      .flatMap(s=>decode(s).slice(0,3))
    assert.deepEqual(b.propBasis[slot],exact)
    const bytes=encodeMesh(b), offset=bytes.readUInt32LE(8)+108*Number(slot)
    for(const [k,x]of exact.entries())
      assert.equal(bytes.readFloatLE(offset+4*(k+Math.floor(k/3))),x)
  }
  const source=changed.get('/units/xsb1301/xsb1301_lod0.scm').b
  for (const damage of [
    m=>m.propBasis.pop(), m=>m.propBasis[0][4]=Infinity, m=>m.propBasis[0][0]+=0.0001,
    m=>m.propBasis[0][9]-=0.001, m=>m.joints[1][0]='Lug1',m=>m.joints[3][1]=1,
    m=>m.path='/units/xsb1301/xsb1301_lod1.scm'
  ]) {
    const bad=structuredClone(source)
    damage(bad)
    assert.throws(()=>encodeMesh(bad))
  }
})

test('the two death tracks reproduce their local contributions at all 93 observed phases',()=>{
  const stages=table('T564/stages')
  const phases=table('T564/phases')
  const rotations=new Map(stages.filter(s=>s.controller==='rotateY').map(s=>[s.unit+'/'+s.tick,s]))
  let samples=0,fractional=0
  for(const row of table('T564/inputs')){
    const id=row.model.split('/')[2]
    const {b}=changed.get(row.clip)
    const bytes=encodeClip(b)
    const c=clip(bytes)
    assert.equal(c.tracks[1],row.selector)
    const raw=Buffer.alloc(28*b.frames)
    for(let i=0;i<b.frames;i++)c.key(1,i).forEach((x,j)=>raw.writeFloatLE(x,i*28+j*4))
    assert.equal(sha(raw),row.refSha256)
    const rest=decode(row.restXYZ_WXYZ)
    for (const p of phases.filter(r=>r.unit===id)){
      const stage=stages.find(s=>s.controller==='death'+p.group && s.tick===p.tick && s.slot==='1')
      const phase=decode(p.phaseBits)[0]
      assert.equal(p.phaseBits,stage.phaseOrRadians)
      const local=decode(stage.beforeXYZWXYZ)
      const spin=rotations.get(id+'/'+p.tick)
      assert.deepEqual(local,spin?decode(spin.afterXYZWXYZ):scaled(id,rest))
      const delta=scaled(id,join(interpolate(c,1,phase),inv(rest)))
      assert.deepEqual(delta,decode(stage.scaledDeltaXYZWXYZ),id+' '+p.tick)
      assert.deepEqual(join(delta,local),decode(stage.afterXYZWXYZ),id+' '+p.tick)
      if (!Number.isInteger(phase)) fractional++
      samples++
    }
  }
  assert.equal(samples,93)
  assert.equal(fractional,67)
})

test('the Orb sign change requires the complete measured channel in an eligible edition',()=>{
  const path='/units/xsb1301/xsb1301_adeath.sca'
  const bytes=encodeClip(changed.get(path).b)
  const entry={vpath:path,version:bytes.readUInt32LE(4),frame_count:151,duration_seconds:bytes.readFloatLE(12)}
  checkSca(entry,bytes,'sim-115')
  assert.throws(()=>checkSca(entry,bytes,'sim-114'),/rotation sign/)
  const at=bytes.readUInt32LE(28)+36+28+36*64
  bytes[at]^=1
  assert.throws(()=>checkSca(entry,bytes,'sim-115'),/signed rotation channel mismatch/)
})

test('the independent overlay accepts wreck frames only on the four full-detail replacement models',()=>{
  const meshes=before.meshes.trimEnd(), clips=before.clips.trimEnd()
  const additions=[...changed.values()].filter(({b})=>b.propBasis).map(({b})=>b)
  assert.equal(additions.length,4)
  const changes=additions.map(o=>JSON.stringify(o)).join('\n')
  const [updated]=overlay(meshes,clips,changes)
  for(const item of additions) assert(updated.includes(JSON.stringify(item)))
  const first=additions[0]
  assert.throws(()=>overlay(meshes,clips,JSON.stringify({...first,detail:1})),/Unexpected wreckage model/)
  assert.throws(()=>overlay(meshes,clips,JSON.stringify({...first,propBasis:[]})),/Invalid wreckage controls/)
  const other=changed.get('/units/xsb2401/xsb2401_lod0.scm').b
  assert.throws(()=>overlay(meshes,clips,JSON.stringify({...other,propBasis:first.propBasis})),/Unexpected wreckage model/)
})
