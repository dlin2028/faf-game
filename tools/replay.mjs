import { closeSync, fstatSync, openSync, readSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { resolve } from 'node:path'
import { Reader, ReplayError, fail, maxFile, sha256, unwrap } from './replay/binary.mjs'
import { isLaunchProfile, readHeader } from './replay/header.mjs'
import { readCommands } from './replay/commands.mjs'
import { isOrderProfile, isSyrtisPeer, syrtisRoster } from './replay/syrtis.mjs'
import { verifyOrderStream } from './replay/control.mjs'

export { ReplayError, scrKeys } from './replay/binary.mjs'

function compare(expected, header, stream, container) {
  const facts = {
    version: header.version, terrain: header.terrain, seed: header.seed, cheats: header.cheats,
    scenario: header.scenario, options: header.scenario.Options, scenarioFile: header.scenario.Options.ScenarioFile,
    mods: header.mods, armies: header.armies, sources: header.sources,
    size: stream.size, sha256: stream.sha256, metadata: container.metadata,
  }
  for (const [key, value] of Object.entries(expected)) {
    if (!Object.hasOwn(facts, key) || value === undefined) throw new TypeError(`Invalid expected field ${key}`)
    if (!isDeepStrictEqual(facts[key], value, true)) {
      const offset = ['options', 'scenarioFile'].includes(key) ? header.offsets.scenario : header.offsets[key]
      throw new ReplayError('MISMATCH', offset ?? 0, `unexpected ${key}`, key === 'metadata' ? 'container' : 'raw')
    }
  }
}

const producerFlags = ['--peer', '--native-peer', '--lan', '--skirmish', '--syrtis-peer']
const producers = new Set(['local', 'syrtis-orders', 'syrtis-launch', 'syrtis-combat', ...producerFlags.map(flag => flag.slice(2))])

export function readReplay(buffer, {
  profile = 'canonical', producer = 'local', expected = {}, diagnostic = false, blueprints, control,
} = {}) {
  if (!(buffer instanceof Uint8Array)) throw new TypeError('Expected Buffer or Uint8Array')
  if (!['canonical', 'advance-eof'].includes(profile)) throw new TypeError('Unknown closing profile')
  if (!producers.has(producer)) throw new TypeError('Unknown producer')
  if (blueprints !== undefined && !(blueprints instanceof Set)) throw new TypeError('Expected blueprint ID Set')
  if (typeof diagnostic !== 'boolean') throw new TypeError('Expected boolean diagnostic')
  const bytes = Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength)
  const { raw, container } = unwrap(bytes)
  const issues = []
  function unsupported(offset, message) {
    if (!diagnostic) fail('UNSUPPORTED', offset, message)
    issues.push({ code: 'UNSUPPORTED', offset, message })
  }

  const r = new Reader(raw)
  const controlled = isSyrtisPeer(producer)
  const moving = isOrderProfile(producer)
  const launch = isLaunchProfile(producer)
  if (!moving && control !== undefined) throw new TypeError('Unexpected movement profile')
  const header = readHeader(r, controlled && !launch ? 'peer' : producer, unsupported)
  if (controlled) {
    if (container.encoding !== 'raw') unsupported(0, 'expected raw controlled peer recording')
    try {
      syrtisRoster(header, producer)
    } catch (error) {
      unsupported(header.offsets.scenario, error.message)
    }
  }
  if (producer === 'native-peer' && container.encoding !== 'raw') unsupported(0, 'expected raw native peer recording')
  if (producer === 'lan' && container.encoding !== 'raw') unsupported(0, 'expected raw LAN recording')
  if (producer === 'skirmish' && container.encoding !== 'raw') unsupported(0, 'expected raw skirmish recording')
  const commandProducer = moving ? 'syrtis-peer' : producer
  const { summary, ...commands } = readCommands(r, header, { profile, producer: commandProducer, blueprints }, unsupported)
  if (controlled) {
    const allowed = new Set(['SetCommandSource', 'VerifyChecksum', 'Resume', 'ProcessInfoPair', 'Advance', 'LuaSimCallback'])
    if (moving) allowed.add('IssueCommand')
    const other = commands.records.find(r => !allowed.has(r.name))
    if (other) unsupported(other.offset, 'unexpected controlled peer command')
    if (!commands.closure.finalAdvance) unsupported(commands.closure.lastOffset, 'expected final controlled Advance')
  }
  if (producer === 'native-peer' && !commands.closure.finalAdvance) {
    unsupported(commands.closure.lastOffset, 'expected final Advance for native peer')
  }
  const { offsets } = header
  const stream = {
    size: raw.length, sha256: sha256(raw), header: offsets.commands,
    mods: offsets.scenario - offsets.mods - 4, scenario: offsets.sources - offsets.scenario - 4,
    sources: header.sources.length, cheats: header.cheats, armies: header.armies.length,
    seed: header.seed, ...summary,
  }
  container.size = bytes.length
  container.sha256 = container.encoding === 'raw' ? stream.sha256 : sha256(bytes)
  if (moving) commands.control = verifyOrderStream(control, header, commands.records, stream.delta, producer)
  compare(expected, header, stream, container)
  return { producer, container, stream, header, ...commands, issues, playbackAuthorized: false }
}

export function readLocalFile(path) {
  if (/^[\\/]{2}|^[a-z][a-z\d+.-]+:/i.test(path) || /^[\\/]{2}/.test(resolve(path))) {
    throw new Error('Expected a local file path')
  }
  const fd = openSync(path, 'r')
  try {
    const file = fstatSync(fd)
    if (!file.isFile() || file.size > maxFile) throw new Error('Expected a regular file within the byte limit')
    const bytes = Buffer.allocUnsafe(file.size)
    let pos = 0
    while (pos < file.size) {
      const n = readSync(fd, bytes, pos, file.size - pos)
      if (!n) throw new Error('File shrank during inspection')
      pos += n
    }
    if (readSync(fd, Buffer.alloc(1))) throw new Error('File grew during inspection')
    return bytes
  } finally {
    closeSync(fd)
  }
}

function inspect(args) {
  const usage = 'node tools/replay.mjs [--advance-eof] [' + producerFlags.join(' | ') + '] [--diagnostic] [--json] FILE'
  if (args.length === 1 && args[0] === '--help') return console.log(usage)
  const path = args.pop()
  const modes = args.filter(a => producerFlags.includes(a))
  if (!path || path.startsWith('-') || modes.length > 1 ||
    args.some(a => !['--advance-eof', ...producerFlags, '--diagnostic', '--json'].includes(a))) {
    throw new Error(usage)
  }
  const data = readReplay(readLocalFile(path), {
    producer: modes[0]?.slice(2) ?? 'local',
    profile: args.includes('--advance-eof') ? 'advance-eof' : 'canonical',
    diagnostic: args.includes('--diagnostic'),
  })
  const { container, stream, header, reports, orders, movements, closure, issues } = data
  const summary = {
    producer: data.producer, encoding: container.encoding, version: header.version, terrain: header.terrain,
    scenarioFile: header.scenario.Options.ScenarioFile ?? null, stream,
    orders: orders.length, movements: movements.length, reports: reports.length,
    closure, issues, playbackAuthorized: false,
  }
  console.log(JSON.stringify(args.includes('--json') ? data : summary))
  if (issues.length) process.exitCode = 2
}

if (import.meta.main) {
  try {
    inspect(process.argv.slice(2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
