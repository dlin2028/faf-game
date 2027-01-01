import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'

const rows=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const directPanel=new Set(rows('T704/flight').map(r=>r.id))
const panels=[
  {
    suite:'T704',family:'strikeDirect',inventory:'T674',category:'Direct Fire',
    pilot:'ura0401',target:'uab0101',offset:[16,0],mounts:14,slots:61,pathsSeen:23,
    callsSeen:977,births:973,entries:96868,markers:41684,
    empty:[['ura0401',2,39],['xaa0305',1,276],['xaa0305',1,278],['xaa0305',1,280]]
  },
  {
    suite:'T707',family:'strikeIntercept',inventory:'T684',category:'Anti Air',
    pilot:'uaa0104',target:'uea0107',offset:[12,-16],mounts:15,slots:31,pathsSeen:15,
    callsSeen:280,births:279,entries:82242,markers:11374,empty:[['xaa0202',1,52]]
  }
]

for(const panel of panels){
  const {suite,family,inventory,category,pilot,target,offset,mounts,slots,pathsSeen,
    callsSeen,births,entries,markers,empty}=panel
  const intercept=suite==='T707'
  const evidence=name=>rows(suite+'/'+name)
  const plans=[...familyCases(family+'Pilot'),...familyCases(family)]
  const shots=evidence('launches'),poses=new Map(evidence('poses').map(r=>[r.ref,r]))
  const sum=(list,k)=>list.reduce((s,r)=>s+Number(r[k]),0)

  test(suite+' selects the uncovered airborne mounts and preserves the recorded order',()=>{
    const untested=new Set(rows(inventory+'/operations').filter(r=>
      ['targeting','weapons','movement'].every(k=>r.untested.split(',').includes(k))).map(r=>r.id))
    const aircraft=new Set(rows('T306/capabilities').filter(r=>
      r.variant==='base'&&r.motion==='RULEUMT_Air'&&untested.has(r.id)&&(!intercept||!directPanel.has(r.id))).map(r=>r.id))
    const expected=rows('T306/weapons').filter(r=>aircraft.has(r.id)&&r.hasProjectile==='1'&&
      r.category===category).map(r=>[r.id,+r.index0+1,r.label])
    const pins=evidence('inputs'),actual=[]
    assert.equal(plans.length,20)
    assert.equal(plans[0].actors[0].id,pilot)
    assert.equal(pins.length,plans.length)
    for(const [i,plan]of plans.entries()){
      const {job}=generate(plan),a=job.actors[0]
      assert.deepEqual([job.id,job.digest],[pins[i].id,pins[i].script])
      assert.equal(pins[i].referenceActions,pins[i].candidateActions)
      assert.deepEqual(generate(job).job,job)
      assert.deepEqual([job.probe,job.seed,job.field,job.enemy,job.start,job.ground.order,job.cap],
        [!!(i%2),+suite.slice(1),'flat',target,8,10,400])
      assert.deepEqual([a.x,a.z,a.dx,a.dz,a.heading],[64,96,...offset,90])
      if(job.probe) for(const m of job.strike.weapons)actual.push([a.id,m.index,m.label])
    }
    assert.equal(actual.length,mounts)
    assert.deepEqual(actual.sort(),expected.sort())
    const {job}=generate(plans[1])
    assert.throws(()=>generate({...job,actors:[{...job.actors[0],dx:17}]}))
    assert.throws(()=>generate({...job,ground:{...job.ground,order:11}}))
    assert.throws(()=>generate({...job,strike:{...job.strike,weapons:job.strike.weapons.toReversed()}}))
  })

  test(suite+' ties each birth to its selected parent chain and keeps empty requests',()=>{
    const parents=new Map(evidence('parents').map(r=>[r.unit+'/'+r.slot,r]))
    const paths=evidence('paths')
    assert.equal(parents.size,slots)
    assert.equal(paths.length,pathsSeen)
    const calls=Map.groupBy(shots,s=>[s.id,s.mount,s.selector].join('/'))
    assert.equal(calls.size,paths.length)
    for(const p of paths){
      const route=p.path.split('/')
      let previous='-1'
      for(const slot of route){
        const r=parents.get(p.id+'/'+slot)
        assert.equal(r.parent,previous)
        assert.match(r.rest_XYZ_WXYZ_scaled,/^[a-f0-9]{8}( [a-f0-9]{8}){6}$/)
        previous=slot
      }
      const fired=calls.get([p.id,p.index,p.selector].join('/'))
      assert.deepEqual([fired.length,sum(fired,'intended')],[+p.calls,+p.births])
      assert(+p.births>0)
      for(const s of fired){
        assert.equal(s.before,s.after)
        const ref=poses.get(s.before)
        assert.equal(ref.path,p.path)
        assert.equal(s.slot,previous)
        assert.equal(s.muzzle,s.atSlot)
        assert.equal(ref.points.split('/').at(-1).slice(0,24),s.muzzle)
        if(s.projectile==='-'){
          if(intercept)assert.deepEqual([s.layer,s.frame,s.target],['-','-','-'])
          assert.deepEqual([s.victim,s.aim,s.intended,s.birth],['-1','-','0','-'])
        }else{
          assert.equal(s.victim,s.expected)
          assert.equal(s.intended,'1')
          assert.match(s.birth,/^[a-f0-9]{56}0{24}$/)
          assert.equal(s.birth.slice(0,24),s.muzzle)
        }
      }
    }
    assert.equal(shots.length,callsSeen)
    assert.equal(sum(shots,'intended'),births)
    assert.deepEqual(shots.filter(s=>s.projectile==='-').map(s=>[s.id,+s.mount,+s.tick]),
      empty)
  })

  test(suite+' separates played output from later reader differences',()=>{
    const trials=evidence('comparisons'),air=evidence('flight')
    assert.deepEqual(trials.map(r=>r.id),plans.map(r=>r.id))
    assert(trials.every(t=>t.live==='1'&&t.events==='1'&&t.strict==='0'&&
      t.tail.split(',').every(k=>+k.split('/')[1]>400)))
    assert.deepEqual(['states','views','checks','stored','entries','markers'].map(k=>sum(trials,k)),
      [8020,8020,180,180,entries,markers])
    assert.equal(air.length,10)
    assert(air.every(r=>r.firstMoved==='12'&&r.matched==='movement,targeting,weapons'&&
      r.damaged==='1'&&r.proved===r.births&&r.other==='0'))
  })
}

test('T707 keeps the moving body, root and requested aim distinct as the target lands',()=>{
  const target=rows('T707/parents').filter(r=>r.unit==='uea0107')
  assert.deepEqual(target.map(r=>[r.slot,r.parent,r.clip_group_channel]),[['0','-1','121:rest']])
  const poses=new Map(rows('T707/poses').map(t=>[t.ref,t]))
  const shots=rows('T707/launches').filter(r=>r.projectile!=='-')
  assert.deepEqual(['Air','Land'].map(layer=>shots.filter(r=>r.layer===layer).length),[88,191])
  assert.equal(new Set(shots.map(s=>s.frame)).size,27)
  const byMount=Map.groupBy(shots,s=>s.id+'/'+s.mount)
  assert.equal(byMount.size,15)
  for(const group of byMount.values()){
    assert.equal(group[0].layer,'Air')
    const landed=group.findIndex(s=>s.layer==='Land')
    if(landed>=0)assert(group.slice(landed).every(s=>s.layer==='Land'))
  }
  for(const s of shots){
    const target=poses.get(s.target)
    assert.equal(target.path,'0')
    assert.equal(target.body,s.frame)
    assert(Buffer.from(s.frame,'hex').readFloatBE()<76)
    assert.match(s.aim,/^[a-f0-9]{24}$/)
    assert.equal(new Set([s.aim,s.frame.slice(0,24),target.points.slice(0,24)]).size,3)
  }
  const plan=familyCases('strikeInterceptPilot')[1],job=generate(plan).job
  assert.deepEqual(job.ground.slots,[])
  assert.throws(()=>generate({...job,air:false}))
  assert.throws(()=>generate({...job,actors:[{...job.actors[0],dz:16}]}))
})
