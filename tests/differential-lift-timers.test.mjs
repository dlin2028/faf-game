import assert from 'node:assert/strict'
import { test } from 'node:test'
import { table, generate, familyCases } from '../tools/differential/cases.mjs'

const load = (name, number=607) => table(new URL('../spec/reference/fixtures/T'+number+'/'+name+'.tsv',import.meta.url))
const pins = load('identities')
const trials = load('arms')
const profiles = ['base','parent','full']
const sum = (rows,field) => rows.reduce((s,r)=>s+ +r[field],0)

test('T607 reaches both held takeoff paths without changing branch or draw order',()=>{
  const inputs=familyCases('liftTimers')
  assert.deepEqual(inputs.map(c=>c.prelude),[13,13,4,4])
  for(const [i,c] of inputs.entries()){
    const {job}=generate(c)
    assert.equal(job.digest,pins[i].scriptSHA256)
    assert.equal(job.id,pins[i].id)
    assert.equal(pins[i].sim119Manifest,'601fc29e0568f4d7f95f6fa67e370e6fcee33b126dc8311404131912fd3669bb')
    assert.equal(job.at,136)
    assert.equal(job.cap,500)
    assert.throws(()=>generate({...c,seed:604}))
    assert.throws(()=>generate({...c,prelude:5}))
  }
  assert.deepEqual(load('paths').map(t=>[+t.slot,+t.parent]),[[19,6],[22,6],[27,19],[30,22],[37,30]])
  const targets=load('verified-targets')
  assert.deepEqual(targets.map(t=>[+t.tick,+t.draw,+t.slot]),[[161,13,27],[161,17,21],[169,25,37]])
  for(const t of targets){
    const y=Number(t.measuredReferenceY),z=Number(t.measuredSim119Y)
    assert(y>12 && z>12)
    assert.equal(y===z,t.slot==='21')
  }
  const draws=load('draws')
  assert.equal(draws.length,97)
  assert.ok(draws.every(t=>t.exact==='1'))
  assert.equal(sum(load('projection'),'afterAimWithPatch'),535)
})

test('T607 reproduces seven pose differences, two after parents only and none with five channels',()=>{
  assert.equal(trials.length,12)
  for(const [i,profile] of profiles.entries()){
    const r=trials.filter(t=>t.profile===profile)
    assert.deepEqual(r.map(t=>t.id),pins.map(t=>t.id))
    assert.deepEqual(['state','checks','views','entries'].map(k=>sum(r,k)),[2004,44,2004,21672])
    assert.equal(sum(r,'markerDiff'),[7,2,0][i])
    for(const [j,t]of r.entries()){
      assert.equal(t.live,'1')
      assert.equal(t.strict,'0')
      assert(+t.takeoffReads>0)
      if(i===0)assert.equal(t.events,pins[j].sim119EventsSHA256)
      if(i===2)assert.equal(t.events,pins[j].refEventsSHA256)
    }
  }
  const earlier=load('identities',604), checks=load('previous')
  assert.equal(checks.length,8)
  assert.equal(sum(checks,'live'),8)
  assert.equal(sum(checks,'states'),4008)
  for(const [i,t]of checks.entries()){
    assert.equal(t.overlay,load('interventions').find(r=>r.profile==='full').overlay)
    assert.equal(t.replay,earlier[i].replaySHA256)
    assert.equal(t.events,earlier[i].refEventsSHA256)
  }
})
