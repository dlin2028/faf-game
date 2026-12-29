import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { audit } from '../spec/v2/attachments.mjs'
import { clip, compose, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { controls, inventory, scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const { action, bytes, evaluate, rig } = simulationFrames('sim-88')
const reference = file => table(file).filter(r=>r.variant==='reference')
const word = s => decode(s)[0]
const pose = (r,field) => decode(r[field+'XYZ_WXYZ'])
const directed = state => [...state.slice(0,3),...rotate([0,0,1],state.slice(3))]
const apply = (state,q) => [...state.slice(0,3),...compose(q,state.slice(3))]

function advance(id,slot,source,phase,before,expected) {
  const { name, rest } = rig(id)[+slot]
  const track = source.tracks.indexOf(name)
  assert.ok(track>=0,id+' '+slot)
  const key = interpolate(source,track,phase)
  const delta = scaled(id,join(key,inv(rest)))
  if (expected) {
    assert.deepEqual(key,pose(expected,'key'))
    assert.deepEqual(delta,pose(expected,'delta'))
  }
  return join(delta,before)
}

test('the 44 changed models use their signed contacts and parents', () => {
  const anchors = inventory('boarding-anchors')
  assert.equal(anchors.length,132)
  assert.equal(new Set(anchors.map(r=>r.id)).size,44)
  const seen = new Set()
  for (const r of anchors) {
    const key = r.id+'/'+r.slot
    assert.ok(!seen.has(key))
    seen.add(key)
    const slot = rig(r.id)[+r.slot], measured = controls[r.key][+r.slot]
    assert.equal(slot.parent,+measured.parent,key)
    assert.equal(slot.parent,+r.parent,key)
    assert.equal(slot.name,r.name,key)
    assert.deepEqual(slot.rest,decode(measured.XYZ_WXYZ),key)
  }
  for (const [id,index] of [['url0208',5],['url0309',6]]) {
    const wheels = action(id,'awheels')
    assert.equal(rig(id)[index].name,'AttachPoint')
    assert.equal(wheels.tracks.filter(n=>n==='AttachPoint').length,1)
    assert.ok(!wheels.tracks.includes('Lug'+index))
  }
})

test('the 104 channels bind at the measured slot on 26 action paths', () => {
  const changes = inventory('boarding-motion')
  assert.equal(changes.length,104)
  assert.equal(new Set(changes.map(r=>r.clip)).size,26)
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

test('T272 signed root transitions allow only the measured channel', () => {
  for (const [name,crossings] of [['adeath01',[225]],['adeath02',[230,385,629]]]) {
    const vpath = '/units/xss0103/xss0103_'+name+'.sca'
    const b = bytes(vpath), c = clip(b)
    const item = {vpath,version:5,frame_count:c.frames,duration_seconds:c.seconds}
    checkSca(item,b,'sim-88')
    assert.throws(()=>checkSca(item,b,'sim-87'),/rotation sign/)
    const track = c.tracks.indexOf('XSS0103')
    assert.ok(track>=0)
    const key = b.readUInt32LE(28)+36+28*track
    const stride = 8+c.tracks.length*28
    for (const index of crossings) {
      const sign = Buffer.from(b)
      for (let i=0;i<4;i++) sign[key+stride*index+15+i*4] ^= 128
      assert.throws(()=>checkSca(item,sign,'sim-88'),/signed rotation channel mismatch/)
    }
    const other = Buffer.from(b)
    other[key] ^= 1
    assert.throws(()=>checkSca(item,other,'sim-88'),/signed rotation channel mismatch/)
  }
})

test('T266 the moving and destroyed commander now matches all 154 sampled points', () => {
  const rows = [...table('T266/stages'), ...table('T266/killed-stages')]
  const walk = action('ual0001','awalk')
  const gaps = new Set(table('T266/sim87-differences').map(r=>r.seq+'/'+r.slot))
  assert.equal(gaps.size,33)
  assert.equal(rows.length,154)
  for (const r of rows) {
    const id = 'ual0001', slot = Number(r.slot)
    const start = scaled(id,rig(id)[slot].rest)
    const local = r.referenceTrack==='-1' ? start :
      advance(id,slot,walk,word(r.phaseBits),start)
    assert.deepEqual(local,pose(r,'afterWalk'))
    const aimed = r.aimWXYZ==='-' ? local : apply(local,decode(r.aimWXYZ))
    assert.deepEqual(aimed,pose(r,'afterAim'))
    const world = join(aimed,pose(r,'parentWorld'))
    assert.deepEqual(world,pose(r,'world'))
    assert.deepEqual(directed(world),decode(r.observedXYZ_Forward))
    gaps.delete(r.seq+'/'+r.slot)
  }
  assert.equal(gaps.size,0)
})

test('T268 the builder retains its moving muzzle and controller order', () => {
  const rows = reference('T268/stages')
  assert.equal(rows.length,12)
  const id = 'xsl0001', walk = action(id,'awalk')
  for (const r of rows) {
    const start = scaled(id,rig(id)[+r.slot].rest)
    assert.deepEqual(start,pose(r,'scaledRest'))
    const local = advance(id,r.slot,walk,word(r.phaseBits),start,r)
    assert.deepEqual(local,pose(r,'walk'))
    const final = r.aimWXYZ==='-' ? local : apply(local,decode(r.aimWXYZ))
    assert.deepEqual(final,pose(r,'active'))
    const world = join(final,pose(r,'parentWorld'))
    assert.deepEqual(world,pose(r,'world'))
    if (r.observedXYZ_Forward!=='-') assert.deepEqual(directed(world),decode(r.observedXYZ_Forward))
  }
})

test('T271 fold at zero precedes walk and aim up to projectile birth', () => {
  const id = 'url0106', fold = action(id,'afold01'), walk = action(id,'awalk01')
  const clocks = new Map(reference('T271/clocks').map(r=>[r.seq,r]))
  const rows = reference('T271/stages')
  assert.equal(rows.length,84)
  const frames = new Map()
  for (const r of rows) {
    const { bodyXYZ_WXYZ, walkPhase } = clocks.get(r.seq)
    const slot = +r.slot, { rest,parent } = rig(id)[slot]
    const start = scaled(id,rest)
    assert.deepEqual(start,pose(r,'scaledRest'))
    const held = advance(id,slot,fold,0,start)
    assert.deepEqual(held,pose(r,'afterFold'))
    const local = advance(id,slot,walk,word(walkPhase),held)
    assert.deepEqual(local,pose(r,'afterWalk'))
    const final = r.aimWXYZ==='-' ? local : apply(local,decode(r.aimWXYZ))
    assert.deepEqual(final,pose(r,'afterAim'))
    const above = parent<0 ? decode(bodyXYZ_WXYZ) : frames.get(r.seq+'/'+parent)
    const world = join(final,above)
    assert.deepEqual(world,pose(r,'world'))
    assert.deepEqual(directed(world),decode(r.observedXYZ_Forward))
    frames.set(r.seq+'/'+slot,world)
  }
})

test('T273 a seated turret stays at the last fold key while aiming', () => {
  const id = 'ual0106', fold = action(id,'afold01')
  const rows = reference('T273/stages')
  assert.equal(fold.frames,20)
  assert.equal(rows.length,4)
  const angles = new Map(reference('T273/aim').map(r=>[r.savedTick,r]))
  for (const r of rows) {
    const aim = angles.get(r.savedTick)
    const [yaw,pitch] = decode(aim.heading_pitch)
    const y = [Math.cos(yaw/2),0,Math.sin(yaw/2),0].map(Math.fround)
    const x = [Math.cos(-pitch/2),Math.sin(-pitch/2),0,0].map(Math.fround)
    assert.deepEqual(y,decode(aim.headingWXYZ))
    assert.deepEqual(x,decode(aim.pitchWXYZ))
    const local = advance(id,r.slot,fold,19,scaled(id,rig(id)[+r.slot].rest),r)
    assert.deepEqual(local,pose(r,'folded'))
    const aimed = +r.slot===2 ? apply(local,y) : local
    assert.deepEqual(aimed,pose(r,'heading'))
    const final = +r.slot===2 ? apply(aimed,x) : aimed
    assert.deepEqual(final,pose(r,'active'))
  }
})

test('T270 the sinking origin reaches the floor at the measured phase', () => {
  const rows = reference('T270/stages')
  const id = 'urs0203', sink = action(id,'asink')
  assert.equal(rows.length,3)
  for (const r of rows) {
    const phase = decode(r.seconds_phase)[1]
    const local = advance(id,r.slot,sink,phase,scaled(id,rig(id)[0].rest),r)
    assert.deepEqual(local,pose(r,'active'))
    assert.deepEqual(join(local,pose(r,'body')),pose(r,'world'))
    assert.equal(+(word(r.adjustedY)<=word(r.floor)),+r.cross)
  }
})

test('T272 and T274 use the sampled death pose before advancing the display clock', () => {
  const id = 'xss0103', sink = action(id,'adeath03')
  const rows = reference('T272/stages'), other = reference('T274/stages')
  assert.equal(rows.length,4)
  assert.equal(other.length,4)
  for (const r of [...rows,...other]) {
    const phase = r.phase ? word(r.phase) : decode(r.rate_seconds_phase)[2]
    const start = scaled(id,rig(id)[+r.slot].rest)
    assert.deepEqual(start,pose(r,'scaledRest'))
    const local = advance(id,r.slot,sink,phase,start,r)
    assert.deepEqual(local,pose(r,r.phase ? 'savedLocal' : 'active'))
    const world = r.phase
      ? evaluate(id,+r.slot,pose(r,'body'),[[sink,phase]]).world
      : join(local,pose(r,'parent'))
    assert.deepEqual(world,pose(r,'world'))
    if (+r.slot===5 && r.pose==='sampled') assert.equal(world[1],17.494104385375977)
    if (+r.slot===7 && r.pose==='previous') assert.equal(world[1],17.431949615478516)
  }
})

test('T275 and T276 aircraft and gun samples select the correct side of the water', () => {
  for (const [n,id,count] of [[275,'ura0103',12],[276,'xsl0201',24]]) {
    const rows = reference('T'+n+'/stages')
    assert.equal(rows.length,count)
    for (const r of rows) {
      const { rest,parent } = rig(id)[+r.slot]
      assert.equal(parent,+r.parent)
      const start = scaled(id,rest)
      assert.deepEqual(start,pose(r,'scaled'))
      const final = !r.aimWXYZ || r.aimWXYZ==='-' ? start : apply(start,decode(r.aimWXYZ))
      const world = join(final,pose(r,'parentWorld'))
      assert.deepEqual(world,pose(r,'world'))
      assert.deepEqual(directed(world),decode(r.observedXYZ_Forward))
      if (n===275 && r.tick==='6485' && r.slot==='9') assert.ok(world[1]>17.5)
      if (n===276 && r.tick==='5321' && r.slot==='3') assert.ok(world[1]<17.5)
    }
  }
})

test('T262 an unloaded gun keeps the fold under the walking root', () => {
  const id = 'uel0106', fold = action(id,'afold'), walk = action(id,'awalk01')
  const rows = table('T262/A02-9063-stages')
  const key = r => r.seq+'/'+r.slot
  const poses = new Map(reference('T262/A02-9063-poses').map(r=>[key(r),r]))
  const arms = reference('T262/A02-9063-arm-solutions')
  const events = new Map(reference('T262/A02-9063-launch').map(r=>[r.seq,r]))
  assert.equal(rows.length,16)
  assert.equal(events.size,2)
  for (const r of rows) {
    const slot = Number(r.slot), selected = rig(id)[slot], state = poses.get(key(r))
    const start = scaled(id,selected.rest)
    const held = fold.tracks.includes(selected.name) ? advance(id,slot,fold,0,start) : start
    assert.deepEqual(held,pose(r,'fold0Local'))
    const poseBeforeAim = slot===0 ? advance(id,slot,walk,word(r.phaseBits),held) : held
    let beforeTorso = poseBeforeAim
    if (slot===9 || slot===10) {
      const point = arms.find(a=>key(a)===key(r) && a.localXYZ_WXYZ===state.preAimXYZ_WXYZ)
      assert.ok(point,key(r))
      beforeTorso = apply(apply(beforeTorso,decode(point.pitchWXYZ)),decode(point.yawWXYZ))
    }
    assert.deepEqual(beforeTorso,pose(state,'preAim'))
    const world = join(pose(state,'postAim'),pose(state,'parentWorld'))
    assert.deepEqual(world,pose(state,'world'))
    assert.deepEqual(directed(world),decode(state.measuredXYZ_Forward))
    if (selected.name===events.get(r.seq)?.selector) {
      assert.deepEqual(world.slice(0,3),pose(events.get(r.seq),'birth').slice(0,3))
      assert.deepEqual(decode(events.get(r.seq).birthVelocity),[0,0,0])
      events.delete(r.seq)
    }
  }
  assert.equal(events.size,0)
})

test('T262 the aircraft staging platform has a root and seven ordered seats', () => {
  const rows = reference('T262/A02-10551-controls').filter(r=>r.unit==='ueb5202')
  assert.equal(rows.length,8)
  for (const r of rows) {
    const point = rig(r.unit)[+r.slot]
    assert.equal(point.name,r.selector)
    assert.equal(point.parent,+r.parent)
    assert.deepEqual(scaled(r.unit,point.rest),pose(r,'scaled'))
  }
})

function carriedBody(local,seat) {
  const f = Math.fround
  const [a,b,c,d] = local.slice(3), [w,x,y,z] = seat.slice(3)
  const sum = (...terms) => terms.map(f).reduce((p,q)=>f(p+q))
  const rotation = [
    sum(w*a,x*b,y*c,z*d),sum(-y*d,-w*b,x*a,z*c),
    sum(-z*b,-w*c,y*a,x*d),sum(-x*c,-w*d,z*a,y*b)
  ]
  const shift = rotate(local.slice(0,3).map(v=>-v),rotation)
  const factor = f(1/f(Math.sqrt(sum(...rotation.map(v=>v*v)))))
  return [...shift.map((v,i)=>f(v+seat[i])),...rotation.map(v=>f(v*factor))]
}

test('T263 carrier and rider align through the world-to-local round trip', () => {
  const rows = reference('T263/transfer')
  assert.equal(rows.length,43)
  const source = new Map(reference('T263/stages').filter(r=>r.slot==='9').map(r=>[r.tick,r]))
  let linked = 0
  for (const r of rows) {
    const carrier = pose(r,'carrier'), rider = pose(r,'rider')
    const seat = evaluate('uaa0107',5,carrier).world
    const at = source.get(r.tick)
    const current = at.poseSourceTick===r.tick
    const body = current ? rider : pose(rows.find(s=>s.tick===at.poseSourceTick),'rider')
    if (!current) {
      const v = body.slice(3), f = Math.fround
      const sum = v.map(x=>f(x*x)).reduce((a,b)=>f(a+b))
      const factor = f(1/f(Math.sqrt(sum)))
      v.forEach((x,i)=>{ body[i+3]=f(x*factor) })
    }
    const anchor = evaluate('ual0202',9,body).world
    assert.deepEqual(directed(anchor),decode(at.measuredXYZ_Forward),r.tick)
    const local = join(anchor,inv(body))
    assert.deepEqual(seat,pose(r,'seat'))
    assert.deepEqual(local,pose(r,'riderLocal'),r.tick)
    if (r.nextTick==='-') continue
    assert.deepEqual(carriedBody(local,seat),pose(r,'nextMeasured'))
    linked++
  }
  assert.equal(linked,rows.filter(r=>r.agreement==='exact').length)
  assert.equal(linked,12)
})

test('T267 carrier controls match the measured intermediate and held phases', () => {
  const rows = table('T267/fractional')
  assert.equal(rows.length,100)
  for (const r of rows) {
    const id = r.model.split('/')[2]
    const c = clip(bytes(r.clip))
    const result = evaluate(id,+r.slot,[0,0,0,1,0,0,0],[[c,word(r.phaseBits)]])
    assert.deepEqual(result.world,pose(r,'owner'))
    assert.deepEqual(result.observed.slice(3),decode(r.forward))
  }
})

test('V2.2 reconciles the new bindings without losing earlier exact paths', () => {
  const scope={readScope:'T254'}
  const now = audit(bytes,scope), prior = audit(simulationFrames('sim-87').bytes,scope)
  assert.deepEqual(now.overview.numeric,{exact:5347,local:1602,parent:225,unavailable:38})
  assert.deepEqual(now.actions.channels,{exact:4800,none:2940,omitted:3940,different:1311,extra:21})
  assert.equal(now.overview.bindings.exact,3656)
  assert.equal(now.overview.queries.exact,3905)
  assert.equal(now.overview.bindings.absent,99)
  assert.equal(now.overview.queries.absent,220)
  assert.deepEqual(now.actions.missing,[])
  assert.equal(now.actions.read,273)
  assert.equal(prior.overview.numeric.exact,5242)
  assert.equal(now.requests.length,prior.requests.length)
  for (const [i,request] of prior.requests.entries()) {
    const current = now.requests[i]
    if (request.comparison==='exact') assert.equal(current.comparison,'exact')
  }
})
