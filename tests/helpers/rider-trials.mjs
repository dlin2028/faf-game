import assert from 'node:assert/strict'
import { table } from '../../tools/differential/tables.mjs'

const sum = (rows, key) => rows.reduce((total, row) => total + Number(row[key]), 0)

export function checkRiderTrials(ledger, previous, additions, arm) {
  const cases = ledger.checkTrials(previous)
  const fresh = cases.filter(row => row.set !== previous)
  const file = new URL('../../spec/reference/fixtures/' + additions + '/trials.tsv', import.meta.url)
  const baseline = table(file).filter(t => t.run === arm)
  const cargo = ledger.rows('cargo')
  const changes = ledger.rows('changes').filter(r => r.set === additions)
  const observed = ledger.rows('first').filter(r => r.set === additions)
  const byId = new Map(baseline.map(t => [t.id, t]))
  assert.equal(byId.size, baseline.length)
  assert.equal(fresh.length, baseline.length)
  assert.equal(cargo.length, fresh.length)
  assert.equal(changes.length, baseline.filter(r => +r.statesDiff || +r.markerDiff).length)
  assert.equal(observed.length, baseline.filter(r => +r.markerDiff).length)
  for (const row of fresh) {
    const before = byId.get(row.id)
    const run = cargo.find(r => r.id === row.id)
    assert.equal(row.set, additions)
    assert.equal(before.pin, ledger.report.prior)
    assert.equal(run.death, before.group)
    for (const key of ['scriptSHA256','replaySHA256','states','checks','stored','entries','markers']) {
      assert.equal(row[key], before[key], row.id + ' ' + key)
      assert.equal(row[key], run[key], row.id + ' ' + key)
    }
    assert.deepEqual([row.cap,row.live,row.ordered,row.strict], ['500','1','1','0'])
    assert.deepEqual([run.live,run.ordered,run.strict], ['1','1','0'])
    const tails = run.tail.split(',').map(item => item.split('/'))
    assert.deepEqual(tails.map(([name]) => name), ['views','entries'])
    assert(tails.every(([,tick,count]) => +tick > +row.cap && +count > 0))
    const change = changes.find(c => c.case === row.id)
    const first = observed.find(o => o.case === row.id)
    // An ordinary script can publish the same markers despite a divergent state.
    assert.equal(Boolean(first), +before.markerDiff > 0)
    if (first) {
      assert.deepEqual([first.side,first.tick,first.stage,first.field,first.eventsUnequal],
        ['prior',before.firstMarker,before.stage,before.field,before.markerDiff])
    }
    if (+before.statesDiff === 0 && !first) {
      assert.equal(change, undefined)
      continue
    }
    assert.equal(change.live, +before.statesDiff ? 'recovered' : 'matched')
    assert.equal(change.ordered, first ? 'recovered' : 'matched')
    assert.deepEqual([change.priorStatesUnequal,change.priorChecksUnequal,change.priorEventsUnequal],
      [before.statesDiff,before.checksDiff,before.markerDiff])
    assert.deepEqual([change.currentStatesUnequal,change.currentChecksUnequal,change.currentEventsUnequal],
      ['0','0','0'])
  }
  const all = ledger.rows('comparison').at(-1)
  const summary = ledger.report.comparison
  assert.equal(summary.nativeMismatches, 0)
  assert.deepEqual([+all.withPrior,+all.new,+all.missingReports], [cases.length,0,sum(cases,'checks')-sum(cases,'stored')])
  assert.equal(summary.matchedEvents, cases.length)
  assert.equal(summary.matchedLive, cases.length)
  const operations = ledger.rows('operations')
  const counts = {matched:0,different:0,blocked:0,untested:0}
  assert.equal(new Set(operations.map(r => r.id)).size, 675)
  for (const r of operations) {
    const seen = new Set()
    for (const key of Object.keys(counts)) {
      if (r[key] === '-') continue
      for (const op of r[key].split(',')) {
        assert(!seen.has(op), r.id + ' ' + op)
        seen.add(op)
        counts[key]++
      }
    }
  }
  assert.deepEqual(counts, ledger.report.operations.counts)
  assert.equal(Object.values(counts).reduce((n,c) => n+c), 6133)
  assert.equal(counts.different, 0)
  const overall = [cases.length, new Set(cases.map(r => r.batch)).size, sum(cases, 'markers')]
  const recovered = ['States','Checks','Views','Entries','Events','Points'].map(k => +all['prior'+k+'Unequal'])
  const riders = ['states','checks','entries','markers','calls'].map(k => sum(cargo, k))
  const groups = [...new Set(cargo.map(r => r.death))].sort()
  return { overall, recovered, riders, groups }
}
