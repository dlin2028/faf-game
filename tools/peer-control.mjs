import { readLocalFile, readReplay } from './replay.mjs'
import { sha256 } from './replay/binary.mjs'
import { compareHeaders } from './replay/compare.mjs'

function requireControl(ok, reason) {
  if (!ok) throw new Error(reason)
}

function inspect(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new TypeError('Expected recording bytes')
  const input = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const replay = readReplay(input, { producer: 'peer', profile: 'advance-eof', diagnostic: true })
  const { header, stream, issues, records, container, closure } = replay
  requireControl(container.encoding === 'raw' && closure.finalAdvance, 'Expected raw Advance-terminated recording')
  let issue = 0
  for (const record of records) {
    if (record.opcode !== 22) continue
    const entry = issues[issue++]
    requireControl(entry?.offset === record.offset && entry.code === 'UNSUPPORTED' &&
      entry.message === 'LuaSimCallback', 'Unexpected peer diagnostic')
  }
  requireControl(issue === issues.length, 'Unrecognized peer data')
  const commands = input.subarray(header.offsets.commands)
  const identity = { bytes: input.length, sha256: stream.sha256, headerSha256: sha256(input.subarray(0, stream.header)) }
  return { header, commands, records, identity, advances: stream.delta }
}

const syrtis = 'neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcucqagkz'

function checkRoster({ version, scenario, terrain, mods, cheats, sources, armies }, exercise) {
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
    !('ScfaSimFixes' in opts) && opts.Timeouts === '3' && opts.Victory === 'demoralization' &&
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

function checkCommands({ header, records, advances }, end, exercise) {
  const moves = []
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
        requireControl(!priorAdvances && record.key === 'CustomName' && record.entity === (source << 20) &&
          record.value === header.sources[source].name, 'Unexpected commander assignment')
        break
      case 12:
        requireControl(exercise, 'Unexpected control command')
        moves.push(commanderMove(record))
        break
      case 22:
        if (checkCallback(record)) {
          requireControl(!order && priorAdvances < end, 'Repeated or late commander request')
          order = { source, priorAdvances }
        }
        break
      default: throw new Error('Unexpected control command')
    }
  }
  requireControl(order && !next, 'Missing control order or unfinished turn')
  const reports = [...pairs.values()].sort((a, b) => a.beat - b.beat)
  requireControl(reports.length === 1 + Math.floor(end / 50) &&
    reports.every((r, i) => r.beat === 50 * i && !r.positions.includes(null)), 'Missing scheduled report')
  if (!exercise) return { order, reports }
  verifyMoves(exercise, moves, order)
  return { ...exercise, moves, order, reports }
}

export function comparePeerControl(host, guest, end) {
  return comparePair(host, guest, end)
}

export function compareSyrtisOrders(host, guest, end, role, scope) {
  requireControl(role === 'host' || role === 'guest', 'Expected a Player role')
  requireControl(scope === 'one-seat' || scope === 'two-seat', 'Expected a move scope')
  return comparePair(host, guest, end, { role, scope })
}

function comparePair(host, guest, end, exercise) {
  requireControl(Number.isSafeInteger(end) && end > 0 && end <= 2147483647, 'Expected a positive reader end beat')
  const a = inspect(host)
  const b = inspect(guest)
  const reorderedTables = compareHeaders(a.header, b.header, requireControl, 'peer')
  requireControl(a.commands.equals(b.commands), 'Command bytes differ')
  checkRoster(a.header, exercise)
  const sequence = checkCommands(a, end, exercise)
  return {
    version: a.header.version, seed: a.header.seed, end, advances: a.advances, reorderedTables,
    host: a.identity, guest: b.identity, commandsSha256: sha256(a.commands), ...sequence,
    playbackAuthorized: false,
  }
}

if (import.meta.main) {
  try {
    const [host, guest, end, ...extra] = process.argv.slice(2)
    if (!host || !guest || !/^[1-9]\d*$/.test(end) || extra.length) {
      throw new Error('Use node tools/peer-control.mjs HOST GUEST END_BEAT')
    }
    console.log(JSON.stringify(comparePeerControl(readLocalFile(host), readLocalFile(guest), Number(end))))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
