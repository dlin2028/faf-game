import assert from 'node:assert/strict'
import { test } from 'node:test'
import plan from './plan.json' with { type: 'json' }
import evidence from './evidence.json' with { type: 'json' }

const { first, second, cleanE } = evidence
const { base, typeAtRemoval } = plan

test('the two server files match by beat despite different report positions', () => {
  assert.notEqual(first.plan, second.plan)
  assert.notEqual(first.recording, second.recording)
  assert.deepEqual([first.refusals, second.refusals], [32, 35])
  assert.deepEqual([first.stage, first.reason, first.readers], ['live', 'signed zero', 0])
  assert.deepEqual(first.priorAdvances, [0, 50, 101, 151, 202, 252, 303, 353])
  assert.deepEqual(second.priorAdvances, [0, 55, 105, 155, 205, 255, 305, 350])
  for (const run of [first, second]) {
    assert.equal(run.states, plan.serverStates)
    assert.equal(run.checks, base.liveChecks.length)
    assert.equal(run.storedReports, run.checks)
    assert.equal(run.priorAdvances.length, run.storedReports)
    assert.equal(run.warnings, 7)
    for (const [i, position] of run.priorAdvances.entries()) {
      assert.ok(position >= base.liveChecks[i] && position < run.advances)
    }
    const cycle = 3 * 4 + 7
    assert.equal(run.bytes, run.header + cycle * run.advances + 23 * run.storedReports)
    assert.equal(run.checkSHA256, cleanE.checkSHA256)
  }
  assert.equal(first.stateSHA256, second.stateSHA256)
  assert.equal(first.advances - second.advances, 1)
  assert.equal(first.bytes - second.bytes, 19)
})

test('the sole reader completed all calls and matched the live interval', () => {
  assert.deepEqual(cleanE.actions, [
    'warp|' + base.warp + '|1',
    'create|' + base.create + '|1',
    'split|' + base.split + '|1',
    'request|' + base.request + '|' + typeAtRemoval.uniqueLifetimes,
    'finish|' + base.stop + '|1'
  ])
  assert.equal(cleanE.parentCreated, base.create)
  assert.equal(cleanE.parentDeleted, base.split)
  assert.equal(cleanE.births, typeAtRemoval.uniqueLifetimes)
  assert.equal(cleanE.splitUpdates, cleanE.births)
  assert.equal(cleanE.registrations, base.registrations)
  assert.deepEqual(cleanE.familyDataReads, [1, 1, 1, 1])
  assert.equal(cleanE.exit, 0)
  assert.equal(cleanE.warnings, 7)
  assert.equal(cleanE.states, second.advances + 3)
  assert.equal(cleanE.sharedStates, second.states)
  assert.equal(cleanE.checks, second.checks)
  assert.equal(cleanE.packets - cleanE.states, 3)
  assert.equal(cleanE.entries, 1489)
  assert.equal(cleanE.entriesAfterLastState, 6)
})

test('the first required erasure was absent and no reader pair qualified', () => {
  const { erasures } = cleanE
  assert.equal(erasures.length, cleanE.births)
  assert.equal(new Set(erasures).size, erasures.length)
  assert.deepEqual(erasures, base.erase.map(beat => beat + 6))
  assert.deepEqual([second.stage, second.reason, second.beat], ['E', 'missing erasure', base.erase[0]])
  assert.equal(erasures.includes(second.beat), false)
  assert.equal(base.erase.indexOf(typeAtRemoval.tick) + 1, typeAtRemoval.ordinal)
  assert.equal(erasures.indexOf(typeAtRemoval.tick) + 1, 7)
  assert.equal(erasures[typeAtRemoval.ordinal - 1], 256)
  const roles = plan.arms.flatMap(({ id }) => plan.readersPerArm.map(mode => id + '-' + mode))
  assert.equal(second.readers, 1)
  assert.deepEqual(second.unopened, roles.slice(1))
  assert.equal(second.admittedReaders, 0)
  assert.equal(second.admittedPairs, 0)
  assert.equal(cleanE.samples, 0)
})
