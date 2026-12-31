import assert from 'node:assert/strict'
import test from 'node:test'
import { differentialLedger } from './helpers/differential-ledger.mjs'
import { checkRiderTrials } from './helpers/rider-trials.mjs'
import { checkRiderFault } from './helpers/rider-fault.mjs'

const ledger = differentialLedger('T542', 113)
const { report, rows } = ledger

test('T542 restores seven probe traces without changing a live outcome', () => {
  const result = checkRiderTrials(ledger, 'T524', 'T540', 'base')
  assert.deepEqual(result.overall, [1784,206,6209410])
  assert.deepEqual(result.recovered, [0,0,0,0,2652,2])
  assert.deepEqual(result.riders, [8016,176,73138,35626,301])
  assert.deepEqual(result.groups, ['337','338','339','406','407','433'])
  assert.deepEqual(report.delta.live, {matched:1784,recovered:0,regressed:0,different:0})
  assert.deepEqual(report.delta.ordered, {matched:1777,recovered:7,regressed:0,different:0})
  const changes = rows('first').filter(r => r.set === 'T540')
  assert.equal(changes.length, 7)
  for (const r of changes) {
    assert(r.case.endsWith('-p'))
    assert.equal(+r.tick, r.case.includes('xsl0305') ? 266 : 265)
    assert.equal(r.field, r.case.includes('xrl0305') ? 'x' : 'forwardX')
  }
  assert.deepEqual(report.operations.counts, {matched:2314,different:0,blocked:100,untested:3719})
})

test('T542 reproduces the XRL0302 fault and excludes the pair from coverage', () => {
  checkRiderFault(ledger)
})

test('T542 checks the retained transport poses and projectile births', () => {
  ledger.checkTransport()
})

test('T542 retains the shutdown differences and keeps missing reports separate', () => {
  const c = report.comparison
  assert.deepEqual(report.delta.strict, {matched:22,recovered:4,regressed:0,different:1758})
  assert.deepEqual([c.strict,c.exactTails,c.missingReports], [26,27,10])
  assert.deepEqual(Object.values(c.metrics).map(({live,tailDifferences}) => [live,tailDifferences]),
    [[835628,0],[18348,0],[835628,12282],[11017278,96289]])
  assert.deepEqual(rows('tails'), [])
  const strict = rows('changes').filter(r => r.strict === 'recovered')
  assert.deepEqual(strict.map(r => r.case).sort(), [
    'fire-fleet-east-xas0204-a','fire-fleet-east-xas0204-p',
    'fire-fleet-east-xes0102-a','water395-395-1-uas0302-p'
  ])
  assert(strict.every(r => r.live === 'matched' && r.ordered === 'matched'))
})
