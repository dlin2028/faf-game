import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const data=name=>table('T491/'+name)
const jobs=familyCases('economyStores').map(generate)
const sum=(rows,k)=>rows.reduce((n,r)=>n+ +r[k],0)
const numeric=s=>decode(s)[0]

function ordinary(job) {
  const balances=Map.groupBy(data('balances'),r=>+r.tick)
  const rows=[]
  const add=(tick,...cells)=>rows.push({tick:String(tick),marker:cells.join('|')})
  job.sites.forEach((s,i)=>add(5,'spawn',i+1,s.id,s.x,16,104))
  for(let t=5;t<job.cap-1;t++) {
    const read=when=>balances.get(t).filter(r=>r.stage===when)
    const sample=r=>add(t,'balance',r.stage,r.kind,...[r.stored,r.ratio,r.income,r.usage,r.requested].map(numeric))
    read('before').forEach(sample)
    const change=job.changes.find(r=>r[0]===t)
    if(change) {
      read('before').forEach((r,i)=>add(t,'adjust',r.kind,numeric(r.stored),change[i+1],numeric(r.stored)))
      read('after').forEach(sample)
    }
    job.sites.forEach((s,i)=>add(t,'status',i+1,'Land',1))
  }
  add(job.cap-1,'end')
  return rows
}

test('T491 measures the change in income and capacity before giving operation credit',()=>{
  assert.equal(jobs.length,8)
  for(const entry of jobs){
    const {job,script}=entry
    assert.deepEqual(generate(job),entry)
    assert.equal(job.seed,9821)
    assert.equal(script.includes('GetBoneDirection'),job.probe)
    if(job.probe)continue
    const rows=ordinary(job)
    assert.equal(rows.length,994)
    const events=compareEvents(job,rows,rows)
    const s=events.economy.reference
    assert.equal(s.energyPerSecond,100)
    assert.deepEqual(s.capacityGain,[10000,500])
    assert.deepEqual(s.steps.map(r=>r.next.map(x=>x.stored)),[
      [12,.1],[3012,150.1],[14000,1150],[6012,300.1],[12,.1]
    ].map(r=>r.map(Math.fround)))
    assert(s.steps.every(r=>r.after.every(x=>x.stored===0&&x.ratio===0)))
    assert.equal(activation({job,events}).filter(r=>r.state==='matched').length,3)
    const changed=structuredClone(rows)
    const row=changed.find(r=>r.tick==='6'&&r.marker.startsWith('balance|before|ENERGY|'))
    row.marker=row.marker.replace('|12|0|0','|2|0|0')
    const mismatch=compareEvents(job,rows,changed)
    assert.equal(mismatch.first.field,'income')
    assert.equal(mismatch.first.tick,6)
    assert.equal(mismatch.first.entity,undefined)
    assert(!activation({job,events:mismatch}).some(r=>r.id===job.sites[0].id))
  }
})

test('T492 distinguishes inherited rest differences from animated points and leaves retained providers intact',()=>{
  const trials=data('trials'),pins=data('probe-pins'),slots=data('slots')
  assert.equal(trials.length,24)
  assert.equal(slots.length,87)
  for(const {job} of jobs) {
    const identity=pins.find(p=>p.id===job.id)
    assert.equal(identity.script,job.digest)
    const runs=trials.filter(r=>r.case===job.id)
    assert.deepEqual(runs.map(r=>r.layer),['sim105','rest','active'])
    assert(runs.every(r=>r.script===job.digest&&r.replay===identity.recording))
    assert(runs.every(r=>r.states==='201'&&r.checks==='5'&&r.entries==='2126'))
    assert.equal(+runs[2].different,0)
    if(!job.probe)assert(runs.every(r=>r.markers==='994'&&r.different==='0'))
    for(const site of job.sites){
      const measures=slots.filter(r=>r.id===site.id)
      assert.equal(measures.length,site.count)
      for(const r of measures) {
        assert.equal(+r.sim105Diff,+r.slot>0&&site.provider==='units.scd'?194:0)
        if(!['uab1102','xsb1102'].includes(r.id))assert.equal(r.restDiff,'0')
        assert.equal(r.activeDiff,'0')
      }
    }
  }
  for(const [layer,p,n,strict] of [['sim105',10670,2716,0],['rest',6364,191,0],['active',0,0,1]]) {
    const rows=trials.filter(r=>r.layer===layer)
    assert.deepEqual(['points','named','pointDiff','namedDiff','strict'].map(k=>sum(rows,k)),[16878,3492,p,n,strict])
  }
  const order=data('probe-order')
  assert.equal(order.length,9)
  const variants=['exact','ifPriorBeforeDebit','ifCurrentBeforeDebit','ifInitialPoseUsedTick5Ratio']
  assert.deepEqual(variants.map(k=>sum(order,k)),[1746,72,9,756])
})
