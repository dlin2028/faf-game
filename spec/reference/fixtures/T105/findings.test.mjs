import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {records} from '../../audit.mjs'

const text = path => readFileSync(new URL(path,import.meta.url),'utf8')
const table = name => records(text(name+'.tsv'),name)
const plan = JSON.parse(text('plan.json'))
const earlier = JSON.parse(text(plan.timingControl.file))
const lookup = (rows,id) => rows.find(row=>row.arm===id)
const earlierArms = table('../T103/arms'), arms = table('arms')

test('the 18 tick shift moves the sixth removal to the twelfth former time', () => {
  const shift = plan.timingControl.requestDelta
  const [before] = earlier.cases, [after] = plan.cases
  assert.equal(shift,18)
  for (const key of ['request','move','work']) assert.equal(after[key],before[key]+shift)
  const old = table('../T103/events'), events = table('events')
  assert.equal(events.length,14)
  for (const [i,e] of events.entries()) {
    assert.equal(+e.ordinal,i+1)
    for (const k of ['erased','inventory','offer','mass','energy']) {
      assert.equal(+e[k],+old[i][k]+shift)
      assert.equal(+e[k],['mass','energy'].includes(k)?after.credit[i]:after.erase[i])
    }
  }
  const reports = table('reports')
  assert.deepEqual(reports.map(r=>+r.beat),plan.liveChecks)
  assert.deepEqual(reports.map(r=>+r.prior_advances),[0,51,102,152,203,253,303,353])
  const probe = reports.find(r=>+r.beat===plan.probe)
  assert.deepEqual([probe.reference_phase,+probe.ordinal],['erasure',6])
  assert.equal(events[+probe.ordinal-1].erased,probe.beat)
  assert.equal(old[11].erased,probe.beat)
  assert.equal(events[5].mass,'301')
})

function survivors(group) {
  const p = plan.partition
  return Object.entries(p.predictedUnequalChecks)
    .filter(([,set])=>p.arms.every(k=>lookup(group,k).unequal===(set[k].join(',')||'-')))
    .map(([rule])=>rule)
}

test('the predeclared ID test reverses the two partial-arm results', () => {
  const shape = rows => rows.map(r=>[r.arm,r.origins,r.changed])
  assert.deepEqual(shape(arms),shape(earlierArms))
  assert.equal(plan.partition.predictedMembership,'first')
  assert.deepEqual(earlierArms.filter(r=>r.removed_in_set==='true').map(r=>r.arm),['child','rest'])
  assert.deepEqual(arms.filter(r=>r.removed_in_set==='true').map(r=>r.arm),['child','first'])
  assert.deepEqual(survivors(arms),['erasedKey'])
  assert.deepEqual(survivors(earlierArms),['fixedRest'])
  for (const flag of ['-','300']) {
    const both = arms.map(r=>({...r,unequal:flag}))
    assert.deepEqual(survivors(both),[])
  }
})

test('every pair repeats the split update distances while the unequal checks change sides', () => {
  const before = table('../T103/pairs'), pairs = table('pairs')
  const [live,...readers] = table('roles')
  assert.deepEqual([+live.states,+live.checks,+live.exit],[361,8,0])
  assert.equal(readers.length,10)
  const group = role => lookup(arms,role.replace(/-observed$/,''))
  for (const r of readers) {
    assert.equal(+r.states,372+3)
    assert.equal(+r.checks,8)
    assert.equal(+r.exit,Number(group(r.role).removed_in_set==='true'))
    assert.equal(+r.samples,r.role.endsWith('-observed')?351:0)
  }
  assert.equal(pairs.length,45)
  let packets = 0, entries = 0
  for (const [i,p] of pairs.entries()) {
    for (const k of ['left','right','state','view','view_field','updates']) assert.equal(p[k],before[i][k])
    const differ = group(p.left).removed_in_set!==group(p.right).removed_in_set
    assert.equal(p.checks,differ?'300':'-')
    const sides = ['left','right']
    const one = k => readers.find(r=>r.role===p[k])
    assert.equal(+p.shared_packets,Math.min(...sides.map(k=>+one(k).packets)))
    assert.ok(+p.shared_packets>=375)
    for (const k of sides) {
      const extra = +p[k+'_packets'], updates = +p[k+'_entries']
      assert.equal(+p.shared_packets+extra,+one(k).packets)
      assert.equal(+p.shared_entries+updates,+one(k).entries)
      packets+=extra
      entries+=updates
    }
  }
  assert.deepEqual([packets,entries],[39,78])
})
