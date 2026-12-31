import assert from 'node:assert/strict'
import test from 'node:test'
import { hash } from 'node:crypto'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { inspectSockets, activateSockets } from '../tools/differential/socket-observations.mjs'
import { table } from './helpers/weapon-models.mjs'

const rows=key=>table('T498/'+key)
const plans=familyCases('commanderSockets')

test('T498 regenerates all seven matched enhancement pairs and their ordered parent chains',()=>{
  const ids=new Map(rows('identity').map(r=>[r.id,r]))
  const parents=new Map(rows('stages').map(r=>[r.case+'/'+r.slot,+r.parent]))
  assert.equal(plans.length,14)
  for(const request of plans){
    const {job}=generate(request)
    const key=job.id.split('-')[2]
    const r=ids.get(job.id)
    assert.equal(job.digest,r.scriptSHA256)
    assert.equal(job.cap,+r.cap)
    assert.deepEqual(job.parents,job.slots.map(slot=>parents.get(key+'/'+slot)))
    ids.delete(job.id)
  }
  assert.equal(ids.size,0)
  for(const change of [{item:'TacticalMissile'},{actor:'ues0302'},{probe:true},{field:'beach'}]){
    assert.throws(()=>generate({...plans[0],...change}))
  }
})

test('T499 separates changed rest frames, launch points and missing walk bindings',()=>{
  const groups=Map.groupBy(rows('trials'),r=>r.layer)
  for(const [layer,differences,launches,ordered]of [
    ['sim106',17770,1,7],['rest',352,0,12],['active',0,0,14]
  ]){
    const cases=groups.get(layer)
    const sum=k=>cases.reduce((n,r)=>n+Number(r[k]),0)
    assert.equal(cases.length,14)
    assert.deepEqual(['live','ordered','strict'].map(sum),[14,ordered,0])
    assert.deepEqual(['states','checks','entries','markers'].map(sum),[16094,332,189404,98155])
    assert.deepEqual(['points','launchPoints','births'].map(sum),[65936,5,1])
    assert.deepEqual(['pointDiff','launchDiff'].map(sum),[differences,launches])
  }
  const rest=rows('first').filter(r=>r.layer==='rest')
  assert.equal(rest.length,2)
  for(const r of rest){
    const item=rows('timing').find(t=>t.case===r.case.split('-')[2])
    assert.equal(r.tick,item.firstClock)
    assert.equal(+r.different,2*Number(item.clockSamples))
  }
  const shots=rows('shots')
  assert.equal(shots.find(r=>r.stage==='launch').fields.split(' ')[4],'Back_Upgrade_Muzzle')
  assert.equal(shots.find(r=>r.stage==='birth').tick,'1444')
  const files=Map.groupBy(rows('files'),r=>r.layer)
  for(const [layer,expected]of [
    ['rest','0917e2df3e26773a7c7dfa05b788236e29b20f3a5afa2b1548e52b205ce05f10'],
    ['active','aee664a42ebf2fe699a745b0bd2993b4f8e9e4a7f0c63a88a7763b6533607c0b']
  ]){
    const data=files.get(layer).map(r=>[r.path,+r.bytes,r.sha256])
    assert.equal(hash('sha256',JSON.stringify(data)+'\n'),expected)
  }
})

// A small synthetic observation tests parser boundaries separately from native captures.
function trace(){
  const request=plans.find(r=>r.item==='TacticalMissile'&&r.probe)
  const job={...generate(request).job,cap:10,orders:[[6,'tactical'],[7,'issue','TacticalMissileRemove']]}
  const events=[]
  const mark=(tick,...parts)=>events.push({tick,marker:parts.join('|')})
  job.spawns.forEach(([unit,x,z],i)=>mark(5,'spawn',1+i,unit,1,x,16,z))
  mark(5,'bind',1,4,29,true,'TacMissile')
  for(let tick=5;tick<=8;tick++){
    if(tick===6)mark(tick,'event',1,'CreateEnhancement',job.item)
    if(tick===8)mark(tick,'event',1,'CreateEnhancement',job.undo)
    mark(tick,'work',1,0,tick===6||tick===7)
    mark(tick,'clock',1,0,tick>=7?0:1,tick>=7?2:0,0)
    mark(tick,'aim',1,0,0)
    mark(tick,'pose',1,tick,16,96,1,0,0,0)
    for(const slot of job.slots)mark(tick,'point',1,slot,tick,16,96,0,0,1)
    if(tick===6){
      mark(6,'spawn',25,'urb1301',2,175,16,96)
      mark(6,'ammo',1,1)
      mark(6,'tactical',1,25)
      mark(6,'launch',1,1,4,'string','Back_Upgrade_Muzzle',0,25)
      mark(6,'muzzle',1,5,16,96)
      for(const slot of [0,1,7,12,22])mark(6,'launchpoint',1,slot,5,16,96,0,0,1)
      mark(6,'birth',1,27,5,16,96,1,0,0,0,0,0,0)
    }
    if(tick===7)mark(tick,'issue',1,job.undo)
  }
  mark(9,'end')
  return {job,events}
}

test('T498 counts positive-duration clocks, validates event order and requires an actual projectile',()=>{
  const {job,events}=trace()
  const index=key=>events.findIndex(e=>e.marker.startsWith(key))
  const {describe,summary}=inspectSockets(job,events,events)
  assert.equal(summary.reference.firstClock,7)
  assert.equal(summary.reference.lastClock,8)
  assert.equal(summary.reference.installed,6)
  assert.equal(summary.reference.removed,8)
  const detail=describe(index('launchpoint|1|22|'))
  assert.deepEqual([detail.entity,detail.slot,detail.input.parent],['1',22,7])
  const coverage=other=>{
    const met=new Set()
    const {summary}=inspectSockets(job,events,other)
    activateSockets(job,{sockets:summary,points:{}},(_,k)=>met.add(k))
    return [...met]
  }
  assert.deepEqual(coverage(events),['attachment','enhancement','movement','weapons'])
  const change=(key,value)=>events.with(index(key),{...events[index(key)],marker:value})
  assert(!coverage(change('birth|','no-shot|1')).includes('weapons'))
  assert(!coverage(events.map(r=>r.marker.startsWith('clock|')?{...r,marker:'clock|1|0|1|0|0'}:r)).includes('movement'))
  for(const invalid of [
    events.slice(0,-1),change('aim|','aim|1|-|0'),change('point|','point|1|0|NaN|16|96|0|0|1'),
    change('event|','event|1|Other|X'),change('launchpoint|1|22|','launchpoint|1|27|5|16|96|0|0|1'),
    events.with(index('birth|'),{...events[index('birth|')],tick:4})
  ])assert.throws(()=>inspectSockets(job,events,invalid))
})
