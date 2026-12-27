import assert from 'node:assert/strict'
import { atlas } from '../generators/map/atlas.mjs'
import { scenarios } from '../generators/maps.mjs'
import edition from '../spec/forms/sim-34/edition.json' with { type: 'json' }
import settings from '../spec/reference/fixtures/T01/settings.json' with { type: 'json' }
import { sha256 } from './files.mjs'
import { matchPlan, soloSandbox } from './match.mjs'
import { readTable } from './runtime.mjs'

const groups = readTable('fixtures/T118/groups')
const pilot = ['A01-8-00', 'A01-8-01', 'A01-7-00', 'A01-7-01', 'A12-2-58', 'A51-8-58', 'A51-3-28', 'A51-1-47']
const pad = value => String(value).padStart(2, '0')
const catalog = structuredClone(atlas)
const blocks = catalog.flatMap((field, u) => Array.from({length: field.slots - 1}, (_, i) =>
  ({field, u, count: field.slots - i})))
blocks.push(...catalog.map((field, u) => ({field, u, count: 1})))

function scheduled(group) {
  const selection = []
  for (const [q, {field, u, count}] of blocks.entries()) {
    if (group !== 'pilot' && group !== 'all' && group !== pad(1 + q % 16)) continue
    for (let r = 0; r < (count === 1 ? 48 : 59); r++) {
      const id = field.case + '-' + count + '-' + pad(r)
      if (group === 'pilot' && !pilot.includes(id)) continue
      const players = Array.from({length: count}, (_, j) => ({
        team: 2 + j % 2,
        personality: settings.ai[(r + 6 * u + j) % 12],
        faction: 1 + (r + Math.floor(r / 12) + j) % 4
      }))
      const input = {scenario: field.id, seed: 9821, limit: 83}
      if (count === 1) input.player = players[0]
      else {
        input.players = players
        input.options = Object.fromEntries(settings.options.map(({key, values}, i) => {
          const m = i + 1
          const residue = (r + m * (q % 59) + Math.floor(q / 59) * m * m) % 59
          return [key, values[residue % values.length]]
        }))
      }
      selection.push({label: 'start-' + id, profile: field, input})
    }
  }
  return selection
}

function fingerprint(group, trials) {
  const rows = trials.map(({label, profile, request, match}) => {
    assert.equal(sha256(match), request.matchSha256)
    return [label, profile.case, request.players.length, request.limit, request.matchSha256]
  })
  const plan = {
    group, cases: rows.length, seats: rows.reduce((n, row) => n + row[2], 0),
    plan_sha256: sha256(JSON.stringify(rows))
  }
  const pin = groups.find(r => r.group === group)
  assert.ok(pin, 'Unknown group')
  assert.deepEqual(plan, {...pin, cases: +pin.cases, seats: +pin.seats}, 'Changed start plan')
  return plan
}

export function startPlan(group) {
  assert.ok(groups.some(r => r.group === group), 'Unknown group')
  const rows = scheduled(group)
  const multi = rows.filter(r => r.input.players).map(r => r.input)
  const matches = matchPlan(multi, scenarios).values()
  const trials = rows.map(({label, profile, input}) => {
    const trial = input.player ? soloSandbox(input, scenarios) : matches.next().value
    return {mode: 'matrix', label, profile: structuredClone(profile), ...trial}
  })
  return {plan: fingerprint(group, trials), trials}
}

export function checkStartGroup(group, trials) {
  const reference = startPlan(group)
  assert.equal(trials.length, reference.plan.cases)
  for (const [i, trial] of trials.entries()) assert.deepEqual(trial, reference.trials[i])
  return reference.plan
}

export function parseStartArgs(args) {
  const [installation, output, group] = args
  assert.ok(args.length === 3 && [installation, output].every(s => typeof s === 'string' && s && !s.startsWith('-')) &&
    group !== 'all' && groups.some(row => row.group === group), 'Use --plan or INSTALLATION NEW_DIRECTORY pilot|01..16')
  return {installation, output, group}
}

export function startRequest(args) {
  const {installation, output, group} = parseStartArgs(args)
  const {trials, plan} = startPlan(group)
  return {mode: 'starts', installation, output, digest: edition.manifest_sha256, trials, plan}
}
