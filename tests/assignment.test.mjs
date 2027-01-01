import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import test from 'node:test'
import {table} from '../tools/differential/tables.mjs'
import {generate,familyCases} from '../tools/differential/cases.mjs'
import {family} from '../tools/differential/report.mjs'
import {readTraces} from './helpers/incoming.mjs'

const rows=(n,k)=>table(new URL('../spec/reference/fixtures/T'+n+'/'+k+'.tsv',import.meta.url))
const sum=(list,k)=>list.reduce((a,b)=>a+Number(b[k]),0)
const stamp=list=>hash('sha256','tick\tmarker\n'+list.map(t=>t.tick+'\t'+t.marker+'\n').join(''))
const groups=[[670,'incomingOther'],[672,'incomingAssignment']]
const traces=readTraces(670)
const trials=groups.flatMap(([n,group])=>{
  const refs=rows(n,'reference'), samples=traces(n)
  return familyCases(group).map((item,i)=>{
    const {job}=generate(item)
    return {n,job,reference:refs[i],events:samples.get(job.id)}
  })
})

test('T670 and T672 regenerate all orders and event streams, retaining the missed report',()=>{
  assert.equal(trials.length,16)
  assert.equal(new Set(trials.map(r=>family(r.job))).size,8)
  const refs=trials.map(r=>r.reference)
  assert.deepEqual(['state','checks','stored','entries','markers','extraFaults'].map(k=>sum(refs,k)),
    [6096,128,127,217826,60206,0])
  const missed=[]
  for(const {n,job,reference:r,events} of trials){
    assert.deepEqual([job.id,job.digest,stamp(events),events.length],
      [r.id,r.scriptSHA256,r.eventsSHA256,+r.markers])
    const checks=rows(n,'checks').filter(t=>t.id===job.id)
    assert.equal(checks.length,+r.stored)
    assert(checks.every(t=>t.stored===t.computed))
    for(let beat=0;beat<=job.cap;beat+=50){
      if(!checks.some(t=>+t.beat===beat))missed.push([job.id,beat])
    }
  }
  assert.deepEqual(missed,[['incoming-670-ual0001-early-p',350]])
  const repeat=rows(670,'repeat-reference')
  assert.equal(repeat.length,2)
  assert.equal(sum(repeat,'stored'),16)
  assert(rows(670,'repeat-primary-comparison').every(t=>t.firstUnequalLive==='-'))
  for(const [n] of groups)assert(rows(n,'summary').every(t=>t.neutral==='true'))
})

test('T672 identifies the assigned left arm before the next poll and refreshes it at launch',()=>{
  const assignments=rows(672,'assignments')
  assert.equal(assignments.length,8)
  const pair=assignments.filter(t=>t.id==='incoming-672-url0001-laser-p')
  const gun=pair.find(t=>t.weapon==='2'),laser=pair.find(t=>t.weapon==='6')
  assert.deepEqual([laser.assignedTick,laser.matchSlots,laser.firstHitTick],['258','9','259'])
  assert.deepEqual([gun.assignedTick,gun.fraction,gun.matchSlots,gun.launchTick,gun.launchSlots],
    ['261','0.75','6','262','6'])
  const xyz=field=>['X','Y','Z'].map(k=>+gun[field+k])
  assert.deepEqual(xyz('target'),[324.34310913085938,38.67251205444336,186.23207092285156])
  assert.deepEqual(xyz('firstGoal'),[324.30145263671875,38.775638580322266,186.2215118408203])
  assert.deepEqual(xyz('firstGoal'),xyz('launch'))
  const direct=assignments.filter(t=>t.attackCommand!=='-'&&t.weapon==='2')
  assert.deepEqual(direct.map(t=>[t.attackCommand,t.matchSlots]),[['258','2'],['259','2']])
  const shots=rows(672,'shots')
  assert.equal(shots.length,31)
  const first=shots.find(t=>t.id===gun.id&&t.tick===gun.firstBirth)
  assert.deepEqual(['goalX','goalY','goalZ'].map(k=>+first[k]),xyz('firstGoal'))
})

test('T671 separates the single assignment correction from the wider control paths',()=>{
  const arms=rows(671,'arms'), baseline=arms.filter(t=>t.arm==='base')
  const losses=baseline.filter(t=>t.live==='0')
  assert.deepEqual(losses.map(t=>t.id),['incoming-672-url0001-laser-a','incoming-672-url0001-laser-p'])
  for(const t of losses)assert.deepEqual([t.stateTick,t.checkTick,t.native],['261','300','1'])
  const values=list=>['states','checks','views','entries','native','unequal'].map(k=>sum(list,k))
  assert.deepEqual(values(baseline),[82,2,82,112,2,10496])
  const left=arms.filter(t=>t.arm==='left')
  assert.equal(left.length,8)
  assert.deepEqual(values(left),[0,0,0,0,0,3502])
  const full=arms.filter(t=>t.arm==='full')
  assert.deepEqual(values(full),[0,0,0,0,0,0])
  assert.equal(full.length,trials.length)
  for(const {reference:r} of trials){
    const arm=full.find(t=>t.id===r.id)
    assert.deepEqual([arm.live,arm.ordered,arm.stored,arm.eventsSHA256],['1','1',r.stored,r.eventsSHA256])
  }
})
