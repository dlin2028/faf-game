import assert from 'node:assert/strict'
import test from 'node:test'
import { sha256 } from '../tools/files.mjs'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { planUpgrades } from '../tools/differential/industry-plan.mjs'
import { reduceIndustry } from '../tools/differential/industry.mjs'

const fixture=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const rows=fixture('T477/operations')
const jobs=familyCases('industryUpgrades').map(o=>generate(o).job)
const ordinary=jobs.filter(j=>!j.probe)
const caps=new Map(fixture('T306/capabilities').map(s=>[s.id,s]))
const tagged=(s,t)=>s.categories.split(',').includes(t)

test('T484 covers the remaining upgrade edges once each with a same-cap probe',()=>{
  const gaps=rows.filter(r=>r.untested.split(',').includes('upgrade')).map(r=>r.id)
  const edges=fixture('T306/build-options')
  const seen=[]
  assert.equal(gaps.length,32)
  assert.equal(jobs.length,22)
  assert.deepEqual(ordinary.map(r=>r.cap),[3200,3200,2600,2150,3100,1000,1000,1000,1000,1400,1400])
  for(const [i,j] of ordinary.entries()){
    const probe=jobs[i*2+1]
    assert.deepEqual(probe,{...j,id:j.id.slice(0,-1)+'p',probe:true,digest:probe.digest})
    assert.equal(Object.keys(j.slots).length,8)
    assert.equal(j.sites.length,4)
    for(const [n,site] of j.sites.entries()){
      const {source,target,mechanic}=site
      const s=caps.get(source)
      assert.equal(s.layer,j.layer)
      assert(edges.some(r=>r.evidence==='T05'&&r.id===source&&r.buildId===target))
      const orders=j.orders.filter(r=>r[1]===n+1).map(([t,,op])=>[t,op])
      if(mechanic==='factory'){
        const product=caps.get(target)
        assert(tagged(s,'RESEARCH') && tagged(product,'MOBILE'))
        assert.deepEqual([s.tech,product.tech,s.faction],['TECH3','TECH1',product.faction])
        assert.deepEqual(orders,[[12,'factory']])
        continue
      }
      assert.equal(target,s.upgradeTo)
      assert.equal(site.role,'pause')
      assert.deepEqual(orders,[[12,'upgrade'],[30,'pause'],[45,'resume']])
      seen.push(source)
      if(tagged(s,'SUPPORTFACTORY')){
        const hq=caps.get(j.sites[n-2].source)
        assert.equal(hq.faction,s.faction)
        assert(['LAND','AIR','NAVAL'].some(t=>tagged(s,t)&&tagged(hq,t)))
      }
    }
  }
  assert.deepEqual(seen.sort(),gaps.sort())
  assert.equal(sha256(jobs.map(j=>j.digest).join('\n')),'247564682b62051fa09293445eb0dc6839ef01cb3468480bc7083ad0ad001312')
})

test('T484 reductions preserve the prerequisites, exact placement and hold of each support upgrade',()=>{
  for(const job of ordinary.slice(5)){
    for(const site of job.sites.slice(2)){
      const arms=reduceIndustry({job},site.source).map(r=>generate(r).job)
      assert.deepEqual(arms.map(r=>r.probe),[false,true])
      for(const arm of arms){
        assert.equal(arm.cap,job.cap)
        assert.deepEqual(arm.sites,[...job.sites.slice(0,2),site])
        assert.deepEqual(arm.orders,[[12,1,'factory'],[12,2,'factory'],[12,3,'upgrade'],[30,3,'pause'],[45,3,'resume']])
      }
    }
  }
  const job=ordinary[0]
  assert.throws(()=>reduceIndustry({job},'unknown'))
  assert.throws(()=>reduceIndustry({job:{...job,cap:105}},job.sites[0].source))
})

test('T484 rejects incomplete coverage and refuses to replace a missing route implicitly',()=>{
  assert.deepEqual(planUpgrades([...rows].reverse()),planUpgrades())
  assert.throws(()=>planUpgrades(rows.slice(1)))
  assert.throws(()=>planUpgrades([...rows.slice(1),rows[1]]))
  assert.throws(()=>planUpgrades(rows.map(r=>r.id==='uab0201'?{...r,untested:'-'}:r)))
})
