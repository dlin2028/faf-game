import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'

const fixture=name=>table(new URL('../spec/reference/fixtures/T485/'+name+'.tsv',import.meta.url))
const trials=fixture('trials'), fleet=fixture('fleet'), calls=fixture('launches')
const jobs=new Map(['fleetEast','fleetTurn'].flatMap(name=>familyCases(name).map(generate))
  .map(({job})=>[job.id,job]))
const sum=(rows,key)=>rows.reduce((total,r)=>total+Number(r[key]),0)
const words=(field,n)=>{
  const values=field.split(' ')
  assert.equal(values.length,n)
  for(const word of values)assert.match(word,/^[0-9a-f]{8}$/)
  return values
}

test('T485 binds both arms to their generated scripts and separates reader tails',()=>{
  assert.equal(trials.length,112)
  assert.deepEqual(new Set(trials.map(t=>t.case)),new Set(jobs.keys()))
  for(const t of trials){
    const j=jobs.get(t.case)
    assert.equal(j.digest,t.scriptSHA256)
    assert.equal(+t.state,j.cap+1)
    assert.equal(t.state,t.views)
    assert.equal(+t.checks,5)
    assert.equal(+t.points>0,j.probe)
    assert.equal(t.strict==='true',t.firstTail==='-')
    assert.equal(t.strict==='true',+t.viewTailRows + +t.entryTailRows===0)
    if(t.firstTail!=='-')assert(+t.firstTail>j.cap)
  }
  assert.equal(trials.filter(t=>t.strict==='true').length,2)
  assert.deepEqual(['state','checks','entries','markers','points','viewTailRows','entryTailRows']
    .map(k=>sum(trials,k)),[22512,560,335352,48640,39329,789,9256])
  assert.equal(fleet.filter(f=>f.neutral==='true').length,56)
  assert.equal(fleet.filter(f=>f.damaged==='true').length,54)
  assert.equal(fleet.filter(f=>f.deadBy198==='true').length,24)
  assert.equal(fleet.filter(f=>f.gone==='true').length,21)
})

test('T485 resolves ordered named launches on actual firing mounts and keeps null returns',()=>{
  const observed=[],empty=[],untargeted=[]
  for(const [d,name] of ['east','turn'].entries()){
    const group=fleet.filter(f=>f.label.startsWith(name+'-'))
    const mounts=new Set()
    assert.equal(new Set(group.map(f=>f.unit)).size,28)
    assert.equal(sum(group,'runtime'),105)
    assert.equal(sum(group,'launch'),[468,446][d])
    for(const f of group){
      const id='fire-fleet-'+name+'-'+f.unit+'-p'
      const job=jobs.get(id), actor=job.actors[0]
      assert.equal(job.submerged,f.source==='Sub')
      assert.equal(f.target,'Water')
      const list=calls.filter(c=>c.case===id)
      assert.equal(list.length,+f.launch)
      assert.equal(list.length,+f.muzzleEqualsSlotXYZ)
      assert.equal(list.filter(c=>c.shot!=='-').length,+f.birth)
      assert.equal(new Set(list.map(c=>c.mount)).size,+f.active)
      for(const [i,c] of list.entries()){
        assert.equal(+c.call,i+1)
        assert(+c.tick>=(i?+list[i-1].tick:job.ground.order)&&+c.tick<=job.cap)
        mounts.add(f.unit+'/'+c.mount)
        const mount=actor.mounts.find(m=>m.index===+c.mount)
        assert(mount.muzzles.some(m=>m.selector===c.selector&&m.route.at(-1)===+c.slot))
        words(c.actorXYZ_WXYZ,7)
        words(c.forwardXYZ,3)
        const muzzle=words(c.muzzleXYZ,3)
        if(c.shot==='-'){
          assert.deepEqual([c.target,c.aimXYZ,c.shotXYZ_WXYZ_V],['-1','-','-'])
          empty.push([name,f.unit,+c.tick,+c.call,+c.mount,c.selector])
        }else{
          if(c.target==='-1'){
            assert.equal(c.aimXYZ,'-')
            untargeted.push([name,f.unit,+c.tick,+c.call,+c.mount,c.selector])
          }else{
            assert.equal(c.target,'1048577')
            words(c.aimXYZ,3)
          }
          assert.deepEqual(words(c.shotXYZ_WXYZ_V,10).slice(0,3),muzzle)
        }
      }
      if(f.unit==='xes0307')assert.deepEqual(list.map(c=>[+c.mount,c.selector,+c.slot]),[
        [3,'Projectile01',10],[3,'Projectile04',8],[3,'Projectile02',9],[3,'Projectile03',7],
      ])
    }
    assert.equal(mounts.size,42)
    observed.push(mounts)
  }
  assert.equal(calls.length,914)
  assert.deepEqual(observed[0],observed[1])
  assert.deepEqual(untargeted,[['east','uas0302',81,5,1,'Turret_Front_Muzzle']])
  assert.deepEqual(empty,[
    ['east','xss0304',146,12,1,'Projectile01'],['turn','xss0304',151,12,1,'Projectile01'],
  ])
})
