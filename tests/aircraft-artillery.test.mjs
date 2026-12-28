import assert from 'node:assert/strict'
import test from 'node:test'
import { edition as forms } from '../spec/forms/editions.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { compile, fromTables, readReference } from '../spec/inventory/catalog.mjs'
import { audit } from '../spec/v2/weapons.mjs'
import { rotate, compose } from '../spec/v2/evaluate.mjs'
import { decode, ref, table, weaponModels } from './helpers/weapon-models.mjs'

const edition = 'sim-84'
const scale = {
  ual0111:.075, uel0111:.1, url0111:.18, xsl0111:.057, ual0304:.035, uel0304:.035,
  ura0304:.2, uea0304:.035, uaa0304:.15, xsa0304:.08, uaa0203:.25, uea0203:.08,
  ura0203:.2, xsa0203:.066, daa0206:.15, uaa0303:.2, xsa0303:.17, xaa0202:.058,
  dra0202:.08, xaa0305:.35, xra0305:.05, xsa0104:.05, xsa0202:.05,
}
const cases = Object.keys(scale)
const {generated,meshes,clips,position} = weaponModels(edition,cases)
const groups = [237,238,239,240]
const masks = groups.flatMap(n=>table('T'+n+'/controllers'))
const pairs = table('T239/paired')
const guns = table('T240/paired')
const f = Math.fround

function rackOrientation(primary,secondary) {
  const rest = meshes.get('dra0202')[8].rest.slice(3)
  let current = rest
  for (const reading of [primary,secondary]) {
    const [h,p] = decode(reading)
    current = compose([f(Math.cos(h/2)),0,f(Math.sin(h/2)),0],current)
    current = compose([f(Math.cos(-p/2)),f(Math.sin(-p/2)),0,0],current)
  }
  const axes = [[1,0,0],[0,1,0],[0,0,1]]
  const base = axes.map(v=>rotate(v,rest))
  const c = axes.map(v=>{
    const active = rotate(v,current)
    return base.map((axis,i)=>{
      const [x,y,z] = axis.map((a,j)=>f(a*active[j]))
      return i===0 ? f(f(x+y)+z) : f(f(y+z)+x)
    })
  })
  const trace = f(f(c[0][0]+c[1][1])+c[2][2])
  assert.ok(trace>0)
  const root = f(Math.sqrt(f(1+trace)))
  const factor = f(.5/root)
  const component = (i,j)=>f(f(c[i][j]-c[j][i])*factor)
  return [f(.5*root),component(1,2),component(2,0),component(0,1)]
}

function axes(yaw,elevation,values) {
  const [heading,pitch] = decode(values)
  return {yaw,elevation,heading,pitch}
}

function motion(unit,weapon,r) {
  if (unit==='dra0202' || unit==='ura0203') {
    const pair = pairs.find(p=>p.trial===r.trial && p.tick===r.tick && p.slot===r.slot)
    if (unit==='dra0202') {
      assert.equal(+pair.inputTick,+r.tick-1)
      return {slave:rackOrientation(pair.primary,pair.secondary)}
    }
    assert.equal(pair.primary,r.headingPitch)
    return {axes:[axes(2,null,pair.primary),axes(2,2,pair.secondary),axes(3,3,pair.left)]}
  }
  if (unit==='xra0305' && weapon==='1') {
    const slot = +r.slot-6
    const reading = r.secondary ?? guns.find(g=>g.tick===r.tick && g.slot===r.slot).secondary
    return {axes:[axes(2,null,r.headingPitch),axes(slot,slot,reading)],
      slider:slot,recoil:decode(r.recoilZ)[0]}
  }
  const time = r.seconds ? decode(r.seconds)[0]
    : unit==='uel0111' || unit==='uel0304' ? clips.get(unit).seconds : undefined
  const c = masks.find(m=>m.trial===r.trial && m.weapon===weapon)
  const aim = r.headingPitch==='-' ? {} : axes(+c.yaw,+c.pitch,r.headingPitch)
  return {...aim,time,slider:+c.rack,recoil:decode(r.recoilZ)[0]}
}

function check(unit,weapon,r) {
  const expected = unit+'/'+r.slot+' at '+r.tick
  const point = position(unit,+r.slot,scale[unit],decode(r.bodyXYZ_WXYZ),motion(unit,weapon,r))
  assert.deepEqual(point.xyz,decode(r.muzzleXYZ),expected)
  assert.deepEqual(point.forward,decode(r.signedForward),expected)
  if (r.predictedWXYZ) assert.deepEqual(point.rotation,decode(r.predictedWXYZ),expected)
  return point
}

for (const [n,count,aligned] of [[237,26,21],[238,68,68],[239,174,66],[240,219,202]]) {
  test('T'+n+' composes all measured firing points through the selected rack', () => {
    const rows = table('T'+n+'/launch')
    assert.equal(rows.length,count)
    let equal = 0
    const differentVelocity = []
    for (const r of rows) {
      const [unit,weapon] = r.declaration.split('/')
      assert.equal(meshes.get(unit)[r.slot].name,r.selector)
      const point = check(unit,weapon,r)
      const birth = decode(r.birthXYZ_WXYZ)
      assert.deepEqual(birth.slice(0,3),point.xyz)
      if (birth.slice(3).every((x,i)=>x===point.rotation[i])) equal++
      assert.deepEqual(decode(r.birthVelocity),[0,0,0])
      const next = decode(r.nextXYZ_WXYZ)
      const velocity = decode(r.nextVelocity)
      if (velocity.some((v,i)=>v!==f(next[i]-point.xyz[i]))) differentVelocity.push(unit)
      if (n===239) assert.equal(r.targetXYZ,r.birthTargetXYZ)
    }
    assert.deepEqual(differentVelocity,n===239 ? [
      'uaa0303','uaa0303','xsa0303','xsa0303',...Array(20).fill('xaa0202'),
    ] : [])
    assert.equal(equal,aligned)
  })
}

test('both openers and the reload retain all distinct observed action phases', ()=>{
  const rows = table('T237/transition')
  assert.equal(rows.length,78)
  for (const r of rows) {
    const clip = clips.get(r.trial)
    const t = decode(r.seconds)[0]
    const last = clip.frames-1
    assert.equal(Math.min(last,f(f(last/clip.seconds)*t)),decode(r.phase)[0])
    check(r.trial,'1',r)
  }
})

test('independent recoil and return between shots on two aircraft', ()=>{
  const bomber = table('T238/stroke')
  const dual = table('T240/stroke')
  assert.equal(bomber.length,32)
  assert.equal(dual.length,26)
  for (const r of bomber) check(r.trial,r.barrel==='3'?'3':'4',r)
  for (const r of dual) check(r.trial,'1',r)
})

test('only the five firing branches change on the mixed cargo and gun model', ()=>{
  const path = '/units/xsa0104/xsa0104_lod0.scm'
  const prior = forms('sim-83').meshes.trimEnd().split('\n').map(JSON.parse).find(r=>r.path===path)
  const next = forms(edition).meshes.trimEnd().split('\n').map(JSON.parse).find(r=>r.path===path)
  assert.equal(next.joints[7][1],4)
  assert.equal(next.joints[41][1],7)
  assert.deepEqual(next.joints.slice(8,36),prior.joints.slice(8,36))
  assert.equal(meshes.get('uaa0203').some(b=>b.name==='Turret_Barrel'),false)
})

test('read evidence retains the package winners and admits three new actions', () => {
  const catalog = name=>compile(ref,name)
  const before = catalog('sim-83'), after = catalog(edition)
  const files = c=>new Map([...c.files,...c.retained].map(e=>[e.vpath,e]))
  const old = files(before), current = files(after)
  assert.deepEqual([...current.keys()].filter(k=>!old.has(k)),[
    '/units/uel0111/uel0111_aopen01.sca','/units/uel0304/uel0304_aactivate.sca',
    '/units/xsl0111/xsl0111_areload.sca',
  ])
  const promoted = [...current].filter(([p,e])=>e.role==='load' && old.get(p)?.role==='stat')
  assert.deepEqual(promoted.map(([p])=>p),[
    '/projectiles/aaalightdisplacementautocannonmissile01/aaalightdisplacementautocannonmissile01_lod0.scm',
    '/projectiles/aaazealotmissile02/aaazealotmissile02_lod0.scm',
    '/projectiles/cifprotonbomb01/cifprotonbomb01_lod0.scm',
    '/projectiles/tifsmallyieldnuclearbomb01/tifsmallyieldnuclearbomb01_lod0.scm',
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

test('49 more named paths agree and the only remaining binding is the pointer', () => {
  const previous = new Map(forms('sim-83').meshes.trimEnd().split('\n').map(line=>{
    const form = JSON.parse(line)
    return [form.path,form]
  }))
  const before = audit(path=>encodeMesh(previous.get(path)))
  const {results,later,calls} = audit(path=>generated.get(path) ?? encodeMesh(previous.get(path)))
  const changed = results.filter((r,i)=>r.current!==before.results[i].current)
  assert.equal(changed.length,49)
  assert.deepEqual(new Set(changed.map(p=>p.model.split('/')[2])),new Set(cases))
  assert.ok(changed.every(r=>r.kind==='name' && r.current==='equal'))
  assert.deepEqual(later,before.later)
  assert.deepEqual(results.filter(r=>r.current==='binding').map(q=>q.model),['/units/url0306/url0306_lod0.scm'])
  const live = calls.filter(q=>q.op==='weapon_projectile')
  assert.equal(live.length,129)
  assert.ok(live.every(q=>q.current==='equal'))
})
