import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { audit } from '../spec/v2/attachments.mjs'
import { clip, compose, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { controls, inventory, scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const { action, bytes, evaluate, rig } = simulationFrames('sim-89')
const reference = file => table(file).filter(r=>r.variant==='reference')
const word = s => decode(s)[0]
const pose = (r,field) => decode(r[field+'XYZ_WXYZ'])
const directed = state => [...state.slice(0,3),...rotate([0,0,1],state.slice(3))]
const apply = (state,q) => [...state.slice(0,3),...compose(q,state.slice(3))]

const f = Math.fround

function step(id,r,c,phase,before,keyName,deltaName) {
  const {rest,name} = rig(id)[+r.slot], track = c.tracks.indexOf(name)
  if (r[keyName+'XYZ_WXYZ']==='-') {
    assert.equal(track,-1,id+' '+r.slot)
    return before
  }
  assert.ok(track>=0,id+' '+r.slot)
  const key = interpolate(c,track,phase)
  assert.deepEqual(key,pose(r,keyName))
  const delta = scaled(id,join(key,inv(rest)))
  assert.deepEqual(delta,pose(r,deltaName))
  return join(delta,before)
}

function finish(r,local) {
  const aimed = r.aimWXYZ==='-' ? local : apply(local,decode(r.aimWXYZ))
  assert.deepEqual(aimed,pose(r,'afterAim'))
  const world = join(aimed,pose(r,'parentWorld'))
  assert.deepEqual(world,pose(r,'world'))
  assert.deepEqual(directed(world),decode(r.observedXYZ_Forward))
  return world
}

test('T278 and T284 resolve each signed point through its selected control and direct parent', () => {
  const rows = inventory('waterline-anchors')
  assert.equal(rows.length,425)
  assert.equal(new Set(rows.map(r=>r.id)).size,72)
  const seen = new Set()
  for (const r of rows) {
    const key = r.id+'/'+r.slot
    assert.ok(!seen.has(key))
    seen.add(key)
    const slot = rig(r.id)[+r.slot], measured = controls[r.key][+r.slot]
    assert.equal(slot.parent,+measured.parent,key)
    assert.equal(slot.parent,+r.parent,key)
    assert.equal(slot.name,r.name,key)
    assert.deepEqual(slot.rest,decode(measured.XYZ_WXYZ),key)
  }
  const transport = rig('ura0104')
  assert.equal(transport[33].parent,26)
  assert.deepEqual(transport.flatMap((p,i)=>p.parent===26?[i]:[]),[33])
  const count = table('T278/coverage').reduce((s,r)=>s+Number(r.ids),0)
  assert.equal(count,675)
})

test('the 110 channels bind at the measured slot on 11 action paths', () => {
  const changes = inventory('waterline-motion')
  assert.equal(changes.length,110)
  assert.equal(new Set(changes.map(r=>r.clip)).size,11)
  const seen = new Set()
  for (const r of changes) {
    const id = r.clip.split('/')[2], current = clip(bytes(r.clip))
    const point = rig(id)[+r.slot]
    if (point.name!=='-') assert.equal(r.name,point.name)
    const track = current.tracks.indexOf(r.name)
    assert.ok(track>=0,r.clip+' '+r.name)
    const key = r.clip+'#'+track
    assert.ok(!seen.has(key))
    seen.add(key)
    const raw = Buffer.alloc(current.frames*28)
    for (let i=0;i<current.frames;i++)
      current.key(track,i).forEach((x,j)=>raw.writeFloatLE(x,i*28+j*4))
    assert.equal(hash('sha256',raw),r.sha256)
  }
})

test('T279 chooses the last published pose before the next sinking step', () => {
  const clocks = reference('T279/clocks')
  const rows = reference('T279/stages')
  assert.equal(rows.length,12)
  const [choice] = reference('T279/waterline')
  let used = 0
  for (const r of rows) {
    const id = r.id
    const time = clocks.find(t=>t.id===id && t.tick===r.tick)
    const c = action(id,id==='uas0102' ? 'adeath03' : 'adeath01')
    const rest = scaled(id,rig(id)[+r.slot].rest)
    assert.deepEqual(rest,pose(r,'scaledRest'))
    const active = step(id,r,c,word(time.phase),rest,'key','scaledDelta')
    assert.deepEqual(active,pose(r,'afterDeath'))
    const world = finish(r,active)
    if (r.unit===choice.unit && r.slot===choice.slot) {
      assert.equal(world[1],+choice.y)
      assert.ok(world[1]<+choice.surface)
      assert.equal(+choice.lifetime,54)
      used++
    }
  }
  assert.equal(used,1)
})

test('T281 retains the held fold below the fractional walk during release', () => {
  const id = 'url0107', fold = action(id,'afold01'), walk = action(id,'a001')
  const clocks = reference('T281/clocks')
  assert.equal(clocks.length,25)
  assert.ok(clocks.every(r=>word(r.foldSeconds)===0 && word(r.foldRate)===-1))
  const rows = reference('T281/stages')
  assert.equal(rows.length,5)
  for (const r of rows) {
    const time = clocks.find(t=>t.seq===r.seq && t.tick===r.tick)
    const rest = scaled(id,rig(id)[+r.slot].rest)
    assert.deepEqual(rest,pose(r,'scaledRest'))
    const held = step(id,r,fold,0,rest,'foldKey','foldDelta')
    assert.deepEqual(held,pose(r,'afterFold'))
    const moving = step(id,r,walk,word(time.phase),held,'walkKey','walkDelta')
    assert.deepEqual(moving,pose(r,'afterWalk'))
    finish(r,moving)
    if (+r.slot===10) {
      const without = step(id,r,walk,word(time.phase),rest,'walkKey','walkDelta')
      assert.notDeepEqual(without,moving)
    }
  }
})

test('T282 selects the previous XSA0202 point for the shallow water effect', () => {
  const [choice] = reference('T282/waterline')
  const rows = reference('T282/stages')
  assert.equal(rows.length,4)
  let used = 0
  for (const r of rows) {
    const id = choice.unit, start = scaled(id,rig(id)[+r.slot].rest)
    assert.deepEqual(start,pose(r,'local'))
    const world = join(start,pose(r,'parent'))
    assert.deepEqual(world,pose(r,'world'))
    assert.deepEqual(directed(world).slice(3),decode(r.forward))
    if (r.pose==='previous' && r.slot===choice.slot) {
      assert.equal(world[1],+choice.selectedY)
      assert.ok(+choice.surface-world[1]>0 && +choice.surface-world[1]<1)
      used++
    }
  }
  assert.equal(used,1)
})

test('T280 preserves the reduced slew, released torso and both construction sockets', () => {
  const [builder] = reference('T280/builder'), rows = reference('T280/stages')
  const [heading,pitch] = decode(builder.storedHeading_Pitch)
  const [step,residual] = decode(builder.reducedSlew_residualHeading)
  assert.equal(f(heading-step),residual)
  assert.ok(Math.abs(pitch)<step)
  const angle = [f(Math.cos(residual/2)),0,f(Math.sin(residual/2)),0]
  assert.equal(rows.length,18)
  for (const r of rows) {
    const start = scaled('uel0001',rig('uel0001')[+r.slot].rest)
    assert.deepEqual(start,pose(r,'scaledRest'))
    const active = r.pose==='previous' && +r.slot===1 ? apply(start,angle) : start
    assert.deepEqual(active,pose(r,'active'))
    assert.deepEqual(join(active,pose(r,'parent')),pose(r,'world'))
  }
  const [pin] = table('T280/proof')
  assert.equal(hash('sha256',bytes(pin.changedAction)),pin.actionSHA256)
})

test('T284 distinguishes the target point, aim reference and launch transform', () => {
  const [shot] = reference('T284/shots')
  const rows = reference('T284/stages')
  const phase = decode(shot.rate_seconds_phase)[2]
  const walk = action('url0107','a001')
  assert.equal(rows.length,14)
  assert.equal(rig('ueb4202')[+shot.targetSlot].name,'Spinner')
  for (const r of rows) {
    const id = r.role==='target' ? 'ueb4202' : 'url0107'
    const {rest,name,parent} = rig(id)[+r.slot]
    assert.equal(parent,+r.parent)
    let local = scaled(id,rest)
    if (r.role==='shooter' && r.pose==='current') {
      const key = interpolate(walk,walk.tracks.indexOf(name),phase)
      const delta = scaled(id,join(key,inv(rest)))
      assert.deepEqual(delta,pose(r,'delta'))
      local = join(delta,local)
      assert.deepEqual(local,pose(r,'preAim'))
      if (+r.slot===5) local = apply(local,decode(shot.headWXYZ))
      if (+r.slot===10) local = apply(local,decode(shot.pitchWXYZ))
    }
    if (r.role==='shooter' && r.pose==='previous') local = pose(r,'local')
    else assert.deepEqual(local,pose(r,'local'))
    const world = join(local,pose(r,'parent'))
    assert.deepEqual(world,pose(r,'world'))
    assert.deepEqual(directed(world).slice(3),decode(r.forward))
    if (r.role==='shooter' && r.pose==='previous') {
      if (r.slot===shot.referenceBone) assert.notDeepEqual(world.slice(0,3),pose(shot,'birth').slice(0,3))
      if (r.slot===shot.launchBone) assert.deepEqual(world,pose(shot,'birth'))
    }
  }
})

test('only measured sinking tracks can retain a signed crossing', () => {
  let found = 0
  for (const vpath of new Set(inventory('waterline-motion').map(r=>r.clip))) {
    const b = bytes(vpath), c = clip(b)
    const item = {vpath,version:5,frame_count:c.frames,duration_seconds:c.seconds}
    checkSca(item,b,'sim-89')
    const stride = 8+c.tracks.length*28
    for (const [track] of c.tracks.entries()) {
      for (let i=1;i<c.frames;i++) {
        const q = c.key(track,i).slice(3)
        const old = c.key(track,i-1).slice(3)
        if (q.reduce((v,x,j)=>v+x*old[j],0)>=0) continue
        assert.throws(()=>checkSca(item,b,'sim-88'),/rotation sign/)
        const key = b.readUInt32LE(28)+36+28*track
        const modified = Buffer.from(b)
        modified[key+stride*i] ^= 1
        assert.throws(()=>checkSca(item,modified,'sim-89'),/signed rotation channel mismatch/)
        found++
        break
      }
    }
  }
  assert.equal(found,8)
})

test('V2.2 reconciles the new bindings without losing earlier exact paths', () => {
  const scope={readScope:'T254'}
  const now = audit(bytes,scope), prior = audit(simulationFrames('sim-88').bytes,scope)
  assert.deepEqual(now.overview.numeric,{exact:5776,local:1227,parent:171,unavailable:38})
  assert.deepEqual(now.actions.channels,{exact:4910,none:2940,omitted:3840,different:1301,extra:21})
  assert.equal(now.overview.bindings.exact,3989)
  assert.equal(now.overview.queries.exact,4068)
  assert.equal(now.overview.bindings.absent,99)
  assert.equal(now.overview.queries.absent,220)
  assert.deepEqual(now.actions.missing,[])
  assert.equal(now.actions.read,273)
  assert.equal(prior.overview.numeric.exact,5347)
  assert.equal(now.requests.length,prior.requests.length)
  for (const [i,request] of prior.requests.entries()) {
    const current = now.requests[i]
    if (request.comparison==='exact') assert.equal(current.comparison,'exact')
  }
})

test('T287 keeps all target ordinals and genuine misses visible', () => {
  const {requests} = audit(bytes)
  const groups = table('T287/coverage')
  assert.equal(groups.length,78)
  const missing = table('T287/absence').filter(r=>r.role==='target-miss')
  const gaps = [], absent = []
  let exact = 0
  for (const row of groups) {
    const targets = requests.filter(r=>r.origin==='binding' && r.id===row.id && r.operation==='target')
    targets.sort((a,b)=>Number(a.source.split('.').at(-1))-Number(b.source.split('.').at(-1)))
    assert.equal(targets.length,+row.ordinals)
    assert.equal(targets.map(r=>r.slot).join(','),row.slotsInOrder)
    for (const [n,target] of targets.entries()) {
      assert.equal(target.source,'AI.TargetBones.'+(n+1))
      if (target.comparison==='exact') exact++
      else if (target.comparison==='absent') absent.push([row.id,String(n),target.selector])
      else gaps.push([row.id,n,target.comparison])
    }
  }
  assert.equal(exact,282)
  assert.deepEqual(absent,missing.map(r=>[r.id,r.ordinal,r.selector]))
  assert.deepEqual(gaps,[
    ['uab3202',0,'local'],['uab3202',1,'local'],['ueb4301',0,'local'],
    ['urb3202',0,'local'],['urb3202',1,'local']
  ])
})
