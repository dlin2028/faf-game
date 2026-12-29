import test from 'node:test'
import assert from 'node:assert/strict'
import { airTargets } from '../tools/differential/air-targets.mjs'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'

const {decisions,cases} = airTargets()
const generateAll = source=>source.map(c=>generate(c).job)

test('T390 accounts for each deferred air mount and reaches 31 from the ground',()=>{
  const expected = table(new URL('../spec/reference/fixtures/T338/decisions.tsv',import.meta.url))
    .filter(r=>r.reason==='air-target')
  assert.equal(expected.length,121)
  assert.deepEqual(decisions.map(d=>[d.id,d.index,d.key,d.prior]),
    expected.map(r=>[r.id,+r.index0+1,r.key,r.prior]))
  const mounts = decisions.filter(r=>r.reason==='selected')
  assert.equal(mounts.length,31)
  assert.equal(mounts.filter(r=>r.prior==='-').length,28)
  const actors = generateAll(cases).filter(j=>!j.probe).flatMap(j=>j.actors)
  assert.equal(actors.length,28)
  assert.deepEqual(new Set(actors.map(a=>a.id)),new Set(mounts.map(r=>r.id)))
  for(const m of mounts) {
    const a = actors.find(a=>a.id===m.id)
    const gun = a.mounts[m.index-1]
    assert(gun.min<=20 && gun.max>=20 && gun.muzzles.length)
    assert(gun.muzzles.every(r=>r.route.length && r.route.every(i=>a.route.includes(i))))
  }
})

test('T390 reproduces the pilot and varies the plan without changing observer inputs',()=>{
  assert.equal(cases.length,20)
  assert.deepEqual(cases,[...familyCases('airPilot'),...familyCases('airRest')])
  assert.deepEqual(cases,familyCases('airTargets'))
  const [ordinary,probe]=cases.map(generate)
  assert.deepEqual([ordinary.job.digest,probe.job.digest],[
    'c8e53440ac1c182a973da06d9646e0034d21f42daaef51860257368572e494d3',
    '4573c0c129bb7cc98aea2159295bd900bd6dbd9e5420929b27573e9c46c08d9b'
  ])
  assert.match(ordinary.script,/IssueMove/)
  assert.doesNotMatch(ordinary.script,/GetCurrentTarget|CreateProjectileForWeapon|GetBoneCount/)
  assert.match(probe.script,/target:GetCurrentLayer\(\),a,b,c,q\[4\],q\[1\],q\[2\],q\[3\]/)
  assert.notDeepEqual(airTargets(391).cases.map(c=>c.actors),cases.map(c=>c.actors))
  for(const bad of [0,-1,1.5,0x100000000]) assert.throws(()=>airTargets(bad))
  for(const seed of [390,391,0xffffffff]) {
    const batch=generateAll(airTargets(seed).cases)
    for(let i=0;i<batch.length;i+=2) {
      const [a,b]=batch.slice(i,i+2)
      assert.deepEqual(a.actors,b.actors)
      assert(a.start>=18 && a.start<=26)
      assert.equal(a.start,b.start)
      assert.equal(a.enemy,'uea0107')
      assert(!a.probe && b.probe)
      assert.deepEqual(generate(a).job,a)
      assert.deepEqual(generate(b).job,b)
    }
  }
})

test('T390 rejects an intersecting target path even if the spawn is outside range',()=>{
  const base=cases[0]
  const [a,b]=base.actors
  // UEB2104 has radius 44. The other aircraft starts 62 units to its right.
  // The nearest approach is sqrt(38^2+16^2), inside the protected radius.
  assert.throws(()=>generate({...base,actors:[a,{...b,x:a.x+50,dx:12}]}),/another target/)
  assert.throws(()=>generate({...base,actors:[{...a,dx:15}]}),/crossing/)
  assert.throws(()=>generate({...base,air:false}),/air firing/)
})
