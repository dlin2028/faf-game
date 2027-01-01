import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import test from 'node:test'
import {table} from '../tools/differential/tables.mjs'
import {generate,familyCases} from '../tools/differential/cases.mjs'
import {compareEvents} from '../tools/differential/compare.mjs'
import {family} from '../tools/differential/report.mjs'
import {readTraces} from './helpers/incoming.mjs'

const rows=(n,k)=>table(new URL('../spec/reference/fixtures/T'+n+'/'+k+'.tsv',import.meta.url))
const sum=(list,k)=>list.reduce((a,b)=>a+Number(b[k]),0)
const stamp=list=>hash('sha256','tick\tmarker\n'+list.map(t=>t.tick+'\t'+t.marker+'\n').join(''))
const events=readTraces(679)(679)
const jobs=familyCases('incomingSupportAssignment').map(item=>generate(item).job)
const refs=rows(679,'reference')

test('T679 reproduces both UEF support commander recordings and every stored report',()=>{
  assert.equal(jobs.length,2)
  assert.equal(family(jobs[0]),family(jobs[1]))
  assert.deepEqual(jobs.map(t=>t.id),refs.map(t=>t.id))
  assert.deepEqual(['state','views','entries','checks','stored','markers','extraFaults'].map(k=>sum(refs,k)),
    [762,762,27640,16,16,8047,0])
  for(const [i,job]of jobs.entries()){
    const t=refs[i],record=events.get(job.id)
    assert.deepEqual([job.digest,stamp(record),record.length],[t.scriptSHA256,t.eventsSHA256,+t.markers])
    const checks=rows(679,'checks').filter(r=>r.id===job.id)
    assert.deepEqual(checks.map(r=>+r.beat),[0,50,100,150,200,250,300,350])
    assert(checks.every(r=>r.stored===r.computed))
    const comparison=compareEvents(job,record,record)
    assert.equal(comparison.different,0)
    if(!job.probe)continue
    const m=comparison.incoming
    assert.deepEqual([m.attached,m.detached,m.births,m.hits.length,m.damage.length],[41,252,6,56,58])
  }
  assert(rows(679,'tails').every(t=>t.firstUnequalLive==='-'))
})

test('T679 distinguishes a direct return to rest from an advancing release',()=>{
  const readings=rows(679,'selection')
  const held=readings.filter(r=>r.weapon==='2'&&r.phase==='tick'&&+r.tick>=252&&+r.tick<=258)
  assert.deepEqual(held.map(r=>[+r.tick,+r.fraction]),[[252,1],[253,1],[254,1],[255,1],[256,1],[257,1],[258,0]])
  const selected=readings.filter(r=>r.selected===r.rider)
  assert.equal(selected.length,356)
  assert(selected.every(t=>t.matchSlots==='9'&&+t.fraction===0))
  const assignments=rows(679,'assignments')
  assert.deepEqual(assignments.map(t=>[+t.weapon,+t.assignedTick,+t.launchTick,+t.matchSlots,+t.launchSlots]),
    [[2,261,262,9,9],[6,262,263,9,9]])
  const xyz=[324.42913818359375,38.490310668945312,186.61015319824219]
  for(const t of assignments){
    for(const stem of ['target','launch'])assert.deepEqual(['X','Y','Z'].map(k=>+t[stem+k]),xyz)
    assert.deepEqual([t.fraction,t.launchFraction,t.targetOriginChanged],['0','0','false'])
  }
  const shots=rows(679,'shots')
  assert.equal(shots.length,6)
  assert(shots.every(r=>r.matchSlots==='9'&&r.goalMatches==='true'&&r.originMatches==='true'))
  const summary=rows(679,'summary')
  assert.equal(summary.length,1)
  const {neutral,firstPostDetachAdvance,firstLaunchSlot,hits}=summary[0]
  assert.deepEqual([neutral,firstPostDetachAdvance,firstLaunchSlot,hits],['true','-','9','56'])
})

test('T680 isolates the head and six leg controls without claiming a live divergence',()=>{
  const arms=rows(680,'arms')
  assert.equal(arms.length,6)
  for(const t of arms){
    const r=refs.find(x=>x.id===t.id)
    assert.deepEqual([t.states,t.checks,t.entries,t.markers,t.reads,t.live],
      [r.state,r.checks,r.entries,r.markers,'1','1'])
    assert.equal(t.eventsSHA256===r.eventsSHA256,t.ordered==='1')
  }
  const probe=arms.filter(t=>t.id.endsWith('-p'))
  assert.deepEqual(probe.map(t=>[t.arm,+t.different,+t.positions,+t.directions]),
    [['installed',2268,1947,2268],['head',1944,1944,1944],['full',0,0,0]])
  const first=rows(680,'first')
  const head=first.find(t=>t.slot==='9')
  assert.deepEqual([head.arm,head.firstTick,head.firstXYZ,+head.position,+head.direction],
    ['installed','40','55',3,324])
  const legs=first.filter(t=>t.slot!=='9')
  assert.equal(legs.length,12)
  for(const arm of ['installed','head']){
    const selected=legs.filter(t=>t.arm===arm)
    assert.deepEqual(selected.map(t=>+t.slot),[1,2,4,5,11,12])
    assert(selected.every(t=>t.position==='324'&&t.direction==='324'))
  }
})
