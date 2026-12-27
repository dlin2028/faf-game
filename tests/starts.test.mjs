import assert from 'node:assert/strict'
import test from 'node:test'
import { hash } from 'node:crypto'
import { atlas } from '../generators/map/atlas.mjs'
import settings from '../spec/reference/fixtures/T01/settings.json' with { type: 'json' }
import { startPlan, checkStartGroup, parseStartArgs, startRequest } from '../tools/start-plan.mjs'
import { coverage } from '../tools/starts.mjs'
import { compare } from '../tools/atlas-evidence.mjs'
import { summarize } from '../tools/atlas-trials.mjs'

const { trials, plan } = startPlan('all')
const summary = {
  multiplayer: { cases: 13157, seats: 53749, blocks: 223, positions: 911, assignments: 43728 },
  sandbox: { cases: 2592, seats: 2592, blocks: 54, positions: 54, assignments: 2592 },
  choices: 241, settings: 33, pairs: 25534, keys: 528, multipliers: 3025, blockChoices: 53743
}

test('T118 reconstructs the independent prescription and covers every requested tuple', () => {
  assert.deepEqual(plan, {
    group: 'all', cases: 15749, seats: 56341,
    plan_sha256: 'fa4b3bd3fec900792df6498fdf95aefd240f58fb3cc1e24dcab5b07f3686a2b5'
  })
  assert.equal(new Set(trials.map(t => t.request.matchSha256)).size, plan.cases)
  assert.deepEqual(coverage(trials), summary)
  const partial = coverage(trials.slice(0, -1))
  assert.equal(partial.sandbox.assignments, 2591)
  assert.deepEqual(partial.multiplayer, summary.multiplayer)
  assert.equal(coverage(trials.slice(0, 59)).pairs < summary.pairs, true)
})

test('each published group contains its disjoint share of the ordered blocks', () => {
  const groups = new Map()
  let cursor = 0, ordinal = 0
  for (const solo of [false, true]) for (const field of atlas) {
    for (let n = solo ? 1 : field.slots; n >= (solo ? 1 : 2); n--) {
      const group = String(1 + ordinal++ % 16).padStart(2, '0')
      if (!groups.has(group)) groups.set(group, [])
      const block = trials.slice(cursor, cursor += solo ? 48 : 59)
      groups.get(group).push(...block)
      for (const [i, { label, profile, request, match, mode }] of block.entries()) {
        assert.equal(label, 'start-' + field.case + '-' + n + '-' + String(i).padStart(2, '0'))
        assert.equal(mode, 'matrix')
        assert.equal(profile.id, field.id)
        assert.equal(request.matchSha256, hash('sha256', match))
        assert.deepEqual([request.players.length, request.seed, request.focus, request.limit], [n, 9821, -1, 83])
        assert.equal(request.scenarioFile, '/maps/' + field.id + '.v0001/' + field.id + '_scenario.lua')
      }
      for (let j = 0; j < n; j++) {
        const seats = block.slice(0, 48).map(t => t.request.players[j])
        assert.equal(new Set(seats.map(p => p.personality + '/' + p.faction)).size, 48)
      }
      for (const { key, values, default: value } of settings.options) {
        const observed = new Set(block.map(t => t.request.options[key]))
        assert.deepEqual(observed, new Set(solo ? [key === 'Victory' ? 'sandbox' : value] : values))
      }
    }
  }
  assert.equal(cursor, plan.cases)
  assert.equal(ordinal, 277)
  for (const [group, items] of groups) checkStartGroup(group, items)
})

test('T118 pilot covers both exceptional settings, partial reversed order and solo play', () => {
  const { plan, trials, digest } = startRequest(['kit', 'new', 'pilot'])
  assert.equal(digest, 'b21f2fe8c12d53546b6a5a8f216618597ef0c1bba0d741a352b502eae5cbb78a')
  assert.throws(() => startRequest(['kit', 'new', 'pilot', 'sim-33']))
  assert.equal(plan.cases, 8)
  assert.equal(plan.seats, 44)
  const flags = trials.slice(0, 4).map(({request: {options: o}}) => [o.CheatsEnabled, o.FafInstantAssist])
  assert.equal(new Set(flags.map(v => JSON.stringify(v))).size, 4)
  assert.deepEqual(trials.at(-2).profile.order.slice(0, 3), ['ARMY_8', 'ARMY_7', 'ARMY_6'])
  assert.equal(trials.at(-1).request.options.Victory, 'sandbox')
  assert.throws(() => checkStartGroup('01', trials))
})

test('T118 cannot credit a partial state stream or turn a failed case into coverage', () => {
  const [trial] = trials
  const state = '0'.repeat(16), digest = 'a'.repeat(32)
  const samples = n => Array.from({length: n}, (_, i) => i + ' ' + state).join('\n') + '\n'
  const checks = '0 ' + digest + '\n50 ' + digest + '\n'
  const stream = {advances: 84, reports: [{digest}, {digest}]}
  const live = {states: samples(84), checks}
  const stdout = [
    '[headless] loaded in 1s: 8 armies, focus -1',
    '[headless] beats=87 last-beat=86 game-over=True desync-reports=0 digests=2 load=1s play=1s',
    '[headless] VERDICT ended=False mismatches=0 crash=False'
  ].join('\n')
  const reader = {states: samples(87), checks, stdout}
  const counts = compare(trial, stream, live, reader)
  assert.deepEqual(counts, {states: 84, checks: 2, extraStates: 3, extraChecks: 0})
  assert.throws(() => compare(trial, stream, live, {...reader, states: samples(86)}))
  assert.throws(() => compare(trial, stream, live, {...reader, checks: checks.replace('a', 'b')}))
  const failed = {case: trial.label, slots: 8, coverage: counts, passed: false, warnings: {}}
  const result = summarize([failed])
  assert.equal(result.passed, false)
  assert.equal(result.matched.cases, 0)
  assert.equal(result.matched.states, 0)
  assert.throws(() => summarize([{...failed, passed: 'false'}]))
})

test('a modified field cannot redefine the expected order for another case or the verifier', () => {
  const { trials } = startPlan('pilot')
  trials.at(-1).profile.order.reverse()
  assert.equal(trials.at(-2).profile.order[0], 'ARMY_8')
  assert.throws(() => checkStartGroup('pilot', trials))
  assert.equal(startPlan('pilot').trials.at(-1).profile.order[0], 'ARMY_8')
})

test('T118 refuses drift in order, type, count, setup or command-line scope', () => {
  for (const value of [undefined, 1, '1', '17', '00', '01 ', '--pilot', true]) {
    assert.throws(() => startPlan(value))
  }
  for (const args of [[], ['--plan', '01'], ['i', 'o', 'all'], ['i', 'o', '01', 'x'], ['i', 'o'], ['-v', 'o', 'pilot']]) {
    assert.throws(() => parseStartArgs(args))
  }
  assert.deepEqual(parseStartArgs(['i', 'o', '16']), { installation: 'i', output: 'o', group: '16' })
  for (const change of [
    rows => rows.reverse(),
    rows => rows.pop(),
    rows => rows[1] = rows[0],
    rows => rows[0].request.options.CheatsEnabled = true,
    rows => rows[0].request.players[1].team = 8,
    rows => rows[0].match[3] ^= 1,
    rows => rows[0].request.matchSha256 = 'a'.repeat(64)
  ]) {
    const { trials } = startPlan('pilot')
    change(trials)
    assert.throws(() => checkStartGroup('pilot', trials))
  }
})
