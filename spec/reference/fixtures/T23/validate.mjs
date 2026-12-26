import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const here = import.meta.dirname
const fixtures = process.argv[2] || join(here, '..')
function table(name, folder = here) {
  const [header, ...rows] = readFileSync(join(folder, name + '.tsv'), 'utf8').trimEnd().split(/\r?\n/)
  const keys = header.split('\t')
  assert.equal(new Set(keys).size, keys.length)
  return rows.map(row => {
    const cells = row.split('\t')
    assert.equal(cells.length, keys.length, name)
    assert(cells.every(Boolean), name)
    return Object.fromEntries(keys.map((k, i) => [k, cells[i]]))
  })
}
function one(rows, test) {
  const matches = rows.filter(test)
  assert.equal(matches.length, 1)
  return matches[0]
}
function integer(s) {
  assert.match(s, /^(0|[1-9]\d*)$/)
  return Number(s)
}
const trials = table('trials')
const warnings = table('warnings')
const comparisons = table('comparisons')
const difference = r => [r.first_state_difference, r.first_check_difference]
const totals = rows => rows.reduce((n, r) => n + integer(r.calls), 0)
const log = (id, role) => one(warnings, w => w.case === id && w.role === role)

assert.equal(trials.length, 10)
assert.equal(new Set(trials.map(t => t.recording_sha256)).size, 10)
for (const [i, trial] of trials.entries()) {
  assert.equal(trial.case, String(i + 1).padStart(3, '0'))
  assert.match(trial.recording_sha256, /^[0-9a-f]{64}$/)
  assert.match(trial.map, /^\/maps\/[a-z_]+\.v0001\/[a-z_]+\.scmap$/)
  assert.deepEqual(difference(trial), ['-', '-'])
  assert.equal(+trial.reader_states, integer(trial.states) + 2)
  assert.equal(+trial.checks, Math.ceil(+trial.states / 50))
  assert.equal(+trial.reader_checks, Math.ceil(+trial.reader_states / 50))
  const missing = trial.case === '006', extra = trial.case === '004'
  assert.equal(trial.missing_report_beat, missing ? '11550' : '-')
  assert.equal(trial.extra_report_beat, extra ? '6600' : '-')
  assert.equal(+trial.reported, +trial.checks + Number(extra) - Number(missing))
  assert.equal(trial.passed, String(!missing && !extra))
  for (const role of ['reader', 'server']) assert.equal(log(trial.case, role).mismatch, '0')
}
assert.equal(comparisons.length, 4)
assert.equal(warnings.length, trials.length * 2 + comparisons.length)
for (const row of warnings) {
  assert.equal(+row.total, Object.values(row).slice(3).reduce((sum, x) => sum + integer(x), 0))
}
for (const row of comparisons) {
  const trial = one(trials, t => t.case === row.case)
  const counts = log(row.case, row.role)
  assert.equal(row.recording_sha256, trial.recording_sha256)
  assert.equal(row.registry, '5334')
  assert.equal(row.mismatches, counts.mismatch)
  assert.equal(+row.checks, Math.ceil(integer(row.states) / 50))
  if (row.role === 'new-sel') {
    assert.deepEqual(difference(row), ['-', '-'])
    assert.equal(row.states, trial.reader_states)
    assert.equal(row.checks, trial.reader_checks)
    assert.deepEqual(counts, { ...log(row.case, 'reader'), role: row.role })
  } else {
    assert.equal(row.role, 'ref-clean')
    assert.deepEqual(difference(row), ['1', '50'])
    assert.equal(+row.mismatches, +row.checks - 1)
  }
}

const requests = table('requests')
const selectors = table('selectors')
assert.deepEqual(selectors.map(r => r.case), ['006', '010'])
for (const r of selectors) {
  assert.equal(+r.unattributed + +r.invalid, 0)
  const calls = requests.filter(q => q.case === r.case)
  assert.equal(totals(calls.filter(q => q.status === 'error')), +r.named_errors)
  assert.equal(totals(calls.filter(q => q.status === 'miss')), +r.unmeasured_misses)
  assert.equal(+r.known_misses + +r.unmeasured_misses, +r.named_misses)
  const failures = Object.entries(log(r.case, 'reader')).filter(([key]) => /^(slider|attached_|trail_)/.test(key))
  assert.equal(failures.reduce((n, [, count]) => n + +count, 0), +r.named_errors)
}
const controls = table('model-queries')
const targets = table('targets')
const counts = table('counts')
const actors = table('T06/actors', fixtures)
const limits = table('../model-limits', fixtures)
const previous = ['T01', 'T02', 'T03', 'T04', 'T06', 'T07', 'T14', 'T15', 'T16']
  .flatMap(id => table(id + '/model-queries', fixtures)).filter(q => q.kind === 'string')
assert.deepEqual([controls.length, targets.length, requests.length, counts.length], [9, 9, 9, 7])
for (const row of table('runs')) {
  assert.deepEqual(difference(row), ['5', '50'])
  assert.deepEqual([+row.states, +row.checks], [61, 2])
  assert.equal(counts.filter(c => c.test === row.test).length, +row.units)
  assert.equal(targets.filter(t => t.test === row.test).length, +row.slots)
}
for (const count of counts) {
  const slots = targets.filter(r => r.unit === count.unit && r.test === count.test && r.model === count.model)
  assert.deepEqual(slots.map(r => +r.order), Array.from({ length: integer(count.count) }, (_, i) => i + 1))
  one(actors, a => a.test === count.test && a.unit === count.unit && a.model === count.model)
}
for (const r of controls) {
  const same = q => q.model === r.model && q.selector === r.selector
  const target = one(targets, same)
  const request = one(requests, same)
  assert.deepEqual([r.api, r.arg, r.rule, r.kind, r.status], ['cfunc_EntityIsValidBoneL', '2', 'test', 'string', 'hit'])
  assert.deepEqual([target.index, target.test, target.prior], [r.index, r.tests, '-'])
  assert.deepEqual([request.unit, request.control, request.kind], [target.unit, r.tests, 'string'])
  assert(request.reported === target.unit || request.reported === '-' && request.api === 'cfunc_CreateSliderL')
  assert(integer(r.index) < +one(limits, m => m.vpath === r.model).bone_count)
  const collision = q => same(q) || q.model === r.model && q.index === r.index
  assert(!previous.some(collision))
  assert.equal(one(controls, collision), r)
}

const access = table('access')
const models = table('models-extra')
const clips = table('animation-timing')
const resources = [...models, ...clips]
assert.deepEqual([models.length, clips.length, access.length], [3, 13, 21])
const prior = ['model-limits', 'model-presence', 'animation-timing', 'animation-presence']
  .flatMap(name => table('../' + name, fixtures))
for (const row of resources) {
  assert.equal(row.version, '5')
  const ext = row.frame_count ? 'sca' : 'scm'
  assert.match(row.vpath, /^\/(effects|units|projectiles)\/[\w/]+\.sc[am]$/)
  assert(row.vpath.endsWith('.' + ext))
  assert.equal(row.provider, row.vpath.split('/')[1] + '.scd')
  assert(!prior.some(p => p.vpath === row.vpath))
  const traces = access.filter(t => t.vpath === row.vpath && t.provider === row.provider)
  assert.equal(traces.map(t => t.test).join(','), row.read_in)
  if (ext === 'sca') {
    const frames = integer(row.frame_count)
    assert(frames > 0 && frames <= 65535)
    const duration = Number(row.duration_seconds)
    assert(Number.isFinite(duration) && duration > 0 && Math.fround(duration) === duration)
  } else assert.equal(row.bone_count, '1')
}
for (const r of access) {
  one(resources, f => f.vpath === r.vpath && f.provider === r.provider)
  assert(integer(r.reads) > 0)
  assert.equal(r.sim5_data, '0')
  if (r.test !== 'shield1') one(comparisons, c => c.case === r.test && c.role === 'ref-clean')
}
const shield = table('shield')
const recording = one(table('T06/runs', fixtures), r => r.test === 'final1')
const shieldModel = one(models, r => r.read_in === 'shield1')
for (const provider of ['ref', 'new']) {
  const r = one(shield, row => row.provider === provider)
  assert.equal(r.recording_sha256, recording.replay_sha256)
  assert.equal(r.success, String(provider === 'ref'))
  assert.equal(r.model, provider === 'ref' ? shieldModel.vpath : '-')
  assert.deepEqual([+r.states, +r.checks], [61, 2])
  assert.deepEqual([r.first_state_vs_plain, r.first_check_vs_plain, r.first_state_vs_other, r.first_check_vs_other], ['5', '50', '5', '50'])
}
console.log('T23 checked 10 trials, 9 bindings, 3 models and 13 clips.')
