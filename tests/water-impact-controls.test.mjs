import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { waterImpactInputs } from '../generators/model/water-impact-controls.mjs'
import { clip, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { inventory, scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'
import { checkActionChanges } from './helpers/signed-actions.mjs'

const before=simulationFrames('sim-95'), now=simulationFrames('sim-96')
const source=(name,root)=>root ? table(name) : inventory(name)
const plan=waterImpactInputs(source)
const actions=new Map(inventory('actions').map(r=>[r.group,r]))

test('Five installed changes reproduce the independently verified model and four action interventions',()=>{
  const delta=table('../../reproduction/sim-96-changes')
  const aircraft='/units/xsa0303/xsa0303_lod0.scm'
  assert.equal(delta.length,5)
  assert.equal(plan.reads.size,4)
  assert.equal(plan.bindings.length,21)
  assert.equal(plan.values.length,21)
  assert.equal(plan.additions.size,0)
  assert.deepEqual(new Set(delta.map(r=>r.path.slice(7))),new Set([aircraft,...plan.reads]))
  for(const {path,bytes,sha256} of delta){
    const key=path.slice(7),body=now.bytes(key)
    assert.equal(body.length,+bytes)
    assert.equal(hash('sha256',body),sha256)
    assert(!body.equals(before.bytes(key)))
  }
  const proof=table('T406/S09-xsa236-results').find(r=>r.arm==='xsa236')
  assert.equal(hash('sha256',now.bytes(aircraft)),proof.modelSHA256)
  const a=before.rig('xsa0303'),b=now.rig('xsa0303')
  assert.equal(b.length,7)
  const changed=a.flatMap((r,i)=>{
    assert.equal(b[i].name,r.name)
    assert.equal(b[i].parent,r.parent)
    return r.rest.some((v,k)=>!Object.is(v,b[i].rest[k]))?[i]:[]
  })
  assert.deepEqual(changed,[2,3,6])
  checkActionChanges(before,now,plan,actions)
})

test('A previous skin crosses the waterline at two separate S09 timer calls',()=>{
  for(const base of ['T406/S09-18719','T412/S09-21785']){
    const rows=table(base+'-stages')
    for(const r of rows){
      const frames=r.variant==='reference'?now:before
      const {local,world}=frames.evaluate('xsa0303',+r.slot,decode(r.bodyXYZ_WXYZ))
      assert.deepEqual(local,decode(r.localXYZ_WXYZ))
      assert.deepEqual(world,decode(r.composedXYZ_WXYZ))
      assert.equal(world[1],+r.worldY)
    }
    const [ref,prior]=table(base+'-water')
    assert.equal(ref.slot,prior.slot)
    assert.equal(ref.effectOffsetXYZ,prior.effectOffsetXYZ)
    assert.notEqual(ref.wait,prior.wait)
    assert.notEqual(ref.cursor,prior.cursor)
    for(const r of [ref,prior]){
      const selected=rows.find(s=>s.pose==='previous' && s.slot===r.slot &&
        (s.variant==='reference')===(r===ref))
      assert.equal(selected.worldY,r.worldY)
      assert.equal(+r.surface-(+r.worldY),+r.depth)
      assert.equal(+r.depth<0?'above':'shallow',r.route)
    }
  }
})

test('All eleven observed 2, 3 and 6 timer selections use the measured pose and direction',()=>{
  const counts=new Map([[2,0],[3,0],[6,0]])
  for(const r of table('T407/scouts/selected')){
    const body=decode(r.bodyXYZ_WXYZ),slot=+r.slot
    const {world}=now.evaluate('xsa0303',slot,body)
    assert.deepEqual(world,decode(r.composedXYZ_WXYZ))
    assert.deepEqual(world.slice(0,3),decode(r.worldXYZ))
    assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(r.forwardXYZ))
    assert.equal(world[1]<12?'below':'above',r.relativeTo12)
    assert.notDeepEqual(before.evaluate('xsa0303',slot,body).world,world)
    counts.set(slot,counts.get(slot)+1)
  }
  assert.deepEqual([...counts],[[2,2],[3,5],[6,4]])
})

function sampled(r,group=r.group){
  const {id,clip:path}=actions.get(group)
  const b=now.rig(id)[+r.slot]
  const action=clip(now.bytes(path))
  const attachment=plan.bindings.find(v=>v.clip===path && v.slot===r.slot)
  if(b.name!=='-')assert.equal(b.name,attachment.name)
  const index=action.tracks.indexOf(attachment.name)
  assert(index>=0,group+'/'+r.slot)
  const phase=decode(r.phase??r.secondsRateDurationPhase).at(-1)
  const key=interpolate(action,index,phase)
  const rest=scaled(id,b.rest)
  const delta=scaled(id,join(key,inv(b.rest)))
  assert.deepEqual(key,decode(r.keyXYZ_WXYZ))
  assert.deepEqual(rest,decode(r.scaledRest??r.scaledRestXYZ_WXYZ))
  assert.deepEqual(delta,decode(r.deltaXYZ_WXYZ))
  return join(delta,rest)
}

test('Sinking reads preserve fractional phases and before-pitch driver values',()=>{
  const files=['441/xss-441-poses','442/xss-442-aux-stages','second/extra-stages',
    'first/water-aux-stages','third/water-aux-stages','fourth/water-aux-stages']
  const seen=new Set()
  for(const name of files)for(const r of table('T408/'+name)){
    if(!plan.sources.has(actions.get(r.group).clip))continue
    const binding=plan.bindings.find(b=>b.clip===actions.get(r.group).clip && b.slot===r.slot)
    if(!binding)continue
    const local=sampled(r)
    seen.add(r.group+'/'+r.slot)
    assert.deepEqual(local,decode(r.localXYZ_WXYZ))
    const world=join(local,decode(r.parentXYZ_WXYZ))
    assert.deepEqual(world,decode(r.worldXYZ_WXYZ))
    if(r.referenceExact==='1' && r.selected===r.slot)
      assert.deepEqual([...world.slice(0,3),...rotate([0,0,1],world.slice(3))],decode(r.measuredXYZ_forward))
  }
  const poses=table('T408/first/driver11-poses')
  assert.equal(poses.length,3)
  for(const r of poses)assert.deepEqual(sampled(r,'279'),decode(r.beforePitchXYZ_WXYZ))
  assert.equal(poses.find(r=>r.role==='source-prior').scriptTick,'15')
  const [source,next]=poses.slice(1).map(r=>decode(r.beforePitchXYZ_WXYZ))
  assert.deepEqual(source.slice(3),next.slice(3))
  assert.notDeepEqual(source.slice(0,3),next.slice(0,3))
  assert.deepEqual(seen,new Set(plan.bindings.map(r=>plan.sources.get(r.clip)+'/'+r.slot)))
})

test('Missing readings, invalid anchors and unmatched samples cannot expand the correction',()=>{
  for(const [target,change] of [
    ['T406/xsa236-anchors',rows=>rows.slice(1)],
    ['T406/xsa236-anchors',rows=>rows.toReversed()],
    ['T406/xsa236-anchors',rows=>rows.with(1,{...rows[1],parent:'2'})],
    ['T408/first/driver11-inputs',rows=>rows.concat(rows[0])],
    ['T408/first/driver11-inputs',rows=>[{...rows[0],refSha256:'0'.repeat(64)}]],
    ['T408/second/actions',rows=>rows.filter(r=>r.group!=='442'||r.id.endsWith('-a'))],
    ['T408/third/sampled-178-values',rows=>rows.slice(1)],
  ])assert.throws(()=>waterImpactInputs((name,root)=>{
    const rows=source(name,root)
    return name===target?change(rows):rows
  }),undefined,target)
})
