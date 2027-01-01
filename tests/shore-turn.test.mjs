import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { family } from '../tools/differential/report.mjs'
import { compareTurnDecals } from '../tools/differential/shore-turn-observations.mjs'
import { shoreTurn } from '../tools/differential/shore-turn.mjs'

const rows = key=>table(new URL('../spec/reference/fixtures/T701/'+key+'.tsv',import.meta.url))
const sum = (data,key)=>data.reduce((a,t)=>a+ +t[key],0)

test('T701 reverses the order before sampling and leaves a destroyed tower out of subsequent health reads',()=>{
  const group=familyCases('shoreTurn')
  const cases=group.map(generate)
  assert.equal(cases.length,2)
  assert.equal(new Set(cases.map(c=>family(c.job))).size,1)
  const refs=rows('reference'), comparison=rows('candidates')
  assert.equal(comparison.length,2)
  for(const {job,script} of cases) {
    const ref=refs.find(t=>t.id===job.id)
    const installed=comparison.find(t=>t.id===job.id)
    assert.equal(job.cap,520)
    assert.equal(job.digest,ref.scriptSHA256)
    assert.equal(hash('sha256',script),job.digest)
    assert.equal(installed.replay,ref.replaySHA256)
    assert.deepEqual([+ref.seed,+ref.state,+ref.checks,+ref.views,+ref.entries,+ref.stored,+ref.common],[9821,521,11,521,12968,11,583])
    assert.deepEqual([+installed.live,+installed.native,+installed.markers,+installed.markerDifferences,+installed.decalDifferences],
      [1,0,+ref.markers,job.probe?2949:0,0])
    assert.equal(installed.eventsSHA256===ref.eventsSHA256,!job.probe)
    assert.match(script,/if target and not target:BeenDestroyed\(\) then/)
    assert.match(script,/if tick==187 then\s+IssueClearCommands\(\{ship\}\)\s+IssueMove\(\{ship\},\{451,27\.1796875,610\}\)/)
  }
  assert.throws(()=>shoreTurn({...group[1],probe:false}))
  assert.throws(()=>shoreTurn({...group[0],field:'beach'}))
  assert(rows('tails').every(t=>+t.tick>520))
})

test('T701 ties each foot callback to its observed parent chain and the next sampled body',()=>{
  const clocks=rows('clocks'), byOrd=new Map(clocks.map(t=>[t.ord,t]))
  const loops=clocks.filter(t=>t.n==='0')
  assert.deepEqual(loops.map(t=>+t.tick),Array.from({length:514},(_,i)=>5+i))
  const at=tick=>loops[tick-5]
  assert.deepEqual([177,178,179,187,219,220,258,388].map(tick=>at(tick).group),
    ['274','274','273','273','-','273','274','274'])
  assert.deepEqual([178,179,187,220,388].map(tick=>at(tick).rate),
    ['00000000','c0000000','c0000000','40000000','00000000'])
  const stopped=loops.slice(387-5)
  assert(stopped.every(t=>t.bodyXYZ_WXYZ.startsWith('43df9739 41db5177 44189c38 ')))
  assert(stopped.slice(1).every(t=>t.seconds==='3ecccca9' && t.rate==='00000000'))
  assert.notEqual(at(387).bodyXYZ_WXYZ,at(388).bodyXYZ_WXYZ)
  assert(stopped.every((t,i)=>t.bodyXYZ_WXYZ===stopped[i%2].bodyXYZ_WXYZ))
  const steps=rows('steps'), paths=rows('paths'), selected=rows('selected')
  const points=new Map(selected.map(t=>[t.ord,t]))
  assert.deepEqual([clocks.length,steps.length,selected.length,paths.length],[732,123,664,179])
  const slots = new Set()
  for(const t of steps){
    slots.add(t.slot)
    const link=paths.find(p=>p.type==='foot'&&p.event===t.ord)
    const stamp=byOrd.get(link.pose)
    assert.equal(stamp.subject,'OnAnimCollision')
    assert.equal(byOrd.get(stamp.poseBodyOrd),at(+t.tick+1))
    assert.equal(link.slots,t.chain)
    assert.equal(points.get(t.pointOrd).observedXYZForward,t.worldXYZForward)
    assert.equal(points.get(t.pointOrd).frame,t.frame)
  }
  assert.deepEqual([...slots].map(Number).sort((a,b)=>a-b),[33,34,35,40,41,42])
  for(const p of paths){
    const segments=p.ordinals.split(',').map(k=>points.get(k))
    assert.equal(segments.map(t=>t.slot).join(','),p.slots)
    assert.equal(segments.at(-1).slot,p.selector)
    for (const [i,s] of segments.entries()){
      assert.deepEqual([s.tick,s.n,s.parent],[p.tick,p.n,i===0?'-1':segments[i-1].slot])
    }
  }
  const dry=steps.filter(t=>t.readOrd==='-')
  assert.equal(dry.length,6)
  assert(dry.every(t=>t.layer==='Water' && t.tick==='216' && t.effectOrd==='-'))
  assert.deepEqual(['0','2'].map(count=>steps.filter(t=>t.count===count).length),[7,110])
  const first=rows('first')
  assert.deepEqual([first.length,sum(first,'rows'),+first[0].tick,+first[0].ord,+first[0].slot],[18,2949,6,57,2])
  assert(first.every(t=>t.group==='273' && t.expected!==t.actual))
})

test('T701 retains empty launch returns and multiple impacts on the same projectile',()=>{
  const shots=rows('weapons'), hits=rows('impacts')
  const births=shots.filter(s=>s.entity!=='-')
  assert.deepEqual([shots.length,births.length,hits.length,shots.filter(t=>t.aimOrd!=='-').length],[40,18,19,36])
  assert(births.every(t=>+t.lostTick>=+t.tick))
  for(const hit of hits)assert.equal(hit.id,births.find(t=>t.n===hit.n).entity)
  assert.deepEqual(hits.filter(t=>t.n==='40').map(t=>[t.tick,t.kind,t.target]),
    [['321','Unit','1048577'],['324','Terrain','-1']])
  const routes=rows('paths'), points=rows('selected')
  for(const t of shots.filter(t=>t.owner==='1')){
    const link=routes.find(p=>p.type==='muzzle'&&p.event===t.ord)
    const p=points.find(s=>s.ord===link.ordinals.split(',').at(-1))
    assert.equal(p.observedXYZForward.split(' ').slice(0,3).join(' '),t.muzzleXYZ)
  }
})

test('T701 compares decal timing independently of entity removal, shutdown and total count',()=>{
  const expected=rows('decals')
  const csv=['beat,erase_ids,decals_remove,decals_add',...expected.map(r=>[r.beat,9,r.decals_remove,r.decals_add].join(','))]
  const result=data=>compareTurnDecals(data.join('\n'),expected)
  const ok=result(csv)
  assert.deepEqual([ok.rows,ok.added,ok.removed,ok.first],[521,75,1,null])
  for (const t of rows('candidates'))assert.equal(t.decalsSHA256,ok.digest)
  assert.deepEqual(result([...csv,'521,0,9,10']),ok)
  const shifted=csv.with(54,'53,9,0,5').with(55,'54,9,0,1')
  const diff=result(shifted)
  assert.deepEqual([diff.added,diff.different,diff.first.tick,diff.first.field],[75,2,53,'decals_add'])
  assert.notEqual(ok.digest,diff.digest)
  assert.throws(()=>result(csv.slice(0,-1)))
  assert.throws(()=>result(csv.with(2,csv[1])))
  assert.throws(()=>result(csv.with(0,'beat,decals_add,decals_add,erase_ids')))
})
