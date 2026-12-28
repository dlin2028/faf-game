import assert from 'node:assert/strict'
import test from 'node:test'
import { edition as forms } from '../spec/forms/editions.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { compile, fromTables, readReference } from '../spec/inventory/catalog.mjs'
import { audit } from '../spec/v2/weapons.mjs'
import { decode, ref, table, weaponModels } from './helpers/weapon-models.mjs'

const edition = 'sim-83'
const scale = {
  dal0310:.06, uaa0310:.04, uab4201:.05, ual0202:.1, ueb4201:.15, ura0401:.2,
  urb4201:.1, url0202:.15, xes0307:.085, xsa0402:.05, xsb2301:.06, xsb4201:.05,
  xsl0203:.05, xss0202:.05,
}
const cases = Object.keys(scale)
const {generated,meshes,clips,position} = weaponModels(edition,cases)
const masks = [232,234].flatMap(n=>table('T'+n+'/controllers'))
const f = Math.fround

function checkSocket(unit,slot,sample,mask) {
  const body = decode(sample.bodyXYZ_WXYZ)
  const [heading,pitch] = sample.headingPitch==='-' ? [] : decode(sample.headingPitch)
  const settings = {heading,pitch,...mask}
  const point = position(unit,+slot,scale[unit],body,settings)
  const label = unit+'/'+slot+' at '+sample.tick
  assert.deepEqual(point.xyz,decode(sample.muzzleXYZ),label)
  assert.deepEqual(point.forward,decode(sample.signedForward),label)
  if (sample.predictedWXYZ) assert.deepEqual(point.rotation,decode(sample.predictedWXYZ),label)
  return point
}

function controller(r) {
  const [unit,weapon] = r.declaration.split('/')
  if (unit==='uab4201') return {time:3}
  if (r.headingPitch==='-') return {}
  if (unit==='xss0202') return {yaw:+weapon-1,elevation:+weapon+2}
  if (unit==='ueb4201') return {yaw:1,elevation:3}
  if (unit==='xsb4201') return {yaw:1,elevation:2,slider:2,recoil:decode(r.recoilZ)[0]}
  const c = masks.find(m=>m.trial===r.trial && m.weapon===weapon)
  assert.equal(c.aimPriority,'10')
  return {yaw:+c.yaw,elevation:+c.pitch,slider:+c.rack,recoil:decode(r.recoilZ)[0]}
}

for (const [n,count,aligned] of [[232,75,21],[233,5,5],[234,67,67],[235,62,50]]) {
  test('T'+n+' recreates each launch including secondary exits', () => {
    const shots = table('T'+n+'/launch')
    assert.equal(shots.length,count)
    let same = 0
    for (const r of shots) {
      const unit = r.declaration.split('/')[0]
      assert.equal(meshes.get(unit)[r.slot].name,r.selector)
      const point = checkSocket(unit,r.slot,r,controller(r))
      const birth = decode(r.birthXYZ_WXYZ)
      assert.deepEqual(birth.slice(0,3),point.xyz)
      if (birth.slice(3).every((v,i)=>v===point.rotation[i])) same++
      assert.deepEqual(decode(r.birthVelocity),[0,0,0])
      assert.equal(decode(r.nextVelocity).length,3)
    }
    assert.equal(same,aligned)
  })
}

function normalized(q) {
  const sum = q.reduce((total,v)=>f(total+f(v*v)),0)
  const factor = f(1/f(Math.sqrt(sum)))
  return q.map(v=>f(v*factor))
}

test('the poll before each of 170 beam impacts supplies the live origin', () => {
  const rows = [...table('T233/impacts'),...table('T236/impacts')]
  assert.equal(rows.length,170)
  for (const r of rows) {
    const unit = r.trial==='uaa0310edge' ? 'uaa0310' : r.trial
    const mask = unit==='uaa0310' ? {} : {
      yaw:1,elevation:3,slider:unit==='xsb2301'?3:undefined,recoil:decode(r.sliderZ)[0],
    }
    const point = checkSocket(unit,r.slot,r,mask)
    assert.deepEqual([...point.xyz,...normalized(point.rotation)],decode(r.beamXYZ_WXYZ))
  }
  const edge = rows.filter(r=>r.trial==='uaa0310edge')
  assert.equal(edge.length,51)
  assert.equal(edge.filter(r=>r.kind==='Unit').length,22)
  assert.equal(decode(edge[0].muzzleXYZ)[0],2.783033609390259)
  const central = rows.filter(r=>r.trial==='uaa0310')
  assert.equal(central.length,51)
  const previous = weaponModels('sim-82',['uaa0310'])
  const missed = list=>list.filter(r=>{
    const {xyz} = previous.position('uaa0310',13,.04,decode(r.bodyXYZ_WXYZ),{})
    return xyz.some((x,i)=>x!==decode(r.muzzleXYZ)[i])
  })
  assert.equal(missed(central).length,0)
  assert.equal(missed(edge).length,51)
})

test('aircraft landing applies the contribution after the last launch', () => {
  const action = clips.get('ura0401')
  assert.equal(action.frames,171)
  assert.equal(action.tracks.length,21)
  const rows = table('T232/landing')
  assert.deepEqual(rows.map(r=>+r.tick),[89,90,91,100,110])
  for (const r of rows) {
    const time = +r.tick===89 ? undefined : decode(r.seconds)[0]
    checkSocket('ura0401',38,r,{time,yaw:23,elevation:23})
  }
  assert.equal(table('T232/clock').filter(r=>+r.contributingSlots===21).length,21)
})

test('the opening spans one advance in each direction', () => {
  const action = clips.get('uab4201')
  assert.equal(action.frames,91)
  assert.equal(action.tracks.length,3)
  const rows = table('T233/opening')
  assert.deepEqual(rows.map(r=>r.seconds),['-','3','3','3','0','0'])
  for (const r of rows) checkSocket('uab4201',4,{...r,headingPitch:'-'},{
    time:r.seconds==='-'?undefined:+r.seconds,
  })
})

test('mobile recoil preserves the forward stroke on XSL0203', () => {
  const rows = table('T234/recoil')
  for (const c of masks.filter(m=>m.sliderPriority==='11')) {
    const stroke = decode(c.recoilModelZ)[0]
    const factor = f(scale[c.shooter])
    const samples = rows.filter(r=>r.trial===c.trial)
    assert.ok(samples.length>2)
    const step = decode(c.stepScaled)[0]
    assert.equal(f(f(decode(c.returnSpeed)[0]*f(.1))*factor),step)
    let x = 0
    for (const [age,sample] of samples.entries()) {
      if (age===1) x = f(stroke*factor)
      if (age>1) x = x>0 ? Math.max(0,f(x-step)) : Math.min(0,f(x+step))
      assert.equal(x,decode(sample.scaledZ)[0],c.trial+' '+age)
    }
    assert.equal(x,0)
  }
})

test('the pointer has a target and eight calls but no projectile launch', () => {
  const [row] = table('T234/pointer')
  assert.equal(+row.selectedReadySamples,145)
  assert.equal(row.callbackTicks.split(',').length,8)
  assert.equal(row.muzzleCreatorPresent,'false')
  assert.equal(+row.launches,0)
  assert.equal(table('T234/launch').filter(r=>r.trial===row.trial).length,0)
  assert.ok(!generated.has('/units/url0306/url0306_lod0.scm'))
})

test('read evidence retains the package winners and admits two new actions', () => {
  const catalog = name=>compile(ref,name)
  const before = catalog('sim-82'), after = catalog(edition)
  const files = c=>new Map([...c.files,...c.retained].map(e=>[e.vpath,e]))
  const old = files(before), current = files(after)
  assert.deepEqual([...current.keys()].filter(k=>!old.has(k)),[
    '/units/uab4201/uab4201_aopen.sca','/units/ura0401/ura0401_aland.sca',
  ])
  const promoted = [...current].filter(([p,e])=>e.role==='load' && old.get(p)?.role==='stat')
  assert.deepEqual(promoted.map(([p])=>p),[
    '/projectiles/aandepthcharge01/aandepthcharge01_lod0.scm',
    '/projectiles/shieldcollider/shieldcollider_lod0.scm',
  ])
  const source = readReference(ref)
  for (const n of [232,233,234,235,236]) {
    const records = table('T'+n+'/admissions')
    for (const r of records) {
      assert.equal(r.status,'0,0')
      assert.equal(+r.registry,5334)
    }
    if (n===236) continue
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

test('32 more named paths agree and the only remaining binding is the pointer', () => {
  const previous = new Map(forms('sim-82').meshes.trimEnd().split('\n').map(line=>{
    const form = JSON.parse(line)
    return [form.path,form]
  }))
  const before = audit(path=>encodeMesh(previous.get(path)))
  const {results,later,calls} = audit(path=>generated.get(path) ?? encodeMesh(previous.get(path)))
  const changed = results.filter((r,i)=>r.current!==before.results[i].current)
  assert.equal(changed.length,32)
  assert.deepEqual(new Set(changed.map(p=>p.model.split('/')[2])),new Set(cases))
  assert.ok(changed.every(r=>r.kind==='name' && r.current==='equal'))
  assert.deepEqual(later,before.later)
  assert.deepEqual(results.filter(r=>r.current==='binding').map(q=>q.model),['/units/url0306/url0306_lod0.scm'])
  const live = calls.filter(q=>q.op==='weapon_projectile')
  assert.equal(live.length,129)
  assert.ok(live.every(q=>q.current==='equal'))
})
