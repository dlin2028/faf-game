import assert from 'node:assert/strict'
import test from 'node:test'
import { sha256 } from '../tools/files.mjs'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'

const fixtures=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const groups=['fleetEast','fleetTurn'].map(name=>familyCases(name).map(generate))
const schedule=[
  'c75278006ded873b08c50d41ae2a785bb466be8937dbd4d1ed8b4d16abd35f36',
  'f8c7177e63f5e7958051af73155853f1abaf33713f2afdce21621f101b3ffd6b',
]

test('T485 separates the 28 in-range naval actors from the other ten untested weapon operations',()=>{
  const gaps=fixtures('T477/operations').filter(r=>r.untested.split(',').includes('weapons'))
  const units=fixtures('T306/capabilities').filter(r=>gaps.some(g=>g.id===r.id) &&
    r.variant==='base' && ['Sub','Water'].includes(r.layer) && r.categories.split(',').includes('MOBILE'))
  assert.equal(units.length,38)
  for(const [k,group] of groups.entries()){
    const seen=new Set()
    assert.equal(group.length,56)
    assert.equal(sha256(group.map(r=>r.job.digest).join('\n')),schedule[k])
    for(const [i,r] of group.entries()){
      const {job,script}=r
      const {actors:[actor],ground,submerged,probe}=job
      const source=units.find(u=>u.id===actor.id)
      assert.equal(submerged,source.layer==='Sub')
      assert.deepEqual(generate(job),r)
      assert.deepEqual([job.field,actor.x+actor.dx,actor.z,actor.dz,job.enemy],['beach',104,192,0,'uab0103'])
      assert.equal(Math.abs(actor.dx),24)
      assert.equal(probe,Boolean(i%2))
      if(probe)assert.deepEqual(job,{...group[i-1].job,probe,id:job.id,digest:job.digest})
      else seen.add(actor.id)
      assert.equal(script.includes("mark('runtime'"),probe)
      assert.equal(script.includes("sub and 'Sub'"),submerged)
      assert.equal(script.includes('GetCurrentTargetPos'),probe)
      assert.equal(ground.order>job.start && ground.order<38,true)
      if(!k)assert.deepEqual([job.start,actor.heading,ground.order],[8,90,10])
      else assert(actor.heading>=-60 && actor.heading<=60)
    }
    assert.equal(seen.size,28)
    assert.deepEqual(units.filter(s=>!seen.has(s.id)).map(s=>s.id),[
      'uas0102','uas0303','uas0304','uas0305','ues0304','urs0303','urs0304','xas0306','xes0205','xrs0205',
    ])
  }
})

test('T485 preserves the independent XES0307 torpedo route and slot 16 gun declaration',()=>{
  const {job}=groups[0].find(r=>r.job.actors[0].id==='xes0307')
  const mounts=job.actors[0].mounts
  const sockets=label=>mounts.find(m=>m.label===label).muzzles.map(m=>[m.selector,m.route.at(-1)])
  assert.deepEqual(sockets('TorpedoLeft01'),[
    ['Projectile01',10],['Projectile04',8],['Projectile02',9],['Projectile03',7],
  ])
  assert.deepEqual(sockets('PhalanxGun'),[['Front_Turret01_Muzzle01',16]])
  assert.throws(()=>generate({...job,submerged:true}))
  assert.throws(()=>generate({...job,ground:{...job.ground,order:11}}))
})

test('T485 validates the submerged attacker separately from the surface target and power supply',()=>{
  const {job}=groups[0].find(r=>r.job.submerged && !r.job.probe)
  const q=Math.fround(Math.SQRT1_2)
  const rows=[]
  const emit=(t,...fields)=>rows.push({tick:String(t),marker:fields.join('|')})
  emit(5,'spawn',1,job.power,1,24,16,124,1,0,0,0,1,2200)
  emit(5,'spawn',2,job.actors[0].id,1,80,8,192,q,0,q,0,1,800)
  emit(5,'layer',2,'Sub')
  emit(8,'spawn',9,job.enemy,2,104,12,192,1,0,0,0,1,3700)
  emit(8,'layer',9,'Water')
  emit(10,'attack',2,9)
  for(const t of job.health)emit(t,'health',2,9,3700,false,false)
  emit(199,'end')
  assert.equal(compareEvents(job,rows,rows).different,0)
  for(const [i,k,value] of [[0,5,'12'],[1,5,'12'],[2,2,'Water'],[3,5,'8'],[4,2,'Sub']]){
    const invalid=structuredClone(rows)
    invalid[i].marker=invalid[i].marker.split('|').with(k,value).join('|')
    assert.throws(()=>compareEvents(job,invalid,invalid))
  }
})
