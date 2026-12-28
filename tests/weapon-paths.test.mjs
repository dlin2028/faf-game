import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { edition as forms } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { compile, fromTables, readReference } from '../spec/inventory/catalog.mjs'
import { chain, clip, compose, interpolate, inv, join, model, rotate } from '../spec/v2/evaluate.mjs'
import { audit } from '../spec/v2/weapons.mjs'
import { clipRecord } from '../tools/forms.mjs'

const edition = 'sim-81'
const ref = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const cases = ['uab2108','ueb2108','urb2108','xsb2108','ueb2301','ueb2304','ual0101','ual0103','ual0201']
const launches = new Set(cases.slice(0,4))
const generated = new Map(), meshes = new Map(), clips = new Map()
const f = Math.fround
const decode = text => text.split(' ').map(w=>Buffer.from(w,'hex').readFloatBE())
function table(name) {
  const [head,...lines] = readFileSync(ref+'fixtures/'+name+'.tsv','utf8').trimEnd().split(/\r?\n/)
  const fields = head.split('\t')
  return lines.map(line=>Object.fromEntries(line.split('\t').map((v,i)=>[fields[i],v])))
}
for (const record of designs(ref,edition)) {
  const {path,lod,design,count,motion,duration,frames} = record
  const unit = path.split('/')[2]
  if (!cases.includes(unit)) continue
  if (motion && path.endsWith('_aopen.sca')) {
    const buffer = writeSCA(frames,duration,motion)
    assert.deepEqual(buffer,encodeClip(clipRecord(path,frames,duration,motion)))
    clips.set(unit,clip(buffer))
  } else if (lod===0 && !motion) {
    const parts = []
    const geometry = surface(design,lod,count,p=>parts.push(p))
    const joints = design.bones.map(b=>[b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
    const buffer = writeSCM(design,geometry,count)
    assert.deepEqual(buffer,encodeMesh({path,detail:lod,scale:design.dims,joints,parts}))
    if (launches.has(unit)) {
      const allowed = {uab2108:[0,2,3],ueb2108:[0,1,2],urb2108:[0],xsb2108:[0,1,2]}
      const weights = new Set(geometry.vertices.filter((_,i)=>i%17===16))
      assert.deepEqual(weights,new Set(allowed[unit]))
    }
    generated.set(path,buffer)
    meshes.set(unit,model(buffer))
  }
}

function position(unit,slot,scale,body,controllers) {
  const bones = meshes.get(unit)
  const scaled = a => a.map((x,i)=>i<3 ? f(f(scale)*x) : x)
  let world = body
  for (const i of chain(bones,slot)) {
    const {name,rest} = bones[i]
    let local = scaled(rest)
    const {time,heading,pitch,yaw,elevation,recoil} = controllers
    if (time!==undefined) {
      const clip = clips.get(unit)
      const k = clip.tracks.indexOf(name)
      assert.ok(k>=0,name)
      const phase = f(f((clip.frames-1)/clip.seconds)*time)
      const relative = join(interpolate(clip,k,phase),inv(rest))
      local = join(scaled(relative),local)
    }
    const spin = q => { local = [...local.slice(0,3),...compose(q,local.slice(3))] }
    if (i===yaw) spin([f(Math.cos(heading/2)),0,f(Math.sin(heading/2)),0])
    if (i===elevation) spin([f(Math.cos(-pitch/2)),f(Math.sin(-pitch/2)),0,0])
    if (unit==='ueb2301' && i===3) local[2] = f(local[2]+recoil)
    world = join(local,world)
  }
  return {xyz:world.slice(0,3),forward:rotate([0,0,1],world.slice(3)),rotation:world.slice(3)}
}

test('four tactical launchers fire through seven measured positions', () => {
  const shots = table('T224/launch')
  assert.equal(shots.length,7)
  assert.equal(clips.size,3)
  assert.deepEqual(shots.filter(r=>r.trial==='urb2108').map(r=>+r.slot),[12,11,10,9])
  for (const r of shots) {
    const unit = r.trial
    const time = r.seconds==='-' ? undefined : +r.seconds
    const shot = position(unit,+r.slot,unit==='xsb2108' ? .05 : .04,[112,16,48,1,0,0,0],{time})
    assert.equal(meshes.get(unit)[+r.slot].name,r.selector)
    assert.deepEqual(shot.xyz,[+r.x,+r.y,+r.z],unit)
    assert.deepEqual(shot.forward,[+r.forwardX,+r.forwardY,+r.forwardZ],unit)
    assert.deepEqual(shot.xyz,[+r.birthX,+r.birthY,+r.birthZ],unit)
    assert.deepEqual([+r.birthVX,+r.birthVY,+r.birthVZ],[0,0,0])
  }
})

const routes = {
  ueb2301:[.2,1,2,39], ueb2304:[.13,1,3,16], ual0101:[.08,1,1,10],
  ual0103:[.07,2,2,8], ual0201:[.1,1,2,10],
}
for (const [unit,[scale,yaw,elevation,count]] of Object.entries(routes)) {
  test(unit+' composes each projectile origin after native aim and recoil', () => {
    const shots = table(unit.startsWith('ueb') ? 'T225/launch' : 'T226/launch')
      .filter(r=>r.declaration.startsWith(unit+'/'))
    assert.equal(shots.length,count)
    let matches = 0
    for (const r of shots) {
      const [heading,pitch] = decode(r.headingPitch)
      const [recoil] = decode(r.recoilZ)
      const body = decode(r.bodyXYZ_WXYZ)
      const point = position(unit,+r.slot,scale,body,{heading,pitch,yaw,elevation,recoil})
      const label = r.trial+' '+r.tick+' '+r.selector
      assert.equal(meshes.get(unit)[+r.slot].name,r.selector)
      assert.deepEqual(point.xyz,decode(r.muzzleXYZ),label)
      assert.deepEqual(point.forward,decode(r.signedForward),label)
      assert.deepEqual(point.rotation,decode(r.predictedWXYZ),label)
      const birth = decode(r.birthXYZ_WXYZ)
      assert.deepEqual(birth.slice(0,3),point.xyz,label)
      assert.ok(decode(r.birthVelocity).every(v=>v===0))
      if (birth.slice(3).every((v,i)=>v===point.rotation[i])) matches++
    }
    assert.equal(matches,['ueb2304','ual0101'].includes(unit) ? count : 0)
  })
}

test('UEB2301 returns its linked rack to rest in time for the next salvo', () => {
  const recoil = table('T225/recoil')
  const step = f(f(f(1.4705883264541626)*f(.1))*f(.2))
  let z = 0
  for (const [i,row] of recoil.entries()) {
    if (i===1) z = f(-.4)
    if (i>1) z = Math.min(0,f(z+step))
    assert.equal(z,decode(row.offsetZ)[0])
  }
  assert.equal(recoil.length,17)
  assert.equal(z,0)
  const shots = table('T225/launch')
  const slots = trial => shots.filter(r=>r.trial===trial).map(r=>+r.slot)
  assert.deepEqual(slots('ueb2301'),Array(13).fill([5,6,4]).flat())
  assert.deepEqual(slots('ueb2304'),[6,9,4,7,5])
  assert.deepEqual(slots('ueb2304heavy'),[6,9,4,7,5,8,6,9,4,7,5])
})

test('two tactical openings are new, four projectile models gain confirmed load status', () => {
  const inventory = name=>new Map(compile(ref,name).files.map(e=>[e.vpath,e]))
  const before = inventory('sim-80'), after = inventory(edition)
  const newPaths = [...after].filter(([path])=>!before.has(path)).map(([path])=>path)
  assert.deepEqual(newPaths,['/units/uab2108/uab2108_aopen.sca','/units/xsb2108/xsb2108_aopen.sca'])
  const promotions = [...after].filter(([path,e])=>e.role==='load' && before.get(path)?.role==='stat')
  assert.equal(promotions.length,4)
  assert.deepEqual(promotions.map(([,e])=>e.promotion).sort(),['T224','T224','T224','T225'])
  const source = readReference(ref)
  for (const n of [224,225,226]) {
    const admissions = table('T'+n+'/admissions')
    for (const row of admissions) {
      assert.equal(row.status,'0,0')
      assert.equal(+row.registry,5334)
      assert.equal(+row.states,row.trial==='urb2108' ? 421 : 221)
    }
    if (n===226) continue
    const path = 'fixtures/T'+n+'/access.tsv'
    for (const row of table('T'+n+'/access')) {
      assert.equal(row.recording_sha256,admissions.find(a=>a.trial===row.trial).recordingSHA256)
      assert.equal(after.get(row.vpath).role,'load')
    }
    const bad = p=>p===path ? source(p).replace('yes','no') : source(p)
    assert.throws(()=>fromTables(bad,edition),/unreviewed/)
  }
})

test('the full roster recovers 19 named paths without losing any equal paths', () => {
  const approved = forms(edition).meshes.trimEnd().split('\n').map(line=>JSON.parse(line))
  const files = new Map(approved.map(form=>[form.path,form]))
  const {results,later,calls} = audit(path=>generated.get(path) ?? encodeMesh(files.get(path)))
  const changed = results.filter(r=>r.current!==r.difference)
  assert.equal(changed.length,19)
  assert.deepEqual(new Set(changed.map(p=>p.model.split('/')[2])),new Set(cases))
  assert.ok(changed.every(r=>r.kind==='name' && r.current==='equal'))
  assert.ok(later.every(r=>r.current===r.difference))
  const live = calls.filter(q=>q.test==='T16' && q.op==='weapon_projectile')
  assert.equal(live.filter(q=>q.current!=='equal').length,34)
  assert.equal(live.filter(q=>q.current!==q.sim79_difference).length,7)
  assert.equal(generated.size,9)
})
