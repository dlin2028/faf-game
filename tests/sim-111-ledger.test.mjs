import assert from 'node:assert/strict'
import test from 'node:test'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderTrials } from './helpers/rider-trials.mjs'

const ledger = differentialLedger('T521', 111)
const { report, rows } = ledger

test('T521 resolves eight live failures and eight marker failures across nine distinct recordings', () => {
  const result = checkRiderTrials(ledger, 'T517', 'T519', '110')
  assert.deepEqual(result.overall, [1760,194,6160770])
  assert.deepEqual(result.recovered, [1622,32,1622,2034,8087,77])
  assert.deepEqual(result.riders, [11022,242,107958,25206,549])
  assert.deepEqual(result.groups, ['245','246','288','289','290'])
  for (const metric of ['live','ordered']) {
    assert.deepEqual(report.delta[metric], {matched:1752,recovered:8,regressed:0,different:0})
  }
  const changes = rows('changes').filter(r => r.set === 'T519')
  const distinct = changes.filter(r => r.live !== r.ordered)
  assert.deepEqual(distinct.map(r => [r.case,r.live,r.ordered]).sort(), [
    ['cargo-422-xal0305-1-a','recovered','matched'],
    ['cargo-422-xal0305-3-p','matched','recovered']
  ])
  assert.deepEqual(report.operations.counts, {matched:2311,different:0,blocked:100,untested:3722})
})

test('T521 checks every retained transport pose and projectile birth', () => {
  ledger.checkTransport()
})

test('T521 retains four strict regressions with their first post-cap rows', () => {
  const c = report.comparison
  assert.deepEqual(report.delta.strict, {matched:22,recovered:1,regressed:4,different:1733})
  assert.deepEqual([c.strict,c.exactTails,c.missingReports], [23,24,10])
  assert.deepEqual(Object.values(c.metrics).map(({live,tailDifferences}) => [live,tailDifferences]),
    [[823604,0],[18084,0],[823604,12093],[10906492,95466]])
  const tails = rows('tails')
  assert.deepEqual(tails.map(r => +r.differentRows), [2,4,4,32,9,153,1,12])
  assert.deepEqual([...new Set(tails.map(r => +r.firstTick))], [470,220,415,222])
  for (const row of tails) {
    assert.equal(row.strict, 'regressed')
    assert.equal(row.firstField, 'presence')
    assert(+row.firstTick > +row.cap)
    assert.equal(+row.candidateTailRows - +row.referenceTailRows, +row.differentRows)
  }
})
