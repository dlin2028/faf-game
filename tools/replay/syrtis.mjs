import { requireFact } from '../files.mjs'
import { generatedField, plateau } from '../neroxis-field.mjs'
import { fieldRecipe } from '../neroxis.mjs'
import { faf3840Fixes, isLaunchProfile } from './header.mjs'
import settings from '../../spec/reference/fixtures/T01/settings.json' with { type: 'json' }

const extras = ['ARMY_17', 'NEUTRAL_CIVILIAN']

const orderScopes = Object.freeze({
  'syrtis-orders': null,
  'syrtis-launch': 'two-seat',
  'syrtis-combat': 'two-seat',
  'syrtis-stop': 'two-seat',
  'syrtis-approach': 'one-seat',
  'syrtis-hold': 'two-seat',
  'syrtis-restore': 'two-seat',
})
export const orderProfiles = Object.freeze(Object.keys(orderScopes))

export function isOrderProfile(producer) {
  return orderProfiles.includes(producer)
}

export function acceptsScope(producer, scope) {
  return isOrderProfile(producer) && (orderScopes[producer] === null || orderScopes[producer] === scope)
}

export function isSyrtisPeer(producer) {
  return producer === 'syrtis-peer' || isOrderProfile(producer)
}

// Command army IDs are zero based. GameResult uses one-based army numbers.
export function syrtisRoster(header, producer) {
  const { armies, sources, scenario, terrain } = header
  const field = generatedField(terrain)
  if (!field) {
    requireFact(!isSyrtisPeer(producer) && !terrain?.toLowerCase().startsWith('/maps/neroxis_map_generator_'),
      'Unknown generated terrain')
    return null
  }
  const peer = isSyrtisPeer(producer)
  const count = armies.length - extras.length
  const options = scenario.Options
  const stem = field.scenarioFile.slice(0, -'_scenario.lua'.length)
  requireFact(scenario.name === field.id && options.ScenarioFile === field.scenarioFile &&
    scenario.map === terrain && scenario.save === stem + '_save.lua' && scenario.script === stem + '_script.lua',
    'Generated field paths differ')
  requireFact(count >= 2 && count <= field.slots && armies.every((a, i) => a.id === i),
    'Invalid generated field roster')
  if (peer) {
    const validFixes = isLaunchProfile(producer)
      ? options.ScfaSimFixes === faf3840Fixes
      : !Object.hasOwn(options, 'ScfaSimFixes')
    requireFact(field === plateau && count === 2 && sources.length === 2 &&
      validFixes && sources.every((s, i) =>
        s.id === i && s.name && String(s.timeoutBudget) === options.Timeouts),
    'Unexpected controlled peer sources or options')
  } else {
    requireFact(producer === 'local' && sources.length === 1 &&
      sources[0].id === 0 && sources[0].name === 'server' && sources[0].timeoutBudget === -1 &&
      options.ScfaSimFixes === faf3840Fixes, 'Unexpected AI writer or simulation options')
  }
  for (const [i, name] of extras.entries()) {
    const { setup: a, sources: controllers } = armies[count + i]
    requireFact(a.ArmyName === name && a.PlayerName === 'civilian' &&
      a.Civilian === true && a.Human === false && a.AIPersonality === '' &&
      a.Ready === false && a.ArmyColor === 1 && a.StartSpot === 1 && a.Faction === 5 && a.Team === 1 && a.PlayerColor === 1 &&
      !Object.hasOwn(a, 'OwnerID') && controllers.length === 0, 'Unexpected civilian row')
  }
  const players = armies.slice(0, count)
  const starts = new Set()
  const owners = new Set()
  for (const { id, setup: a, sources: controllers } of players) {
    const slot = a.StartSpot
    requireFact(Number.isInteger(slot) && slot >= 1 && slot <= field.slots && !starts.has(slot) &&
      a.ArmyName === 'ARMY_' + slot && a.Civilian === false && a.Human === peer &&
      [1, 2, 3, 4].includes(a.Faction) && Number.isInteger(a.Team) && a.Team > 0 && a.Team <= 9 &&
      Number.isInteger(a.PlayerColor) && a.PlayerColor > 0 && a.ArmyColor === a.PlayerColor,
    'Invalid generated field player')
    starts.add(slot)
    if (peer) {
      requireFact(!Object.hasOwn(a, 'AIPersonality') && slot === id + 1 && controllers.length === 1 && controllers[0] === id &&
        sources[id].name === a.PlayerName && typeof a.OwnerID === 'string' &&
        /^[1-9]\d*$/.test(a.OwnerID) && +a.OwnerID <= 2147483647 && !owners.has(a.OwnerID),
      'Invalid controlled player authority')
      owners.add(a.OwnerID)
    } else {
      requireFact(controllers.length === 0 && settings.ai.includes(a.AIPersonality) &&
        a.Ready === true && a.PlayerColor === id + 1 && !Object.hasOwn(a, 'OwnerID'),
        'Invalid generated field computer')
    }
  }
  return players.map(a => a.id + 1)
}

export function syrtisInputs(manifest, field) {
  const prefix = 'content/maps/' + field.id + '/'
  const installed = manifest.files.filter(r => r.path.startsWith(prefix))
  const expected = fieldRecipe(field.id).files
  requireFact(installed.length === expected.length, 'Unexpected generated map inventory')
  return expected.map(({ path: name, bytes, sha256 }) => {
    const path = prefix + name
    const file = installed.find(r => r.path === path)
    requireFact(file && file.bytes === bytes && file.sha256 === sha256, 'Changed generated map input ' + name)
    return { path, bytes, sha256 }
  })
}
