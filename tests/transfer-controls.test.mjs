import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { transferInputs, transferRoot } from '../generators/model/transfer-controls.mjs'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { clip, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { inventory, simulationFrames } from './helpers/attachment-frames.mjs'
import { checkActionChanges } from './helpers/signed-actions.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const f=Math.fround
const before=simulationFrames('sim-96'), now=simulationFrames('sim-97')
const source=(name,root)=>root ? table(name) : inventory(name)
const plan=transferInputs(source)
const actions=new Map(inventory('actions').map(r=>[r.group,r]))
const model='/units/ura0302/ura0302_lod0.scm'

test('The aircraft fallback changes only local W and X, preserving child frames, bindings and surface',()=>{
  const old=before.bytes(model), next=now.bytes(model)
  const offset=old.readUInt32LE(8)+64+3*4
  const expected=Buffer.from(old)
  expected.writeUInt32LE(0x3f7fffff,offset)
  expected.writeUInt32LE(0x33b504f3,offset+4)
  assert(!next.equals(old))
  assert(next.equals(expected))
  assert.equal(hash('sha256',next),'ff3352ae6bc53619376f70d3d22f9bccb9216aadda1372cac022ba73a1ecb1f6')
  const poses=table('T410/root-stages')
  assert.deepEqual(poses.map(r=>+r.tick),[5,9,10,11,92,93,94,95,96,102,103,104,109])
  for(const r of poses) {
    const body=decode(r.actualBodyXYZ_WXYZ)
    const {observed,world}=now.evaluate(r.actor,+r.slot,body)
    assert.deepEqual(world,decode(r.predictedRestWorldXYZ_WXYZ))
    assert.deepEqual(observed,decode(r.measuredXYZ_Forward))
    if (r.tick==='5') assert.equal(before.evaluate(r.actor,+r.slot,body).observed[4],0)
  }
})

test('Unmeasured roots and drifted bindings cannot inherit a correction',()=>{
  const other={path:'/units/ura0303/ura0303_lod0.scm'}
  assert.equal(transferRoot(other,plan.roots),other)
  const root={name:'URA0302',parent:-1,local:[0,0,0]}
  for(const change of [{name:'ura0302'},{parent:0},{local:[0,-0,0]},{rotation:[1,0,0,0]}]){
    const design={bones:[{...root,...change}]}
    assert.throws(()=>transferRoot({path:model,design,lod:0},plan.roots),/Unexpected transfer root/)
  }
  for(const [path,change] of [['T410/aircraft-roots',{parent:'0'}],['T415/url0107-249-boarding-inputs',{selector:'attachpoint'}]]) {
    const bad=(name,root)=>source(name,root).map(r=>name===path?{...r,...change}:r)
    assert.throws(()=>transferInputs(bad),/root fallback|event attachment/)
  }
})

test('URL0107 uses only the preceding walking skin for its moving attachment',()=>{
  checkActionChanges(before,now,plan,actions)
  const id='url0107',walk=actions.get('249').clip
  assert.equal(hash('sha256',now.bytes(walk)),'458247c0d76eac8762533c934983cc5975a9fed2699d04f485ac4cc90becbb4b')
  for(const path of [actions.get('252').clip,'/units/url0107/url0107_lod0.scm'])
    assert(now.bytes(path).equals(before.bytes(path)))
  const samples=table('T415/S29-7040-walk')
  assert.equal(samples.length,4)
  for(const r of samples){
    const rig=r.variant==='reference'?now:before
    const action=rig.action(id,'a001'), slot=+r.slot
    const n=action.tracks.indexOf(rig.rig(id)[slot].name)
    const phase=decode(r.reconstructedPhase)[0]
    assert.equal(phase,16+decode(r.fraction)[0])
    if (r.interpolatedUnscaled==='-') assert.equal(n,-1)
    else assert.deepEqual(interpolate(action,n,phase),decode(r.interpolatedUnscaled))
    const {local}=rig.evaluate(id,slot,[0,0,0,1,0,0,0],[[action,phase]])
    if (n!==-1)assert.deepEqual(local,decode(r.isolatedWalkLocal))
    if (slot===11)assert.deepEqual(local,decode(r.observedLocal))
    else assert.deepEqual(local.slice(0,3),decode(r.observedLocal).slice(0,3))
  }
})

function normalized(q) {
  const squares=q.map(v=>f(v*v)).reduce((a,b)=>f(a+b))
  const scale=f(1/f(Math.sqrt(squares)))
  return q.map(v=>f(v*scale))
}

function pending(seat,anchor) {
  const [,,,w,i,j,k]=seat
  const [dx,dy,dz,a,b,c,d]=anchor
  const row=(p,q,r,s)=>f(f(f(f(p)+f(q))+f(r))+f(s))
  const q=[row(w*a,i*b,j*c,k*d),row(-j*d,-w*b,i*a,k*c),
    row(-k*b,-w*c,j*a,i*d),row(-i*c,-w*d,k*a,j*b)]
  const at=rotate([-dx,-dy,-dz],q).map((v,n)=>f(v+seat[n]))
  return [...at,...q]
}

function solve(seat,anchor) {
  const result=pending(seat,anchor)
  return [...result.slice(0,3),...normalized(result.slice(3))]
}

test('S29 reproduces the one-step height discrepancy and the following held solve',()=>{
  const rows=table('T415/S29-7040-boarding')
  assert.deepEqual(rows.map(r=>[r.variant,+r.solvedBeat,+r.skinBeat]),[
    ['reference',7040,7039],['reference',7041,7040],['sim-96',7040,7039],['sim-96',7041,7040]])
  const solved=rows.map(r=>{
    const pose=k=>decode(r[k])
    const rider=join(pose('rider11Local'),join(pose('riderRootLocal'),pose('riderBody')))
    assert.deepEqual(rider,pose('rider11World'))
    // Keep the round trip through world space. Composing locals directly loses the observed rounding.
    const anchor=join(rider,inv(pose('riderBody')))
    assert.deepEqual(anchor,pose('relativeAnchor'))
    const root=join(pose('carrierRootLocal'),pose('carrierBody'))
    const parent=join(pose('carrier6Local'),root)
    const seat=join(pose('carrier30Local'),parent)
    assert.deepEqual(root,pose('carrierRootWorld'))
    assert.deepEqual(parent,pose('carrier6World'))
    assert.deepEqual(seat,pose('carrier30World'))
    const result=solve(seat,anchor)
    assert.deepEqual(result,pose('observedRider'))
    return result
  })
  assert.equal(solved[0][1],22.223190307617188)
  assert.equal(solved[2][1],22.22319221496582)
  assert.deepEqual(solved[1],solved[3])
  assert.equal(rows[0].observed7042,rows[2].observed7042)
})

test('URA0401 uses the held landing pose at water impact',()=>{
  const id='ura0401', bodyPath='/units/ura0401/ura0401_lod0.scm'
  assert.equal(hash('sha256',now.bytes(bodyPath)),'203ec1bec9c831b93672c4afff77150009b70538959c085071d974300d0db0f3')
  assert.equal(hash('sha256',now.bytes(actions.get('200').clip)),'deca6f9ed6e1aa690cc0400f2eee710539b1653bb46a7d1189aa040f09d04f19')
  for (const g of ['197','198']) {
    const p=actions.get(g).clip
    assert(now.bytes(p).equals(before.bytes(p)))
  }
  const impact=table('T415/S29-18742-impact')
  const controls=table('T415/S29-18742-controls')
  const water=table('T415/S29-18742-water')
  assert.deepEqual(impact.map(r=>r.skin),['current','previous','current','previous'])
  for (const r of impact) {
    const reference=r.variant==='reference'
    const rig=reference?now:before
    const held=rig.action(id,'aland'),body=decode(r.body)
    const layers=[[held,0]]
    const root=rig.evaluate(id,0,body,layers)
    const point=rig.evaluate(id,2,body,layers)
    for(const [slot,frame] of [[0,root],[2,point]]){
      const sample=controls.find(q=>q.variant===r.variant && +q.slot===slot)
      const control=rig.rig(id)[slot]
      const index=held.tracks.indexOf(control.name)
      assert.deepEqual(decode(sample.rate_time_phase),[-1,0,0])
      assert.deepEqual(control.rest,decode(sample.rest))
      if(sample.key==='-')assert.equal(index,-1)
      else assert.deepEqual(held.key(index,0),decode(sample.key))
      assert.deepEqual(frame.local,decode(sample.observedLocal))
    }
    assert.deepEqual(root.world,decode(r.rootWorld))
    assert.deepEqual(point.world,decode(r.slot2World))
    const depth=f(+r.surface-point.world[1])
    const choice=water.find(v=>v.variant===(reference?'reference':'candidate'))
    assert.equal(depth,+choice.depth)
    assert.equal(point.world[1],+choice.worldY)
    assert.equal(depth<0?'above':'shallow',choice.route)
    assert.equal(r.wait,choice.wait)
    assert.equal(r.cursor,choice.cursor)
  }
})

test('The S29 activation binds three launch slots and preserves the fourth as a control',()=>{
  const id='url0402'
  assert(now.bytes('/units/url0402/url0402_lod0.scm').equals(before.bytes('/units/url0402/url0402_lod0.scm')))
  const rows=table('T415/S29-17042-launch')
  const control=table('T415/S29-17042-slot27').filter(r=>r.slot==='27')
  const births=table('T415/S29-17042-births')
  const fixed=table('T415/S29-17042-slot27-birth')
  assert.deepEqual([rows.length,control.length,births.length,fixed.length],[16,4,6,2])
  const [{variant:left,...a},{variant:right,...b}]=fixed
  assert.deepEqual([left,right,a.entity,+a.ordinal0],['reference','sim-96','1030000e',448])
  assert.deepEqual(a,b)
  const source=rows.concat(control)
  for(const r of source){
    const rig=r.variant==='reference'?now:before, slot=+r.slot
    const action=rig.action(id,'aactivate')
    const body=rows.find(v=>v.variant===r.variant && v.stage===r.stage && v.slot==='0')
    const {world,local}=rig.evaluate(id,slot,decode(body.parentWorldXYZ_WXYZ),[[action,+r.phase]])
    assert.equal(+r.phase,r.stage==='previous'?15:18)
    assert.deepEqual(local,decode(r.savedLocalXYZ_WXYZ))
    assert.deepEqual(world,decode(r.composedWorldXYZ_WXYZ))
    if (slot===27) {
      assert(!action.tracks.includes(rig.rig(id)[slot].name))
    }
    if(!slot || r.stage!=='previous')continue
    const birth=(slot===27?fixed:births).find(b=>b.variant===r.variant && b.slot===r.slot)
    assert.equal(birth.owner,r.owner)
    assert.deepEqual(world,decode(birth.birthXYZ_WXYZ))
    assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(birth.birthForwardXYZ))
  }
  for (const birth of births.slice(0,3)) {
    const other=births.find(b=>b.entity===birth.entity && b.variant!==birth.variant)
    const a=decode(birth.birthXYZ_WXYZ),b=decode(other.birthXYZ_WXYZ)
    assert.deepEqual(a.slice(0,3),b.slice(0,3))
    assert.notDeepEqual(a.slice(3),b.slice(3))
  }
})

test('The S05 aircraft impact moves from shallow water to above the surface',()=>{
  const id='xsa0304',path='/units/xsa0304/xsa0304_lod0.scm'
  assert.equal(hash('sha256',now.bytes(path)),'4fc5050bc64d907a9e7391f289f907b1933b8083fd6c3102ab3c7c20e5714a04')
  assert.deepEqual(now.rig(id).filter((_,i)=>i===0 || i===3),before.rig(id).filter((_,i)=>i===0 || i===3))
  const water=table('T415/S05-19368-water'),rows=table('T415/S05-19368-impact')
  assert.equal(rows.length,4)
  for (const r of rows) {
    const ref=r.variant==='reference',rig=ref?now:before
    const sample=water.find(c=>c.variant===(ref?'reference':'candidate'))
    const {local,world}=rig.evaluate(id,4,decode(r.body))
    assert.deepEqual(local,decode(r.slot4Local))
    assert.deepEqual(world,decode(r.slot4World))
    assert.equal(world[1],+sample.worldY)
    assert.equal(f(+r.surface-world[1]),+sample.depth)
    assert.equal(sample.route,ref?'above':'shallow')
  }
})

test('XEL0209 controls follow the observed pitch chain and retain the independent gun and fold',()=>{
  const id='xel0209',old=before.rig(id),joints=now.rig(id)
  assert.deepEqual(joints.map(p=>p.parent),[-1,0,0,0,0,0,0,2,6,0,0,3,4,7,8])
  assert.deepEqual(joints.map(p=>p.name),old.map(p=>p.name))
  for(const [slot,joint] of joints.entries())if(![6,8,14].includes(slot))assert.deepEqual(joint,old[slot])
  const p=actions.get('306').clip
  assert(now.bytes(p).equals(before.bytes(p)))
  const samples=table('T416/xel0209')
  const spawns=samples.filter(r=>r.firstTick==='5')
  assert.equal(spawns.length,3)
  for(const r of spawns)for(const slot of [0,6,8,14]) {
    const body=decode(r.bodyXYZ_WXYZ)
    const expected=decode(r['slot'+slot+'XYZ_Forward'])
    assert.deepEqual(now.evaluate(id,slot,body).observed,expected)
    if (slot)assert.notDeepEqual(before.evaluate(id,slot,body).observed,expected)
  }
})

test('The S39 death action feeds both discharge points through intermediate controllers',()=>{
  const id='ual0401',rows=table('T415/S39-31701-controls')
  const poses=table('T415/S39-31701-points')
  const norms=table('T415/S39-31701-normalization')
  assert.deepEqual([rows.length,poses.length,norms.length],[64,16,16])
  assert(now.bytes('/units/ual0401/ual0401_lod0.scm').equals(before.bytes('/units/ual0401/ual0401_lod0.scm')))
  let count=0
  for(const [i,p] of poses.entries()){
    const rig=p.variant==='reference'?now:before
    const act=rig.action(id,'adeath01')
    const body=decode(p.bodyXYZ_WXYZ)
    const steps=rows.filter(r=>r.variant===p.variant && r.skinBeat===p.skinBeat)
    assert.equal(steps.length,8)
    let world=body
    const path=p.slot==='22'?[0,2,9,13,22]:[0,2,6,12,20]
    for(const [k,slot] of path.entries()){
      const r=steps.find(r=>+r.slot===slot),joint=rig.rig(id)[slot]
      assert.equal(joint.parent,path[k-1]??-1)
      assert.deepEqual(joint.rest,decode(r.rest))
      const local=decode(r.observedLocal)
      if(r.frame===r.skinBeat){
        const phase=r.frame==='31701'?3:9
        assert.deepEqual(decode(r.rate_time_phase),[1,f(phase/30),phase])
        const n=act.tracks.indexOf(joint.name)
        if(slot===20)assert.equal(n,-1)
        else assert.deepEqual(interpolate(act,n,phase),decode(r.interpolatedKey))
        const isolated=rig.evaluate(id,slot,body,[[act,phase]]).local
        assert.deepEqual(isolated,decode(r.isolatedLocal))
        if([0,2,20,22].includes(slot))assert.deepEqual(isolated,local)
      }
      world=join(local,world)
      assert.deepEqual(world,decode(r.world))
    }
    assert.deepEqual(world,decode(p.slotXYZ_WXYZ))
    const n=norms[i]
    assert.deepEqual([n.variant,n.skinBeat,n.slot,n.key],[p.variant,p.skinBeat,p.slot,p.key])
    const q=world.slice(3)
    const squares=q.map(v=>f(v*v)).reduce((a,b)=>f(a+b))
    const len=f(Math.sqrt(squares)),recip=f(1/len)
    assert.deepEqual([squares,len,recip],decode([n.sumSquares,n.length,n.reciprocal].join(' ')))
    const entity=[...world.slice(0,3),...q.map(v=>f(v*recip))]
    assert.deepEqual(entity,decode(n.normalizedXYZ_WXYZ))
    assert.deepEqual(entity,decode(p.entityXYZ_WXYZ))
    if(p.slotXYZ_WXYZ!==p.entityXYZ_WXYZ)count++
  }
  assert.equal(count,13)
})

test('UEL0309 opening, reverse and reissue fit the measured construction arm poses',()=>{
  const id='uel0309',a=now.action(id,'aopen'),path='/units/uel0309/uel0309_lod0.scm'
  assert(now.bytes(path).equals(before.bytes(path)))
  const points=table('T416/uel0309-168-cycles')
  assert.equal(points.length,200)
  const bodies=new Map(points.filter(r=>r.slot==='0').map(r=>[r.id+'/'+r.tick,decode(r.parentWorldXYZ_WXYZ)]))
  assert.equal(bodies.size,25)
  for(const r of points){
    const body=bodies.get(r.id+'/'+r.tick),t=+r.fittedKey,slot=+r.slot
    const layers=t<0?[]:[[a,t]]
    const {world,local,observed}=now.evaluate(id,slot,body,layers)
    assert.deepEqual(local,decode(r.composedLocalXYZ_WXYZ))
    assert.deepEqual(world,decode(r.composedWorldXYZ_WXYZ))
    assert.deepEqual(observed.slice(3),decode(r.measuredForward))
    if(t<0)assert.deepEqual(world,before.evaluate(id,slot,body).world)
    if(slot===4 && +r.tick===6) {
      const old=before.evaluate(id,slot,body,[[before.action(id,'aopen'),t]]).observed
      assert.deepEqual(observed.slice(0,3),old.slice(0,3))
      assert.notEqual(observed[3],old[3])
    }
  }
})


for(const [group,prefix,helper,initial] of [['162','','10000125',14727],['163','second-','10000128',14728]]){
  test('S51 group '+group+' composes death after the held fold before alignment',()=>{
    const base='T415/S51-14727-'+prefix,id='uel0303'
    const samples=table(base+'controls'),readings=table(base+'impact')
    assert.deepEqual([samples.length,readings.length],[8,4])
    const held=actions.get('164').clip
    assert.equal(held,'/units/uel0303/uel0303_afold.sca')
    assert.notEqual(now.action(id,'afold').tracks.indexOf(now.rig(id)[0].name),-1)
    for(const rig of [now,before])assert.equal(rig.bytes(actions.get('165').clip),null)
    const path='/units/uel0303/uel0303_lod0.scm'
    assert(now.bytes(path).equals(before.bytes(path)))
    for(const r of samples){
      const body=decode(r.body),rig=r.variant==='reference'?now:before
      const fold=rig.action(id,'afold'),death=rig.action(id,group==='162'?'adeath01':'adeath02')
      const root=rig.rig(id)[0]
      assert.deepEqual([r.deathGroup,r.foldGroup,r.slot,r.parent],[group,'164','0','-1'])
      assert.deepEqual(root.rest,decode(r.rest))
      assert.deepEqual(decode(r.foldRateTimePhase),[-1,0,0])
      assert.deepEqual(fold.key(fold.tracks.indexOf(root.name),0),decode(r.foldKey))
      const phase=decode(r.deathRateTimePhase)[2]
      assert.deepEqual(interpolate(death,death.tracks.indexOf(root.name),phase),decode(r.deathKey))
      const layers=[[fold,0]]
      assert.deepEqual(rig.evaluate(id,0,body,layers).local,decode(r.afterFold))
      const {local,world}=rig.evaluate(id,0,body,[...layers,[death,phase]])
      assert.deepEqual(local,decode(r.observedLocal))
      assert.deepEqual(world,decode(r.world))
    }
    for(const r of readings){
      assert.equal(r.helper,helper)
      const previous=samples.find(s=>s.variant===r.variant && +s.skinBeat===+r.beat-1)
      assert.deepEqual([r.previousSlot0,r.previousBody,r.previousWorld],
        [previous.observedLocal,previous.body,previous.world])
      const body=decode(r.previousBody),point=decode(r.previousWorld)
      const anchor=join(point,inv(body))
      assert.deepEqual(anchor,decode(r.relative))
      if(+r.beat===initial)assert.deepEqual([...point.slice(0,3),...body.slice(3)],decode(r.helperPrior))
      const predicted=solve(decode(r.helperAnchor),anchor)
      const actual=decode(r.observedBody)
      assert.deepEqual(predicted.slice(0,3),decode(r.predictedBody).slice(0,3))
      assert.deepEqual(predicted.slice(0,3),actual.slice(0,3))
      const attached=[...actual.slice(0,3),...normalized(actual.slice(3))]
      attached[1]=f(attached[1]+f(0.6))
      assert.deepEqual(attached,decode(r.linkedAfter))
    }
  })
}

test('S29 water contact aligns the aircraft body to its helper with the preceding root residual',()=>{
  const links=table('T415/S29-19449-links')
  const poses=table('T415/S29-19449-poses')
  assert.equal(links.length,2)
  assert.deepEqual(poses.map(p=>+p.beat),[19449,19450,19451,19449,19450,19451])
  for(const link of links){
    const rig=link.variant==='reference'?now:before
    const root=rig.rig('ura0302')[0]
    assert.deepEqual([link.ordinal0,link.parentSlot,link.childSlot],['1198','1','0'])
    assert.deepEqual(root.rest,decode(link.childSlotXYZ_WXYZ))
    const sequence=poses.filter(p=>p.variant===link.variant)
    assert.equal(sequence.length,3)
    let previous=decode(link.previousXYZ_WXYZ)
    for(const r of sequence) {
      assert.deepEqual([r.parent,r.child],[link.parent,link.child])
      assert.deepEqual(previous,decode(r.childBeforeXYZ_WXYZ))
      const target=join(decode(link.parentSlotXYZ_WXYZ),decode(r.parentBeforeXYZ_WXYZ))
      assert.deepEqual(target,decode(r.targetWorldXYZ_WXYZ))
      const frame=rig.evaluate('ura0302',0,previous)
      assert.deepEqual(frame.local,decode(r.childRestXYZ_WXYZ))
      assert.deepEqual(frame.world,decode(r.childCompositeXYZ_WXYZ))
      const relative=join(frame.world,inv(previous))
      assert.deepEqual(relative,decode(r.childRelativeXYZ_WXYZ))
      assert.deepEqual(pending(target,relative),decode(r.pendingBeforeNormXYZ_WXYZ))
      previous=solve(target,relative)
      assert.deepEqual(previous,decode(r.observedXYZ_WXYZ))
      assert.deepEqual(rotate([0,0,1],previous.slice(3)),decode(r.predictedForward))
    }
  }
})

test('S05 loop 0.6 uses the previous left exhaust with independently checked neighboring routes',()=>{
  const rows=table('T415/S05-19378-extended-impact'),water=table('T415/S05-19378-water')
  assert.equal(rows.length,48)
  assert.deepEqual(water.map(r=>[+r.slot,r.route,r.wait,+r.cursor]),[
    [1,'shallow','3f53a7ff',371],[1,'above','3f6eed3c',372]])
  const sampled=rows.filter(r=>r.query==='stack')
  assert.equal(sampled.length,2)
  for(const r of rows){
    const ref=r.variant==='reference',slot=+r.slot
    // The isolated comparison already includes slot 4 on both sides.
    const rig=slot===4 || ref ? now : before
    const actual=rig.evaluate('xsa0304',slot,decode(r.body))
    assert.deepEqual(actual.local,decode(r.local))
    assert.deepEqual(actual.world,decode(r.world))
    if(r.query!=='stack')continue
    assert.deepEqual([+r.skinBeat,slot],[19377,1])
    const use=water.find(w=>w.variant===(ref?'reference':'candidate'))
    assert.equal(+use.loop,f(0.6))
    assert.equal(actual.world[1],+use.worldY)
    assert.equal(f(+r.surface-actual.world[1]),+use.depth)
    assert.equal(r.projectedRoute,use.route)
  }
})

test('UEB2401 opening distinguishes the previous pose, saved clock and paired recoil slides',()=>{
  const id='ueb2401',base='T418/ueb2401-141-'
  const rows=table(base+'stages'),clocks=table(base+'clocks')
  assert.equal(rows.length,84)
  assert.equal(clocks.length,7)
  assert.equal(rows.filter(r=>r.observedBoth==='1').length,24)
  const path='/units/ueb2401/ueb2401_lod0.scm'
  assert(now.bytes(path).equals(before.bytes(path)))
  for(const c of clocks){
    assert.deepEqual([+c.slots,+c.activeMaskSlots],[11,11])
    for(const stage of ['previous','current']){
      const sequence=rows.filter(q=>q.tick===c.tick && q.stage===stage)
      assert.deepEqual(sequence.map(r=>+r.slot),[0,1,2,4,5,10])
      const body=decode(sequence[0].parentWorldXYZ_WXYZ)
      for(const rig of [now,before]){
        let world=body
        const a=rig.action(id,'aopen')
        for(const r of sequence){
          const slot=+r.slot,point=rig.rig(id)[slot],phase=decode(r.phaseBits)[0]
          assert.equal(+r.parent,point.parent)
          assert.equal(r.phaseBits,stage==='current'?c.savedPhaseBits:c.fittedPreviousPhaseBits)
          const {local}=rig.evaluate(id,slot,body,[[a,phase]])
          if(rig===now){
            const key=interpolate(a,a.tracks.indexOf(point.name),phase)
            assert.deepEqual(key,decode(r.keyXYZ_WXYZ))
            assert.deepEqual(local,decode(r.actionLocalXYZ_WXYZ))
            assert.deepEqual(world,decode(r.parentWorldXYZ_WXYZ))
          }
          if(r.extra==='recoil'){
            assert(slot===4 || slot===5)
            local[2]=f(local[2]+decode(r.offsetZ)[0])
          } else if (['yaw','pitch'].includes(r.extra)){
            assert.equal(slot,r.extra==='yaw'?1:2)
            local.splice(3,4,...decode(r.savedLocalXYZ_WXYZ).slice(3))
          }
          if(rig===now)assert.deepEqual(local,decode(r.savedLocalXYZ_WXYZ))
          world=join(local,world)
          const expected=rig===now?r.referenceWorldXYZ_WXYZ:r.projected96WorldXYZ_WXYZ
          assert.deepEqual(world,decode(expected))
          assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(rig===now?r.referenceForward:r.projected96Forward))
        }
      }
    }
  }
})

test('S39 footfalls cross the wreck threshold only on the root-only leg correction',()=>{
  const base='T415/S39-31716-',id='ual0401'
  const stages=table(base+'stages'),feet=table(base+'feet')
  assert.deepEqual([stages.length,feet.length],[135,30])
  const groups=Map.groupBy(stages,r=>r.variant+'/'+r.skinBeat)
  assert.equal(groups.size,15)
  const close=[]
  for(const rows of groups.values()){
    assert.deepEqual(rows.map(r=>+r.slot).sort((a,b)=>a-b),[0,1,3,4,10,11,14,19,24])
    for(const r of rows){
      const slot=+r.slot
      const sample=feet.find(p=>p.variant===r.variant && p.skinBeat===r.skinBeat)
      const body=decode(sample.body),phase=decode(r.rate_seconds_phase)[2]
      // Isolate the first intervention. It used the new root but the old leg keys.
      const rig=r.variant==='reference' || !slot?now:before
      const clip=rig.action(id,'adeath01'),joint=rig.rig(id)[slot]
      assert.equal(joint.parent,+r.parent)
      const n=clip.tracks.indexOf(joint.name)
      assert(n>=0)
      assert.deepEqual(interpolate(clip,n,phase),decode(r.interpolatedKey))
      const {local}=rig.evaluate(id,slot,body,[[clip,phase]])
      assert.deepEqual(local,decode(r.observedLocal))
      const parent=slot?decode(rows.find(p=>p.slot===r.parent).world):body
      assert.deepEqual(join(local,parent),decode(r.world))
    }
  }
  for(const r of feet){
    const row=groups.get(r.variant+'/'+r.skinBeat).find(q=>q.slot===r.slot)
    assert.equal(row.world,r.world)
    const point=decode(r.world),wreck=decode(r.preDeleteWreckXYZ_WXYZ)
    const d=Math.hypot(...point.slice(0,3).map((v,i)=>v-wreck[i]))
    assert(Math.abs(d-Number(r.distance))<1e-12)
    assert.equal(+(d<=1),+r.withinRadius)
    if(d<=1)close.push([r.variant,+r.skinBeat,+r.slot])
  }
  assert.deepEqual(close.sort((a,b)=>a[1]-b[1]),[31716,31717,31744,31745,31746].map(t=>['sim-96+death94',t,19]))
  assert.deepEqual(table(base+'lanes').map(r=>[+r.beat,r.lane,+r.countLayer- +r.countRef]),
    [[31716,'d',1],[31745,'e',1],[31761,'d',-1]])
})

test('S51 timer at 14749 reads the right leg under fold then clamped death02',()=>{
  const id='uel0303',base='T415/S51-14749-',slotPath=[0,1,4,10,14]
  const controls=table(base+'controls'),cases=table(base+'impact'),water=table(base+'water')
  assert.deepEqual([controls.length,cases.length,water.length],[40,4,2])
  function calculate(body,slot,death,fold){
    let world=body,local
    for(const i of slotPath) {
      const d=(i && death!=='reference'?before:now).action(id,'adeath02')
      const a=(i && fold!=='reference'?before:now).action(id,'afold')
      local=now.evaluate(id,i,body,[[a,0],[d,19]]).local
      world=join(local,world)
      if(i===slot)return {world,local}
    }
    throw Error('Not on leg')
  }
  for(const r of controls){
    const name=r.variant==='reference'?'reference':'layer'
    const frame=calculate(decode(r.body),+r.slot,name,name)
    assert.deepEqual(decode(r.foldRateTimePhase),[-1,0,0])
    assert.deepEqual(decode(r.deathRateTimePhase),[decode('3f4d65f7')[0],f(1.9),19])
    assert.deepEqual(frame.local,decode(r.observedLocal))
    assert.deepEqual(frame.world,decode(r.world))
  }
  for(const c of cases){
    assert.equal(c.skinBeat,'14748')
    const {world}=calculate(decode(c.body),14,c.group163,c.group164)
    assert.deepEqual(world,decode(c.predictedWorld))
    assert.equal(world[1],+c.height)
    assert.equal(f(15-world[1]),+c.depth)
    assert.equal(c.route,c.group163==='reference'?'above':'shallow')
    assert.equal(c.status,c.group163===c.group164?'observed':'projection')
  }
  assert.deepEqual(water.map(q=>[+q.slot,q.wait,+q.cursor,+q.worldY]),[
    [14,'3f6dc37e',79,15.365837097167969],[14,'3f663d00',76,14.913956642150879]])
})

test('The prior XSA0304 projectile at 22535 changes the lifetime draw after the exhaust fix',()=>{
  const path='T415/S05-22535-',rows=table(path+'impact'),water=table(path+'water')
  assert.deepEqual(water.map(r=>[+r.slot,r.route,r.wait,+r.cursor]),
    [[2,'above','3f482541',499],[2,'shallow','3ed40edd',496]])
  assert.equal(rows.length,48)
  for(const r of rows){
    const ref=r.variant==='reference',slot=+r.slot
    const rig=ref||[1,4].includes(slot)?now:before
    const {local,world}=rig.evaluate('xsa0304',slot,decode(r.body))
    assert.deepEqual(local,decode(r.local))
    assert.deepEqual(world,decode(r.world))
    if(r.query!=='stack')continue
    assert.deepEqual([r.linkedEntity,+r.skinBeat,slot],['305001ee',22534,2])
    const expected=water[ref?0:1]
    assert.deepEqual([world[1],f(+r.surface-world[1])],[+expected.worldY,+expected.depth])
  }
})

test('The held fold followed by walk reconstructs the S05 boarding solve on the previous skin',()=>{
  const id='url0107',p='T415/S05-20447-',samples=table(p+'composition')
  assert.equal(samples.length,4)
  for(const r of samples){
    const rig=r.variant==='reference'?now:before
    assert.deepEqual([r.foldGroup,r.inferredFoldPhase,r.walkGroup,r.reconstructedPhase],
      ['252','00000000','249','4153dde3'])
    const layers=[[rig.action(id,'afold01'),0],[rig.action(id,'a001'),decode(r.reconstructedPhase)[0]]]
    const {local}=rig.evaluate(id,+r.slot,[0,0,0,1,0,0,0],layers)
    assert.deepEqual(local,decode(r.observedLocal))
    assert.equal(r.predictedLocal,r.observedLocal)
  }
  const results=table(p+'boarding').map(r=>{
    const pos=key=>decode(r[key])
    const rider=join(pos('rider11Local'),join(pos('riderRootLocal'),pos('riderBody')))
    assert.deepEqual(rider,pos('rider11World'))
    const anchor=join(rider,inv(pos('riderBody')))
    assert.deepEqual(anchor,pos('relativeAnchor'))
    const seat=['Root','5','12','52'].reduce((world,part)=>{
      const point=join(pos('carrier'+part+'Local'),world)
      assert.deepEqual(point,pos('carrier'+part+'World'))
      return point
    },pos('carrierBody'))
    const result=solve(seat,anchor)
    assert.deepEqual(result,pos('observedRider'))
    return result[1]
  })
  assert.deepEqual([results[0],results[2]],decode('41b95df4 41b95df3'))
})

test('The earlier and later S51 timers retain exact parent locals at integrated death phases',()=>{
  const rows=table('T415/S51-extra-timer-locals'),id='uel0303'
  assert.equal(rows.length,64)
  const solved=new Map()
  for(const r of rows) {
    const rig=r.variant==='reference'||r.variant==='sim-96+sink51'&&r.slot==='0'?now:before
    const layers=[[rig.action(id,'afold'),0],
      [rig.action(id,r.group==='162'?'adeath01':'adeath02'),decode(r.integratedClock)[2]]]
    const result=rig.evaluate(id,+r.slot,[0,0,0,1,0,0,0],layers)
    assert.deepEqual(result.local,decode(r.observedLocal))
    const key=[r.variant,r.frame,r.skinBeat,r.entity].join('/')
    if(+r.slot!==0)assert.deepEqual(join(result.local,solved.get(key+'/'+r.parent)),decode(r.world))
    solved.set(key+'/'+r.slot,decode(r.world))
  }
})

test('All T421 timer and parent positions compose exactly on the installed rest rigs',()=>{
  let points=0
  for(const sample of ['pilot','xsa','ura'])for(const r of table('T421/'+sample+'/stages')){
    const id=r.id.split('-')[3],slot=+r.slot
    const result=now.evaluate(id,slot,decode(r.bodyXYZ_WXYZ))
    assert.deepEqual(result.observed,decode(r.worldXYZ+' '+r.forwardXYZ))
    assert.deepEqual(result.world,decode(r.composedRestXYZ_WXYZ))
    points++
  }
  assert.equal(points,387)
})

test('The group 162 and 163 timers include the signed passenger fold and each contributing parent',()=>{
  const id='uel0303',rows=table('T422/timer-locals'),unresolved=[]
  for(const r of rows) {
    const layers=[[now.action(id,'afold'),0],
      [now.action(id,r.deathGroup==='162'?'adeath01':'adeath02'),decode(r.phase)[0]]]
    const result=now.evaluate(id,+r.slot,decode(r.bodyXYZ_WXYZ),layers)
    assert.deepEqual(result.local,decode(r.afterDeath))
    assert.deepEqual(result.world,decode(r.worldXYZ_WXYZ))
    const observed=decode(r.observedXYZForward)
    assert.deepEqual(result.observed.slice(0,3),observed.slice(0,3))
    if(result.observed.some((x,i)=>!Object.is(x,observed[i])))unresolved.push([+r.tick,+r.slot])
  }
  assert.equal(rows.length,69)
  assert.deepEqual(unresolved,[[294,18]])
})

test('Each land rider follows its own phase and held transfer contributions before aim',()=>{
  const rows=table('T422/land/cargo-stages')
  const idOf=clip=>clip.split('/')[2]
  // The retained provider has numeric-only V2 rows. T313 labels the matching rig.
  const retained=simulationFrames('sim-96'),points=retained.rig('del0204')
  for(const r of table('T313/loads').filter(row=>row.group==='7')){
    assert.equal(r.clip,'/units/del0204/del0204_adeath.sca')
    if(points[+r.slot].name==='-')points[+r.slot].name=r.selector
    assert.equal(points[+r.slot].name,r.selector)
  }
  const action=g=>{
    const path=actions.get(g).clip,id=idOf(path)
    return now.action(id,path.split('/').at(-1).slice(id.length+1,-4))
  }
  for(const r of rows) {
    const id=idOf(actions.get(r.deathGroup).clip)
    const layers=r.foldGroup==='-'?[]:[[action(r.foldGroup),decode(r.foldPhase)[0]]]
    layers.push([action(r.deathGroup),decode(r.deathPhase)[0]])
    const model=id==='del0204'?retained:now
    const result=model.evaluate(id,+r.slot,decode(r.bodyXYZ_WXYZ),layers)
    assert.deepEqual(result.local,decode(r.afterDeath))
    assert.deepEqual(result.world,decode(r.worldXYZ_WXYZ))
  }
  assert.equal(rows.length,100)
})

test('URA0104 reaches the actual water branch only on the previous carrier skin after open then landing',()=>{
  const id='ura0104',rows=table('T422/carrier-local')
  assert.equal(rows.length,24)
  for(const r of rows){
    const rig=r.side==='reference'?now:before
    const layers=[[rig.action(id,'aopen'),60],[rig.action(id,'aland'),decode(r.landPhase)[0]]]
    const body=decode(r.bodyXYZ_WXYZ)
    const result=rig.evaluate(id,+r.slot,body,layers)
    assert.deepEqual(result.local,decode(r.savedLocal))
    assert.deepEqual(result.world,decode(r.world))
    if(r.slot==='30'&&rig===now){
      assert.equal(result.world[1]<12,r.skin==='previous')
      const reversed=rig.evaluate(id,30,body,layers.reverse())
      assert.notDeepEqual(reversed.local,result.local)
      if(r.skin==='previous'){
        const rounded=rig.evaluate(id,30,body,[[rig.action(id,'aopen'),60],[rig.action(id,'aland'),67.5]])
        assert.notDeepEqual(rounded.local,result.local)
      }
    }
  }
})

test('Both S51 readers classify the URL0306 timer from the actual previous position',()=>{
  const rows=table('T415/S51-25789-impact'), water=table('T415/S51-25789-water')
  assert.equal(rows.length,16)
  for(const r of rows){
    const rig=r.variant==='reference'?now:before
    const result=rig.evaluate('url0306',+r.slot,decode(r.body))
    assert.deepEqual(result.world,decode(r.world))
    assert.equal(result.world[1],+r.height)
    if(r.matchesHeldQuery!=='1'||r.slot!=='8')continue
    assert.equal(r.skinBeat,'25788')
    const branch=water[rig===now?0:1]
    assert.deepEqual([+branch.worldY,+branch.depth],[result.world[1],f(15-result.world[1])])
  }
  assert.deepEqual(water.map(w=>[w.route,w.wait,+w.cursor]),
    [['shallow','3f3f51c2',152],['above','3f32a11e',138]])
})

for(const [batch,timing,directCount] of [['pilot',240,19],['scouts',1320,129]]){
test('Static passenger controls use the previous body during the measured boarding interval in '+batch,()=>{
  const id='url0306',rows=table('T424/'+batch+'/static-timing')
  const clocks=new Map(table('T424/'+batch+'/clocks').map(r=>[r.id+'/'+r.tick,r]))
  const rig=now.rig(id),baseline=before.rig(id)
  assert.deepEqual(rig.map(j=>j.name),baseline.map(j=>j.name))
  assert.deepEqual(rig.map(j=>j.parent),[-1,0,1,1,1,2,3,4,0,0,0,1])
  assert.equal(rows.length,timing)
  for(const r of rows){
    const old=+r.tick>=33 && +r.tick<=40
    const use=clocks.get(r.id+'/'+(+r.tick-Number(old)))
    assert.equal(r.matchedBody,old?'previous':'current')
    const pose=now.evaluate(id,+r.slot,decode(use.bodyXYZ_WXYZ))
    assert.deepEqual(pose.observed,decode(r.observedXYZ+' '+r.observedForward))
    assert.deepEqual(pose.world,decode(old?r.composedPreviousXYZ_WXYZ:r.composedCurrentXYZ_WXYZ))
  }
  const direct=table('T424/'+batch+'/static-direct')
  assert.equal(direct.length,directCount)
  for(const r of direct){
    const use=clocks.get(r.id+'/'+r.tick)
    const pose=now.evaluate(id,+r.slot,decode(use.bodyXYZ_WXYZ))
    assert.deepEqual(pose.observed,decode(r.observedXYZ+' '+r.observedForward))
  }
})
}

test('Signed passenger rotations are approved only for the measured samples and edition',()=>{
  for(const [group,name] of [['162','PisR_01'],['163','PisL_02']]){
    const path=actions.get(group).clip
    const b=now.bytes(path), c=clip(b)
    const entry={vpath:path,version:b.readUInt32LE(4),frame_count:c.frames,duration_seconds:c.seconds}
    const index=c.tracks.indexOf(name)
    assert(index>=0)
    checkSca(entry,b,'sim-97')
    assert.throws(()=>checkSca(entry,b,'sim-96'),/rotation sign/)
    const changed=Buffer.from(b)
    changed[changed.readUInt32LE(28)+36+28*index]^=1
    assert.throws(()=>checkSca(entry,changed,'sim-97'),/signed rotation channel mismatch/)
  }
})
