import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { designs } from '../generators/models.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { activationTargetInputs } from '../generators/model/consumer-controls.mjs'
import { emitterModel } from '../generators/model/unit-emitters.mjs'
import { checkFrames } from '../generators/model/frames.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { clip, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { controls, inventory, scaled } from './helpers/attachment-frames.mjs'
import { decode, ref, table } from './helpers/weapon-models.mjs'

const sha = bytes=>hash('sha256',bytes)
const before=edition('sim-117'), current=edition('sim-118')
const changes=new Map(), expected=new Map()
for(const [file,profile] of [['T595/files','three'],['T597/files','both']]){
  const row=table(file).find(r=>r.profile===profile)
  expected.set(row.path,row)
}
for(const key of ['meshes','clips']){
  const old=before[key].trimEnd().split('\n'), next=current[key].trimEnd().split('\n')
  assert.equal(old.length,next.length)
  for(const [i,line] of next.entries()){
    if(line===old[i])continue
    const a=JSON.parse(old[i]), b=JSON.parse(line)
    assert.equal(a.path,b.path)
    changes.set(b.path,{a,b})
  }
}
const hover=changes.get('/units/ual0205/ual0205_lod0.scm')
const activation=changes.get('/units/url0402/url0402_aactivate.sca')
const target=JSON.parse(current.meshes.split('\n').find(s=>s.includes('/units/url0402/url0402_lod0.scm')))
const action=clip(encodeClip(activation.b))
const readInputs=(name,fixtures)=>fixtures?table(name):inventory(name)

test('T598 emits exactly the two qualified files with both encoders and retains the independent geometry',()=>{
  assert.equal(expected.size,2)
  assert.deepEqual(new Set(changes.keys()),new Set(expected.keys()))
  const files=table('../../reproduction/sim-118-changes')
  assert.deepEqual(files,[...expected.values()].map(({path,bytes,sha256})=>({path:'content'+path,bytes,sha256})))
  const pending=new Set(changes.keys())
  for(const record of designs(ref,'sim-118')){
    const {path,design,lod,count,motion,duration,frames}=record
    if(!pending.delete(path))continue
    const {a,b}=changes.get(path)
    const bytes=motion?writeSCA(frames,duration,motion):writeSCM(design,surface(design,lod,count),count)
    assert.equal(sha(bytes),expected.get(path).sha256)
    assert(bytes.equals(motion?encodeClip(b):encodeMesh(b)))
    if(motion){
      assert.deepEqual({...b,tracks:b.tracks.slice(0,a.tracks.length)},a)
    }else{
      assert.equal(lod,0)
      assert.equal(design.id,'ual0205')
      assert.deepEqual({...b,joints:a.joints},a)
      for(const n of [7,12,15]){
        const altered=patch=>({...design,bones:design.bones.with(n,{...design.bones[n],...patch})})
        assert.throws(()=>checkFrames(altered({parent:0}),count))
        assert.throws(()=>checkFrames(altered({local:[0,0,0]}),count))
        assert.throws(()=>encodeMesh({...b,joints:b.joints.with(n,a.joints[n])}))
      }
      const apply=fn=>emitterModel({...record,design:design.powerBase},'sim-118',(name,fixtures)=>{
        const rows=readInputs(name,fixtures)
        return name==='T593/controls'?fn(rows):rows
      },word=>decode(word)[0])
      assert.deepEqual(apply(rs=>rs).design.bones,design.bones)
      for(const key of ['scale','XYZ_WXYZ','sim117Label','sim117Parent','parent']){
        assert.throws(()=>apply(rs=>rs.with(15,{...rs[15],[key]:'invalid'})),/binding/)
      }
      assert.throws(()=>apply(rs=>rs.slice(1)),/model/)
      assert.throws(()=>apply(rs=>rs.with(2,{...rs[2],sim117Label:'wrong'})),/binding/)
    }
  }
  assert.equal(pending.size,0)
})

test('UAL0205 uses the measured three timer joints and preserves every other local and parent',()=>{
  const {a,b}=hover
  const rows=table('T593/controls')
  assert.deepEqual(b.joints.map(t=>t[1]),[-1,0,0,1,0,1,0,2,2,5,8,0,9,9,10,10,10])
  for(const [i,joint] of b.joints.entries()){
    if(![7,12,15].includes(i)){
      assert.deepEqual(joint,a.joints[i])
      continue
    }
    const [name,parent,,,local,q]=joint
    const r=rows[i]
    assert.deepEqual([name,r.sim117Label,a.joints[i][0]],Array(3).fill('Lug'+i))
    assert.deepEqual([r.sim117Parent,a.joints[i][1],parent,r.scale],['0',0,+r.parent,'3e000000'])
    assert.equal(b.joints[parent][0],rows[parent].sim117Label)
    assert.equal(controls.ual0205[i].XYZ_WXYZ,r.XYZ_WXYZ)
    assert.deepEqual([...local,...q].map(Math.fround),decode(r.XYZ_WXYZ))
    assert.deepEqual(scaled('ual0205',[...local,...q]),decode(r.scaledXYZ_WXYZ))
  }
})

test('URL0402 keeps the 38 established channels and appends two exact contributions in slot order',()=>{
  const inputs=table('T597/265-inputs')
  assert.deepEqual([activation.a.tracks.length,action.tracks.length,action.frames,action.seconds],
    [38,40,131,Math.fround(4.33333349)])
  assert.deepEqual(inputs.map(r=>+r.slot),[27,33])
  assert.deepEqual(action.tracks.slice(38),['Right_Projectile01','Exhaust05'])
  for(const row of inputs){
    const [name,parent,,,local,q]=target.joints[row.slot]
    assert.deepEqual([name,parent],[row.selector,0])
    assert.deepEqual([...local,...q].map(Math.fround),decode(row.restXYZ_WXYZ))
    const k=action.tracks.indexOf(name), bytes=Buffer.alloc(28*action.frames)
    for(let i=0;i<action.frames;i++)action.key(k,i).forEach((n,j)=>bytes.writeFloatLE(n,28*i+j*4))
    assert.equal(sha(bytes),row.refSha256)
  }
  assert.equal(activationTargetInputs(readInputs).bindings.length,2)
  const altered=fn=>activationTargetInputs((name,fixtures)=>{
    const rows=readInputs(name,fixtures)
    return name==='T597/265-inputs'?fn(rows):rows
  })
  for(const fn of [rs=>rs.reverse(),rs=>rs.slice(1),rs=>rs.with(0,rs[1]),
    ...['parent','selector','scaleBits','restXYZ_WXYZ','refSha256','clip'].map(k=>rs=>rs.with(0,{...rs[0],[k]:'invalid'}))]){
    assert.throws(()=>altered(fn))
  }
})

// The clock is removed in the middle of tick 675. Both following callbacks
// observe the pose from that tick's poll before it resets on the next tick.
test('T598 reproduces the 191 activation snapshots including the held callbacks and the return to rest',()=>{
  const stages=table('T594/stages')
  const readings=Map.groupBy([...table('T594/paths'),...table('T594/right')],r=>r.sample)
  const pose=(slot,phase,body)=>{
    const [name,,,,local,q]=target.joints[slot]
    const rest=[...local,...q].map(Math.fround), start=scaled('url0402',rest)
    const k=action.tracks.indexOf(name)
    if(phase===null||k<0)return join(start,body)
    const delta=scaled('url0402',join(interpolate(action,k,phase),inv(rest)))
    return join(join(delta,start),body)
  }
  assert.equal(stages.length,191)
  let tick,phase=null,held=0,checked=0,selected=0
  for(const s of stages){
    if(s.timeRateDurationFraction!=='-'){
      const fraction=decode(s.timeRateDurationFraction)[3]
      phase=Math.round(Math.fround(fraction*(action.frames-1)))
      assert.equal(phase,+s.roundedPhase)
    }else if(s.tick===tick && phase!==null){
      assert.deepEqual([+s.tick,phase],[675,129])
      held++
    }else{
      phase=null
      assert(+s.tick>=676)
    }
    tick=s.tick
    const root=pose(0,phase,decode(s.bodyXYZ_WXYZ))
    const points=readings.get(s.sample)
    assert.deepEqual(points.map(p=>+p.slot),[0,33,31,27])
    for(const r of points){
      const world=r.slot==='0'?root:pose(+r.slot,phase,root)
      const modelled=r.projectedXYZ_WXYZ??r.projectedWorldXYZ_WXYZ
      if(modelled!=='-')assert.deepEqual(world,decode(modelled))
      assert.deepEqual(world.slice(0,3),decode(r.measuredXYZ))
      assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(r.measuredForward))
      if(r.slot==='33' && r.equalWithout==='0'){
        assert.deepEqual([+tick,phase,r.measuredXYZ,r.omitThisChannelXYZ],
          [656,72,'42e1058e 41901950 42dcf921','42e1058e 4190194f 42dcf921'])
        selected++
      }
      checked++
    }
  }
  assert.deepEqual([held,checked,selected],[2,764,4])
})
