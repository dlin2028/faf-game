import { fail } from './binary.mjs'
import { checkSkirmish } from './skirmish.mjs'

function requireTable(value, offset) {
  if (!value || typeof value !== 'object') fail('TABLE', offset, 'expected SCR table')
}

export const faf3840Fixes = [
  'AimLeadOncePerTick', 'TargetPointCollisionCentre', 'ProjectileImpactBelowZero',
  'RefuelUndockAboveMaxHealth', 'ShieldRepair',
].join(',')

export function isLaunchProfile(producer) {
  return producer === 'syrtis-launch' || producer === 'syrtis-combat'
}

function humanNetworkLabel(producer) {
  if (producer === 'lan') return 'LAN'
  if (producer === 'native-peer') return 'native'
}

function checkScenario(scenario, terrain, offset, producer, unsupported) {
  const network = producer === 'peer' || isLaunchProfile(producer) || !!humanNetworkLabel(producer)
  requireTable(scenario, offset)
  if (scenario.map !== terrain || !terrain) fail('TERRAIN', offset, 'terrain differs from scenario.map')
  const options = scenario.Options
  requireTable(options, offset)
  if ('ScenarioFile' in options && (typeof options.ScenarioFile !== 'string' || !options.ScenarioFile)) {
    fail('SCENARIO', offset, 'invalid ScenarioFile')
  }
  if (network && !options.ScenarioFile) unsupported(offset, 'missing peer ScenarioFile')
  if ('Timeouts' in options) {
    const value = options.Timeouts
    if (!['number', 'string'].includes(typeof value) || !/^-?\d+$/.test(value) || +value < -2147483648 || +value > 2147483647) {
      fail('TIMEOUT', offset, 'invalid Timeouts')
    }
    if (network && typeof value === 'number') unsupported(offset, 'numeric desktop Timeouts')
  }
  for (const key of ['FafFlowFieldPathing', 'FafInstantAssist']) {
    if (producer === 'skirmish' && key === 'FafInstantAssist') continue
    if (key in options && !['Off', 'false', false].includes(options[key])) unsupported(offset, key)
  }
  if (producer === 'native-peer' || isLaunchProfile(producer)) {
    if (options.ScfaSimFixes !== faf3840Fixes) unsupported(offset, 'expected native FAF 3840 fixes')
  } else if ('ScfaSimFixes' in options && (network || options.ScfaSimFixes !== faf3840Fixes)) {
    unsupported(offset, 'simulation fixes conflict with producer or version')
  }
}

function readSources(r, unsupported) {
  const count = r.u8()
  const names = new Set()
  const sources = []
  for (let id = 0; id < count; id++) {
    const offset = r.pos
    const name = r.z()
    const timeoutBudget = r.i32()
    if (!name || names.has(name.toLowerCase())) unsupported(offset, 'missing or duplicate source name')
    names.add(name.toLowerCase())
    sources.push({ id, name, timeoutBudget })
  }
  return sources
}

export function isNativeRoster(armies, sources) {
  return armies === sources && (armies === 2 || armies === 3)
}

function readArmies(r, commandSources, producer, unsupported) {
  const sourceCount = commandSources.length
  const count = r.u8()
  const armies = []
  const offsets = []
  const owners = new Set()
  let humanIndex = 0
  if (!count) fail('ARMY', r.pos - 1, 'empty army roster')
  const label = humanNetworkLabel(producer)
  if (producer === 'lan' && (count !== 2 || sourceCount !== 2)) {
    unsupported(r.pos - 1, 'expected two LAN armies and sources')
  }
  if (producer === 'native-peer' && !isNativeRoster(count, sourceCount)) {
    unsupported(r.pos - 1, 'expected two or three matching native armies and sources')
  }
  for (let id = 0; id < count; id++) {
    const offset = r.pos
    const setup = r.blob()
    requireTable(setup, offset)
    const authority = r.pos
    const sources = []
    for (let n = r.u8(); n !== 255; n = r.u8()) {
      if (n >= sourceCount || n <= (sources.at(-1) ?? -1)) {
        fail('AUTHORITY', r.pos - 1, 'absent, duplicate or unsorted army source')
      }
      sources.push(n)
    }
    if (sources.length > 1) unsupported(authority, 'multiple controllers for one army')
    if ('Human' in setup && typeof setup.Human !== 'boolean') fail('ARMY', offset, 'invalid Human')
    if (setup.Human && !sources.length) fail('AUTHORITY', authority, 'human has no command source')
    if (label) {
      if (!setup.Human || sources[0] !== id || setup.PlayerName !== commandSources[id]?.name) {
        fail('AUTHORITY', authority, `${label} army and command source differ`)
      }
      if (producer === 'lan' && setup.OwnerID !== String(id)) unsupported(offset, 'invalid LAN OwnerID')
      if (producer === 'native-peer' && !('OwnerID' in setup)) unsupported(offset, 'missing native OwnerID')
    }
    if (producer === 'peer') {
      if (setup.Human) {
        if (!('OwnerID' in setup)) unsupported(offset, 'missing peer OwnerID')
        if (sources[0] !== humanIndex++) fail('AUTHORITY', authority, 'peer human source out of order')
      } else if (sources.length) {
        fail('AUTHORITY', authority, 'nonhuman peer army has a controller')
      }
    }
    if (producer !== 'lan' && setup.Human && 'OwnerID' in setup) {
      const owner = setup.OwnerID
      if (typeof owner !== 'string' || !/^[1-9]\d*$/.test(owner) || +owner > 2147483647 || owners.has(owner)) {
        unsupported(offset, 'invalid or duplicate human OwnerID')
      }
      owners.add(owner)
    }
    for (const key of ['StartSpot', 'Faction', 'Team', 'PlayerColor']) {
      if (key in setup && !Number.isSafeInteger(setup[key])) fail('ARMY', offset, `invalid ${key}`)
    }
    offsets.push({ setup: offset, authority })
    armies.push({ id, setup, sources })
  }
  return { armies, offsets }
}

export function readHeader(r, producer, unsupported) {
  const offsets = { version: 0 }
  const prefix = 'Supreme Commander v1.50.'
  r.literal(prefix)
  const digits = r.z()
  if (digits !== '3840') fail('VERSION', prefix.length, 'expected FAF 3840')
  const version = Number(digits)
  offsets.separator = r.pos
  r.literal('\r\n\0')
  offsets.signature = r.pos
  r.literal('Replay v1.9\r\n')
  offsets.terrain = r.pos
  const terrain = r.z()
  offsets.separator2 = r.pos
  r.literal('\r\n\x1a\0')
  offsets.mods = r.pos
  const mods = r.blob(true)
  if (mods !== null) {
    requireTable(mods, offsets.mods)
    if (Object.keys(mods).length) unsupported(offsets.mods, 'nonempty game mods')
  }
  offsets.scenario = r.pos
  const scenario = r.blob()
  checkScenario(scenario, terrain, offsets.scenario, producer, unsupported)
  offsets.sources = r.pos
  const sources = readSources(r, unsupported)
  const label = humanNetworkLabel(producer)
  if (label && sources.some(s => String(s.timeoutBudget) !== scenario.Options.Timeouts)) {
    unsupported(offsets.sources, `${label} timeout budget differs from options`)
  }
  offsets.cheats = r.pos
  const cheats = r.flag()
  const setting = scenario.Options.CheatsEnabled
  if (setting !== undefined && setting !== (cheats ? 'true' : 'false')) {
    unsupported(offsets.cheats, 'cheat flag differs from options')
  }
  if (cheats) unsupported(offsets.cheats, 'cheats enabled')
  offsets.armies = r.pos
  const roster = readArmies(r, sources, isLaunchProfile(producer) ? 'peer' : producer, unsupported)
  offsets.army = roster.offsets
  offsets.seed = r.pos
  const seed = r.i32()
  offsets.commands = r.pos
  const header = {
    version, versionText: prefix + digits, format: 'Replay v1.9', terrain,
    mods, scenario, sources, cheats, armies: roster.armies, seed, offsets,
    hex: r.bytes.toString('hex', 0, r.pos),
  }
  if (producer === 'skirmish') checkSkirmish(header,faf3840Fixes,unsupported)
  return header
}
