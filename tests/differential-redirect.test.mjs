import assert from 'node:assert/strict'
import test from 'node:test'
import { writeSCA } from '../generators/model/format.mjs'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { classifyRedirect, selectTracks } from '../tools/differential/redirect.mjs'
import { sha256 } from '../tools/files.mjs'

const archive=file=>table(new URL('../spec/reference/fixtures/T374/'+file+'.tsv',import.meta.url))
const screened=file=>table(new URL('../spec/reference/fixtures/T371/redirect-'+file+'.tsv',import.meta.url))
const digest=lines=>sha256(lines.join('\n'))

test('T374 crosses a replaced turret and an absent muzzle while preserving signed keys and order',()=>{
  const track=(name,x)=>({name,sample:t=>[x+t,-0,-t,x<0?-1:1,0,0,0]})
  const action=(...tracks)=>writeSCA(5,2,tracks)
  const t=track('turret',1),r=track('root',2),u=track('turret',-1),s=track('root',-2),m=track('muzzle',3)
  const old=action(t,r),full=action(u,s,m)
  const cross=(...names)=>selectTracks(old,full,names)
  assert.deepEqual(cross(),old)
  assert.deepEqual(cross('root'),action(t,s))
  assert.deepEqual(cross('root','turret'),action(u,s))
  assert.deepEqual(cross('muzzle','root'),action(t,s,m))
  assert.deepEqual(cross('root','muzzle','turret'),full)
  assert.throws(()=>cross('unknown'))
  assert.throws(()=>cross('root','root'))
  assert.throws(()=>selectTracks(old,action(s,u,m),[]))
  assert.throws(()=>selectTracks(old,writeSCA(4,2,[u,s,m]),[]))
})

test('Only the screened first neutral update in both jobs reproduces the isolated T371 failure',()=>{
  const events=screened('events')
  const pair={sameLiveBehavior:true}
  const trials=events.filter(e=>e.state==='14').map(e=>{
    const line=h=>[e.state,e.lane,e.entity,h].join(' ')
    const first={tick:+e.state,entity:e.entity,reference:line(e.reference),candidate:line(e.observed)}
    return {live:false,first,streams:{entries:{live:{first}}},scheduled:{missing:[]},events:{different:0}}
  })
  assert.deepEqual(events.filter(e=>e.reference!==e.observed).map(e=>+e.state),[14,15,17,204,14,15,17,204])
  assert(events.every(e=>e.full===e.reference))
  assert.equal(classifyRedirect(pair,trials),'reproduced')
  assert.equal(classifyRedirect(null,trials),'observer-effect')
  const change=edit=>classifyRedirect(pair,[trials[0],{...trials[1],...edit}])
  assert.equal(change({events:{different:1}}),'marker-change')
  assert.equal(change({scheduled:{missing:[50]}}),'missing-report')
  assert.equal(change({first:{tick:13}}),'other-failure')
  assert.equal(change({streams:{entries:{live:{first:{...trials[1].first,entity:'50000001'}}}}}),'other-failure')
  assert.equal(classifyRedirect(pair,trials.map(t=>({...t,live:true,first:null}))),'matched')
  const count=screened('pins').reduce((n,r)=>n+Number(r.unequalUpdates),0)
  assert.equal(count,382)
  const arms=archive('redirect')
  assert.deepEqual(arms.map(r=>r.arm),['observed','turret','muzzle','both','full'])
  for(const [i,r] of arms.entries()){
    const slots=r.slots.split(',').map(Number)
    assert.deepEqual([slots.includes(1),slots.includes(20)],[[false,false],[true,false],[false,true],[true,true],[true,true]][i])
    assert.deepEqual([r.status,+r.states,+r.entries,+r.checks,+r.native],
      i<3?['reproduced',count,count,8,8]:['matched',0,0,0,0])
  }
})

test('All T374 scripts, serialized jobs and screened inputs reproduce the two 102-run comparisons',()=>{
  const pins={
    sonar:'6ad1625a91a65812a59de32c9915f72694a54f86764aab103a23daf4f736f2a7',
    water370:'ace139c69fe9c9e1b82a393b8d3814a28bb051e836118aac03813ec563b7184e',
    water371:'3d0c09aeb3097f4d1ae0f0fe9405f8ca5e0c6a745892867a471b744486dc0862',
    sensors:'dcab7ff8e179f41e8519701cdd0b8399142de39675f12447d8ee3ad294bda15c',
    water373:'52294f94ffb154bc3f6e6d626db3e2c93ca15c68cac1652f26a08a0e72c373a3',
  }
  const jobs=Object.entries(pins).flatMap(([name,pin])=>{
    const list=familyCases(name).map(o=>generate(o).job)
    assert.equal(digest(list.map(j=>sha256(JSON.stringify(j,null,2)+'\n'))),pin,name)
    return list
  })
  const base=archive('sim-92'), combined=archive('combined')
  assert.equal(jobs.length,102)
  assert.deepEqual(base.map(r=>[r.job,r.script,+r.probes,+r.states]),jobs.map(j=>[j.id,j.digest,+j.probe,j.cap+1]))
  assert.equal(digest(base.map(t=>[t.job,t.recording,t.manifest].join(' '))),
    '0ab9ac8d0164435c60cc9ca1e1778104df865fb9e7e31407550c14fa75f1a9b1')
  const inputs=rows=>rows.map(r=>[r.job,r.script,r.recording,r.manifest,r.states,r.checks,r.views,r.entries,r.events,r.probes])
  assert.deepEqual(inputs(combined),inputs(base))
  for(const r of screened('pins'))assert.equal(base.find(b=>b.job===r.job).recording,r.recordingSHA256)
  const sum=(rows,keys)=>keys.split(' ').map(key=>rows.reduce((n,r)=>n+Number(r[key]),0))
  assert.deepEqual(sum(base,'states checks views entries events probes'),[52842,1152,52842,439414,541352,51])
  const score='live ordered strict native missing differentStates differentChecks differentViews differentEntries differentEvents'
  assert.deepEqual(sum(base,score),[64,58,2,192,0,7774,192,7774,37928,361944])
  assert.deepEqual(sum(combined,score),[102,102,2,0,0,0,0,0,0,0])
  const failed=base.filter(r=>!+r.live).sort((a,b)=>a.firstLive-b.firstLive)
  assert.deepEqual(failed.slice(0,2).map(r=>[r.job,+r.firstLive]),[['water-3840-urs0303-a',14],['water-3840-urs0303-p',14]])
  assert.equal(failed.filter(r=>!+r.probes).length,19)
  assert.equal(base.filter(r=>+r.live && !+r.ordered).length,8)
})

test('The fifteen separate interventions retain their own scopes and residuals',()=>{
  const rows=archive('interventions')
  assert.equal(digest(rows.map(r=>r.overlay)),'cd9f155e9bf781b37aa2acb4916cc5b3639f90c4e441ccfacbdc202835bc38b4')
  const totals=rows.map(r=>[r.source+'/'+r.arm,+r.runs,+r.live,+r.ordered,+r.native,+r.states,+r.entries,+r.points,+r.reads,+r.clocks])
  assert.deepEqual(totals,[
    ['362/source',8,8,5,0,0,0,113384,0,5836], ['362/target',8,8,5,0,0,0,62572,0,5836],
    ['362/actions',8,8,6,0,0,0,55710,0,0], ['362/full',8,8,8,0,0,0,0,0,0],
    ['370/initial',12,12,12,0,0,0,0,0,0],
    ['371/roots',26,22,18,22,1022,1022,315,275,0], ['371/observed',26,24,26,8,382,382,0,0,0],
    ['371/full',26,26,26,0,0,0,0,0,0],
    ['372/source',4,4,2,0,0,0,165403,0,3684], ['372/target',4,4,2,0,0,0,116002,0,3684],
    ['372/actions',4,4,2,0,0,0,103653,0,0], ['372/full',4,4,4,0,0,0,0,0,0],
    ['373/roots',52,46,44,32,562,1418,770,700,0], ['373/observed',52,52,52,0,0,0,0,0,0],
    ['373/full',52,52,52,0,0,0,0,0,0],
  ])
  for(const r of rows)assert.deepEqual([+r.views,+r.checks,+r.strict],[+r.states,+r.native,r.source==='371'?2:0])
})
