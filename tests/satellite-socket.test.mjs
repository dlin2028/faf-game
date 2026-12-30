import assert from 'node:assert/strict'
import test from 'node:test'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { decode, table } from './helpers/weapon-models.mjs'
import { scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { normalized, solve } from './helpers/attachment-solve.mjs'

const folder='T462/target/'
const rows=name=>table(folder+name)
const data=(beat,k)=>rows('S52-'+beat+'-'+k)
const xyz=pose=>pose.slice(0,3),rot=pose=>pose.slice(3)
const normalizedPose=p=>[...xyz(p),...normalized(rot(p))]
const previous=simulationFrames('sim-100')
const opening=previous.action('xeb2402','aopen01')
const channels=new Map(rows('305-inputs').map(r=>{
  const values=rows('305-values').find(v=>v.refSha256===r.refSha256)
  assert.equal(+values.frames,51)
  const columns=['X','Y','Z','QW','QX','QY','QZ'].map(k=>decode(values[k].replaceAll(',',' ')))
  assert(columns.every(v=>v.length===1||v.length===51))
  return [+r.slot,{frames:51,key:(i,t)=>columns.map(v=>v[t%v.length])}]
}))
const original='reference',prior='sim-100'
const groups=(beat,role,buffer)=>data(beat,'poses').filter(r=>r.role===role&&r.buffer===buffer)
const owner=group=>group.filter(r=>r.id==='xeb2402')
const rider=group=>group.filter(r=>r.id==='xea0002')
const body=group=>decode(group[0].bodyXYZ_WXYZ)
const sample=(slot,phase,role)=>{
  const override=role===original&&channels.has(slot)
  const index=[0,4,5].indexOf(slot)
  return interpolate(override?channels.get(slot):opening,index,phase)
}
function evaluate(slot,phase,role) {
  const id='xeb2402',rest=previous.rig(id)[slot].rest
  const key=sample(slot,phase,role)
  const delta=scaled(id,join(key,inv(rest)))
  return {key,delta,local:join(delta,scaled(id,rest))}
}
function launcher(group,phase,s4,s5) {
  const path=owner(group)
  let world=body(path)
  for(const r of path){
    const slot=+r.slot
    const {local}=evaluate(slot,phase,slot===4?s4:s5)
    world=join(local,world)
  }
  return world
}
function beam(group,pose) {
  let world=pose
  for(const r of rider(group))world=join(decode(r.effectiveLocalXYZ_WXYZ),world)
  return normalizedPose(world)
}

test('T462 seals both prefixes, both clocks and the retained signed inputs',()=>{
  const files=rows('pins')
  assert.equal(files.length,44)
  for(const r of files){
    assert.match(r.file,/^[a-zA-Z0-9.-]+\.(md|tsv)$/)
    const raw=readFileSync(new URL('../spec/reference/fixtures/'+folder+r.file,import.meta.url),'utf8').replaceAll('\r\n','\n')
    assert.equal(hash('sha256',raw),r.publishedSHA256,r.file)
    if(r.file.endsWith('.tsv'))assert.equal(r.publishedSHA256,r.sha256)
  }
  assert.deepEqual(opening.tracks,['XEB2402','B03','Attachpoint01'])
  const differences=data(21502,'local-differences')
  const loss=[]
  for(const slot of [4,5]){
    const signed=Buffer.alloc(51*28)
    for(let i=0;i<=50;i++){
      const a=evaluate(slot,i,original),b=evaluate(slot,i,prior)
      a.key.forEach((v,k)=>signed.writeFloatLE(v,i*28+4*k))
      if(!a.local.every((v,k)=>Object.is(v,b.local[k])))loss.push([slot,i,a.local,b.local])
    }
    assert.equal(hash('sha256',signed),rows('305-inputs').find(r=>+r.slot===slot).refSha256)
  }
  assert.deepEqual(loss,differences.map(r=>[+r.slot,+r.key,decode(r.referenceXYZ_WXYZ),decode(r.sim100XYZ_WXYZ)]))
})

test('T462 reproduces both bodies and every signed local across the two adjacent pose buffers',()=>{
  let count=0
  for(const beat of [21502,28088])for(const role of [original,prior]){
    const profile=data(beat,'profiles').find(r=>r.role===role)
    assert.deepEqual([+profile.group,+profile.keys,+profile.maskOn,profile.duration,profile.rate],[305,51,8,'3fd55555','3f800000'])
    for(const buffer of ['previous','current']){
      const samples=groups(beat,role,buffer)
      assert.deepEqual(samples.map(r=>+r.slot),[0,4,5,0,1,7,11,17])
      const phase=decode(buffer==='current'?profile.phase:profile.previousPhase)[0]
      for(const path of [owner(samples),rider(samples)]){
        let world=body(path)
        for(const r of path){
          const {rest,parent}=previous.rig(r.id)[+r.slot]
          assert.equal(+r.parent,parent)
          assert.deepEqual(scaled(r.id,rest),decode(r.scaledRestXYZ_WXYZ))
          const local=decode(r.effectiveLocalXYZ_WXYZ)
          if(r.id==='xeb2402'){
            const expected=evaluate(+r.slot,phase,role)
            assert.deepEqual(expected.key,decode(r.sampleXYZ_WXYZ))
            assert.deepEqual(expected.delta,decode(r.scaledDeltaXYZ_WXYZ))
            assert.deepEqual(local,expected.local)
          }
          assert.deepEqual(world,decode(r.parentXYZ_WXYZ))
          world=join(local,world)
          assert.deepEqual(world,decode(r.worldXYZ_WXYZ))
          assert.deepEqual(rotate([0,0,1],rot(world)),decode(r.forwardXYZ))
          count++
        }
      }
    }
  }
  assert.equal(count,64)
})

test('T462 the previous child pose supplies the attachment at 21,502',()=>{
  const refs=data(21502,'sockets')
  for(const s of refs){
    const before=groups(21502,s.role,'previous'),now=groups(21502,s.role,'current')
    const anchor=join(decode(rider(before)[0].worldXYZ_WXYZ),inv(body(rider(before))))
    assert.deepEqual(anchor,decode(s.childRelative))
    const slot=launcher(now,decode('42040001')[0],s.role,s.role)
    assert.deepEqual(slot,decode(s.launcherSlot5))
    const child=solve(slot,anchor)
    assert.deepEqual(child,decode(s.actualBody))
    assert.deepEqual(child,body(rider(now)))
    assert.deepEqual(beam(now,child),decode(s.currentBeam))
    assert.deepEqual(beam(before,body(rider(before))),decode(s.previousBeam))
    const corrected=solve(launcher(now,decode('42040001')[0],original,s.role),anchor)
    const r=refs.find(v=>v.role===original)
    assert.deepEqual(corrected,decode(r.actualBody))
    assert.deepEqual(beam(now,corrected),decode(r.currentBeam))
  }
})

test('T462 a second satellite at 28,088 isolates slot 4 from slot 5 over two steps',()=>{
  const projections=data(28088,'projections'),sockets=data(28088,'sockets')
  const start=groups(28088,prior,'previous')
  assert.equal(projections.length,8)
  for(const s4 of [original,prior])for(const s5 of [original,prior]){
    let child=body(rider(start))
    for(const tick of [28088,28089]){
      const r=projections.find(v=>+v.beat===tick&&v.slot4===s4&&v.slot5===s5)
      const samples=groups(28088,original,tick===28088?'previous':'current')
      const root=decode(rider(samples)[0].effectiveLocalXYZ_WXYZ)
      assert.deepEqual(child,decode(r.previousBody))
      const anchor=join(join(root,child),inv(child))
      assert.deepEqual(anchor,decode(r.childRelative))
      const slot=launcher(samples,decode(r.phase)[0],s4,s5)
      assert.deepEqual(slot,decode(r.launcherSlot5))
      child=solve(slot,anchor)
      assert.deepEqual(child,decode(r.projectedRider))
      const tip=beam(samples,child)
      assert.deepEqual(tip,decode(r.projectedBeam))
      const observed=sockets.find(v=>+v.poseTick===tick&&v.role===(tick===28088?s4:original))
      assert.deepEqual(child,decode(observed.riderBody))
      assert.deepEqual(tip,decode(observed.beam))
    }
  }
})
