import { join } from 'node:path'
import { isDeepStrictEqual as equal, parseArgs } from 'node:util'
import catalog from '../spec/reference/fixtures/T01/settings.json' with { type: 'json' }
import { readLocalFile, readReplay, ReplayError, scrKeys } from './replay.mjs'
import { sha256 } from './replay/binary.mjs'

const roles = ['host', 'guest']
const defaults = Object.fromEntries(catalog.options.map(o => [o.key, o.default]))
const lines = text => text.replace(/\r?\n$/, '').split(/\r?\n/)
const commander = source => source << 20
const send = 'debug: GpgNetSend\t'

class EvidenceError extends Error {}

function check(ok, reason) {
  if (!ok) throw new EvidenceError(reason)
}

function parseController(text) {
  const rows = lines(text)
  const expected = /^expected UDP (\d+)$/.exec(rows[0])
  const binds = rows.filter(l => / UDP /.test(l)).slice(1)
  const host = /^host UDP 127\.0\.0\.1 (\d+)$/.exec(binds[0])
  const discovery = /^host UDP (127\.0\.0\.1|0\.0\.0\.0) 15000$/.exec(binds[1])
  const guest = /^guest UDP 127\.0\.0\.1 (\d+)$/.exec(binds[2])
  check(binds.length === 3 && expected && host && guest && discovery && host[1] === expected[1] &&
    +host[1] !== +guest[1] && [host, guest].every(m => +m[1] > 0 && +m[1] <= 65535 && +m[1] !== 15000),
    'Expected two distinct loopback game ports and a discovery bind')
  check(equal(rows.filter(l => /^(host|guest) exit\b/.test(l)).sort(), ['guest exit 0', 'host exit 0']),
    'Missing clean client exits')
  check(rows.indexOf(binds[0]) < rows.indexOf('guest new starting') &&
    rows.indexOf('guest new starting') < rows.indexOf(binds[2]), 'Guest started before loopback check')
  return { host: host[1], guest: guest[1], discovery: discovery[1] === '127.0.0.1' ? 'loopback' : 'wildcard' }
}

function checkSetup(header, base) {
  const { scenario, sources, armies } = header
  const byName = value => Object.fromEntries(sources.map(s => [s.name, value]))
  const expected = {
    ...defaults, ScenarioFile: base + '_scenario.lua', Ratings: byName(0), ClanTags: byName(''),
  }
  check(scenario.save === base + '_save.lua' && scenario.script === base + '_script.lua' &&
    equal(scenario.Options, expected, true), 'Unexpected map files or LAN options')
  for (const { id, setup } of armies) {
    check(sources[id].timeoutBudget === Number(defaults.Timeouts) && setup.Civilian === false &&
      setup.Ready === true && setup.ArmyName === 'ARMY_' + (id + 1) && setup.StartSpot === id + 1 &&
      setup.Team === 1 && setup.Faction === 1 && setup.PlayerColor === id + 1, 'Incorrect LAN seat ' + (id + 1))
  }
}

function compareHeaders({ hex, offsets, ...a }, { hex: otherHex, offsets: otherOffsets, ...b }) {
  check(equal(a, b), 'Decoded LAN headers differ')
  let reorderedTables = 0
  function compareKeys(x, y) {
    if (!x || typeof x !== 'object') return
    if (Object.getPrototypeOf(x) === null) {
      const keys = scrKeys(x)
      const other = scrKeys(y)
      if (!equal(keys, other)) {
        const byText = new Map(other.map(k => [String(k), k]))
        check(keys.every(k => Object.is(k, byText.get(String(k)))), 'SCR key types differ')
        reorderedTables++
      }
    }
    for (const key of Object.keys(x)) compareKeys(x[key], y[key])
  }
  compareKeys(a, b)
  check(equal(offsets, otherOffsets) && (hex === otherHex || reorderedTables > 0),
    'Unexplained header layout difference')
  return reorderedTables
}

function checkInputs(rows, steps, role, bounded) {
  const plan = lines(steps)
  const logged = rows.filter(l => /^info: TESTINPUT \d+: /.test(l))
  check(logged.length && logged.every((l, i) => l === 'info: TESTINPUT ' + (i + 1) + ': ' + plan[i]),
    'Input log differs from the plan')
  if (bounded) return
  const moves = plan.filter(l => /^click view \d+ \d+ right$/.test(l))
  const keys = plan.filter(l => l === 'key @view K ctrl')
  check(logged.length === plan.length && moves.length === 1 && keys.length === (role === 'guest' ? 1 : 0) &&
    (!keys.length || plan.indexOf(moves[0]) < plan.indexOf(keys[0])) &&
    plan.at(-1) === 'con UI_Lua ExitApplication()', 'Missing move or incorrect self-destruct input')
}

function checkLive({ log, steps, out }, role, port, header, bounded) {
  const rows = lines(log)
  const { scenario, sources } = header
  const admission = role === 'host' ? 'info: LOBBY: assigned uid 1' : 'info: LOBBY: assigned uid of 1 by host'
  const launch = send + 'GameState\tLaunching'
  const failures = /^(?:error\b|(?:(?:warning|info|debug):\s*)?(?:fatal|exception|desync(?! recorder)|mismatch)\b|debug: GpgNetSend\t(?:Desync|GameError)\b)/i
  check(!rows.some(l => failures.test(l)), 'Live failure or desync')
  const ordered = [
    'info: LOBBY: Game port ' + port + '[UDP] is open.', admission, launch,
    'info: Starting background work "Map reader ' + header.terrain + '"',
    'info: Loading save file: \t' + scenario.save, 'info: Loading script file: \t' + scenario.script,
    'info: CreateArmy group ARMY_1', 'info: CreateArmy group ARMY_2',
  ]
  check(equal(rows.filter(l => ordered.includes(l)), ordered) &&
    rows.includes('info: FAF game version 3840 (game data), sim fixes 0x1F (game version)'),
    'Wrong live admission, launch, version, map, or army order')
  if (role === 'host') {
    const settings = { ...defaults, ScenarioFile: scenario.Options.ScenarioFile, Slots: 2 }
    const expected = Object.entries(settings).map(([k, v]) => send + 'GameOption\t' + k + '\t' + v)
    check(rows.includes('info: LOBBY: we are taking the uid 0') &&
      equal(rows.filter(l => l.startsWith(send + 'GameOption\t')).sort(), expected.sort()), 'Wrong host game options')
  }
  checkInputs(rows, steps, role, bounded)
  const results = rows.filter(l => /^debug: GpgNetSend\t(?:GameResult|JsonStats|GameEnded)\b/.test(l) ||
    /^debug: \(\d+\) Sending game result:/.test(l))
  const warnings = rows.filter(l => l.startsWith('warning:')).length
  if (bounded) {
    check(!results.length, 'Unexpected result in bounded run')
    return { warnings, outcome: null }
  }
  const loss = /^debug: \((\d+)\) Sending game result: 2 defeat -10$/.exec(results[0])
  const win = /^debug: \((\d+)\) Sending game result: 1 victory 10$/.exec(results[2])
  const statsPrefix = send + 'JsonStats\t'
  check(results.length === 6 && loss && win && results[1] === send + 'GameResult\t2\tdefeat -10' &&
    results[3] === send + 'GameResult\t1\tvictory 10' && results[4].startsWith(statsPrefix) &&
    results[5] === send + 'GameEnded', 'Missing or incorrect live game result')
  const input = rows.indexOf('info: TESTINPUT note: InputComplete')
  check(input > rows.indexOf(launch) && input < rows.indexOf(results[0]) &&
    rows.indexOf(results[5]) < rows.indexOf('info: TESTINPUT note: EndLANTrial'), 'Result outside input interval')
  const stats = JSON.parse(results[4].slice(statsPrefix.length))?.stats
  const statisticsTick = stats?.[0]?.general?.lastupdatetick
  const event = /^\[headless\] GAME-ENDED beat ([1-9]\d*)$/.exec(lines(out)[4])
  const end = event ? Number(event[1]) : NaN
  check(Number.isInteger(end) && +loss[1] < +win[1] && +win[1] <= end && end < 440 &&
    statisticsTick === 1 + 10 * Math.floor((end - 1) / 10) &&
    Array.isArray(stats) && stats.length === 2 && stats.every((s, i) =>
      s?.type === 'Human' && s.name === sources[i].name && s.faction === 1 && s.general?.lastupdatetick === statisticsTick),
    'Incorrect live results, statistics or terminal tick')
  return { warnings, outcome: { defeat: +loss[1], victory: +win[1], end, statisticsTick } }
}

function samples(text, count, period, pattern, label) {
  const rows = lines(text)
  check(rows.length === count, 'Incorrect ' + label + ' count')
  return rows.map((row, i) => {
    const match = pattern.exec(row)
    check(match?.[1] === String(i * period), 'Missing or malformed ' + label + ' at beat ' + i * period)
    return match[2].toLowerCase()
  })
}

function readPlayback({ out, states, digests }, run, role, end, advances) {
  const rows = lines(out)
  const count = (end ?? advances) + 3
  const checks = Math.ceil(count / 50)
  const path = rows[0]?.replaceAll('\\', '/')
  check(path?.startsWith('[headless] replay ') &&
    path.endsWith('/lobby-lab/' + run + '/' + role + '/game.scfareplay'), 'Wrong reader input')
  const content = /^\[headless\] content: \d+ blueprints, \d+ meshes, hash ([a-f0-9]{16})$/.exec(rows[2])
  check(rows[1] === '[headless] blueprint order: 5334 blueprints written to ordinals.txt' && content &&
    /^\[headless\] loaded in \d+(?:\.\d+)?s: 2 armies, focus -1$/.test(rows[3]), 'Wrong reader setup')
  const ended = end !== null
  check(ended ? rows.length === 7 && rows[4] === '[headless] GAME-ENDED beat ' + end : rows.length === 6,
    'Incorrect reader end or unexpected reader output')
  const summary = '[headless] beats=' + count + ' last-beat=' + (count - 1) +
    ' game-over=True desync-reports=0 digests=' + checks
  check(rows.at(-2).startsWith(summary) &&
    /^ load=\d+(?:\.\d+)?s play=\d+(?:\.\d+)?s$/.test(rows.at(-2).slice(summary.length)) &&
    rows.at(-1) === '[headless] VERDICT ended=' + (ended ? 'True' : 'False') + ' mismatches=0 crash=False',
    'Invalid reader summary or verdict')
  return {
    content: content[1],
    states: samples(states, count, 1, /^(\d+)[ \t]+([a-f0-9]{16})$/i, 'state'),
    digests: samples(digests, checks, 50, /^(\d+)[ \t]+([a-f0-9]{32})$/i, 'digest'),
  }
}

function checkReports(reports, digests, end, advances) {
  const missingReports = []
  const next = [0, 0]
  let sameBeat = 0
  for (const { beat, priorAdvances, digest, source } of reports) {
    const lag = priorAdvances - beat
    check(beat === next[source] && lag >= 0 && lag <= 128 && (beat || !lag) &&
      digest === digests[beat / 50] && beat <= (end ?? advances),
      'Unexpected or differing source ' + source + ' checksum at beat ' + beat)
    if (!lag) sameBeat++
    next[source] += 50
  }
  for (const [source, first] of next.entries()) {
    for (let beat = first; beat <= (end ?? advances); beat += 50) missingReports.push({ source, beat })
  }
  check(end === null || !missingReports.length, 'Missing source checksum')
  return { reports: reports.length, sameBeat, missingReports }
}

function checkCommands({ stream, records, header, orders, closure }, outcome) {
  check(closure.finalAdvance && !closure.endGame && stream.delta >= (outcome?.end ?? 0) &&
    stream.advances[1] === stream.delta && stream.delta > 0, 'Wrong LAN closure or Advance count')
  const callbacks = []
  const resumes = []
  const named = []
  let selections = 0
  for (const r of records) {
    const { opcode, source, priorAdvances } = r
    if (opcode !== 1) check(selections > priorAdvances * 2, 'LAN input before source selection')
    switch (opcode) {
      case 0:
        check(selections === 2 * (priorAdvances + 1), 'Missing LAN command source')
        break
      case 1:
        check(source === selections % 2 && priorAdvances === Math.floor(selections / 2),
          'Out-of-order LAN command source')
        selections++
        break
      case 3: break
      case 5:
        check(!priorAdvances, 'Unexpected Resume')
        resumes.push(source)
        break
      case 11:
        check(!priorAdvances && r.key === 'CustomName' && r.entity === commander(source) &&
          r.value === header.sources[source].name, 'Incorrect commander assignment')
        named.push(source)
        break
      case 12: {
        const [x, , z] = r.target.position ?? []
        const size = header.scenario.size
        check(r.typeName === 'Move' && r.target.type === 2 && !r.target2.type && r.clearQueue &&
          x >= 0 && x < size?.[1] && z >= 0 && z < size?.[2] &&
          !r.blueprint && !r.cells.length && r.object === null && equal(r.entities, [commander(source)]),
          'Expected a ground move by the local commander')
        break
      }
      case 22:
        callbacks.push(r)
        break
      default: throw new EvidenceError('Unexpected LAN control command')
    }
  }
  check(equal(resumes, [0, 1]) && equal(named, [0, 1]), 'Missing LAN startup commands')
  const moves = orders.map(r => ({
    source: r.source, beat: r.priorAdvances, entity: r.entities[0], id: r.commandId, position: r.target.position,
  }))
  if (!outcome) {
    check(!moves.length && !callbacks.length, 'Unexpected input during bounded run')
    return { moves, toggle: null }
  }
  const toggles = callbacks.filter(r => r.callback === 'ToggleSelfDestruct')
  const toggle = toggles[0]?.priorAdvances
  check(toggles.length === 1 && toggle < outcome.defeat && moves.length === 2 &&
    moves.every(m => m.beat < toggle) && moves[0].source !== moves[1].source &&
    (moves[0].position[0] !== moves[1].position[0] || moves[0].position[2] !== moves[1].position[2]),
    'Missing or incorrect LAN orders')
  return { moves, toggle }
}

function laterPair(reports, end, states, advances) {
  const beat = (Math.floor(end / 50) + 1) * 50
  const tail = reports.slice(-2).map(({ source, beat, priorAdvances, digest }) => ({
    source, beat, priorAdvances, digest,
  }))
  check(beat >= states && beat < advances && tail.length === 2 &&
    tail.every((r, i) => r.source === i && r.beat === beat && r.priorAdvances === beat &&
      r.digest === tail[0].digest), 'Expected one matching pair after playback')
  return tail
}

function inspectSide(input, role, port, run, base, bounded, after) {
  const raw = input.replay
  const replay = readReplay(raw, {
    producer: 'lan', profile: 'advance-eof', expected: { terrain: base + '.scmap' },
  })
  const { header, stream, reports, records } = replay
  checkSetup(header, base)
  const { warnings, outcome } = checkLive(input, role, port, header, bounded)
  const actions = checkCommands(replay, outcome)
  const end = outcome?.end ?? null
  const { content, states, digests } = readPlayback(input, run, role, end, stream.delta)
  const later = after ? laterPair(reports, end, states.length, stream.delta) : []
  const commands = raw.subarray(stream.header)
  const tail = end === null ? undefined : records.find(r => r.priorAdvances > end)?.offset
  const details = {
    size: stream.size, sha256: stream.sha256,
    headerBytes: stream.header, headerSha256: sha256(raw.subarray(0, stream.header)),
    commandBytes: commands.length, commandSha256: sha256(commands), advances: stream.delta,
    callbacks: replay.counts.LuaSimCallback ?? 0, warnings,
    ...checkReports(after ? reports.slice(0, -2) : reports, digests, end, stream.delta),
    states: states.length, stateSha256: sha256(input.states), digestSha256: sha256(input.digests),
  }
  return { header, outcome, actions, content, states, digests, commands, details, later,
    throughResult: raw.subarray(stream.header, tail) }
}

function comparePair({ run, map, controller, host, guest }, bounded, after) {
  const stem = /^([\w-]+)\.v\d{4}$/.exec(map)?.[1]
  check(stem && /^[\w-]+$/.test(run) && typeof bounded === 'boolean', 'Invalid run or map')
  const base = '/maps/' + map + '/' + stem
  const ports = parseController(controller)
  const a = inspectSide(host, 'host', ports.host, run, base, bounded, after)
  const b = inspectSide(guest, 'guest', ports.guest, run, base, bounded, after)
  const reorderedTables = compareHeaders(a.header, b.header)
  check(a.content === b.content && equal(a.outcome, b.outcome), 'Reader content or live results differ')
  const end = a.outcome?.end ?? null
  const through = end ?? Math.min(a.details.advances, b.details.advances)
  const prefix = Math.min(a.commands.length, b.commands.length)
  check(bounded ? a.commands.subarray(0, prefix).equals(b.commands.subarray(0, prefix))
    : a.throughResult.equals(b.throughResult), 'Command streams differ before shutdown')
  const checks = Math.floor(through / 50) + 1
  for (let i = 0; i < checks; i++) {
    check(a.digests[i] === b.digests[i], 'Reader digests differ at beat ' + (i * 50))
  }
  let matchingStates = 0
  let firstDifferentState = null
  for (let i = 0; i < Math.min(a.states.length, b.states.length); i++) {
    if (a.states[i] === b.states[i]) matchingStates++
    else firstDifferentState ??= i
  }
  check(firstDifferentState === null || firstDifferentState > through,
    'Reader states differ at beat ' + firstDifferentState)
  const summary = {
    map, seed: a.header.seed, version: a.header.version, content: a.content, discovery: ports.discovery,
    completed: !bounded, end, defeat: a.outcome?.defeat ?? null, victory: a.outcome?.victory ?? null,
    ...(a.outcome && a.outcome.statisticsTick !== end ? { statisticsTick: a.outcome.statisticsTick } : {}),
    ...a.actions, checks, digests: a.digests.slice(0, checks), matchingStates, firstDifferentState,
    reorderedTables, identicalCommands: a.commands.equals(b.commands), commonThrough: through,
    host: a.details, guest: b.details,
  }
  if (!after) return summary
  check(summary.identicalCommands && equal(a.later, b.later) &&
    equal(a.states, b.states) && equal(a.digests, b.digests), 'Evidence differs in post-result comparison')
  return { strict: false, independentlyChecked: false, additionalReports: a.later, throughResult: summary }
}

export function compareLanAfterResult(input) {
  return comparePair(input, false, true)
}

export function verifyLanPair(input, { bounded = false, expected } = {}) {
  const summary = comparePair(input, bounded, false)
  if (expected !== undefined) check(equal(summary, expected), 'Result differs from expected control')
  return summary
}

function main() {
  const usage = 'node tools/lan-evidence.mjs [--bounded] [--expect SUMMARY.json] WORK_ROOT RUN_ID MAP_FOLDER'
  const { values, positionals } = parseArgs({
    allowPositionals: true, options: { bounded: { type: 'boolean' }, expect: { type: 'string' }, help: { type: 'boolean' } },
  })
  if (values.help) return console.log(usage)
  const [root, run, map] = positionals
  check(positionals.length === 3 && /^[\w-]+$/.test(run), usage)
  const text = path => readLocalFile(path).toString('utf8')
  const dir = join(root, 'lobby-lab', run)
  const input = { run, map, controller: text(dir + '.log') }
  for (const role of roles) {
    const client = name => join(dir, role, name)
    const reader = name => text(join(root, 'reference-lab', run + role, name))
    input[role] = {
      replay: readLocalFile(client('game.scfareplay')), log: text(client('game.log')), steps: text(client('quit.steps')),
      out: reader('out.txt'), digests: reader('digests.txt'), states: reader('state.txt'),
    }
  }
  const expected = values.expect === undefined ? undefined : JSON.parse(text(values.expect))
  const summary = verifyLanPair(input, { bounded: values.bounded, expected })
  console.log(JSON.stringify(summary, null, 2))
}

if (import.meta.main) {
  try {
    main()
  } catch (error) {
    console.error(error instanceof EvidenceError || error instanceof ReplayError
      ? error.message : 'Invalid LAN arguments or unreadable evidence')
    process.exitCode = 1
  }
}
