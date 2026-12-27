import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {records} from '../../audit.mjs'

const file = n => readFileSync(new URL(n,import.meta.url),'utf8')
const table = n => records(file(n+'.tsv'),n)
const plan = JSON.parse(file('plan.json'))
const [trial] = plan.cases
const arms = table('arms')
const [live,...readers] = table('roles')
const pairs = table('pairs')
const arm = role => arms.find(r=>r.arm===role.replace(/-observed$/,''))
const count = (rows,k) => rows.reduce((n,r)=>n+Number(r[k]),0)

test('removal, dual payment and report position remain separate', () => {
  const events = table('events'), reports = table('reports')
  assert.equal(events.length,14)
  for (const [i,row] of events.entries()) {
    const beat = trial.request+87+3*i
    assert.deepEqual([+row.ordinal,+row.erased,+row.inventory,+row.offer,+row.mass,+row.energy],
      [i+1,beat,beat,beat,beat+1,beat+1])
    assert.equal(+row.erased,trial.erase[i])
    assert.equal(+row.mass,trial.credit[i])
  }
  assert.deepEqual(reports.map(r=>+r.beat),plan.liveChecks)
  for (const r of reports) {
    assert.ok(+r.prior_advances>=+r.beat && +r.prior_advances<370 && +r.prior_advances<=+r.beat+127)
    assert.equal(r.reference_phase, +r.beat<trial.move ? 'waiting'
      : +r.beat<trial.work ? 'moving' : +r.beat===300 ? 'erasure' : 'complete')
  }
  const probe = reports.find(r=>+r.beat===plan.probe)
  assert.equal(+probe.ordinal,12)
  assert.equal(events[+probe.ordinal-1].erased,probe.beat)
  assert.equal(probe.prior_advances,'301')
})

test('one prediction matches both reader modes and the two subsets partition all changes', () => {
  const p = plan.partition
  assert.deepEqual(arms.map(r=>r.arm),['reference','empty','child',...p.arms])
  const first = arm('first'), rest = arm('rest')
  for (const r of [first,rest]) {
    assert.equal(r.origins,p.origins[r.arm])
    assert.equal(+r.changed,p.changedE2At113[r.arm])
  }
  assert.equal(+first.changed + +rest.changed, +arm('child').changed)
  assert.deepEqual(arms.filter(r=>r.removed_in_set==='true').map(r=>r.arm),['child','rest'])
  const fits = Object.entries(p.predictedUnequalChecks).filter(([,rule])=>
    p.arms.every(k=>(rule[k].join(',')||'-')===arm(k).unequal))
  assert.deepEqual(fits.map(([key])=>key),['erasedInRest'])
  assert.equal(readers.length,10)
  assert.equal(+live.states,plan.serverStates)
  assert.equal(+live.exit,0)
  for (const r of arms) {
    const group = readers.filter(v=>arm(v.role)===r)
    assert.deepEqual(group.map(g=>g.role),[r.arm,r.arm+'-observed'])
    assert.deepEqual(group.map(g=>+g.samples),[0,plan.samples])
    for (const g of group) {
      assert.equal(+g.states,373)
      assert.equal(+g.checks,plan.liveChecks.length)
      assert.equal(+g.exit,r.unequal==='-'?0:1)
      assert.ok(+g.packets>=+g.states)
    }
  }
})

test('each reader pair includes every shared packet and accounts for both tails', () => {
  const expected = readers.flatMap((right,i)=>readers.slice(0,i).map(left=>[left.role,right.role]))
  assert.deepEqual(pairs.map(p=>[p.left,p.right]),expected)
  for (const p of pairs) {
    const a = arm(p.left), b = arm(p.right)
    const bothPartial = new Set([a.arm,b.arm])
    const split = bothPartial.has('first') && bothPartial.has('rest')
    const updates = split ? +a.changed + +b.changed : Math.abs(a.changed-b.changed)
    assert.equal(+p.updates,updates)
    assert.deepEqual([p.state,p.view,p.view_field],updates?['113','113','9']:['-','-','-'])
    assert.equal(p.checks,a.removed_in_set===b.removed_in_set?'-':'300')
    const sides = ['left','right'].map(k=>readers.find(r=>r.role===p[k]))
    assert.equal(+p.shared_packets,Math.min(...sides.map(r=>+r.packets)))
    for (const [i,k] of ['left','right'].entries()) {
      assert.equal(+p.shared_packets + +p[k+'_packets'],+sides[i].packets)
      assert.equal(+p.shared_entries + +p[k+'_entries'],+sides[i].entries)
    }
  }
  assert.equal(count(pairs,'left_packets')+count(pairs,'right_packets'),34)
  assert.equal(count(pairs,'left_entries')+count(pairs,'right_entries'),68)
})
