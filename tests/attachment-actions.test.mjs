import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { audit, expandSlots, compareRest, nameIndex } from '../spec/v2/attachments.mjs'
import { chain, clip, compose, interpolate, inv, join, model, rotate } from '../spec/v2/evaluate.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const f = Math.fround
const inventory = name => table('../../v2/attachments/'+name)
const controls = Object.groupBy(inventory('controls'), r=>r.key)
const roster = new Map(inventory('roster').map(u=>[u.id,u]))
const scale = id => decode(roster.get(id).scaleBits)[0]
const scaled = (id,key) => key.map((x,i)=>i<3 ? f(x*scale(id)) : x)
const { meshes, clips } = edition('sim-87')
const assets = new Map((meshes+clips).trimEnd().split('\n').map(line=>{
  const r = JSON.parse(line)
  return [r.path,r]
}))
const cache = new Map()
function bytes(path) {
  if (!assets.has(path)) return null
  if (!cache.has(path)) {
    const encode = path.endsWith('.sca') ? encodeClip : encodeMesh
    cache.set(path,encode(assets.get(path)))
  }
  return cache.get(path)
}

const rigs = new Map(), playback = new Map()
function rig(id) {
  if (!rigs.has(id)) {
    // A retained provider is represented only by its screened functional path.
    const u = roster.get(id)
    const points = u.provider.endsWith('.nx2') ? controls[id].map(p=>({
      name:p.selector, parent:+p.parent, rest:decode(p.XYZ_WXYZ)
    })) : model(bytes(u.model))
    rigs.set(id,points)
  }
  return rigs.get(id)
}
function action(id,name) {
  const path = '/units/'+id+'/'+id+'_'+name+'.sca'
  if (!playback.has(path)) playback.set(path,clip(bytes(path)))
  return playback.get(path)
}
function evaluate(id,slot,body,layers=[],spin,aim) {
  const points = rig(id)
  let world = body, local
  for (const index of chain(points,slot)) {
    const {rest,name} = points[index]
    local = scaled(id,rest)
    if (spin && index===3) local = [...local.slice(0,3),...compose(spin,local.slice(3))]
    for (const [c,phase] of layers) {
      const n = c.tracks.indexOf(name)
      if (n<0) continue
      const delta = join(interpolate(c,n,phase),inv(rest))
      local = join(scaled(id,delta),local)
    }
    if (aim && (index===1 || index===15)) {
      const yaw = decode(aim.headingBits)[0], pitch = decode(aim.pitchBits)[0]
      const axis = index===1 ? [f(Math.cos(yaw/2)),0,f(Math.sin(yaw/2)),0]
        : [f(Math.cos(-pitch/2)),f(Math.sin(-pitch/2)),0,0]
      local = [...local.slice(0,3),...compose(axis,local.slice(3))]
    }
    world = join(local,world)
  }
  const observed = [...world.slice(0,3),...rotate([0,0,1],world.slice(3))]
  return {world,local,observed}
}

test('T253 separates the first unequal ancestor, a missing slot and a missing model', () => {
  assert.deepEqual(expandSlots('0,4..6,2'),[0,4,5,6,2])
  for (const bad of ['-1','1.3','2..1','0..65536','-','1,,3']) assert.throws(()=>expandSlots(bad))
  const points = rig('ual0105'), changed = structuredClone(points)
  changed[1].rest[0] = 1
  const check = () => compareRest(points,changed,scale('ual0105'))
  assert.deepEqual(check()[10],{status:'local',at:1})
  assert.deepEqual(check()[7],{status:'exact',at:7})
  changed[1] = points[1]
  changed[10].parent = 0
  assert.deepEqual(check()[10],{status:'parent',at:10})
  changed.pop()
  assert.deepEqual(check()[10],{status:'missing',at:10})
  assert.deepEqual(compareRest(points,null,1)[10],{status:'unavailable',at:0})
})

test('T253 the numeric and named consumers share the right signed local and parent', () => {
  const ids = new Set()
  const rows = inventory('assigned')
  assert.equal(rows.length,112)
  for (const r of rows) {
    const expected = controls[r.id][+r.slot], current = rig(r.id)[+r.slot]
    ids.add(r.id)
    assert.equal(current.name,r.name)
    assert.equal(current.parent,+expected.parent)
    assert.deepEqual(current.rest,decode(expected.XYZ_WXYZ))
  }
  assert.equal(ids.size,13)
})

test('T264 duplicate names select the first equality encountered in the sorted index', () => {
  const find = list => nameIndex(list.map(name=>({name})))
  const lookup = find(['A','A','A','B','B','Z'])
  assert.equal(lookup('A'),1)
  assert.equal(lookup('B'),3)
  assert.equal(lookup('Z'),5)
  assert.equal(lookup('z'),-1)
  assert.equal(lookup('AA'),-1)
  const seats = find(['UEL0307','Spinner','Pod','Rear','Body','Right','Left','Turret','AttachPoint','AttachPoint'])
  const steps = table('T264/duplicates')
  assert.deepEqual(steps.map(r=>+r.midpoint),[5,2,1])
  assert.equal(seats('AttachPoint'),+steps.at(-1).resolvedSlot)
  assert.equal(seats('Attachpoint'),-1)
})

test('T254 all selected channels preserve the signed 7-word playback sequence', () => {
  const bindings = inventory('layers')
  const paths = new Set()
  assert.equal(bindings.length,74)
  for (const r of bindings) {
    const id = r.clip.split('/')[2], current = clip(bytes(r.clip))
    const track = current.tracks.indexOf(r.name)
    assert.ok(track>=0,r.clip+' '+r.name)
    const point = rig(id)[+r.slot]
    if (point.name!=='-') assert.equal(r.name,point.name)
    const raw = Buffer.alloc(current.frames*28)
    for (let i=0;i<current.frames;i++)
      current.key(track,i).forEach((x,j)=>raw.writeFloatLE(x,i*28+j*4))
    assert.equal(hash('sha256',raw),r.sha256)
    paths.add(r.clip)
  }
  assert.equal(paths.size,15)
})

test('T254 and T261 special sign transitions are pinned to the whole measured channel', () => {
  const samples = [
    ['ual0105','aopen01','Lug3',35],['urs0103','asink','URS0103',227],
    ['urs0103','asink','URS0103',299],['url0309','awheels','Lug2',1]
  ]
  for (const [id,name,selector,index] of samples) {
    const vpath = '/units/'+id+'/'+id+'_'+name+'.sca'
    const b = bytes(vpath), c = clip(b)
    const item = {vpath,version:5,frame_count:c.frames,duration_seconds:c.seconds}
    checkSca(item,b,'sim-87')
    assert.throws(()=>checkSca(item,b,'sim-86'),/rotation sign/)
    const key = b.readUInt32LE(28)+36+28*c.tracks.indexOf(selector)
    const stride = 8+c.tracks.length*28
    const sign = Buffer.from(b)
    for (let i=0;i<4;i++) sign[key+stride*index+15+i*4] ^= 128
    assert.throws(()=>checkSca(item,sign,'sim-87'),/signed rotation channel mismatch/)
    const other = Buffer.from(b)
    other[key] ^= 1
    assert.throws(()=>checkSca(item,other,'sim-87'),/signed rotation channel mismatch/)
    const renamed = Buffer.from(b)
    const at = renamed.indexOf(selector,b.readUInt32LE(20))
    assert.ok(at>=0)
    renamed[at] = 88
    assert.throws(()=>checkSca(item,renamed,'sim-87'),/missing signed rotation track/)
  }
})

test('T254 wheels and paused construction compose in controller order', () => {
  const rows = table('T254/boarding-stage')
  assert.equal(rows.length,6)
  for (const r of rows) {
    const wheels = action(r.id,'awheels'), open = action(r.id,'aopen')
    const layer = [[wheels,50]], body = decode(r.bodyXYZ_WXYZ)
    const after = evaluate(r.id,+r.slot,body,layer)
    assert.deepEqual(after.local,decode(r.afterWheels))
    const final = evaluate(r.id,+r.slot,body,[...layer,[open,0]])
    assert.deepEqual(final.local,decode(r.afterOpening))
    assert.deepEqual(final.world,decode(r.predictedWorld))
    assert.deepEqual(final.observed,decode(r.measuredXYZ_Forward))
  }
  const moving = table('T254/water-stage')
  assert.equal(moving.length,10)
  for (const r of moving) {
    const wheels = action(r.id,'awheels')
    const phase = f(f((wheels.frames-1)/wheels.seconds)*decode(r.seconds)[0])
    assert.equal(phase,decode(r.phase)[0])
    const result = evaluate(r.id,+r.slot,decode(r.bodyXYZ_WXYZ),[[wheels,phase]])
    assert.deepEqual(result.local,decode(r.predictedLocal))
    assert.deepEqual(result.world,decode(r.predictedWorld))
    assert.deepEqual(result.observed,decode(r.measuredXYZ_Forward))
  }
})

test('T256 and T257 the in-flight rider socket follows the root through the lift', () => {
  const cases = [['T256/A52-3466-controls','ual0201',5,80],['T257/A01-5007-controls','ual0101',3,46]]
  for (const [file,id,anchor,n] of cases) {
    const rows = table(file).filter(r=>r.unit===id)
    assert.equal(rows.length,n)
    assert.equal(rig(id)[anchor].name,'AttachPoint')
    for (const r of rows) {
      const result = evaluate(id,+r.slot,decode(r.frameXYZ_WXYZ))
      assert.deepEqual(result.local,decode(r.localXYZ_WXYZ))
      assert.deepEqual(result.observed,[...decode(r.observedXYZ),...decode(r.observedForward)])
      assert.deepEqual(result.world.slice(3),decode(r.calculatedWXYZ))
    }
  }
})

test('T258 XSA0107 includes the parent of the numeric water point', () => {
  const rows = table('T258/sink-world')
  assert.deepEqual(rows.map(r=>+r.slot),[0,1,15])
  const body = decode(rows[0].parentWorldXYZ_WXYZ)
  for (const r of rows) {
    const result = evaluate(r.unit,+r.slot,body)
    assert.deepEqual(result.local,decode(r.scaledXYZ_WXYZ))
    assert.deepEqual(result.world,decode(r.worldXYZ_WXYZ))
    assert.equal(+r.verifiedXYZ_forward,1)
    if (+r.slot===15) {
      const [event] = table('T258/sink-waterline')
      assert.equal(result.world[1],+event.referenceY)
      assert.ok(result.world[1]>+event.surface && +event.pilotPredictedY<+event.surface)
    }
  }
})

test('T259 and T261 signed action inputs govern waterline and folding decisions', () => {
  const cases = [
    ['T259/A01-6187-stage','urs0203',null,2],
    ['T259/A05-7317-stage','urs0103','asink',20],
    ['T259/A08-10098-stage','del0204','afold1',30],
    ['T261/A39-5129-stage','ual0105','aopen01',209],
  ]
  for (const [file,id,name,n] of cases) {
    const rows = table(file).filter(r=>!r.unit || r.unit===id)
    assert.equal(rows.length,n)
    const c = name && action(id,name)
    for (const r of rows) {
      const phase = r.phaseBits ? decode(r.phaseBits)[0] : 0
      const result = evaluate(id,+r.slot,decode(r.bodyXYZ_WXYZ),c ? [[c,phase]] : [])
      assert.deepEqual(result.local,decode(r.activeScaledXYZ_WXYZ ?? r.localScaledXYZ_WXYZ))
      assert.deepEqual(result.world,decode(r.worldXYZ_WXYZ))
      assert.deepEqual(result.observed,decode(r.observedXYZ_Forward))
    }
  }
})

test('T260 fractional upgrade and water phases drive their measured parent paths', () => {
  const bodies = new Map(table('T260/poses').map(r=>[r.body,decode(r.bodyXYZ_WXYZ)]))
  const rows = table('T260/activation')
  assert.equal(rows.length,149)
  assert.equal(new Set(rows.map(r=>r.id)).size,7)
  for (const r of rows) {
    const c = action(r.id,r.id.startsWith('url') ? 'awheels' : 'aupgrade')
    const phase = f(f((c.frames-1)/c.seconds)*decode(r.seconds)[0])
    const spin = r.spinWXYZ==='-' ? undefined : decode(r.spinWXYZ)
    const where = r.id+' at '+r.tick+' slot '+r.slot
    assert.equal(phase,decode(r.phase)[0],where)
    const result = evaluate(r.id,+r.slot,bodies.get(r.body),[[c,phase]],spin)
    assert.deepEqual(result.local,decode(r.localXYZ_WXYZ),where)
    assert.deepEqual(result.world,decode(r.worldXYZ_WXYZ),where)
    assert.deepEqual(result.observed,decode(r.observedXYZ_Forward),where)
  }
})

test('T251 moving targets use their actual slot paths including the head at release', () => {
  const rows = table('T251/targets')
  for (const r of rows) {
    const id = r.id ?? r.unit, points = rig(id), walk = action(id,'awalk')
    const slot = points.findLastIndex(p=>p.name===r.selector)
    if (r.slot==='-') {
      assert.equal(slot,-1)
      continue
    }
    assert.equal(slot,+r.slot)
    assert.deepEqual(chain(points,slot),r.route.split(',').map(Number))
    assert.equal(walk.frames,+r.frames)
    assert.ok(walk.tracks.includes(r.selector))
  }
  const poses = new Map(table('T251/A22-2519T-victim').map(r=>[r.seq,r]))
  const angles = new Map([...table('T266/angles'), ...table('T266/killed-angles')]
    .filter(r=>r.controller==='RightDisruptor').map(r=>[r.seq,r]))
  const selected = [...table('T251/A22-2519T-point'), ...table('T266/extra'), ...table('T266/killed-extra')]
  const key = r => r.seq+'/'+r.slot
  const stages = new Map([...table('T266/stages'), ...table('T266/killed-stages')].map(r=>[key(r),r]))
  const gaps = new Map(table('T266/sim87-differences').map(r=>[key(r),r]))
  assert.equal(selected.length,154)
  assert.equal(gaps.size,33)
  for (const r of selected) {
    const v = poses.get(r.seq), c = action(v.label,'awalk')
    const phase = f(f((c.frames-1)/c.seconds)*v.walk)
    const body = [v.x,v.y,v.z,v.w,v.qx,v.qy,v.qz].map(Number)
    const stage = stages.get(key(r))
    if (r.stage==='killed') {
      // Only this callback observes the translated pose before body publication.
      for (const [i,velocity] of [v.vx,v.vy,v.vz].entries()) body[i] = f(body[i]+Number(velocity))
    }
    assert.deepEqual(body,decode(stage.appliedBodyXYZ_WXYZ))
    const result = evaluate(v.label,+r.slot,body,[[c,phase]],undefined,angles.get(r.seq))
    const observed = [r.x,r.y,r.z,r.dx,r.dy,r.dz].map(Number)
    assert.deepEqual(observed,decode(stage.observedXYZ_Forward))
    const mismatch = gaps.get(key(r))
    if (mismatch) {
      // Preserve the baseline on the additional left-arm branch uncovered in T266.
      assert.ok([10,14,22].includes(+r.slot))
      assert.deepEqual(result.world,decode(mismatch.sim87WorldXYZ_WXYZ))
      assert.notDeepEqual(result.observed,observed)
      gaps.delete(key(r))
    } else {
      assert.deepEqual(result.world,decode(stage.worldXYZ_WXYZ))
      assert.deepEqual(result.observed,observed)
    }
  }
  assert.equal(gaps.size,0)
})

test('T255 reversing wheels retain the held opening and pass motion to seat 6', () => {
  const rows = table('T255/verified-world').filter(r=>r.unit==='uel0105')
  const c = action('uel0105','awheels'), open = action('uel0105','aopen')
  const bodies = new Map(table('T255/engineer').map(r=>
    [[r.case,r.tick,r.stage,r.id].join('/'),decode(r.bodyXYZ_WXYZ)]))
  const root = new Map()
  let fractional = 0
  for (const r of rows) {
    const key = [r.case,r.tick,r.stage,r.id].join('/')
    const phase = f(f((c.frames-1)/c.seconds)*r.water)
    assert.equal(Math.round(phase),+r.frame)
    if (phase!==+r.frame) fractional++
    const body = bodies.get(key)
    const final = evaluate(r.unit,+r.slot,body,[[c,phase],[open,0]])
    assert.deepEqual(final.world,decode(r.worldXYZ_WXYZ))
    const world = decode(r.worldXYZ_WXYZ)
    if (+r.slot===0) root.set(key,world)
    else {
      assert.equal(+r.slot,6)
      assert.deepEqual(join(final.local,root.get(key)),world)
    }
  }
  assert.equal(root.size*2,rows.length)
  assert.ok(fractional>0)
})

test('V2.2 compares all scale variants, negative lookups and measured action paths', () => {
  const { overview, actions, records, requests, causes } = audit(bytes)
  assert.equal(overview.ids,675)
  assert.equal(overview.models,565)
  assert.equal(overview.scales,574)
  assert.equal(overview.unobserved,122)
  assert.deepEqual(overview.numeric,{exact:5242,local:1706,parent:226,unavailable:38})
  assert.equal(overview.bindings.absent,99)
  assert.equal(overview.bindings.unresolved,5)
  assert.equal(overview.queries.absent,220)
  assert.equal(overview.queries.special,184)
  assert.equal(requests.length,5274+5034)
  assert.equal(causes.length,882)
  assert.equal(causes.reduce((sum,c)=>sum+c.affected,0),7212-5242)
  assert.equal(records.length,545)
  assert.equal(actions.read,273)
  assert.deepEqual(actions.readTiming,{retained:57,exact:216})
  assert.deepEqual(actions.missing,[])
  assert.equal(actions.timing.missing,19)
  assert.deepEqual(actions.channels,{exact:4672,none:2940,omitted:4030,different:1349,extra:21})
  assert.equal(Object.values(actions.channels).reduce((a,b)=>a+b),13012)
})
