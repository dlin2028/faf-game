import assert from 'node:assert/strict'
import test from 'node:test'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderTrials } from './helpers/rider-trials.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'

const ledger = differentialLedger('T545', 114)
const { report, rows } = ledger

test('T545 fixes both ordinary and observed sinking decisions without a live regression', () => {
  const result = checkRiderTrials(ledger, 'T542', 'T544', 'base')
  assert.deepEqual(result.overall, [1816,222,6247761])
  assert.deepEqual(result.recovered, [900,20,900,2256,16357,21])
  assert.deepEqual(result.riders, [16032,352,153128,38351,746])
  assert.deepEqual(result.groups, ['-'])
  assert.deepEqual(report.delta.live, {matched:1812,recovered:4,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered, {matched:1798,recovered:18,regressed:0,different:0})
  const changes = rows('changes').filter(r => r.live === 'recovered')
  assert.deepEqual(changes.map(r => r.case).sort(), [
    'cargo-422-uec0001-0-a','cargo-422-uec0001-0-p',
    'cargo-422-urc0001-0-a','cargo-422-urc0001-0-p'
  ])
  for (const row of changes) {
    assert.deepEqual([row.priorLiveStage,+row.priorLiveTick,+row.priorStatesUnequal,+row.priorChecksUnequal],
      ['state',276,225,5])
  }
  assert.equal(rows('first').filter(r => r.stage==='control' && r.field==='x' && +r.tick===5).length,16)
  assert.deepEqual(report.operations.counts,{matched:2321,different:0,blocked:100,untested:3712})
  assert.deepEqual(report.structural,{groups:285,paths:341,t246Groups:18,t246Models:10})
})

test('T545 replays both arms of each affected shutdown case on the same installation', () => {
  const items = rows('tail-repeat')
  const original = new Map(rows('recordings').map(r => [r.id,r]))
  const arms = Map.groupBy(items,r => r.case)
  assert.equal(arms.size,8)
  const differences = []
  for (const [id,group] of arms) {
    assert.deepEqual(group.map(r => r.run),['base','repeat'])
    const a = original.get(id)
    assert.equal(a.strict,group[0].strict)
    for (const r of group) {
      assert.deepEqual([r.batch,r.scriptSHA256,r.replaySHA256,r.cap],[a.batch,a.scriptSHA256,a.replaySHA256,a.cap])
      assert.deepEqual([r.live,r.events,r.native,r.modelsInChange],['1','0','0','0'])
      const tails = r.views===r.referenceViews && r.entries===r.referenceEntries
      assert.equal(+r.strict,Number(tails))
    }
    if(group[0].strict!==group[1].strict)differences.push(id)
  }
  assert.deepEqual(differences.sort(),['fire-coast-west-xrb2309-a','fire-fleet-east-xes0102-a'])
})

test('T545 keeps the XRL0302 startup fault separate from the passing cases', () => {
  checkRiderFault(ledger)
})

test('T545 retains the transport poses and launches', () => {
  ledger.checkTransport()
})

test('T545 distinguishes strict changes after shutdown from recovered live intervals', () => {
  const c = report.comparison
  assert.deepEqual(report.delta.strict, {matched:22,recovered:1,regressed:4,different:1789})
  assert.deepEqual([c.strict,c.exactTails,c.missingReports], [23,24,11])
  assert.deepEqual(Object.values(c.metrics).map(({live,tailDifferences}) => [live,tailDifferences]),
    [[851660,0],[18700,0],[851660,12485],[11170406,95920]])
  const tails = rows('tails')
  assert.equal(tails.length,8)
  const changed = rows('changes').filter(r => r.strict === 'regressed')
  assert.deepEqual(changed.map(r => r.case).sort(),[
    'fire-fleet-east-xas0204-a','fire-fleet-east-xas0204-p',
    'fire-fleet-east-xes0102-a','water395-395-1-uas0302-p'
  ])
  assert.deepEqual(rows('changes').filter(r => r.strict === 'recovered').map(r => r.case),
    ['fire-coast-west-xrb2309-a'])
  for (const row of changed) {
    assert.equal(row.live,'matched')
    assert.equal(row.ordered,'matched')
    const frames = tails.filter(r => r.case === row.case)
    assert.deepEqual(frames.map(r => r.stream),['views','entries'])
    for (const t of frames) {
      assert(+t.firstTick > +t.cap)
      assert.equal(t.firstField,'presence')
      assert.equal(+t.candidateTailRows-Number(t.referenceTailRows),+t.differentRows)
    }
  }
})
