import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { table } from '../tools/differential/tables.mjs'
import { activation } from '../tools/differential/report.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { currentProgress, operationProgress } from '../tools/differential/operation-progress.mjs'
import { sightMarkers } from './helpers/differential-sight.mjs'

const rows = name => table(new URL('../spec/reference/fixtures/T802/' + name + '.tsv', import.meta.url))
const observers = rows('observers')
const bodies = rows('bodies')
const positions = [334, 340, 350]

test('T802 reconstructs all sampled bodies, observations and the unchanged installed marker streams', () => {
  const arms = rows('arms'), readers = rows('readers'), inputs = rows('identities')
  const comparison = rows('comparison'), tails = rows('tails')
  assert.equal(observers.length, 40)
  assert.equal(bodies.length, 46)
  assert.equal(comparison.length, 8)
  assert.equal(tails.length, 4)
  const cases = familyCases('structureVision').map(generate)
  assert.deepEqual(arms.map(r => r.id), cases.map(t => t.job.id))
  for (const [i, { job }] of cases.entries()) {
    const a = arms[i], r = readers[i], f = inputs[i]
    const list = sightMarkers({ observers, bodies, positions }, job.probe)
    const digest = hash('sha256', 'tick\tmarker\n' + list.map(t => t.tick + '\t' + t.marker + '\n').join(''))
    assert.deepEqual([a.script, a.id, a.eventsSHA256, +a.events, +a.common],
      [job.digest, job.id, digest, list.length, 84])
    assert.deepEqual([r.eventsSHA256, f['events.tsv'], f.id, f.variant], [digest, digest, job.id, 'syrtis'])
    assert.equal(f.commit, '3478e1617c8d20e97d5ec1789c58b70ebf759406')
    assert.equal(f.mapSHA256, 'c8bd77137fe135ed10c8d63239ec774f904a8be37e2ae71109302685fbf6eae4')
    assert.deepEqual([+a.seed, +a.cap, +a.states, +a.views, +a.entries, +a.computed, +a.stored, a.missing],
      [9821, 1500, 1501, 1501, 18918, 31, 31, '-'])
    assert.equal(list.length, i ? 5286 : 84)
    assert.deepEqual([r.logsync, r.unresolved, r.warnings, r.ordered, r.unequal, r.strict],
      ['1', '1,2', '1,1,1', '1', '0', '0'])
    const advances = a.beatAtAdvance.split(',').map(p => p.split('@').map(Number))
    assert.equal(advances.length, 31)
    for (const [n, [beat, advance]] of advances.entries()) {
      assert.equal(beat, 50 * n)
      assert(advance >= beat && advance <= +a.advances && (!n || advance >= advances[n - 1][1]))
    }
    const events = compareEvents(job, list, list)
    const observations = activation({ job, events }, true)
    const exercises = rows('exercises').filter(t => t.id === a.id)
    assert.equal(observations.length, i ? 40 : 0)
    assert.deepEqual(observations.map(t => [t.id, t.mechanic, t.stage, t.scope, t.state, t.rows, t.different]),
      exercises.map(t => [t.unit, t.mechanic, t.stage, t.scope, t.state, +t.rows, +t.unequal]))
    const later = comparison.filter(q => q.id === job.id)
    assert.deepEqual(later.map(t => t.stream), ['state', 'checks', 'views', 'entries'])
    for (const [j, t] of later.entries()) {
      assert.equal(tails[j].lane, t.stream)
      assert.equal(t.reference, tails[j][i ? 'probe' : 'ordinary'])
      assert.equal(tails[j].firstUnequalBeat, j < 2 ? '-' : '1516')
      assert.equal(t.first, j < 2 ? '-' : i ? '1523' : '1516')
      assert.equal(t.field, j < 2 ? '-' : 'presence')
      assert.equal(+t.differingBeats, j < 2 ? 0 : i ? 1 : 8)
      assert.equal(+t.installed, [13, 0, 23, 58][j])
    }
  }
})

test('T802 preserves the longer two near contacts independently of middle contact loss', () => {
  const prolonged = new Set(['xeb0104', 'xeb0204'])
  for (const [i, r] of observers.entries()) {
    const at = 20 + 36 * i
    assert.deepEqual([+r.index, +r.arrival, +r.removed, +r.on, +r.windowEnd],
      [i + 1, at, at + 18, 18, i === 39 ? 1498 : at + 35])
    for (const place of ['near', 'middle', 'far']) {
      const seen = place === 'near' || (place === 'middle' && +r.radius >= 14)
      const after = place === 'near' && prolonged.has(r.id) ? 7 : 3
      const fields = ['Acquire', 'Last', 'Clear', 'Seen', 'AfterRemoval', 'RetainedOnly', 'Radar']
      assert.deepEqual(fields.map(k => +r[place + k]), seen
        ? [at + 1, at + 17 + after, at + 18 + after, 17 + after, after, 0, 0]
        : [-1, -1, -1, 0, 0, 0, 0])
    }
  }
  assert.equal(observers.filter(r => +r.middleSeen).length, 24)
  assert.deepEqual(observers.filter(r => +r.nearAfterRemoval === 7).map(r => r.id), [...prolonged])
})

test('T802 credits sight for forty new ID and operation pairs and preserves every prior verdict', () => {
  const previous = operationProgress(), result = currentProgress('T802')
  assert.throws(() => currentProgress('T000'), /Unknown operation milestone/)
  assert.deepEqual(result.totals, { untested: 3267, matched: 2766, different: 0, blocked: 100 })
  assert.deepEqual(result.observations, { measured: 258, extension: 6, incomplete: 4, unobserved: 4 })
  const expected = structuredClone(previous.operations)
  for (const o of observers) {
    const unit = expected.find(t => t.id === o.id)
    const before = unit.untested.split(',')
    assert(before.includes('intel'))
    unit.untested = before.filter(t => t !== 'intel').join(',') || '-'
    const matched = unit.matched === '-' ? [] : unit.matched.split(',')
    unit.matched = [...matched, 'intel'].sort().join(',')
    const change = result.changes.find(r => r.id === o.id && r.mechanic === 'intel')
    assert.equal(change.sources, 'T802/vision-802-p/' + o.index)
  }
  assert.deepEqual(result.operations, expected)
})
