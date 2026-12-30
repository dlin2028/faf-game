import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'

const fixture=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const sum=(rows,k)=>rows.reduce((total,r)=>total+Number(r[k]),0)
const prior=fixture('T484/recordings')
const tested=fixture('T486/interventions')

test('T484 binds both arms of every recorded upgrade to the same plan and site histories',()=>{
  const jobs=familyCases('industryUpgrades').map(r=>generate(r).job)
  const sites=fixture('T484/sites')
  const pairs=fixture('T484/pairs')
  assert.deepEqual(prior.map(r=>r.case),jobs.map(r=>r.id))
  assert.equal(new Set(prior.map(r=>r.replaySHA256)).size,22)
  assert(pairs.every(p=>p.neutral==='true'))
  assert.equal(sites.length,44)
  assert.equal(sites.filter(s=>s.operation==='upgrade').length,32)
  for(const [i,j] of jobs.entries()){
    const t=prior[i]
    assert.deepEqual([t.scriptSHA256,+t.cap,+t.states,+t.live],[j.digest,j.cap,j.cap+1,1])
    const group=pairs.find(p=>p.batch===j.batch)
    assert.equal(+t.points,j.probe?+group.points:0)
    for(const k of ['states','entries','checks'])assert.equal(t[k],group[k])
    for(const site of j.sites){
      const a=sites.find(s=>s.batch===j.batch&&s.source===site.source)
      assert.deepEqual([a.operation,a.target,a.result,a.verified],[site.mechanic,site.target,'complete','true'])
      if(site.mechanic==='upgrade')
        assert.deepEqual([+a.holdSamples,+a.firstGrowth,a.interrupted],[15,46,'true'])
    }
  }
  assert.deepEqual(['states','checks','stored','entries','points','ordered','pointDiff','strict'].map(k=>sum(prior,k)),
    [42122,864,864,828986,680269,19,21304,0])
  assert.deepEqual(prior.filter(r=>+r.pointDiff).map(r=>[+r.firstTick,r.firstField,+r.pointDiff]),
    [[13,'y',16479],[14,'j',4785],[25,'x',40]])
})

test('T486 retains every control layer and compares each with its original recording',()=>{
  const sets=Map.groupBy(fixture('T486/layers'),r=>r.trial)
  const byCase=new Map(prior.map(r=>[r.case,r]))
  for(const [trial,paths,count,misses] of [
    ['rest',4,2,10050],['motion',12,4,0],['signed',13,4,0],['scout',1,2,0],['local',14,22,0],
  ]){
    const rows=tested.filter(t=>t.trial===trial)
    const files=sets.get(trial)
    assert.equal(new Set(files.map(f=>f.layerDigest)).size,1)
    assert.equal(new Set(files.map(f=>f.path)).size,paths)
    assert.equal(new Set(rows.map(r=>r.case)).size,count)
    assert.deepEqual(['live','ordered','pointDiff','strict'].map(k=>sum(rows,k)),[count,count-Number(!!misses),misses,0])
    for(const r of rows){
      const b=byCase.get(r.case)
      for(const k of ['scriptSHA256','replaySHA256','manifestSHA256','cap','states','checks','stored','entries','markers','points'])
        assert.equal(r[k],b[k],r.case+' '+k)
    }
  }
  for(const t of [...prior,...tested].filter(t=>+t.pointDiff)){
    const mismatches=fixture('T486/differences').filter(r=>r.trial===t.trial&&r.case===t.case)
    assert.equal(sum(mismatches,'differences'),+t.pointDiff)
    assert.equal(Math.min(...mismatches.map(r=>+r.firstTick)),+t.firstTick)
  }
})

test('The projections distinguish signed world rotation from local controller agreement',()=>{
  const motion=fixture('T486/upgrade/complete-verify')
  const local=fixture('T486/upgrade/local-verify')
  assert.equal(sum(motion,'unequal61_WXYZ'),25)
  assert.equal(sum(motion,'unequal63_XYZ_WXYZ'),0)
  assert.deepEqual(['projectedPoses','localStages','unequal63local','unequal75local','unequal75worldXYZ_WXYZ',
    'unequal75measuredXYZ_forward'].map(k=>sum(local,k)),[24261,20287,1788,0,0,0])
  const stages=fixture('T486/upgrade/local-stages')
  assert.equal(stages.length,1788)
  for(const s of stages){
    assert.notEqual(s.originalProjectedLocal,s.binding63ProjectedLocal)
    assert.equal(s.originalProjectedLocal,s.binding75ProjectedLocal)
  }
  const scout=fixture('T486/url0101/local-verify')
  assert.equal(scout.length,120)
  assert.equal(scout.filter(s=>s.originalProjectedLocal!==s.binding14ProjectedLocal).length,38)
  assert(scout.every(s=>s.originalProjectedLocal===s.binding7_14ProjectedLocal))
})
