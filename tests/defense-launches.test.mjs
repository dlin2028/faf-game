import assert from 'node:assert/strict'
import test from 'node:test'
import { edition as forms } from '../spec/forms/editions.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { compile, fromTables, readReference } from '../spec/inventory/catalog.mjs'
import { audit, firingCoverage } from '../spec/v2/weapons.mjs'
import { decode, ref, table, weaponModels } from './helpers/weapon-models.mjs'

const edition = 'sim-85'
const scale = {
  uab2104:.04, uab2204:.14, uab2302:.125, urb2101:.17, xab2307:1.5,
  xsb2101:.03, xsb2104:.037, xsb2302:.05, xsb2303:.03,
  ual0104:.1, ual0205:.125, uel0205:.2, url0104:.125, xel0209:.05,
  xsl0205:.038, xsl0305:.095, uab4302:.1, ueb4302:1.4, urb4302:.1,
  xsb2401:.057, xsb4302:.05, uaa0204:.1, uas0305:.06, uea0204:.04,
  xes0102:.07, xss0304:.04, url0401:.1,
}
const cases = Object.keys(scale)
const {generated,meshes,clips,position} = weaponModels(edition,cases)
const groups = [241,242,243,244,245]
const masks = groups.flatMap(n=>table('T'+n+'/controllers'))
const f = Math.fround

function axes(yaw,elevation,values) {
  const [heading,pitch] = decode(values)
  return {yaw,elevation,heading,pitch}
}

function motion(unit,weapon,r) {
  const c = masks.find(m=>m.trial===r.trial && m.weapon===weapon)
  const active = []
  if (c.yaw!=='-' && r.headingPitch!=='-') active.push(axes(+c.yaw,+c.pitch,r.headingPitch))
  if (r.trial==='url0104') active.push({yaw:1,elevation:3,heading:0,pitch:.0236053466796875})
  const time = unit==='uab2204' && r.tick==='21' ? 1.600000262260437
    : unit==='xss0304' ? undefined : clips.get(unit)?.seconds
  return {axes:active,time,slider:+c.rack,recoil:decode(r.recoilZ)[0]}
}

function check(unit,r,controllers) {
  const expected = unit+'/'+r.slot+' at '+r.tick
  const point = position(unit,+r.slot,scale[unit],decode(r.bodyXYZ_WXYZ),controllers)
  assert.deepEqual(point.xyz,decode(r.muzzleXYZ),expected)
  assert.deepEqual(point.forward,decode(r.signedForward),expected)
  assert.deepEqual(point.rotation,decode(r.predictedWXYZ),expected)
  return point
}

for (const [n,count,aligned] of [[241,265,235],[242,122,28],[243,5,5],[244,59,36],[245,20,0]]) {
  test('T'+n+' reproduces the signed direction and point of each launch', () => {
    const rows = table('T'+n+'/launch')
    assert.equal(rows.length,count)
    let equal = 0
    const changedTarget = []
    for (const r of rows) {
      const [unit,weapon] = r.declaration.split('/')
      assert.equal(meshes.get(unit)[r.slot].name,r.selector)
      const point = check(unit,r,motion(unit,weapon,r))
      const birth = decode(r.birthXYZ_WXYZ)
      assert.deepEqual(birth.slice(0,3),point.xyz)
      if (birth.slice(3).every((x,i)=>x===point.rotation[i])) equal++
      assert.deepEqual(decode(r.birthVelocity),[0,0,0])
      const next = decode(r.nextXYZ_WXYZ)
      assert.deepEqual(decode(r.nextVelocity),point.xyz.map((x,i)=>f(next[i]-x)))
      if (r.targetXYZ!==r.birthTargetXYZ) changedTarget.push(r.trial)
    }
    assert.deepEqual(changedTarget,n===241 ? ['uab2104'] : [])
    assert.equal(equal,aligned)
  })
}

test('the return stroke rounds the length before normalizing the displacement', ()=>{
  const rows = table('T241/recoil')
  assert.equal(rows.length,405)
  for (const [unit,sequence] of Map.groupBy(rows,r=>r.trial)) {
    const c = masks.find(m=>m.trial===unit)
    const m = decode(c.stepScaled)[0]
    let z = 0
    for (const [age,r] of sequence.entries()) {
      assert.equal(+r.age,age)
      if (age===1) z = f(f(scale[unit])*decode(c.recoilModelZ)[0])
      if (age>1) {
        const square = f(z*z)
        z = f(m*m)>=square ? 0 : f(z+f(-z*f(m/f(Math.sqrt(square)))))
      }
      assert.equal(z,decode(r.scaledZ)[0],unit+' '+age)
    }
    assert.equal(z,0)
  }
})

test('charge lookups stay separate from WepFocus and keep the absent Turret', ()=>{
  for (const [unit,requested,exit] of [
    ['uab2204',[[16,14,'Turret_Right_Muzzle'],[18,15,'Turret_Left_Muzzle']],17],
    ['ual0205',[[16,10,'Muzzle_R01'],[13,9,'Muzzle_L01']],14],
  ]) {
    const mesh = meshes.get(unit)
    for (const [slot,parent,name] of requested) {
      assert.equal(mesh[slot].name,name)
      assert.equal(mesh[slot].parent,parent)
    }
    assert.equal(mesh[exit].name,'WepFocus')
  }
  assert.equal(meshes.get('ual0205').some(b=>b.name==='Turret'),false)
})

test('the artillery pitch gate finishes before the first projectile', ()=>{
  const unit = 'url0401'
  const clip = clips.get(unit)
  const gate = table('T245/gate')
  const rows = table('T245/transition')
  assert.equal(rows.length,182)
  assert.equal(clip.frames,501)
  const request = +gate[0].request_tick
  const radians = f(Math.PI/180)
  const goal = f(f(-30.56774139404297)*radians)
  const step = f(f(30*radians)*f(.1))
  let pitch8 = 0, settled
  for (const [tick,pair] of Map.groupBy(rows,r=>+r.tick)) {
    if (tick>request) pitch8 = Math.max(goal,f(pitch8-step))
    if (pitch8===goal) settled ??= tick
    assert.deepEqual(pair.map(r=>+r.slot),[28,8])
    for (const r of pair) {
      const [time] = decode(r.seconds)
      const phase = Math.min(500,f(f(500/clip.seconds)*time))
      assert.equal(phase,decode(r.phase)[0])
      assert.equal(r.enabled,String(tick>=77))
      const active = tick>=77 ? [axes(2,4,r.headingPitch)] : []
      if (tick>request) active.push({elevation:8,pitch:-pitch8})
      check(unit,r,{time,axes:active})
    }
  }
  assert.equal(settled,98)
  assert.equal(request,87)
  assert.equal(+gate[0].launch_tick,settled+2)
  assert.deepEqual(gate.map(r=>+r.wait_ticks),[13,...Array(19).fill(0)])
  assert.deepEqual(gate.map(r=>r.launch_tick),table('T245/launch').map(r=>r.tick))
})

test('read evidence admits one new action and five projectile models', () => {
  const catalog = name=>compile(ref,name)
  const before = catalog('sim-84'), after = catalog(edition)
  const files = c=>new Map([...c.files,...c.retained].map(e=>[e.vpath,e]))
  const old = files(before), current = files(after)
  assert.deepEqual([...current.keys()].filter(k=>!old.has(k)),[
    '/units/url0401/url0401_aopen.sca',
  ])
  const promoted = [...current].filter(([p,e])=>e.role==='load' && old.get(p)?.role==='stat')
  assert.deepEqual(promoted.map(([p])=>p),[
    '/projectiles/aantorpedochronopack01/aantorpedochronopack01_lod0.scm',
    '/projectiles/aimsaintantinuke01/aimsaintantinuke01_lod0.scm',
    '/projectiles/caadissidentantinuke01/caadissidentantinuke01_lod0.scm',
    '/projectiles/cifartilleryproton01/cifartilleryproton01_lod0.scm',
    '/projectiles/timmissileintercerptor01/timmissileintercerptor01_lod0.scm',
  ])
  const source = readReference(ref)
  for (const n of groups) {
    const records = table('T'+n+'/admissions')
    for (const r of records) {
      assert.equal(r.status,'0,0')
      assert.equal(+r.registry,5334)
    }
    for (const r of table('T'+n+'/access')) {
      assert.equal(r.recording_sha256,records.find(a=>a.trial===r.trial).recordingSHA256)
      assert.equal(current.get(r.vpath).provider,r.provider)
      assert.equal(current.get(r.vpath).role,'load')
    }
    const file = 'fixtures/T'+n+'/access.tsv'
    const bad = p=>p===file ? source(p).replace('yes','no') : source(p)
    assert.throws(()=>fromTables(bad,edition),/unreviewed/)
  }
})

test('each observed firing uses a matching path and three differences have no demonstrated launch', () => {
  const previous = new Map(forms('sim-84').meshes.trimEnd().split('\n').map(line=>{
    const form = JSON.parse(line)
    return [form.path,form]
  }))
  const before = audit(path=>encodeMesh(previous.get(path)))
  const {results,calls} = audit(path=>generated.get(path) ?? encodeMesh(previous.get(path)))
  const changed = results.filter((r,i)=>r.current!==before.results[i].current)
  assert.equal(changed.filter(q=>q.kind==='name').length,33)
  assert.equal(changed.filter(q=>q.kind==='numeric').length,1)
  assert.ok(changed.every(q=>q.current==='equal'))
  const remaining = results.filter(q=>['binding','parent','local'].includes(q.current))
  assert.deepEqual(remaining.map(p=>p.model.split('/')[2]).sort(),['url0306','xab1401','xes0205'])
  const shots = firingCoverage(results).filter(s=>s.kind==='launch' && +s.test.slice(1)<=245)
  assert.equal(shots.length,1648)
  assert.equal(new Set(shots.map(s=>s.pair)).size,171)
  assert.ok(shots.every(s=>s.current==='equal'))
  const live = calls.filter(q=>q.op==='weapon_projectile')
  assert.equal(live.length,129)
  assert.ok(live.every(q=>q.current==='equal'))
})
