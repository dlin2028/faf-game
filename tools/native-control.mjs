import { readLocalFile, readReplay, ReplayError } from './replay.mjs'
import { sha256 } from './replay/binary.mjs'
import { compareHeaders } from './replay/compare.mjs'

const modes = {
  automatic: { teams: [2, 3], factions: [1, 3], ready: undefined, share: 'FullShare', cap: '1500' },
  custom: { teams: [1, 1], factions: [1, 1], ready: true, share: 'ShareUntilDeath', cap: '1000' },
}

class ControlError extends Error {}

function check(ok, reason) {
  if (!ok) throw new ControlError(reason)
}

function inspect(bytes) {
  check(bytes instanceof Uint8Array, 'Expected recording bytes')
  const raw = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const { header, stream, records } = readReplay(raw, { producer: 'native-peer', profile: 'advance-eof' })
  const prefix = raw.subarray(0, stream.header)
  const identity = { bytes: raw.length, sha256: stream.sha256, headerSha256: sha256(prefix) }
  return { header, prefix, identity, records, advances: stream.delta, commands: raw.subarray(stream.header) }
}

function checkSetup({ terrain, scenario, armies }, mode) {
  check(armies.length === 2, 'Expected two native seats')
  const stem = '/maps/silence_ridge.v0001/silence_ridge'
  const options = scenario.Options
  check(terrain === stem + '.scmap' && options.ScenarioFile === stem + '_scenario.lua', 'Unexpected map')
  check(options.Timeouts === '3' && options.Victory === 'demoralization' && options.TeamLock === 'locked' &&
    options.CheatsEnabled === 'false' && options.PrebuiltUnits === 'Off' &&
    options.Share === mode.share && options.UnitCap === mode.cap, 'Unexpected lobby options')
  for (const { id, setup } of armies) {
    check(setup.ArmyName === 'ARMY_' + (id + 1) && setup.StartSpot === id + 1 &&
      (!('Civilian' in setup) || setup.Civilian === false) && setup.Ready === mode.ready &&
      setup.Team === mode.teams[id] && setup.Faction === mode.factions[id], 'Unexpected seat')
  }
}

function checkCommands({ header, records, advances }, end) {
  check(end <= advances && advances <= end + 98, 'End outside recording')
  const startup = [1, 3, 5, 11, 1, 3, 5, 11, 0]
  const moderators = [0, 0]
  const nextBeat = [0, 0]
  const reports = []
  let sameBeat = 0
  let selected = 0
  let move, toggle
  for (const [index, r] of records.entries()) {
    const { opcode, source, priorAdvances, beat, digest } = r
    if (!priorAdvances) check(opcode === startup[index], 'Unexpected startup')
    if (opcode !== 1) check(selected, 'Input before source selection')
    switch (opcode) {
      case 0:
        check(selected === 2 && r.delta === 1, 'Incomplete or nonunit turn')
        selected = 0
        break
      case 1:
        check(selected < 2 && source === selected, 'Unexpected source')
        selected++
        break
      case 3: {
        const delay = priorAdvances - beat
        check(beat === nextBeat[source] && beat <= end && delay >= 0 && delay < 128, 'Unscheduled report')
        const pair = reports[beat / 50] ??= { beat, digest, positions: [] }
        check(pair.digest === digest, 'Report mismatch')
        pair.positions[source] = priorAdvances
        nextBeat[source] += 50
        if (!delay) sameBeat++
        break
      }
      case 5:
        check(!priorAdvances, 'Unexpected Resume')
        break
      case 11:
        check(!priorAdvances && r.key === 'CustomName' && r.entity === (source << 20) &&
          r.value === header.sources[source].name, 'Unexpected commander assignment')
        break
      case 12:
        check(!move && priorAdvances <= end && source === 0 && r.typeName === 'Move' &&
          r.entities.length === 1 && r.entities[0] === 0 && r.target.type === 2 && r.target2.type === 0 &&
          !r.blueprint && !r.cells.length && r.clearQueue && r.commandId === 0 && r.index === -1,
          'Unexpected Move')
        move = priorAdvances
        break
      case 22:
        if (r.callback === 'ModeratorEvent') moderators[source]++
        else {
          check(r.callback === 'ToggleSelfDestruct' && !toggle && priorAdvances <= end,
            'Unexpected commander request')
          toggle = priorAdvances
        }
        break
      default: throw new ControlError('Unexpected command')
    }
  }
  check(move && toggle, 'Missing order')
  check(moderators[0] === 5 && moderators[1] === 6, 'Unexpected moderator count')
  check(nextBeat.every(beat => beat > end), 'Missing scheduled report')
  return { move, toggle, sameBeat, reports }
}

function checkInputs(mode, end) {
  check(typeof mode === 'string' && Object.hasOwn(modes, mode), 'Invalid mode')
  check(Number.isSafeInteger(end) && end > 0, 'Invalid end beat')
}

export function compareNativeControl(host, guest, mode, end) {
  checkInputs(mode, end)
  const a = inspect(host)
  const b = inspect(guest)
  const reorderedTables = compareHeaders(a.header, b.header, check, 'native')
  check(a.commands.equals(b.commands), 'Command bytes differ')
  checkSetup(a.header, modes[mode])
  let byteDifferences = 0
  let firstDifference = null
  for (let i = 0; i < a.prefix.length; i++) {
    if (a.prefix[i] === b.prefix[i]) continue
    byteDifferences++
    firstDifference ??= i
  }
  return {
    version: a.header.version, mode, seed: a.header.seed, end, advances: a.advances, records: a.records.length,
    host: a.identity, guest: b.identity, byteDifferences, firstDifference, reorderedTables,
    byteIdentical: !byteDifferences, commandBytes: a.commands.length, commandSha256: sha256(a.commands),
    ...checkCommands(a, end), playbackAuthorized: false,
  }
}

if (import.meta.main) {
  try {
    const [mode, host, guest, beat, ...extra] = process.argv.slice(2)
    check(host && guest && !extra.length && /^[1-9]\d*$/.test(beat), 'Invalid arguments')
    const end = Number(beat)
    checkInputs(mode, end)
    const result = compareNativeControl(readLocalFile(host), readLocalFile(guest), mode, end)
    console.log(JSON.stringify(result))
  } catch (error) {
    console.error(error instanceof ControlError ? error.message : error instanceof ReplayError ? error.code : 'File error')
    process.exitCode = 1
  }
}
