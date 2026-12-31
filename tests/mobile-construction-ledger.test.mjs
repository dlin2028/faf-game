import { test } from 'node:test'
import assert from 'node:assert/strict'
import { table, familyCases, generate } from '../tools/differential/cases.mjs'

const rows = key => table(new URL('../spec/reference/fixtures/T605/'+key+'.tsv',import.meta.url))
const total = (data,...keys) => keys.map(k=>data.reduce((n,t)=>n+Number(t[k]),0))

test('T605 pins 22 exact native construction runs, including all 11 independent probe controls',()=>{
  const configs=rows('reference-config')
  const receipts=rows('reference'), pairs=rows('pairs'), admission=rows('admission')
  assert.deepEqual(configs.map(t=>t.batch),['pilot','rest'])
  const jobs=familyCases('mobileBuilders').map(r=>generate(r).job)
  assert.equal(jobs.length,22)
  assert.equal(receipts.length,jobs.length)
  assert.equal(admission.length,jobs.length)
  assert.equal(pairs.length,11)
  for(const [i,job] of jobs.entries()){
    const pin=receipts[i],run=admission[i],config=configs[Number(i>=2)]
    const pair=pairs[job.group-1]
    assert.equal(pin.batch,config.batch)
    assert.equal(pin.id,job.id)
    assert.equal(pin.scriptSHA256,job.digest)
    assert.equal(run.main,'3db9e18c1b8f92696b9694c5be192e975873e28c4c59c620ee7e82af59bc84e5')
    assert.equal(run.id,job.id)
    assert.equal(run.eventsSHA256,pin.eventsSHA256)
    for(const key of ['mountsSHA256','toolsSHA256','cap','seed'])assert.equal(pin[key],config[key])
    assert.deepEqual([pair.equalLive,pair.extraFaults,run.live,run.strict],['1','0','1','0'])
    assert.deepEqual([run.states,run.checks,run.scheduled,run.entries,run.markers],
      ['361','8','8',pair.entries,job.probe?pair.probed:pair.common])
    assert.equal(run.points,job.probe?pair.points:'0')
    assert.deepEqual(total([run],'stateDiff','checksDiff','viewsDiff','entriesDiff','missing'),[0,0,0,0,0])
  }
  assert.deepEqual(total(admission,'states','checks','entries','markers','points'),[7942,176,223328,166256,84606])
  assert.deepEqual(total(admission,'stateTailDiff','checksTailDiff','viewsTailDiff','entriesTailDiff'),[0,0,184,4270])
})

test('T605 preserves solo credit separately from the engineer and pod working together',()=>{
  const orders=rows('observed'),products=rows('products')
  assert.equal(new Set(orders.map(r=>r.id)).size,43)
  assert.equal(products.length,43)
  for (const [i,p] of products.entries()){
    const r=orders[i]
    assert.deepEqual([p.group,p.lane,p.id,p.entity,p.productEntity,p.first,p.progress,p.completion,
      p.attributed,p.growth,p.sharedTicks,p.status],
    [r.group,r.lane,r.id,r.actorEntity,r.productEntity,r.firstSeen,r.firstAttributed,r.completion,
      r.attributed,r.growth,r.sharedTicks,r.status])
    assert(+r.firstSeen < +r.firstPositive && +r.firstPositive <= +r.completion)
    assert(+r.completion<=358)
    if(p.id==='uel0301_engineer'){
      assert.deepEqual([p.soloCompletion,p.status,p.progress,p.completion,p.sharedTicks,r.helpers],
        ['0','shared','-','30','14','7:uea0003'])
    }else{
      assert.deepEqual([p.soloCompletion,p.status,p.sharedTicks],['1','complete','0'])
      assert(+p.attributed>0)
    }
  }
  const radar=orders.find(t=>t.id==='xel0209')
  assert.deepEqual([radar.product,radar.center,radar.firstSeen,radar.firstPositive,radar.completion],
    ['ueb3101','152.5,16,96.5','14','16','58'])
  assert.deepEqual(total(orders,'primary','alternate','opening','missingPoints','clockErrors'),[13452,708,2124,0,0])
  assert(total(orders,'heldWithRate')[0]>0)
})
