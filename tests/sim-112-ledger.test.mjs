import assert from 'node:assert/strict'
import test from 'node:test'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderTrials } from './helpers/rider-trials.mjs'

const ledger = differentialLedger('T524', 112)
const { report, rows } = ledger

test('T524 keeps every earlier recording and recovers six state failures and six marker failures', () => {
  const result = checkRiderTrials(ledger, 'T521', 'T523', 'base')
  assert.deepEqual(result.overall, [1768,198,6173784])
  assert.deepEqual(result.recovered, [1254,26,1254,2226,5658,47])
  assert.deepEqual(result.riders, [4008,88,37648,13014,197])
  assert.deepEqual(result.groups, ['427','428','429'])
  for (const metric of ['live','ordered']) {
    assert.deepEqual(report.delta[metric], {matched:1762,recovered:6,regressed:0,different:0})
  }
  const changes = rows('changes').filter(r => r.set === 'T523')
  assert.equal(changes.length,7)
  const distinct = changes.filter(r => r.live !== r.ordered)
  assert.deepEqual(distinct.map(r => [r.case,r.live,r.ordered]).sort(), [
    ['cargo-422-xsl0304-1-a','recovered','matched'],
    ['cargo-422-xsl0304-2-p','matched','recovered']
  ])
  assert.deepEqual(report.operations.counts, {matched:2312,different:0,blocked:100,untested:3721})
})

test('T524 checks every retained transport pose and projectile birth', () => {
  ledger.checkTransport()
})

test('T524 separates every change after the final live sample from agreement through the cap', () => {
  const c = report.comparison
  assert.deepEqual(report.delta.strict, {matched:22,recovered:0,regressed:1,different:1745})
  assert.deepEqual([c.strict,c.exactTails,c.missingReports], [22,23,10])
  assert.deepEqual(Object.values(c.metrics).map(({live,tailDifferences}) => [live,tailDifferences]),
    [[827612,0],[18172,0],[827612,12152],[10944140,96272]])
  const tails = rows('tails')
  assert.equal(new Set(tails.map(r => r.case)).size, report.delta.strict.regressed)
  for (const row of tails) {
    assert.equal(row.strict, 'regressed')
    assert(+row.firstTick > +row.cap)
  }
})

test('T524 repeats the lost strict naval comparison with unchanged recordings on both editions', () => {
  const repeats = rows('tail-repeat')
  assert.equal(repeats.length,12)
  const records = new Map(rows('recordings').map(t => [t.id,t]))
  for (const r of repeats) {
    const recording = records.get(r.id)
    assert.deepEqual([r.scriptSHA256,r.replaySHA256,r.cap,r.states,r.checks,r.markers],
      ['scriptSHA256','replaySHA256','cap','states','checks','markers'].map(key => recording[key]))
    assert.deepEqual([+r.live,+r.ordered,+r.nativeMismatches,+r.xsl0304Reads],[1,1,0,0])
    assert(r.firstExtraOrMissing === '-' || +r.firstExtraOrMissing > +r.cap)
  }
  const ordinary = repeats.filter(r => r.id.endsWith('-a'))
  assert.deepEqual(ordinary.map(r => +r.sim),[111,112,111,112,112,111])
  assert.deepEqual(ordinary.map(r => +r.candidateViews),[19,24,24,24,21,22])
  assert.deepEqual(ordinary.map(r => +r.strict),[1,0,0,0,0,0])
  assert(ordinary.every(r => +r.referenceViews === 19 && +r.referenceEntries === 203))
})
