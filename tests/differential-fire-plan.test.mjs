import assert from 'node:assert/strict'
import test from 'node:test'
import { hashFile } from '../tools/files.mjs'
import { familyCases, generate, lines, table } from '../tools/differential/cases.mjs'
import { planFire, reduceFire } from '../tools/differential/fire-plan.mjs'
import { inventory } from '../tools/differential/coverage.mjs'
import { perturb } from '../tools/differential/sensitivity.mjs'
import { audit } from '../spec/v2/attachments.mjs'
import { model } from '../spec/v2/evaluate.mjs'
import { simulationFrames } from './helpers/attachment-frames.mjs'

const dir = new URL('../spec/reference/fixtures/',import.meta.url)
const rows = path=>table(new URL(path+'.tsv',dir))
const parts = name=>Array.from('abc',k=>rows('T343/fire343'+k+'-'+name)).flat()
const sum = (list,key)=>list.reduce((n,r)=>n+Number(r[key]),0)
const pin='076d9bb9af6f88573ce1ebe215ee3f794887d0e31209f86e551a97f48054d2b1'
const {bytes}=simulationFrames('sim-90')

test('T342 retains failed bindings and requires identical receipts before reusing controls',()=>{
  const prior=rows('T342/attempts')
  const rejected=prior.filter(r=>r.status==='out-of-range')
  assert.deepEqual(rejected.map(r=>[r.actors,+r.tick,+r.requested,+r.runtime]).sort(),[
    ['uel0401',5,10,9],['url0303',5,4,3],['xrl0403',5,7,6]
  ])
  const pins=new Map(parts('pins').map(r=>[r.job,r]))
  const keys=['scriptSHA256','nativeSHA256','manifestSHA256']
  const reused=rows('T343/reuse')
  assert.equal(reused.length,13)
  for(const row of reused) {
    const old=prior.find(r=>r.id===row.id)
    assert(row.id.endsWith('-a'))
    assert.equal(old.status,'reused')
    for(const k of keys) {
      assert.equal(old[k],row[k])
      assert.equal(pins.get(row.id)[k],row[k])
    }
  }
  const superseded=rows('T342/superseded')
  assert.equal(superseded.length,4)
  for(const r of superseded) {
    assert.equal(pins.get(r.id).manifestSHA256,r.updatedManifestSHA256)
    assert.notEqual(r.oldManifestSHA256,r.updatedManifestSHA256)
    assert.equal(prior.find(p=>p.id===r.id).manifestSHA256,r.oldManifestSHA256)
  }
})

test('T343 plans the same 47 actors and 52 script identities across three windows',()=>{
  const base=inventory(audit(bytes))
  const {selection,cases}=planFire(base,pin,3840)
  assert.deepEqual([selection.groups,selection.scheduled,selection.blocked,selection.deferred],[26,47,0,628])
  assert.equal(selection.decisions.length,675)
  const selected=selection.decisions.filter(r=>r.state==='scheduled')
  assert.deepEqual([0,1,2].map(p=>selected.filter(a=>a.priority===p).length),[0,17,30])
  const partial=[[0,8],[8,9],[17,9]].flatMap(([offset,batches],i)=>{
    const r=planFire(base,pin,3840,{offset,batches})
    assert.equal(r.selection.scheduled,[22,16,9][i])
    assert.equal(r.selection.remaining,47-r.selection.scheduled)
    return r.cases
  })
  assert.deepEqual(cases,partial)
  assert.deepEqual(cases.map(c=>[c.id,generate(c).job.digest]),parts('pins').map(p=>[p.job,p.scriptSHA256]))
  assert.notDeepEqual(planFire(base,pin,3841).cases[0].actors,cases[0].actors)
  for(const args of [{offset:26},{offset:-1},{batches:0}])assert.throws(()=>planFire(base,pin,3840,args))
  assert.throws(()=>planFire(base,pin,0))
  assert.throws(()=>planFire(base,'bad',3840))
  for (const {id,group,paths} of selected) {
    const observed=parts('actors').find(r=>r.actor===id)
    assert.equal(+observed.group,group)
    assert.deepEqual([...new Set(paths.map(p=>p.index))],observed.requested.split(',').map(Number))
  }
  const gun=selected.find(a=>a.id==='uel0401')
  const muzzle=gun.paths.find(r=>r.index===5 && r.route.at(-1)===72)
  assert.deepEqual(muzzle.route,[0,8,35,72])
  assert(muzzle.moving.some(r=>r.group==='170' && r.slot===8))
})

test('T343 separates intended targets, additional launches, unbound entries and repeated IDs',()=>{
  for(const line of lines(new URL('T343/checks.sha256',dir))) {
    const [hash,name]=line.split('  ')
    assert.equal(hashFile(new URL('T343/'+name,dir)).sha256,hash,name)
  }
  const pairs=parts('pairs'),actors=parts('actors'),mounts=parts('mounts')
  const active=mounts.filter(r=>+r.calls>0)
  assert.equal(actors.length,47)
  assert.equal(actors.filter(r=>r.damaged==='true').length,47)
  assert.equal(mounts.filter(r=>r.bound==='false').length,10)
  assert.equal(active.filter(r=>r.requested==='false').length,4)
  assert.deepEqual(mounts.filter(r=>r.requested==='true' && !+r.calls).map(r=>[r.actor,r.index]),[['uel0401','6']])
  for(const group of [mounts,actors]) {
    assert.deepEqual(['calls','births','intended','other','unknown'].map(k=>sum(group,k)),[1741,1741,1741,0,0])
  }
  assert.deepEqual(['points','IDreuses','slotMismatch','muzzleBirthMismatch'].map(k=>sum(pairs,k)),[34859,608,0,0])
  assert.equal(parts('neutrality').filter(r=>Object.values(r).slice(1).every(x=>x==='-')).length,26)
})

test('T344 reduces the paired pilot, retains its controls and restricts mutations by unit and slot',()=>{
  const {job}=generate(familyCases('fire')[1])
  const reduced=reduceFire({job},'uel0106')
  assert.deepEqual(reduced.map(c=>[c.id,generate(c).job.digest]),rows('T344/lone338-pins').map(r=>[r.job,r.scriptSHA256]))
  assert.equal(reduced[0].start,job.start)
  assert.deepEqual(reduced[0].actors,[{id:'uel0106',x:92,z:88,dx:6,dz:8,heading:0}])
  assert.throws(()=>reduceFire({job},'uel0401'))
  assert.throws(()=>reduceFire({job:{...job,kind:'walk'}},'uel0106'))
  const data=bytes('/units/uel0106/uel0106_lod0.scm')
  for(const slot of [17,18]) {
    const before=model(data), expected=model(data)
    const {changed,value,replacement}=perturb(data,slot,'uel0106')
    assert.equal(value,before[slot].rest[1])
    assert.equal(replacement,Math.fround(value+0.125))
    expected[slot].rest[1]=replacement
    assert.deepEqual(model(data),before)
    assert.deepEqual(model(changed),expected)
  }
  assert.throws(()=>perturb(data,17))
  assert.throws(()=>perturb(data,16,'uel0106'))
  assert.throws(()=>perturb(data,17,'uel0401'))
})
