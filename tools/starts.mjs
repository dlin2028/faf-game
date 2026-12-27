import assert from 'node:assert/strict'
import settings from '../spec/reference/fixtures/T01/settings.json' with { type: 'json' }
import { runStartGroup } from './atlas-trials.mjs'
import { startPlan } from './start-plan.mjs'

const width = Math.max(...settings.options.map(o => o.values.length))
const domains = settings.options.map(({key, values}, i) => ({
  key, choices: new Map(values.map((v, j) => [v, i * width + j]))
}))
const choice = (options, {key, choices}) => {
  assert.ok(choices.has(options[key]), 'Unknown typed choice for ' + key)
  return choices.get(options[key])
}

function positions(items) {
  const positions = new Set(), assignments = new Set(), blocks = new Set()
  let seats = 0
  for (const {profile, request: {players}} of items) {
    const block = profile.case + '/' + players.length
    blocks.add(block)
    for (const [i, p] of players.entries()) {
      const id = block + '/' + i
      positions.add(id)
      assignments.add(id + '/' + p.personality + '/' + p.faction)
      seats++
    }
  }
  return {cases: items.length, seats, blocks: blocks.size, positions: positions.size, assignments: assignments.size}
}

export function coverage(trials) {
  const multi = trials.filter(t => t.request.players.length > 1)
  const solo = trials.filter(t => t.request.players.length === 1)
  const pairs = new Set(), multipliers = new Set(), keys = new Set()
  const choices = new Set(), byBlock = new Set()
  for (const {profile, request: {players, options}} of multi) {
    const values = domains.map(domain => choice(options, domain))
    const block = profile.case + '/' + players.length + '/'
    for (const [i, value] of values.entries()) {
      choices.add(value)
      byBlock.add(block + value)
      for (let j = 0; j < i; j++) {
        keys.add(i * domains.length + j)
        pairs.add(value * domains.length * width + values[j])
      }
    }
    multipliers.add(options.CheatMult + '/' + options.BuildMult)
  }
  return {
    multiplayer: positions(multi), sandbox: positions(solo),
    settings: multi.length ? domains.length : 0, choices: choices.size, keys: keys.size,
    pairs: pairs.size, multipliers: multipliers.size, blockChoices: byBlock.size
  }
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2)
    if (args.length === 1 && args[0] === '--plan') {
      const {plan, trials} = startPlan('all')
      console.log(JSON.stringify({plan, coverage: coverage(trials)}, null, 2))
    } else {
      process.exitCode = await runStartGroup(args)
    }
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
