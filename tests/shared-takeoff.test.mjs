import assert from 'node:assert/strict'
import test from 'node:test'
import { hash } from 'node:crypto'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { chain } from '../spec/v2/evaluate.mjs'
import { simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const before=simulationFrames('sim-99'),now=simulationFrames('sim-100')
const uea='uea0104',xea='xea0306'
const takeoff=rig=>rig.action(uea,'atakeoff01')
const unfold=rig=>rig.action(xea,'aunfold')
const bindings=(rig,id,c)=>rig.rig(id).flatMap(({name},i)=>c.tracks.includes(name)?[i]:[])
const data=name=>table('T452/'+name)

test('The shared takeoff preserves 68 owner and 120 unfold bindings and removes both cross-bindings',()=>{
  assert.deepEqual(bindings(before,xea,takeoff(before)),[6,7])
  assert.deepEqual(bindings(before,uea,unfold(before)),[6,7])
  assert.deepEqual(bindings(now,xea,takeoff(now)),[])
  assert.deepEqual(bindings(now,uea,unfold(now)),[])
  for(const [id,get,n] of [[uea,takeoff,68],[xea,unfold,120]]){
    const a=get(before),b=get(now)
    assert.deepEqual(bindings(now,id,b),bindings(before,id,a))
    assert.equal(bindings(now,id,b).length,n)
    assert.equal(b.frames,a.frames)
    assert.equal(b.seconds,a.seconds)
    assert.equal(a.tracks.length,b.tracks.length)
    for(let i=0;i<b.tracks.length;i++)for(let k=0;k<b.frames;k++){
      assert.deepEqual(b.key(i,k),a.key(i,k))
    }
    const old=before.rig(id)
    const next=now.rig(id)
    assert.equal(next.length,old.length)
    for(const [i,r] of next.entries()){
      const name=id===uea&&i===6?'Back_Right_Leg_B01':id===uea&&i===7?'Back_Left_Leg_B01':old[i].name
      assert.deepEqual(r,{...old[i],name})
    }
  }
})

test('The signed takeoff exceptions follow the corrected label and reject a changed sample',()=>{
  const path='/units/uea0104/uea0104_atakeoff01.sca'
  const c=takeoff(now),b=now.bytes(path)
  const entry={vpath:path,version:b.readUInt32LE(4),frame_count:c.frames,duration_seconds:c.seconds}
  checkSca(entry,b,'sim-100')
  assert.throws(()=>checkSca(entry,b,'sim-99'),/missing signed rotation track/)
  assert.throws(()=>checkSca(entry,before.bytes(path),'sim-100'),/missing signed rotation track/)
  for(const r of data('bindings').filter(r=>r.variant==='reference')){
    const i=c.tracks.indexOf(r.correctUeaName)
    assert.equal(i,+r.slot+56)
    const bytes=Buffer.alloc(c.frames*28)
    for(let k=0;k<c.frames;k++)c.key(i,k).forEach((x,n)=>bytes.writeFloatLE(x,k*28+n*4))
    assert.equal(hash('sha256',bytes),r.digest120)
    const changed=Buffer.from(b)
    changed[b.readUInt32LE(28)+36+28*i]^=1
    assert.throws(()=>checkSca(entry,changed,'sim-100'),/signed rotation channel mismatch/)
  }
})

test('T384 evaluates held unfold then reverse takeoff on the current and previous body',()=>{
  const local=data('local'),clocks=data('clocks')
  assert.equal(clocks.length,4)
  assert.equal(local.length,16)
  for(const a of clocks){
    const rig=a.variant==='reference'?now:before
    const body=decode(a.bodyXYZ_WXYZ)
    const [rate,,saved]=decode(a.rateSecondsPhase299)
    const [phase]=decode(a.phaseBits299)
    assert.equal(rate,-1)
    assert.equal(saved,16.000001907348633)
    assert.equal(phase,a.bank==='previous'?saved+1:saved)
    assert.equal(a.kind,a.bank==='previous'?'fitted-affecting-read':'saved')
    const layers=[[unfold(rig),decode(a.rateSecondsPhase300)[2]],[takeoff(rig),phase]]
    const rows=local.filter(r=>r.variant===a.variant&&r.bank===a.bank)
    assert.deepEqual(rows.map(r=>+r.slot),[0,4,6,7])
    for(const r of rows){
      const slot=+r.slot
      const first=rig.evaluate(xea,slot,body,layers.slice(0,1))
      const last=rig.evaluate(xea,slot,body,layers)
      assert.deepEqual(first.local,decode(r.after300XYZ_WXYZ))
      assert.deepEqual(last.local,decode(r.savedLocalXYZ_WXYZ))
      assert.deepEqual(last.world,decode(r.worldXYZ_WXYZ))
      assert.deepEqual(last.observed.slice(3),decode(r.forwardXYZ))
      const fixed=now.evaluate(xea,slot,body,[[unfold(now),40],[takeoff(now),phase]])
      assert.deepEqual(fixed.local,decode(r.correctedLocalXYZ_WXYZ))
    }
  }
  const points=data('world')
  const reference=points.filter(r=>r.variant==='reference')
  assert.equal(reference.length,22)
  for(const r of points.filter(r=>r.variant==='sim99')){
    const p=reference.find(v=>v.slot===r.slot)
    assert.equal(r.isolatedWorldXYZ_WXYZ,p.savedWorldXYZ_WXYZ)
    assert.equal(r.isolatedForwardXYZ,p.forwardXYZ)
    assert.equal(now.rig(xea)[+r.slot].parent,+r.parent)
  }
})

test('The carrier retains both selected release paths from tick 278 and tick 290',()=>{
  const rows=data('carrier')
  assert.equal(rows.length,8)
  for(const group of Map.groupBy(rows,r=>r.id).values()){
    assert.deepEqual(chain(now.rig(uea),+group[0].selected),group.map(r=>+r.ancestor))
    for(const r of group){
      const phase=decode(r.phaseBits)[0]
      for(const rig of [before,now]){
        const {local}=rig.evaluate(uea,+r.ancestor,[0,0,0,1,0,0,0],[[takeoff(rig),phase]])
        assert.deepEqual(local,decode(r.sim99LocalXYZ_WXYZ))
      }
    }
  }
})
