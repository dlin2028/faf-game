import { faf3840Fixes, isLaunchProfile } from './header.mjs'
import { acceptsScope } from './syrtis.mjs'

export function requireControl(ok, reason) {
  if (!ok) throw new Error(reason)
}

const syrtis = 'neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcucqagkz'

export function checkRoster({ version, scenario, terrain, mods, cheats, sources, armies }, exercise, launch = false) {
  const opts = scenario.Options
  if (exercise) {
    const path = '/maps/' + syrtis + '/' + syrtis
    requireControl(version === 3840 && terrain === path + '.scmap' && opts.ScenarioFile === path + '_scenario.lua' &&
      scenario.size?.[1] === 1024 && scenario.size?.[2] === 1024, 'Expected FAF 3840 on Syrtis Plateau')
  } else {
    requireControl(terrain === '/maps/SCMP_012/SCMP_012.scmap' &&
      opts.ScenarioFile === '/maps/scmp_012/scmp_012_scenario.lua', 'Unexpected map')
  }
  requireControl(!cheats && opts.CheatsEnabled === 'false' && (!mods || !Object.keys(mods).length) &&
    (launch ? opts.ScfaSimFixes === faf3840Fixes : !('ScfaSimFixes' in opts)) && opts.Timeouts === '3' && opts.Victory === 'demoralization' &&
    opts.TeamLock === 'locked' && opts.Share === 'FullShare', 'Unexpected lobby settings')
  requireControl(sources.length === 2 && armies.length === 4, 'Unexpected roster size')
  for (const [i, name] of ['North', 'South'].entries()) {
    const { setup, sources: owners } = armies[i]
    requireControl(sources[i].name === name && sources[i].timeoutBudget === 3 &&
      owners.length === 1 && owners[0] === i && setup.Human === true && setup.Civilian === false &&
      setup.PlayerName === name && setup.OwnerID === String(101 * (i + 1)) &&
      setup.ArmyName === 'ARMY_' + (i + 1) && setup.StartSpot === i + 1 &&
      setup.Team === i + 2 && setup.Faction === [1, 3][i], 'Unexpected player or authority')
  }
  for (const [i, name] of [exercise ? 'ARMY_17' : 'ARMY_9', 'NEUTRAL_CIVILIAN'].entries()) {
    const { setup, sources: owners } = armies[i + 2]
    requireControl(!owners.length && setup.Human === false && setup.Civilian === true &&
      !('OwnerID' in setup) && setup.ArmyName === name, 'Unexpected civilian')
  }
}

function checkCallback(record) {
  const { callback, source, args, entities } = record
  requireControl(args && typeof args === 'object' && Object.keys(args).length === 2, 'Invalid callback fields')
  if (callback === 'ToggleSelfDestruct') {
    requireControl(args.owner === source + 1 && args.noDelay === false &&
      entities.length === 1 && entities[0] === (source << 20), 'Unexpected commander request')
    return true
  }
  requireControl(callback === 'ModeratorEvent' && args.From === source + 1 &&
    typeof args.Message === 'string' && args.Message.length && !entities.length, 'Unexpected moderator envelope')
  return false
}

function commanderMove({ source, priorAdvances, entities, typeName, target, target2, clearQueue,
  blueprint, cells, object, commandId, offset }) {
  const [x, y, z] = target.position ?? []
  requireControl(priorAdvances > 0 && typeName === 'Move' && target.type === 2 && !target2.type &&
    [x, y, z].every(Number.isFinite) && x >= 0 && x < 1024 && z >= 0 && z < 1024 &&
    clearQueue && !blueprint && !cells.length && object === null &&
    entities.length === 1 && entities[0] === (source << 20), 'Expected an in-bounds move by the issuing commander')
  return { source, priorAdvances, entity: entities[0], commandId, position: [x, y, z], offset }
}

function commanderStop({ source, priorAdvances, entities, type, typeName, target, target2, clearQueue,
  blueprint, cells, object, commandId, offset }, role) {
  const peer = role === 'host' ? 1 : 0
  requireControl(source === peer && entities.length === 1 && entities[0] === (peer << 20),
    'Stop must come from the peer commander')
  requireControl(priorAdvances > 0 && type === 1 && typeName === 'Stop' && !target.type && !target2.type &&
    clearQueue === 1 && !blueprint && !cells.length && object === null, 'Expected an immediate untargeted Stop')
  return { source, priorAdvances, entity: entities[0], commandId, type, typeName, offset }
}

function verifyMoves({ role, scope }, moves, order) {
  const player = role === 'host' ? 0 : 1
  requireControl(order.source === player, 'Finish came from the wrong seat')
  requireControl(moves.every(m => m.priorAdvances < order.priorAdvances), 'Late commander move')
  if (scope === 'one-seat') {
    requireControl(moves.length === 1 && moves[0].source === player, 'Expected only the Player commander to move')
  } else {
    requireControl(moves.length === 2 && moves[0].source !== moves[1].source, 'Expected one move per commander')
    const [a, b] = moves.map(m => m.position)
    requireControl(a[0] !== b[0] || a[2] !== b[2], 'Commanders share a destination')
  }
}

function checkApproach(moves, role, end) {
  const player = role === 'host' ? 0 : 1
  requireControl(end < 9000, 'Approach reached the live watchdog')
  requireControl(moves.length === 1 && moves[0].source === player, 'Expected only the Player commander to move')
  const { position: [x, , z], priorAdvances } = moves[0]
  const [targetX, targetZ] = player === 0 ? [821, 384] : [203, 640]
  requireControl(priorAdvances < end, 'Late commander move')
  requireControl(Math.hypot(x - targetX, z - targetZ) <= 3, 'Commander missed the approach site')
}

function checkCombat(moves, end) {
  requireControl(end < 6000, 'Combat reached the live watchdog')
  requireControl(moves.length === 2 && moves[0].source !== moves[1].source, 'Expected one move per commander')
  for (const { source, position: [x, , z], priorAdvances } of moves) {
    requireControl(priorAdvances < end, 'Late commander move')
    const site = source === 0 ? 516 : 530
    requireControl(Math.hypot(x - site, z - 557) <= 3, 'Commander missed its assigned combat site')
  }
}

function fireOrder(record, role, end, prior) {
  const { source, entity, offset, priorAdvances, key, value } = record
  const peer = role === 'host' ? 1 : 0
  requireControl(source === peer && entity === peer << 20, 'Fire state for the wrong seat or commander')
  requireControl(priorAdvances > prior && priorAdvances < end, 'Duplicate or late fire state')
  requireControl(key === 'SetFireState', 'Unexpected commander property')
  return { source, entity, offset, priorAdvances, key, value }
}

export function checkCommands({ header, records, advances }, end, exercise) {
  const producer = exercise?.producer
  const expected = producer === 'syrtis-hold' ? ['ReturnFire', 'HoldFire']
    : producer === 'syrtis-restore' ? ['ReturnFire', 'HoldFire', 'HoldGround'] : null
  const changes = []
  const approach = expected !== null || producer === 'syrtis-approach'
  const combat = approach || exercise?.producer === 'syrtis-combat'
  const withStop = exercise?.producer === 'syrtis-stop'
  const moves = []
  let stop
  requireControl(advances >= end && advances <= end + 98, 'End outside recorded interval')
  const pairs = new Map()
  const lastReport = [-1, -1]
  let order
  let next = 0
  const startup = [1, 3, 5, 11, 1, 3, 5, 11, 0]
  for (const [index, record] of records.entries()) {
    const { opcode, source, priorAdvances, beat, digest } = record
    if (!priorAdvances) requireControl(opcode === startup[index], 'Unexpected opening commands')
    switch (opcode) {
      case 0:
        requireControl(record.delta === 1 && next === 2, 'Incomplete or nonunit advance')
        next = 0
        break
      case 1:
        requireControl(next < 2 && source === next, 'Unexpected command source')
        next++
        break
      case 3: {
        requireControl(beat % 50 === 0 && beat <= end && beat <= priorAdvances &&
          priorAdvances - beat < 128, 'Unscheduled report or invalid report position')
        if (!pairs.has(beat)) pairs.set(beat, { beat, digest, positions: [null, null] })
        const pair = pairs.get(beat)
        requireControl(pair.digest === digest && pair.positions[source] === null, 'Mismatched or duplicate report')
        requireControl(beat > lastReport[source], 'Invalid report order within seat')
        lastReport[source] = beat
        pair.positions[source] = priorAdvances
        break
      }
      case 5:
        requireControl(!priorAdvances, 'Unexpected resume')
        break
      case 11:
        if (expected && priorAdvances) {
          const change = fireOrder(record, exercise.role, end, changes.at(-1)?.priorAdvances ?? 0)
          requireControl(change.value === expected[changes.length], 'Unexpected fire state sequence')
          changes.push(change)
          break
        }
        requireControl(!priorAdvances && record.key === 'CustomName' && record.entity === (source << 20) &&
          record.value === header.sources[source].name, 'Unexpected commander assignment')
        break
      case 12:
        requireControl(exercise, 'Unexpected control command')
        if (withStop && record.typeName === 'Stop') {
          requireControl(!stop, 'Duplicate Stop')
          stop = commanderStop(record, exercise.role)
        } else moves.push(commanderMove(record))
        break
      case 22:
        if (checkCallback(record)) {
          requireControl(!combat, 'Unexpected self-destruct in combat')
          requireControl(!order && priorAdvances < end, 'Repeated or late commander request')
          order = { source, priorAdvances }
        }
        break
      default: throw new Error('Unexpected control command')
    }
  }
  requireControl((combat || order) && !next, 'Missing control order or unfinished turn')
  const reports = [...pairs.values()].sort((a, b) => a.beat - b.beat)
  requireControl(reports.length === 1 + Math.floor(end / 50) &&
    reports.every((r, i) => r.beat === 50 * i && !r.positions.includes(null)), 'Missing scheduled report')
  if (!exercise) return { order, reports }
  if (withStop) {
    requireControl(stop && stop.priorAdvances < order.priorAdvances, 'Missing or late peer Stop')
    verifyMoves({ role: exercise.role, scope: 'one-seat' }, moves, order)
    return { ...exercise, moves, stop, order, reports }
  }
  if (approach) checkApproach(moves, exercise.role, end)
  else if (combat) checkCombat(moves, end)
  else verifyMoves(exercise, moves, order)
  if (expected) {
    requireControl(changes.length === expected.length, 'Incomplete fire state sequence')
    return { ...exercise, moves, changes, order: null, reports }
  }
  return { ...exercise, moves, order: order ?? null, reports }
}

export function moveControl(end, role, scope) {
  requireControl(Number.isSafeInteger(end) && end > 0 && end <= 2147483647, 'Expected a positive reader end beat')
  requireControl(role === 'host' || role === 'guest', 'Expected a Player role')
  requireControl(scope === 'one-seat' || scope === 'two-seat', 'Expected a move scope')
  return { end, role, scope }
}

export function verifyOrderStream({ end, role, scope } = {}, header, records, advances, producer) {
  const launch = isLaunchProfile(producer)
  const control = moveControl(end, role, scope)
  requireControl(acceptsScope(producer, scope), 'Unexpected order scope for this profile')
  checkRoster(header, true, launch)
  checkCommands({ header, records, advances }, end, { ...control, producer })
  return control
}
