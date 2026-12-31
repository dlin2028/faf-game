import { fail } from './binary.mjs'

const names = [
  'Advance', 'SetCommandSource', 'CommandSourceTerminated', 'VerifyChecksum',
  'RequestPause', 'Resume', 'SingleStep', 'CreateUnit', 'CreateProp', 'DestroyEntity',
  'WarpEntity', 'ProcessInfoPair', 'IssueCommand', 'IssueFactoryCommand',
  'IncreaseCommandCount', 'DecreaseCommandCount', 'SetCommandTarget', 'SetCommandType',
  'SetCommandCells', 'RemoveCommandFromQueue', 'DebugCommand', 'ExecuteLuaInSim',
  'LuaSimCallback', 'EndGame',
]

const types = [
  'None', 'Stop', 'Move', 'Dive', 'FormMove', 'BuildSiloTactical', 'BuildSiloNuke',
  'BuildFactory', 'BuildMobile', 'BuildAssist', 'Attack', 'FormAttack', 'Nuke',
  'Tactical', 'Teleport', 'Guard', 'Patrol', 'Ferry', 'FormPatrol', 'Reclaim',
  'Repair', 'Capture', 'TransportLoadUnits', 'TransportReverseLoadUnits',
  'TransportUnloadUnits', 'TransportUnloadSpecificUnits', 'DetachFromTransport',
  'Upgrade', 'Script', 'AssistCommander', 'KillSelf', 'DestroySelf', 'Sacrifice',
  'Pause', 'OverCharge', 'AggressiveMove', 'FormAggressiveMove', 'AssistMove',
  'SpecialAction', 'Dock',
]

const position = r => [r.float(), r.float(), r.float()]
const orientation = r => [r.float(), r.float(), r.float(), r.float()]

function target(r) {
  const type = r.u8()
  switch (type) {
    case 0: return { type }
    case 1: return { type, entity: r.i32() }
    case 2: return { type, position: position(r) }
    default: fail('TARGET', r.pos - 1, `invalid target type ${type}`)
  }
}

function entries(r, count, decode) {
  if (count < 0 || count > (r.end - r.pos) / 4) fail('COUNT', r.pos - 4, 'invalid list size')
  r.reserve(count)
  const items = []
  for (let i = 0; i < count; i++) items.push(decode(r, items.at(-1)))
  return items
}

function entities(r) {
  return entries(r, r.u32(), (src, prev) => {
    const id = src.i32()
    if (prev !== undefined && (id <= prev || (id >>> 28) !== (prev >>> 28))) {
      fail('ENTITY', src.pos - 4, 'entity set is unordered or mixes kinds')
    }
    return id
  })
}

function cells(r) {
  return entries(r, r.i32(), src => [src.i16(), src.i16()])
}

function commandType(r, wide = false) {
  const offset = r.pos
  const type = wide ? r.i32() : r.u8()
  if (!types[type]) fail('TYPE', offset, `unknown unit command type ${type}`)
  return { type, typeName: types[type] }
}

function issue(r) {
  const units = entities(r)
  const commandOffset = r.pos
  const commandId = r.i32()
  const unk04 = r.i32()
  const type = commandType(r)
  const index = r.i32()
  const first = target(r)
  const second = target(r)
  const unk38 = r.i32()
  const ori = unk38 === -1 ? null : orientation(r)
  const unk4C = unk38 === -1 ? null : r.float()
  const blueprintOffset = r.pos
  return {
    entities: units, commandOffset, commandId, unk04, ...type, index, target: first, target2: second,
    unk38, orientation: ori, unk4C, blueprintOffset, blueprint: r.z(), cells: cells(r),
    unk70: r.i32(), unk74: r.i32(), object: r.scr(), clearQueue: r.flag(),
  }
}

function payload(r, opcode) {
  switch (opcode) {
    case 0: return { delta: r.i32() }
    case 1: return { source: r.u8() }
    case 2: case 4: case 5: case 6: case 23: return {}
    case 3: return { digest: r.bytes.toString('hex', r.take(16), r.pos), beat: r.i32() }
    case 7: return { army: r.u8(), blueprint: r.z(), x: r.float(), z: r.float(), heading: r.float() }
    case 8: return { blueprint: r.z(), position: position(r) }
    case 9: return { entity: r.i32() }
    case 10: return { entity: r.i32(), orientation: orientation(r), position: position(r) }
    case 11: return { entity: r.i32(), key: r.z(), value: r.z() }
    case 12: case 13: return issue(r)
    case 14: case 15: return { commandId: r.i32(), count: r.i32() }
    case 16: return { commandId: r.i32(), target: target(r) }
    case 17: return { commandId: r.i32(), ...commandType(r, true) }
    case 18: return { commandId: r.i32(), cells: cells(r), position: position(r) }
    case 19: return { commandId: r.i32(), unit: r.i32() }
    case 20: return { command: r.z(), position: position(r), focusArmy: r.u8(), entities: entities(r) }
    case 21: return { functionName: r.z(), args: r.scr() }
    case 22: return { callback: r.z(), args: r.scr(), entities: entities(r) }
    default: fail('OPCODE', r.pos - 3, `unknown opcode ${opcode}`)
  }
}

function readRecord(r, source, priorAdvances) {
  r.reserve(1)
  const offset = r.pos
  const opcode = r.u8()
  const size = r.u16()
  if (size < 3) fail('SIZE', offset + 1, 'record size below 3')
  const body = r.view(size - 3)
  const fields = payload(body, opcode)
  body.finish()
  return { offset, opcode, name: names[opcode], size, priorAdvances, source, ...fields }
}

function observedCallback({ source, callback, args, entities }, producer) {
  if (!['lan', 'native-peer', 'skirmish', 'syrtis-peer'].includes(producer)) return false
  if (producer === 'skirmish' && source !== 0) return false
  if (!args || typeof args !== 'object' || Object.keys(args).length !== 2) return false
  const guest = source === 1 || (producer === 'native-peer' && source === 2)
  switch (callback) {
    case 'ToggleSelfDestruct':
      if (args.noDelay !== false || entities.length !== 1) return false
      if (producer === 'skirmish' || producer === 'syrtis-peer') {
        return source === 0 && args.owner === 1 && entities[0] === 0
      }
      return guest && args.owner === source + 1 && entities[0] === source * 1048576
    case 'ModeratorEvent':
      return (source === 0 || guest) && args.From === source + 1 &&
        typeof args.Message === 'string' && !!args.Message && !entities.length
    default: return false
  }
}

export function readCommands(r, header, { profile, producer, blueprints }, unsupported) {
  const budgets = header.sources.map(s => s.timeoutBudget)
  const controllers = new Set(header.armies.flatMap(army => army.sources))
  const terminated = new Set()
  const issued = new Map()
  const checked = new Set()
  const records = []
  const orders = []
  const reports = []
  const selected = []
  const opcodes = {}
  const counts = {}
  const advances = {}
  let active = null
  let pausedBy = null
  let delta = 0
  while (r.pos < r.end) {
    const record = readRecord(r, active, delta)
    const { offset, opcode, name, source, commandId } = record
    const body = offset + 3
    if (opcode >= 2 && opcode <= 22 && source === null) fail('SOURCE', offset, 'no active source')
    if (opcode >= 12 && opcode <= 19 && !controllers.has(source)) {
      fail('AUTHORITY', offset, 'source controls no army')
    }
    switch (opcode) {
      case 0:
        if (record.delta < 1 || delta + record.delta > 2147483647) fail('ADVANCE', body, 'invalid advance')
        delta += record.delta
        advances[record.delta] = (advances[record.delta] ?? 0) + 1
        break
      case 1:
        if (source !== 255 && (source >= budgets.length || terminated.has(source))) {
          fail('SOURCE', body, 'absent or terminated source')
        }
        active = source === 255 ? null : source
        selected.push(source)
        break
      case 2:
        terminated.add(source)
        if (pausedBy === source) pausedBy = null
        active = null
        break
      case 3: {
        if (record.beat < 0) fail('BEAT', body + 16, 'negative checksum beat')
        const pair = `${source}/${record.beat}`
        if (checked.has(pair)) fail('DUPLICATE', offset, 'duplicate source and checksum beat')
        checked.add(pair)
        record.insideWindow = record.beat >= delta - 128 && record.beat < delta
        reports.push(record)
        break
      }
      case 4:
        record.pauseAccepted = pausedBy === null && budgets[source] !== 0
        if (record.pauseAccepted) {
          if (budgets[source] > 0) budgets[source]--
          pausedBy = source
        }
        break
      case 5:
        pausedBy = null
        break
      case 6:
        if (pausedBy === null) fail('PAUSE', offset, 'single step while unpaused')
        break
      case 22:
        if (!observedCallback(record,producer)) unsupported(offset, name)
        break
      case 7: case 8: case 9: case 10: case 20: case 21:
        unsupported(offset, name)
        break
      case 12: case 13: {
        const prior = issued.get(commandId)
        if ((commandId >>> 24) !== source || prior?.priorAdvances === delta) {
          fail('AUTHORITY', record.commandOffset, 'foreign or duplicate command ID in this beat')
        }
        if (prior) {
          record.priorIssue = prior.offset
          unsupported(record.commandOffset, 'reused ID requires native command lifetime check')
        }
        if (record.blueprint && !blueprints?.has(record.blueprint)) {
          unsupported(record.blueprintOffset, 'unresolved blueprint')
        }
        issued.set(commandId, record)
        orders.push(record)
        break
      }
      case 14: case 15: case 16: case 17: case 18: case 19:
        if ((commandId >>> 24) !== source) unsupported(body, 'command update with different origin')
        break
      case 23:
        r.finish()
        break
    }
    records.push(record)
    opcodes[opcode] = (opcodes[opcode] ?? 0) + 1
    counts[name] = (counts[name] ?? 0) + 1
  }
  const last = records.at(-1)?.opcode
  const endGame = last === 23
  const finalAdvance = last === 0
  if (!endGame && !(profile === 'advance-eof' && finalAdvance)) {
    fail('INCOMPLETE', r.end, 'missing terminal EndGame')
  }
  const closure = { profile, endGame, finalAdvance, lastOffset: records.at(-1).offset, complete: false }
  const tail = records.slice(-4).map(({ offset, opcode, size }) => [offset, opcode, size])
  const summary = { commands: records.length, opcodes, selected, advances, delta, last, tail }
  return {
    summary, records, reports, orders, counts, closure,
    movements: orders.filter(order => order.typeName.endsWith('Move')),
  }
}
