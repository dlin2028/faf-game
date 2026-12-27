import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {records} from '../../audit.mjs'
import {plan} from './fixture.mjs'

const read = name => records(readFileSync(new URL(name+'.tsv', import.meta.url),'utf8'),name)
const samples = read('samples')
const cases = plan.casesInOrder.map(c => c.id)
const at = (rows,key) => rows.filter(r => r.case === key)
const range = (a,b) => Array.from({length:b-a+1},(_,i)=>a+i)

test('round the offset at each parent and retain the last world point on release', () => {
  const f = Math.fround
  const u = 2**-17, e = 3*u/8
  assert.equal(plan.stepWorld,u)
  assert.equal(samples.length,32)
  for (const arm of plan.casesInOrder) {
    const rows = at(samples,arm.id)
    assert.deepEqual(rows.map(r=>+r.beat),plan.ticks)
    let last = 120
    for (const [i,r] of rows.entries()) {
      const rail = plan.railBaseX[i] + u * Number(r.rail_steps)
      const dock = f(f(f(rail-(1+e))-(2+e))-(1+e))
      const plain = f(rail-(4+3*e))
      assert.equal(+r.rail_steps,arm.railStepsFromBase[i])
      assert.equal(+r.slot,arm.slot)
      assert.equal(rail-4+u*r.dock_residual,dock)
      assert.equal(rail-4+u*r.plain_residual,plain)
      assert.equal(plain-dock,-u)
      assert.equal(r.parent,plan.parent[i])
      if (r.parent==='owner') last = arm.target==='plain' ? plain : dock
      assert.equal(plan.cargoBaseX[i]+u*r.cargo_steps,last)
      assert.equal(+r.cargo_steps,arm.cargoStepsFromBase[i])
    }
  }
})

test('keep the extra recording advances and every shared shutdown packet', () => {
  const roles = read('roles'), streams = read('streams')
  assert.deepEqual(streams.map(s=>s.case),cases)
  assert.deepEqual(streams.map(s=>+s.advances),[33,33,33,45])
  assert.equal(new Set(streams.map(s=>s.recording_sha256)).size,2)
  assert.equal(new Set(streams.map(s=>s.check)).size,1)
  assert.equal(roles.length,12)
  assert.equal(new Set(roles.map(r=>r.checks_sha256)).size,1)
  for (const s of streams) {
    const [live,a,b] = at(roles,s.case)
    assert.deepEqual([live.role,a.role,b.role],['server','clean','sampled'])
    assert.deepEqual([live.events,a.events,b.events],['98','9','98'])
    assert.deepEqual([s.beat,s.prior_advances,s.source],['0','0','0'])
    assert.equal(+live.states,33)
    assert.equal(a.states_sha256,b.states_sha256)
    for (const r of [live,a,b]) {
      assert.deepEqual([r.checks,r.warnings,r.startup_faults],['1','7','1'])
    }
    for (const r of [a,b]) {
      assert.equal(+r.states,+s.advances+3)
      assert.equal(+r.packets,+s.shared_packets)
      assert.ok(+r.packets>=+r.states)
      assert.deepEqual([s[r.role+'_first'],s[r.role+'_packets'],s[r.role+'_entries']],['-','0','0'])
      assert.equal(r.entries,a.entries)
    }
  }
})

test('a matching next cargo position fails to predict equal publication at beat nine', () => {
  const rows = read('comparisons')
  assert.equal(rows.length,12)
  for (const [pair,bounds] of Object.entries(plan.predictedChangedBeatsInclusiveByPair)) {
    const matched = rows.filter(r=>r.pair===pair)
    assert.deepEqual(matched.map(r=>r.mode),['clean','sampled'])
    const diagonal = pair===plan.scoreLastSeparately
    const observed = diagonal ? [8,9] : bounds
    for (const r of matched) {
      assert.deepEqual([+r.expected_start,+r.expected_last],bounds)
      assert.deepEqual([+r.first,+r.last],observed)
      const count = range(...observed).length
      assert.deepEqual([+r.changed,+r.entries,+r.packets],[count,count,count])
      assert.deepEqual([r.first_miss,r.prediction],diagonal?['9','reject']:['-','pass'])
    }
  }
  const [p,d] = ['PB','DF'].map(id=>at(samples,id))
  assert.deepEqual(p.filter((r,i)=>r.cargo_steps!==d[i].cargo_steps).map(r=>r.beat), ['9'])
  assert.equal(p[2].beat,'10')
  assert.equal(p[2].cargo_steps,d[2].cargo_steps)
})
