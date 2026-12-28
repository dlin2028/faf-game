import assert from 'node:assert/strict'
import test from 'node:test'
import { edition as forms } from '../spec/forms/editions.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { compile, fromTables, readReference } from '../spec/inventory/catalog.mjs'
import { audit } from '../spec/v2/weapons.mjs'
import { decode, ref, table, weaponModels } from './helpers/weapon-models.mjs'

const edition = 'sim-82'
const profiles = {
  uaa0102:[228,.1,30,0], ura0102:[228,.06,36,0], xsa0102:[228,.05,18,0],
  xra0105:[228,.04,55,55], ura0103:[228,.1,12,12], uaa0103:[228,.125,2,2],
  uea0103:[228,.125,8,8], xsa0103:[228,.12,2,2],
  ues0203:[229,.05,22,22], urs0203:[229,.05,44,44], uas0102:[229,.06,27,27],
  urs0103:[229,.09,45,20], xss0103:[229,.05,66,24],
  xsl0103:[230,.075,6,0], xsl0201:[230,.063,11,11], ueb2204:[231,.15,7,0],
}
const cases = Object.keys(profiles)
const {generated,meshes,position} = weaponModels(edition,cases)
const inputs = [228,229,230,231]
const controllers = [229,231].flatMap(n=>table('T'+n+'/controllers'))
const launches = new Map(inputs.map(n=>[n,table('T'+n+'/launch')]))

function controls(n,r) {
  const [unit,weapon,rack] = r.declaration.split('/')
  const [recoil] = decode(r.recoilZ)
  if (r.headingPitch==='-') return {}
  const [heading,pitch] = decode(r.headingPitch)
  if (n===228) return {heading,pitch,yaw:+r.slot,elevation:+r.slot}
  if (n===230) return {heading,pitch,yaw:1,elevation:unit==='xsl0103'?1:2,slider:2,recoil}
  const c = controllers.find(a=>a.trial===r.trial && a.weapon===weapon)
  assert.equal(c.aimPriority,'10')
  const slides = c.rack.split(',')
  const slider = c.sliderPriority==='11' ? Number(slides.length===1 ? slides[0] : slides[rack-1]) : undefined
  return {heading,pitch,yaw:+c.yaw,elevation:+c.pitch,slider,recoil}
}

for (const [unit,[n,scale,count,sameRotation]] of Object.entries(profiles)) {
  test(unit+' reproduces the fired socket and projectile origin', () => {
    const shots = launches.get(n).filter(r=>r.declaration.startsWith(unit+'/'))
    assert.equal(shots.length,count)
    let aligned = 0
    for (const r of shots) {
      const label = r.trial+' '+r.tick+' '+r.declaration
      const point = position(unit,+r.slot,scale,decode(r.bodyXYZ_WXYZ),controls(n,r))
      assert.equal(meshes.get(unit)[r.slot].name,r.selector)
      assert.deepEqual(point.xyz,decode(r.muzzleXYZ),label)
      assert.deepEqual(point.forward,decode(r.signedForward),label)
      assert.deepEqual(point.rotation,decode(r.predictedWXYZ),label)
      const birth = decode(r.birthXYZ_WXYZ)
      assert.deepEqual(birth.slice(0,3),point.xyz,label)
      assert.deepEqual(decode(r.birthVelocity),[0,0,0])
      if (birth.slice(3).every((v,i)=>v===point.rotation[i])) aligned++
    }
    assert.equal(aligned,sameRotation)
  })
}

test('salvos preserve repeated, interleaved and reversed rack order', () => {
  const shots = [...launches.values()].flat()
  const slots = trial=>shots.filter(r=>r.trial===trial).map(r=>+r.slot)
  assert.deepEqual(slots('ura0103'),Array(2).fill([8,4,7,3,6,2]).flat())
  assert.deepEqual(slots('uaa0102'),Array(15).fill([2,1]).flat())
  assert.deepEqual(slots('ura0102'),Array(18).fill([1,3]).flat())
  assert.deepEqual(slots('ueb2204'),[6,7,6,7,6,7,6])
  assert.deepEqual(slots('urs0103air').slice(0,20),Array(5).fill([15,14,13,12]).flat())
  const bombs = shots.filter(r=>r.trial==='uea0103')
  for (const [i,r] of bombs.entries()) {
    if (i%4===0) assert.equal(r.birthTargetXYZ,r.targetXYZ)
    else assert.deepEqual(decode(r.birthTargetXYZ),[116,16,96])
  }
})

test('recoil recovers each rack separately and retains the short residual displacement', () => {
  const f = Math.fround
  for (const n of [229,231]) {
    const rows = table('T'+n+'/recoil')
    for (const c of controllers.filter(c=>c.sliderPriority==='11' && profiles[c.shooter][0]===n)) {
      for (const rack of c.rack.split(',')) {
        const ages = rows.filter(r=>r.trial===c.trial && r.weapon===c.weapon && r.rack===rack)
        const scale = f(profiles[c.shooter][1])
        const [start,speed,step] = [c.recoilModelZ,c.returnSpeed,c.stepScaled].map(x=>decode(x)[0])
        assert.equal(f(f(speed*f(.1))*scale),step)
        let z = 0
        for (const [i,row] of ages.entries()) {
          assert.equal(+row.age,i)
          if (i===1) z = f(start*scale)
          if (i>1) z = Math.min(0,f(z+step))
          assert.equal(decode(row.scaledZ)[0],z,c.trial+' '+rack+' '+i)
        }
        assert.ok(ages.length>2)
        assert.equal(z,0)
      }
    }
  }
  const residual = launches.get(229).find(r=>r.trial==='urs0103air' && +r.tick===29)
  assert.equal(residual.recoilZ,'b0000000')
})

test('only five previously unconfirmed projectile files gain load status', () => {
  const inventory = name=>new Map(compile(ref,name).files.map(e=>[e.vpath,e]))
  const before = inventory('sim-81'), after = inventory(edition)
  assert.deepEqual([...before.keys()],[...after.keys()])
  const promotions = [...after].filter(([path,e])=>e.role==='load' && before.get(path).role==='stat')
  assert.deepEqual(promotions.map(([,e])=>e.promotion).sort(),['T228','T228','T229','T229','T229'])
  assert.ok(promotions.every(([path])=>path.startsWith('/projectiles/')))
  const source = readReference(ref)
  for (const n of inputs) {
    const admissions = table('T'+n+'/admissions')
    for (const r of admissions) {
      assert.equal(r.status,'0,0')
      assert.equal(+r.registry,5334)
      assert.equal(+r.states,n===229 ? (r.trial.endsWith('0203') ? 181 : 131) : 221)
    }
    if (n===230) continue
    const path = 'fixtures/T'+n+'/access.tsv'
    for (const row of table('T'+n+'/access')) {
      assert.equal(row.recording_sha256,admissions.find(a=>a.trial===row.trial).recordingSHA256)
      assert.equal(after.get(row.vpath).role,'load')
    }
    const bad = p=>p===path ? source(p).replace('yes','no') : source(p)
    assert.throws(()=>fromTables(bad,edition),/unreviewed/)
  }
})

test('the roster gains 36 matching launch paths and clears all 94 T16 signatures', () => {
  const models = name=>new Map(forms(name).meshes.trimEnd().split('\n').map(line=>{
    const form = JSON.parse(line)
    return [form.path,form]
  }))
  const previous = models('sim-81')
  const before = audit(path=>encodeMesh(previous.get(path)))
  const {results,later,calls} = audit(path=>generated.get(path) ?? encodeMesh(previous.get(path)))
  const changed = results.filter((r,i)=>r.current!==before.results[i].current)
  assert.equal(changed.length,36)
  assert.deepEqual(new Set(changed.map(p=>p.model.split('/')[2])),new Set(cases))
  assert.ok(changed.every(r=>r.kind==='name' && r.current==='equal'))
  assert.deepEqual(later,before.later)
  const live = calls.filter(q=>q.test==='T16' && q.op==='weapon_projectile')
  assert.equal(live.length,94)
  assert.ok(live.every(q=>q.current==='equal'))
  assert.equal(generated.size,16)
})
