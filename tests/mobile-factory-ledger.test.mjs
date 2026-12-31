import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { compose, rotate } from '../spec/v2/evaluate.mjs'
import { controls, inventory } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const read=name=>table('T489/'+name)
const trials=read('trials')
const total=(rows,k)=>rows.reduce((n,r)=>n+Number(r[k]),0)

test('T489 binds every ordinary and observed recording to a distinct factory schedule',()=>{
  const jobs=new Map(['mobileStill','mobileMove'].flatMap(familyCases).map(options=>{
    const {job}=generate(options)
    return [job.id,job]
  }))
  assert.equal(trials.length,28)
  assert.equal(new Set(trials.map(r=>r.replay)).size,28)
  for(const r of trials){
    const job=jobs.get(r.case)
    assert(job)
    jobs.delete(r.case)
    const [{source,helper,target}]=job.sites
    assert.deepEqual([r.site,r.helper,r.target,r.script,+r.cap,+r.probe],
      [source,helper,target,job.digest,job.cap,+job.probe])
    assert.equal(+r.states,job.cap+1)
    assert.equal(+r.views,+r.states)
    assert.equal(+r.changed,job.probe?job.cap-6:0)
    if(job.probe) {
      assert.equal(r.firstTick,'5')
      assert.notEqual(r.referenceXYZ,r.candidateXYZ)
      assert.equal(+r.sockets,2*(job.cap-6))
    }
    for(const key of ['beforeTail','afterTail'])
      assert(r[key].split(',').map(Number).some(n=>n>0))
  }
  assert.equal(jobs.size,0)
  const keys=['states','checks','views','entries','markers','points','sockets','changed']
  assert.deepEqual(keys.map(k=>total(trials,k)),[9128,210,9128,139122,331860,238046,8932,4466])
  const sites=read('sites')
  assert.equal(sites.length,14)
  assert(sites.every(s=>s.neutral==='true'&&s.done!=='-'&&(s.stored==='-')!==(s.released==='-')))
  assert.equal(sites.filter(s=>s.stored!=='-').length,10)
  const moving=sites.filter(s=>s.orders.includes('pause'))
  assert.equal(moving.length,7)
  assert(moving.every(s=>s.orders==='move,factory,pause,resume'&&s.hold.startsWith('31-45/')))
})

test('T490 derives signed helper rotations from the sampled body across all 4,466 ticks',()=>{
  const actors=inventory('roster').filter(u=>u.model==='/units/uea0001/uea0001_lod0.scm')
  const owners=Map.groupBy(read('helper-controls'),r=>r.id)
  assert.equal(actors.length,12)
  assert.deepEqual(new Set(actors.map(u=>u.id)),new Set(owners.keys()))
  for(const actor of actors) {
    const points=owners.get(actor.id)
    assert.equal(points.length,2)
    for(const [i,p] of points.entries()) {
      const v=controls[p.controlKey][i]
      assert.equal(p.scaleBits,actor.scaleBits)
      assert.equal(p.slot,String(i))
      assert.equal(+p.parent,i-1)
      assert.equal(p.XYZ_WXYZ,v.XYZ_WXYZ)
      assert.equal(p.actions,'0')
    }
    assert.deepEqual(decode(points[1].XYZ_WXYZ),[0,0,0,1,0,0,0])
  }
  const poses=Map.groupBy(read('poses'),r=>r.case)
  assert.equal(poses.size,14)
  for(const trial of trials.filter(r=>r.probe==='1')) {
    const [root,child]=owners.get(trial.helper).map(r=>decode(r.XYZ_WXYZ).slice(3))
    let tick=5
    for(const row of poses.get(trial.case)) {
      assert.equal(row.entity,'3')
      assert.equal(+row.from,tick)
      assert(+row.through>=tick)
      tick=+row.through+1
      const body=decode(row.bodyXYZ_WXYZ),q=compose(root,body.slice(3))
      assert.deepEqual(compose(child,q),q)
      assert.deepEqual(q,decode(row.projectedWXYZ))
      assert.deepEqual([...body.slice(0,3),...rotate([0,0,1],q)],decode(row.observedXYZ_forward))
      if(row.from==='5')assert.equal(trial.referenceXYZ,row.observedXYZ_forward.split(' ').slice(0,3).join(' '))
    }
    assert.equal(tick,+trial.cap-1)
  }
})
