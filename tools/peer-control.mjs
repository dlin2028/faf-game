import { readLocalFile, readReplay } from './replay.mjs'
import { sha256 } from './replay/binary.mjs'
import { compareHeaders } from './replay/compare.mjs'
import { checkCommands, checkRoster, moveControl, requireControl } from './replay/control.mjs'

function inspect(bytes, control, producer) {
  if (!(bytes instanceof Uint8Array)) throw new TypeError('Expected recording bytes')
  const input = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const replay = readReplay(input, control
    ? { producer, profile: 'advance-eof', control }
    : { producer: 'peer', profile: 'advance-eof', diagnostic: true })
  const { header, stream, issues, records, container, closure } = replay
  requireControl(container.encoding === 'raw' && closure.finalAdvance, 'Expected raw Advance-terminated recording')
  let issue = 0
  for (const record of records) {
    if (control || record.opcode !== 22) continue
    const entry = issues[issue++]
    requireControl(entry?.offset === record.offset && entry.code === 'UNSUPPORTED' &&
      entry.message === 'LuaSimCallback', 'Unexpected peer diagnostic')
  }
  requireControl(issue === issues.length, 'Unrecognized peer data')
  const commands = input.subarray(header.offsets.commands)
  const identity = { bytes: input.length, sha256: stream.sha256, headerSha256: sha256(input.subarray(0, stream.header)) }
  return { header, commands, records, identity, advances: stream.delta }
}

export function comparePeerControl(host, guest, end) {
  return comparePair(host, guest, end)
}

export function compareSyrtisOrders(host, guest, end, role, scope) {
  moveControl(end, role, scope)
  return comparePair(host, guest, end, { role, scope })
}

export function compareSyrtisStop(host, guest, end, role) {
  moveControl(end, role, 'two-seat')
  return comparePair(host, guest, end, { role, scope: 'two-seat', producer: 'syrtis-stop' })
}

export function compareSyrtisApproach(host, guest, end, role) {
  moveControl(end, role, 'one-seat')
  return comparePair(host, guest, end, { role, scope: 'one-seat', producer: 'syrtis-approach' })
}

export function compareSyrtisFire(host, guest, end, role, mode) {
  requireControl(mode === 'hold' || mode === 'restore', 'Expected hold or restore')
  const scope = 'two-seat'
  moveControl(end, role, scope)
  return comparePair(host, guest, end, { role, scope, producer: 'syrtis-' + mode })
}

export function compareSyrtisLaunch(host, guest, end, role) {
  return compareLaunch(host, guest, end, role, 'syrtis-launch')
}

export function compareSyrtisCombat(host, guest, end, role) {
  return compareLaunch(host, guest, end, role, 'syrtis-combat')
}

function compareLaunch(host, guest, end, role, producer) {
  const control = moveControl(end, role, 'two-seat')
  return comparePair(host, guest, end, { role, scope: control.scope, producer }, control)
}

function comparePair(host, guest, end, exercise, control) {
  requireControl(Number.isSafeInteger(end) && end > 0 && end <= 2147483647, 'Expected a positive reader end beat')
  const a = inspect(host, control, exercise?.producer)
  const b = inspect(guest, control, exercise?.producer)
  const reorderedTables = compareHeaders(a.header, b.header, requireControl, 'peer')
  requireControl(a.commands.equals(b.commands), 'Command bytes differ')
  if (!control) checkRoster(a.header, exercise)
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
