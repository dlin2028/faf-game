import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { damageBranch } from '../tools/differential/personal-observations.mjs'
import { commonDifference } from '../tools/differential/compare.mjs'
import { decode, table } from './helpers/weapon-models.mjs'
import { join, rotate } from '../spec/v2/evaluate.mjs'

const read=k=>table('T494/'+k)
const jobs=familyCases('personalShields').map(generate)
const sum=(rows,k)=>rows.reduce((n,r)=>n+ +r[k],0)

test('T494 uses the five base actors and keeps failed numeric lookups out of accepted plans',()=>{
  const identities=read('identity')
  assert.equal(jobs.length,20)
  assert.equal(new Set(identities.map(r=>r.recordingSHA256)).size,20)
  const rejected=read('rejected-observer')
  assert(rejected.length===2&&rejected.every(r=>r.lastTick==='5'&&r.failedSelector==='-1'&&r.endPresent==='no'))
  for(const entry of jobs) {
    assert.deepEqual(generate(entry.job),entry)
    const {job,script}=entry
    assert.equal(job.digest,identities.find(r=>r.id===job.id).scriptSHA256)
    assert(!rejected.some(r=>r.scriptSHA256===job.digest))
    assert(!script.includes('GetPositionXYZ(-1)'))
    assert.equal(script.includes('a:GetPositionXYZ()'),job.probe)
    assert.equal(script.includes('OnWorkBegin'),job.probe)
    assert(!script.includes('OnWorkEnd'))
    assert.equal(script.includes('IssueScript'),job.enabled)
    assert.deepEqual(job.orders.map(r=>r[0]),job.enabled?[15,100,100,130,job.cap-70]:[])
  }
  const rows=read('neutrality')
  assert.equal(rows.length,10)
  assert.deepEqual(['states','checks','views','entries','sharedMarkers','pointSamples'].map(k=>sum(rows,k)),
    [16582,340,16582,189044,155,68380])
})

test('T494 exercises interrupted work, first-hit absorption, removal, and independent idle hits',()=>{
  const scheduled=read('timing'),hits=read('hits')
  const sample=r=>({hull:+r.health,hullMax:+r.maximum,installed:r.installed==='true',
    on:r.on==='true',up:r.up==='true',shield:+r.shield,shieldMax:+r.shieldMax})
  assert.equal(hits.length,60)
  for(const {job} of jobs.filter(r=>r.job.probe)) {
    const role=job.enabled?'retry':'idle'
    const match=r=>r.actor===job.actor&&r.role===role
    const timing=scheduled.find(match)
    if(job.enabled){
      assert(+timing.interrupted>0&&+timing.interrupted<1)
      assert.deepEqual([+timing.firstProgress,+timing.firstRetry],[18,132])
      assert(+timing.install<job.hits[0])
      assert.equal(+timing.firstRegen,job.hits[0]+12)
      assert.equal(+timing.removed,job.hits[0]+31)
    }else assert.equal(timing.shieldPoses,'0')
    for(const [i,t] of job.hits.entries()){
      const records=hits.filter(r=>match(r)&&+r.hit===i+1)
      assert.deepEqual(records.map(r=>[r.phase,+r.tick]),[['before',t],['after',t],['next',t+1]])
      const [before,after]=records.map(sample)
      assert.equal(damageBranch(job,before,after),job.enabled&&!i?'shield':'hull')
      assert.equal(damageBranch(job,before,{...after,hull:after.hull-1}),'other')
    }
    const hit={tick:String(job.hits[0]),marker:'hit|1|1048576|1000|Normal|99|16|96'}
    const probe=[{tick:'5',marker:'anchor|1|-1|absent|0|0|0|0|0|0|0'},hit]
    assert.equal(commonDifference(job,[hit],probe),null)
    const altered={...hit,marker:hit.marker.replace('1000','999')}
    assert.equal(commonDifference(job,[altered],probe).field,'damage')
  }
})

test('T494 verifies the initial child pose separately from the 21 static numeric paths',()=>{
  const poses=read('world'),models=read('model'),local=read('shield-rest')
  const live=poses.filter(r=>r.slot==='shield')
  assert.equal(live.reduce((n,r)=>n+ +r.throughTick- +r.fromTick+1,0),497)
  assert.equal(local.length,21)
  for(const unit of read('shield-inputs')) {
    const [origin,settled]=live.filter(r=>r.actor===unit.id)
    assert.equal(origin.fromTick,origin.throughTick)
    assert.equal(+settled.fromTick,+origin.throughTick+1)
    assert.deepEqual(origin.values.split(' ').map(Number),[0,0,0,1,0,0,0])
    const body=[100,16,96,1,0,0,0]
    assert.deepEqual(settled.values.split(' ').map(Number),join(decode(unit.ownerMinus1XYZ_WXYZ),body))
    const world=new Map([['-1',body]])
    for(const point of local.filter(r=>r.id===unit.id)) {
      const pose=join(decode(point.scaledLocalXYZ_WXYZ),world.get(point.parent))
      world.set(point.slot,pose)
      const matches=models.filter(r=>r.actor===unit.id&&r.slot===point.slot)
      assert.equal(matches.length,2)
      for(const r of matches) {
        assert.deepEqual(pose,decode(r.computedXYZ+' '+r.computedWXYZ))
        assert.deepEqual(rotate([0,0,1],pose.slice(3)),decode(r.computedForward))
        assert.equal(r.matchedXYZ,r.samples)
        assert.equal(r.matchedForward,r.samples)
      }
    }
  }
})

test('T495 restores 3,188 observations on one numeric slot with all four pilot streams preserved',()=>{
  const trials=read('trials')
  const before=trials.filter(r=>r.layer==='sim105'),after=trials.filter(r=>r.layer==='back')
  assert.equal(before.length,20)
  assert.equal(after.length,4)
  assert.deepEqual(['states','checks','entries','markers','numeric','shieldChild','ordered','pointDiff'].map(k=>sum(before,k)),
    [33164,680,378088,134768,68380,497,18,3188])
  for(const trial of before.filter(t=>t.ordered==='0')){
    assert.deepEqual([+trial.firstTick,+trial.firstSlot,trial.firstField],[5,7,'y'])
    const corrected=after.find(r=>r.case===trial.case)
    for(const k of ['states','checks','entries','markers','numeric','shieldChild','firstHit','secondHit'])
      assert.equal(corrected[k],trial[k],k)
  }
  assert(after.every(r=>r.ordered==='1'&&r.pointDiff==='0'))
})
