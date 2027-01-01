import test from 'node:test'
import assert from 'node:assert/strict'
import { generate, familyCases, table } from '../tools/differential/cases.mjs'

const rows=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const near=name=>rows('T711/'+name)
const plans=['fleetInterceptPilot','fleetIntercept','fleetInterceptReverse'].flatMap(familyCases)
const trials=near('trials'),shots=near('shots'),paths=near('paths')
const sum=k=>trials.reduce((n,t)=>n+Number(t[k]),0)

test('T711 selects water anti-air ships and reproduces all eight crossing scripts',()=>{
  const gaps=new Set(rows('T684/operations').filter(r=>r.untested.split(',').includes('weapons')).map(r=>r.id))
  const hulls=rows('T306/capabilities').filter(r=>r.variant==='base'&&r.motion==='RULEUMT_Water'&&
    r.layer==='Water'&&gaps.has(r.id))
  const weapons=rows('T306/weapons').filter(w=>hulls.some(h=>h.id===w.id)&&w.manual==='0'&&
    w.category==='Anti Air'&&w.hasProjectile==='1'&&w.firingLayers.split(',').includes('Water>Air'))
  const selected=[...new Set(weapons.map(r=>r.id))].sort()
  assert.deepEqual(selected,['uas0102','uas0303','urs0303'])
  assert.deepEqual(plans.map(p=>p.actors[0].id),[...selected,'urs0303'].flatMap(id=>[id,id]))
  for(const [i,p] of plans.entries()){
    const {job:j}=generate(p),a=j.actors[0]
    assert.deepEqual(generate(j).job,j)
    assert.deepEqual([j.id,j.digest],[trials[i].id,trials[i].script])
    assert.deepEqual([a.x,a.z,a.dx,a.dz,a.heading],[80,192,12,-16,i<6?90:-90])
    assert.deepEqual([j.seed,j.field,j.probe,j.start,j.ground.order,j.cap,j.enemy],
      [711,'beach',!!(i%2),8,10,400,'uea0107'])
    assert(j.air&&j.coastal)
    for(const change of [{air:false},{coastal:false},{field:'flat'},{start:9},
      {actors:[{...a,dx:-12}]},{actors:[{...a,heading:-a.heading}]}])
      assert.throws(()=>generate({...j,...change}))
  }
  assert.equal(trials.length,8)
  assert(trials.every(t=>t.live==='1'&&t.strict==='0'&&t.actions==='121#1'&&
    t.tail.split(',').every(r=>Number(r.split('/')[1])>400)))
  assert.deepEqual(['states','views','entries','checks','stored','events'].map(sum),
    [3208,3208,49136,72,72,2874])
})

test('T711 distinguishes two equal weapon labels and follows actual launch order on both sides',()=>{
  const key=r=>[r.unit,r.heading,r.index??r.mount,r.selector].join('/')
  const unique=r=>[r.unit,r.index,r.selector].join('/')
  const launches=Map.groupBy(shots,key)
  const aa=paths.filter(p=>p.category==='Anti Air')
  const names=new Set(aa.map(unique)),mounts=new Set(aa.map(p=>p.unit+'/'+p.index))
  assert.deepEqual([mounts.size,names.size,launches.size],[7,19,21])
  assert.deepEqual(new Set(aa.filter(p=>+p.births>0).map(unique)),names)
  assert.equal(aa.filter(p=>p.heading==='90'&&p.births==='0').length,8)
  const defenses=paths.filter(p=>p.category!=='Anti Air')
  assert.deepEqual([...new Set(defenses.map(p=>p.label))].sort(),['AntiMissile','RedirectMissile'])
  assert(defenses.every(p=>p.bound==='true'&&p.calls==='0'))
  const sequence=(unit,h)=>shots.filter(s=>s.unit===unit&&+s.heading===h).map(s=>[s.tick,s.mount,s.slot].join('/'))
  assert.deepEqual(sequence('uas0303',90),['13/2/16','19/1/15','23/2/16'])
  assert.deepEqual(sequence('urs0303',90),
    ['17/3/25','17/4/21','22/3/26','22/4/24','27/3/27','27/4/22','32/3/28','32/4/23'])
  assert.deepEqual(sequence('urs0303',-90),
    ['14/1/33','14/2/29','19/1/34','19/2/30','24/1/35','24/2/31','28/3/25','29/1/36','29/2/32','29/4/21'])
  const parents=new Map(near('parents').map(p=>[p.unit+'/'+p.slot,p]))
  const poses=new Map(near('poses').map(p=>[p.ref,p]))
  assert.equal(parents.size,40)
  assert.equal(shots.length,48)
  for(const p of paths){
    const group=launches.get(key(p))??[]
    assert.deepEqual([+p.calls,+p.births,+p.air],[group.length,group.length,group.length])
    let previous='-1'
    for(const slot of p.path.split('/')){
      const r=parents.get(p.unit+'/'+slot)
      assert.equal(r.parent,previous)
      assert.match(r.scaled_XYZ_WXYZ,/^[0-9a-f]{8}( [0-9a-f]{8}){6}$/)
      previous=slot
    }
    for(const s of group){
      assert.equal(s.victim,s.expected)
      assert.equal(s.layer,'Air')
      assert.equal(s.before,s.after)
      assert.equal(s.slot,previous)
      const actor=poses.get(s.before),target=poses.get(s.target)
      const index=actor.path.split('/').indexOf(s.slot)
      assert(index>=0)
      assert.equal(actor.points.split('/')[index].slice(0,24),s.muzzle)
      assert.equal(target.body,s.frame)
      assert.equal(target.points.slice(0,24),s.root)
      assert.equal(s.atSlot,s.muzzle)
      assert.equal(s.birth.slice(0,24),s.muzzle)
      assert.match(s.birth,/^[0-9a-f]{56}0{24}$/)
    }
  }
})
