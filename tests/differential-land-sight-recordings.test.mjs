import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { currentProgress } from '../tools/differential/operation-progress.mjs'
import { activation } from '../tools/differential/report.mjs'
import { sightMarkers } from './helpers/differential-sight.mjs'

const rows = (name, suite = 'T803') => table(new URL('../spec/reference/fixtures/' + suite + '/' + name + '.tsv', import.meta.url))
const controls = rows('identities', 'T802')[0]
const sum = (data, k) => data.reduce((n, r) => n + Number(r[k]), 0)
const panels = [
  { suite:'T803', previous:'T802', family:'landSight', units:147, states:10908, reports:226, total:2913 },
  { suite:'T804', previous:'T803', family:'producerSight', units:5, states:502, reports:12, total:2913 }
]

for (const { suite, previous, family, units, states, reports, total } of panels) {
  const data = name => rows(name, suite)
  const grouped = name => Map.groupBy(data(name), r => r.group)
  const observers = grouped('observers'), bodies = grouped('bodies'), contacts = grouped('transitions')
  const tails = grouped('tails'), comparisons = Map.groupBy(data('comparison'), r => r.id)
  const readings = data('readers'), receipts = data('arms'), identities = data('identities')
  const exercised = data('exercises')
  const removed = suite === 'T804' ? data('products') : undefined
  const jobs = familyCases(family).filter(t => !t.id.startsWith('vision-803-deployment-')).map(t => generate(t).job)

  test(suite + ' binds every sight recording to its field, revision, script and installed read', () => {
    for (const records of [readings, receipts, identities]) assert.deepEqual(records.map(r => r.id), jobs.map(j => j.id))
    assert.equal(new Set(readings.map(t => t.replay)).size, jobs.length)
    assert.equal(new Set(receipts.map(t => t.manifest)).size, jobs.length)
    for (const [i, job] of jobs.entries()) {
      const a = receipts[i], r = readings[i], f = identities[i]
      assert.deepEqual([a.script, r.script, a.manifest, a.replay], [job.digest, job.digest, r.manifest, r.replay])
      assert.deepEqual([+a.cap, +a.seed, +a.states, +a.views], [job.cap, 9821, job.cap + 1, job.cap + 1])
      assert.deepEqual([a.eventsSHA256, r.eventsSHA256], [f['events.tsv'], f['events.tsv']])
      for (const k of ['commit', 'variant', 'mapSHA256', 'saveSHA256', 'headless_x64.exe', 'server_x64.exe', 'scfa-lua.nx2']) {
        assert.equal(f[k], controls[k], job.id + ' ' + k)
      }
      assert.deepEqual([r.logsync, r.unresolved, r.live, r.native, r.ordered, r.unequal], ['1', '1,2', '1', '0', '1', '0'])
      assert.deepEqual([r.checks, r.stored, a.stored, a.missing], [a.computed, a.computed, a.computed, '-'])
      const group = job.id.split('-')[2]
      const extra = comparisons.get(job.id)
      const original = tails.get(group)
      assert.deepEqual(extra.map(t => t.stream), ['state', 'checks', 'views', 'entries'])
      for (const [j, lane] of extra.entries()) {
        assert.equal(original[j].lane, lane.stream)
        assert.equal(original[j][job.probe ? 'probe' : 'ordinary'], lane.reference)
        if (lane.first === '-') {
          assert.equal(lane.differingBeats, '0')
          assert.equal(lane.installed, lane.reference)
        } else {
          assert(+lane.first > job.cap && +lane.differingBeats > 0)
        }
      }
      assert.equal(+r.strict, Number(extra.every(t => t.first === '-')))
    }
  })

  test(suite + ' reconstructs the recorded contacts and poses of every group with no predictive radius rule', () => {
    for (const [i, job] of jobs.entries()) {
      const group = job.id.split('-')[2], actors = observers.get(group)
      const positions = contacts.get(group).filter(t => +t.tick === 20).map(t => 328 + Number(t.offset))
      assert.equal(positions.length, 3)
      const products = removed?.filter(r => r.id === job.id)
      const markers = sightMarkers({ observers: actors, bodies: bodies.get(group), positions, cap: job.cap,
        transitions: contacts.get(group), products }, job.probe)
      if (products) {
        assert.equal(products.length, actors.length)
        for (const [j, r] of products.entries()) {
          assert.deepEqual([r.producer, r.linked, r.valid, r.disposalGuardPassed], [actors[j].id, 'true', '1', '1'])
          assert(markers[+r.row - 1].marker.startsWith('product|'))
        }
      }
      const digest = hash('sha256', 'tick\tmarker\n' + markers.map(r => r.tick + '\t' + r.marker + '\n').join(''))
      const a = receipts[i]
      assert.deepEqual([digest, markers.length], [a.eventsSHA256, +a.events])
      assert.equal(+a.common, 4 + 2 * actors.length + (products?.length ?? 0))
      const events = compareEvents(job, markers, markers)
      const observed = activation({ job, events }, true)
      const stored = exercised.filter(t => t.id === job.id)
      assert.deepEqual(observed.map(t => [t.id, t.scope, t.rows ?? 0, t.different ?? 0, t.state]),
        stored.map(t => [t.unit, t.scope, +t.rows, +t.unequal, t.state]))
      assert.equal(observed.length, job.probe ? actors.length : 0)
      if (!job.probe) continue
      for (const [j, w] of events.vision.windows.entries()) {
        const o = actors[j]
        assert.deepEqual([o.id, o.entity, +o.radius, +o.arrival, +o.removed, +o.on],
          [w.id, w.entity, w.radius, w.tick, w.removed, w.active])
        assert.equal(+o.windowEnd, j + 1 === actors.length ? job.cap - 2 : w.tick + 35)
        assert.equal(w.rows, w.active + 3 * (+o.windowEnd - w.tick + 1))
        assert(!w.preexisting && !w.carryover)
        if (products) {
          const c = data('closure')[j]
          assert.deepEqual([c.index, c.id, c.preexisting, c.endContact, c.eligible], [o.index, o.id, '0', '0', '0'])
          assert(!w.exercised && w.nominal && w.enabled && w.active === 18)
          assert.equal(w.radius, 4)
          for (const [k, t] of w.targets.entries()) {
            assert.deepEqual([t.acquired, t.lost, t.seen, t.radar], [w.tick + 1, w.tick + (k ? 3 : 21), k ? 2 : 20, 0])
          }
        } else assert(w.exercised)
        for (const [k, name] of ['near', 'middle', 'far'].entries()) {
          const t = w.targets[k]
          assert.deepEqual(['Acquire', 'Clear', 'Seen', 'RetainedOnly', 'Radar'].map(s => +o[name + s]),
            [t.acquired ?? -1, t.lost ?? -1, t.seen, t.present - t.seen, t.radar])
        }
      }
    }
  })

  test(suite + ' updates only eligible stationary sight operations from ' + previous, () => {
    const earlier = currentProgress(previous), after = currentProgress(suite)
    const byId = new Map(exercised.map(t => [t.unit, t]))
    assert.equal(byId.size, units)
    assert.equal(exercised.length, byId.size)
    assert.equal(sum(receipts, 'states'), states)
    assert.equal(sum(receipts, 'computed'), reports)
    assert.equal(sum(receipts, 'stored'), reports)
    if (removed) {
      assert(exercised.every(t => t.state === 'unobserved' && t.rows === '0' && t.unequal === '0'))
      assert.deepEqual(after.operations, earlier.operations)
      assert.deepEqual(after.changes, earlier.changes)
      assert.deepEqual(after.totals, earlier.totals)
      assert.equal(after.observations.unobserved, earlier.observations.unobserved + units)
      return
    }
    const expected = structuredClone(earlier.operations)
    const seen = new Set()
    for (const r of expected) {
      const exercise = byId.get(r.id)
      if (!exercise) continue
      seen.add(r.id)
      assert.equal(exercise.mechanic, 'intel')
      assert.equal(exercise.stage, 'sight')
      const open = r.untested.split(',')
      assert(open.includes('intel'))
      r.untested = open.filter(k => k !== 'intel').join(',') || '-'
      const existing = r.matched === '-' ? [] : r.matched.split(',')
      r.matched = existing.concat('intel').sort().join(',')
      const delta = after.changes.find(t => t.id === r.id && t.mechanic === 'intel')
      assert.equal(delta.sources, suite + '/' + exercise.id + '/' + exercise.seq)
    }
    assert.equal(seen.size, units)
    assert.deepEqual(after.operations, expected)
    assert.deepEqual(after.totals, { matched: total, untested: earlier.totals.untested - units, blocked: 100, different: 0 })
  })
}

test('T803 keeps both incomplete deployment prefixes and never credits either arm', () => {
  const partial = rows('partial'), reports = rows('partial-reports')
  const jobs = familyCases('landSightDeployment').map(r => generate(r).job)
  assert.equal(partial.length, 2)
  assert.equal(new Set(partial.map(t => t.replay)).size, 2)
  assert.equal(partial[0].commonDigest, partial[1].commonDigest)
  for (const [i, a] of partial.entries()) {
    assert.deepEqual([a.id, a.script, +a.markerCount], [jobs[i].id, jobs[i].digest, i ? 394 : 10])
    assert.deepEqual([a.goneRole, a.goneSubject, a.goneTick, a.completed, a.receipt], ['target', '1', '115', '0', '0'])
    assert.deepEqual([a.writerStatus, a.readerStatus, a.writerReaderStates, a.writerReaderChecks, a.writerReaderMarkers],
      ['0', '0', '1', '1', '1'])
    assert(!rows('readers').some(t => t.id === a.id))
    assert(!rows('exercises').some(t => t.id === a.id))
    assert.deepEqual([a.states, a.views, a.entries, a.computed], ['251', '251', '13079', '6'])
    const schedule = reports.filter(t => t.id === a.id)
    assert.deepEqual(schedule.map(t => +t.beat), [0, 50, 100, 150, 200, 250])
    assert.equal(schedule.filter(t => t.equal === '1').length, +a.stored)
    for (const t of schedule) {
      if (i && t.beat === '250') assert.deepEqual([t.priorAdvances, t.storedDigest, t.equal], ['-', '-', '0'])
      else {
        assert(+t.priorAdvances >= +t.beat)
        assert.equal(t.digest, t.storedDigest)
      }
    }
  }
  assert(rows('partial-streams').every(t => t.ordinary === t.probe && t.equal === '1'))
  const status = rows('partial-status')
  assert.deepEqual(status.map(t => t.id), ['drlk005', 'xrl0002', 'xrl0003', 'xrl0004', 'xrl0005'])
  assert(status.every(t => t.eligible === '0' && t.reasons.includes('incomplete-job')))
  assert.deepEqual(status.map(r => +r.active), [18, 18, 18, 0, 0])
  const far = rows('partial-contacts').filter(t => t.target === '3' && t.seen === '1')
  assert.deepEqual(far.map(t => t.tick), ['21', '56', '92'])
})

test('T803 separates surviving identities and file loads from unmeasured target damage', () => {
  const continuity = rows('output-presence'), reads = rows('output-loads')
  const products = new Map(rows('recipes', 'T736').map(r => [r.id, r.target]))
  assert.equal(continuity.length, 12)
  assert.equal(rows('target-evidence').length, 2)
  for (const t of rows('target-evidence')) {
    assert.deepEqual([t.subject, t.goneTick, t.healthSamples, t.damageCallbacks, t.attacker],
      ['gone|target|1', '115', '0', '0', 'unobserved'])
    const records = continuity.filter(r => r.id === t.id)
    const inputs = reads.filter(r => r.id === t.id)
    assert.equal(records.length, 6)
    assert.equal(inputs.length, 12)
    for (const [i, r] of records.entries()) {
      assert.equal(products.get(r.producer), r.output)
      const product = i % 2 === 1
      const tick = 20 + Math.floor(i / 2) * 36
      assert.equal(r.role, product ? 'inferred-product' : 'producer')
      assert.deepEqual([+r.entity, +r.scriptTick, +r.uBeats], [i + 1, tick, tick])
      assert.equal(r.dBeats, product ? '-' : String(tick + 18))
      for (const stream of ['E', 'N']) {
        const end = product ? 250 : tick + 17
        assert.deepEqual(['first', 'last', 'rows', 'gaps'].map(k => +r[k + stream]), [tick, end, end - tick + 1, 0])
      }
      const load = inputs.find(a => a.index === (product ? r.outputLoad : r.sourceLoad))
      assert.deepEqual([load.op, load.unit, load.file], ['read', product ? r.output : r.producer, load.unit + '_lod0.scm'])
    }
  }
})
