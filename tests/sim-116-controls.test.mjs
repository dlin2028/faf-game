import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { overlay } from '../spec/reproduction/assemble.mjs'
import { designs } from '../generators/models.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { checkFrames } from '../generators/model/frames.mjs'
import { baseForms, edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { clip, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { controls, scaled } from './helpers/attachment-frames.mjs'
import { decode, ref, table } from './helpers/weapon-models.mjs'

const sha = bytes=>hash('sha256',bytes)
const expected = new Map()
for (const [file,profile] of [['T573/files','props'],['T577/files','exhaust']]) {
  for (const r of table(file)) if (r.profile===profile) expected.set(r.path,r)
}

const changed = new Map()
const before = edition('sim-115'), current = edition('sim-116')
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

test('T578 changes exactly three models and two actions, matching both encoders and every intervention',()=>{
  const files = table('../../reproduction/sim-116-changes')
  assert.equal(files.length,5)
  assert.deepEqual(new Set(changed.keys()),new Set(expected.keys()))
  assert.deepEqual(files,[...expected.values()].map(({path,bytes,sha256})=>
    ({path:'content'+path,bytes,sha256})).sort((a,b)=>a.path<b.path?-1:1))
  const pending=new Set(changed.keys())
  for (const {path,design,lod,count,motion,duration,frames} of designs(ref,'sim-116')) {
    if (!pending.delete(path)) continue
    const {a,b}=changed.get(path)
    const bytes=motion ? writeSCA(frames,duration,motion) : writeSCM(design,surface(design,lod,count),count)
    assert.equal(sha(bytes),expected.get(path).sha256,path)
    assert(bytes.equals(motion ? encodeClip(b) : encodeMesh(b)),path)
    if (motion) {
      assert.equal(b.tracks.length,4)
      assert.deepEqual({...b,tracks:a.tracks},a)
      assert.deepEqual(b.tracks.slice(0,path.includes('ueb2108')?2:3),a.tracks.slice(0,path.includes('ueb2108')?2:3))
    } else {
      assert.equal(lod,0)
      const {propBasis,...base}=b
      assert.deepEqual({...base,joints:a.joints},a)
      assert.deepEqual(b.joints.map(t=>t[0]),a.joints.map(t=>t[0]))
      assert.deepEqual(b.joints[0],a.joints[0])
      if (design.id==='xea3204') {
        const altered=patch=>({...design,bones:design.bones.with(5,{...design.bones[5],...patch})})
        assert.equal(design.bones[5].parent,1)
        assert.throws(()=>checkFrames(altered({parent:0}),count),/Invalid production controls/)
        assert.throws(()=>checkFrames(altered({local:[0,0,0]}),count),/Invalid production controls/)
        assert.equal(propBasis,undefined)
      }
    }
  }
  assert.equal(pending.size,0)
})

const model=id=>changed.get('/units/'+id+'/'+id+'_lod0.scm').b
const action=id=>clip(encodeClip(changed.get('/units/'+id+'/'+id+'_aopen.sca').b))

test('T578 changes ten local frames, reparenting only the selected exhaust',()=>{
  const slots={ueb2108:[1,2,4,5,6,7],ueb4302:[2,3],xea3204:[1,5]}
  const inputs=[...table('T570/unit-controls'),...table('T572/controls')]
  for (const [id,selected] of Object.entries(slots)) {
    const b=model(id), {a}=changed.get(b.path)
    for (const [i,joint] of b.joints.entries()){
      if(!selected.includes(i)) {
        assert.deepEqual(joint,a.joints[i])
        continue
      }
      const [,parent,,,local,q]=joint, v2=controls[id][i]
      const row=inputs.find(r=>r.unit===id&&+r.slot===i)
      assert.equal(parent,id==='xea3204'&&i===5?1:0)
      assert.equal(parent,+v2.parent)
      assert.equal(row.parent,v2.parent)
      assert.equal(row.localXYZWXYZ??row.localXYZ_WXYZ,v2.XYZ_WXYZ)
      assert.deepEqual([...local,...q],decode(v2.XYZ_WXYZ))
      assert.deepEqual(scaled(id,[...local,...q]),decode(row.scaledXYZWXYZ??row.scaledXYZ_WXYZ))
      assert.notDeepEqual(joint,a.joints[i])
    }
  }
})

test('T578 preserves all thirteen wreck matrices, including signed zero',()=>{
  const props=table('T570/prop-controls')
  assert.equal(props.length,13)
  for(const row of props){
    const {unit,slot,selector}=row,b=model(unit)
    assert.equal(table('T570/unit-controls').find(r=>r.unit===unit&&r.slot===slot).selector,selector)
    const exact=[row.inverseAxisX,row.inverseAxisY,row.inverseAxisZ,row.inverseOriginXYZWXYZ]
      .flatMap(s=>decode(s).slice(0,3))
    assert.deepEqual(b.propBasis[slot],exact)
    const bytes=encodeMesh(b), offset=bytes.readUInt32LE(8)+108*Number(slot)
    for(const [k,x]of exact.entries())
      assert.equal(bytes.readFloatLE(offset+4*(k+Math.floor(k/3))),x)
  }
  const source=model('ueb4302')
  for (const damage of [
    m=>m.propBasis.pop(), m=>m.propBasis[0][4]=Infinity,
    m=>m.propBasis[1][0]=Math.fround(m.propBasis[1][0]+1e-7),
    m=>m.propBasis[0][9]-=0.001, m=>m.joints[1][0]='Other',m=>m.joints[3][1]=1,
    m=>m.path='/units/ueb4302/ueb4302_lod1.scm'
  ]) {
    const bad=structuredClone(source)
    damage(bad)
    assert.throws(()=>encodeMesh(bad))
  }
})

test('the independent overlay restricts defense bases to full detail and excludes the pod',()=>{
  const base=baseForms()
  const meshes=base.meshes.trimEnd(), clips=base.clips.trimEnd()
  const additions=[model('ueb2108'),model('ueb4302')]
  const [updated]=overlay(meshes,clips,additions.map(o=>JSON.stringify(o)).join('\n'))
  for(const item of additions) assert(updated.includes(JSON.stringify(item)))
  const first=additions[0]
  assert.throws(()=>overlay(meshes,clips,JSON.stringify({...first,detail:1})),/Unexpected wreckage model/)
  assert.throws(()=>overlay(meshes,clips,JSON.stringify({...first,propBasis:[]})),/Invalid wreckage controls/)
  assert.throws(()=>overlay(meshes,clips,JSON.stringify({...model('xea3204'),propBasis:first.propBasis})),/Unexpected wreckage model/)
})

const base=(id,slot)=>model(id).joints[slot].slice(4,6).flat()
const key=(id,slot,phase)=>[id,slot,phase].join('/')
const stages=table('T578/controllers')
const byPhase=new Map(stages.map(r=>[key(r.unit,r.slot,r.phaseBits),r]))
const phases=table('T570/phases')

test('the opening controls reproduce all three channel identities at their generated bindings',()=>{
  const inputs=table('T570/inputs')
  assert.equal(inputs.length,3)
  for (const row of inputs){
    const id=row.model.split('/')[2]
    const a=action(id)
    const track=a.tracks.indexOf(model(id).joints[row.slot][0])
    assert.equal(track,id==='ueb2108'&&row.slot==='1'?2:3)
    assert.equal(a.frames,id==='ueb2108'?121:81)
    const raw=Buffer.alloc(28*a.frames)
    for(let i=0;i<a.frames;i++)a.key(track,i).forEach((x,j)=>raw.writeFloatLE(x,i*28+j*4))
    assert.equal(sha(raw),row.refSha256)
    assert.deepEqual(base(id,row.slot),decode(row.restXYZ_WXYZ))
  }
})

test('both opening clocks reproduce the local controller inputs at 1,412 stages',()=>{
  const uses=new Map()
  const actions={ueb2108:action('ueb2108'),ueb4302:action('ueb4302')}
  const f=Math.fround
  let fractional=0,observed=0,extrapolated=0
  for(const p of phases){
    const {unit,source,phaseBits}=p
    if(source==='inactive'){
      assert.equal(phaseBits,'-')
      continue
    }
    if(source==='observed')observed++
    else if(source==='extrapolated')extrapolated++
    else assert.fail('Unknown clock source')
    const a=actions[unit],last=a.frames-1
    const phase=decode(phaseBits)[0]
    assert.equal(phase,Math.min(last,f(decode(p.secondsBits)[0]*f(last/decode(p.durationBits)[0]))))
    if(!Number.isInteger(phase))fractional++
    for(const [i,name] of a.tracks.entries()){
      const slot=model(unit).joints.findIndex(j=>j[0]===name)
      const id=key(unit,slot,phaseBits),row=byPhase.get(id)
      assert(row,id)
      assert.equal(row.controller,p.clock)
      const rest=base(unit,slot)
      const sample=interpolate(a,i,phase),before=scaled(unit,rest)
      const delta=scaled(unit,join(sample,inv(rest)))
      assert.deepEqual(before,decode(row.beforeXYZWXYZ),id)
      assert.deepEqual(sample,decode(row.interpolatedXYZWXYZ),id)
      assert.deepEqual(delta,decode(row.scaledDeltaXYZWXYZ),id)
      assert.deepEqual(join(delta,before),decode(row.afterXYZWXYZ),id)
      uses.set(id,(uses.get(id)??0)+1)
    }
  }
  assert.deepEqual([phases.length,observed,extrapolated,fractional],[410,329,24,54])
  assert.deepEqual([uses.size,byPhase.size,stages.length],[232,232,232])
  for(const [id,r] of byPhase)assert.equal(uses.get(id),+r.rows,id)
})

test('the computed frames give the observed XYZ and forward at all 2,474 readings',()=>{
  const local=(id,slot,phase)=>{
    const r=byPhase.get(key(id,slot,phase))
    return r?decode(r.afterXYZWXYZ):scaled(id,base(id,slot))
  }
  const rows=table('T578/pose-checks')
  const samples=new Set()
  let polls=0,calls=0
  for (const r of rows){
    const {unit,slot,phaseBits}=r
    const id=r.case+'/'+key(unit,slot,phaseBits)
    assert(!samples.has(id),id)
    samples.add(id)
    const actor=decode(r.bodyXYZWXYZ)
    const root=join(local(unit,0,phaseBits),actor)
    const here=local(unit,slot,phaseBits)
    assert.equal(model(unit).joints[slot][1],slot==='0'?-1:0)
    const world=slot==='0'?root:join(here,root)
    assert.deepEqual(here,decode(r.localXYZWXYZ),id)
    assert.deepEqual(world,decode(r.computedWorldXYZWXYZ),id)
    const forward=rotate([0,0,1],world.slice(3))
    assert.deepEqual([...world.slice(0,3),...forward],decode(r.observedXYZForward),id)
    for(const tick of [r.firstTick,r.lastTick])assert(phases.some(p=>p.tick===tick&&p.case===r.case&&p.unit===unit&&p.phaseBits===phaseBits))
    polls+=+r.polls
    calls+=+r.calls
  }
  assert.deepEqual([samples.size,polls,calls],[501,2443,31])
})
