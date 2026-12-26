import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { auditAccess, auditRegistry } from './access.mjs'
import { readReplay } from './replay.mjs'
import { readTable, reference } from './runtime.mjs'

const settings = JSON.parse(readFileSync(join(reference, 'fixtures/T01/settings.json')))
const defaults = Object.fromEntries(settings.options.map(o => [o.key, o.default]))
const fixes = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'
const scenarioFile = '/maps/creationlab/creationlab_scenario.lua'
const map = '/maps/creationlab/creationlab.scmap'
const depositSites = ['marker-mass', 'marker-hydro', 'direct-mass', 'direct-hydro', 'empty']
const fixture = name => readTable('fixtures/T06/' + name)
const tables = Object.fromEntries(['actors','edges','sites','commanders','orders','flow','samples'].map(
  name => [name, Object.groupBy(fixture(name), row => row.test)]))
const deposits = fixture('deposits')
const event = (...args) => args.join('|')
const lines = text => text.replace(/\r?\n$/, '').split(/\r?\n/)

export function samples(text, beats, step) {
  assert(step === 1 || step === 50)
  const format = step === 1 ? /^(\d+)[ \t]+([a-f0-9]{16})$/i : /^(\d+)[ \t]+([a-f0-9]{32})$/i
  const rows = lines(text).map((line, i) => {
    const match = format.exec(line)
    assert.equal(match?.[1], String(i * step), 'Invalid sample at beat ' + i * step)
    return match[2].toLowerCase()
  })
  assert.equal(rows.length, Math.ceil(beats / step), 'Unexpected sample count')
  return rows
}

export function compare(expected, actual, step = 1) {
  let matched = 0
  let first = null
  for (let i = 0; i < Math.max(expected.length, actual.length); ++i) {
    if (i < expected.length && i < actual.length && expected[i] === actual[i]) matched++
    else first ??= { index: i * step, expected: expected[i] ?? null, actual: actual[i] ?? null }
  }
  return { expected: expected.length, actual: actual.length, matched, first }
}

function graph(test) {
  const [{ unit, layer, count, outputs }] = tables.commanders[test]
  const actors = tables.actors[test]
  const sites = new Map(tables.sites[test].map(row => [row.unit, row]))
  const edges = Object.groupBy(tables.edges[test], edge => edge.builder)
  const rows = [event('menu', 0, unit, layer, count, outputs), event('start', unit, 16, 4, 12)]
  function sample(actor, tick) {
    const id = actor.unit
    const accepted = (edges[id] ?? []).filter(e => e['tick_' + tick] === '1').map(e => e.output)
    const layer = actor['layer_' + tick]
    const hp = actor['hp_' + tick]
    assert.equal(String(accepted.length), actor['choices_' + tick])
    rows.push(event('status', tick, id, id, layer, 1, hp, hp, actor['rate_' + tick]))
    rows.push(event('menu', tick, id, layer, accepted.length, accepted.join(',')))
  }
  for (const [i, a] of actors.entries()) {
    assert.equal(a.seq, String(i))
    const s = sites.get(a.unit)
    if (s) rows.push(event('site', a.unit, s.dry_x, s.dry_z, s.dry, s.wet_x, s.wet_z, s.wet))
    if (i) rows.push(event('spawn', a.unit, a.predecessor, a.depth, a.x, a.z))
    sample(a, 5)
  }
  rows.push(event('end', actors.length))
  for (const a of actors) {
    if (a.layer_9 === '-') rows.push(event('gone', 9, a.unit))
    else {
      sample(a, 9)
      if (a.order_9 !== '-') rows.push(event('move', 9, a.unit, a.order_9))
    }
  }
  rows.push(event('done', 9))
  for (const a of actors) {
    if (a.order_9 === 'true') rows.push(event('result', 53, a.unit, a.displaced_53))
  }
  rows.push(event('final', 53))
  return rows
}

function expectedEvents(test) {
  if (test.startsWith('final')) return graph(test)
  if (test === 'resource1') return deposits.map(r =>
    event('site', r.tick, depositSites.indexOf(r.site), r.offset, r.ueb1101, r.ueb1103, r.ueb1102))
  const issues = tables.orders[test].map(r => event('issue', r.check_tick, r.slot, r.creator, r.target, true, true))
  const flow = tables.flow[test].map(r =>
    event('flow', r.tick, r.slot, r.targets, r.others, r.fraction, r.hp, r.mass_usage, r.energy_usage))
  return issues.concat(flow)
}

export function observations(log, stop) {
  const records = []
  let shutdown = 0
  for (const line of lines(log)) {
    if (!line.startsWith('info: LAB|')) continue
    const row = line.slice(10)
    if (row.startsWith('flow|')) {
      const tick = row.split('|')[1]
      assert(/^[1-9]\d*$/.test(tick), 'Malformed flow tick')
      if (Number(tick) > stop) {
        shutdown++
        continue
      }
    }
    assert.equal(shutdown, 0, 'Live observation after shutdown')
    records.push(row)
  }
  assert(records.length, 'Missing scenario observations')
  return { records, shutdown }
}

function flowRow(row) {
  const parts = row.split('|')
  assert.equal(parts.length, 9, 'Malformed flow observation')
  assert(parts.slice(1).every(s => s.length && Number.isFinite(Number(s))))
  if (parts[3] !== '1') parts[5] = parts[6] = '-'
  return parts.join('|')
}

function orders(test, rows) {
  const flow = rows.filter(r => r.startsWith('flow|')).map(r => r.split('|'))
  const actual = []
  const expected = []
  let completed = 0
  const firstFull = []
  for (const r of tables.orders[test]) {
    const seat = flow.filter(v => v[2] === r.slot)
    const first = predicate => seat.find(predicate)?.[1] ?? '-'
    const seen = first(v => Number(v[3]) > 0)
    const progress = first(v => Number(v[5]) > 0)
    const full = first(v => v[5] === '1')
    const other = first(v => Number(v[4]) > 0)
    firstFull.push(full)
    let usage = ['-', '-', '-']
    if (!test.endsWith('ctrl') && full !== '-' && progress !== '-') {
      completed++
      if (other === '-' || Number(other) > Number(full)) {
        const interval = seat.filter(v => Number(v[1]) <= Number(full))
        const sum = i => interval.reduce((n, v) => n + Number(v[i]), 0).toFixed(4)
        usage = [interval.filter(v => Number(v[7]) || Number(v[8])).length, sum(7), sum(8)]
      }
    }
    actual.push(event(r.slot, seen, progress, full, other, ...usage))
    expected.push(event(r.slot, r.first_seen, r.first_progress, r.first_full, r.first_other,
      r.usage_ticks, r.mass_sum, r.energy_sum))
  }
  return { completed, firstFull, timing: compare(expected, actual) }
}

export function behavior(test, records) {
  const actual = records.map(row => row.startsWith('flow|') ? flowRow(row) : row)
  const expected = expectedEvents(test)
  const kinds = new Set(expected.map(row => row.split('|')[0]))
  const byKind = {}
  for (const kind of kinds) {
    const isKind = row => row.startsWith(kind + '|')
    byKind[kind] = compare(expected.filter(isKind), actual.filter(isKind))
  }
  const evidence = { sequence: compare(expected, actual), byKind }
  if (tables.orders[test]) Object.assign(evidence, orders(test, actual))
  if (test.startsWith('final')) {
    evidence.pairs = [5, 9].map(tick => actual.filter(row => row.startsWith('menu|' + tick + '|'))
      .reduce((n, row) => n + Number(row.split('|')[4]), 0))
  }
  return evidence
}

function players(test) {
  const seats = test.startsWith('final') ? [Number(test.at(-1))] : test === 'resource1' ? [1] : [1,2,3,4]
  return seats.map((faction, i) => ({
    army: i + 1, name: 'Test' + (i + 1), team: i + 2, human: false, result: '', faction
  }))
}

function recording(bytes, sha256, seats, beats, checks) {
  const options = { ...defaults, ScenarioFile: scenarioFile, ScfaSimFixes: fixes }
  if (seats.length === 1) options.Victory = 'sandbox'
  const expected = { sha256, version: 3840, seed: 9821, terrain: map, options, cheats: 0,
    sources: [{ id: 0, name: 'server', timeoutBudget: -1 }] }
  const { header, stream, container, reports, counts, records } = readReplay(bytes, { profile: 'advance-eof', expected })
  assert.equal(container.encoding, 'raw')
  assert.equal(header.scenario.map, map)
  assert.equal(Object.keys(header.mods ?? {}).length, 0)
  assert.deepEqual(stream.selected, [0])
  assert.equal(header.armies.length, seats.length)
  for (const [i, { army, team, name, faction }] of seats.entries()) {
    const { id, setup, sources } = header.armies[i]
    assert.equal(id, i)
    assert.deepEqual(sources, [])
    assert.deepEqual({ ...setup }, {
      PlayerName: name, ArmyName: 'ARMY_' + army, Human: false, Civilian: false,
      AIPersonality: 'easy', Faction: faction, Team: team, StartSpot: army, Ready: true,
      PlayerColor: army, ArmyColor: army, MEAN: 1500, DEV: 500, PL: 1000, NG: 100,
      DIV: '', Country: '', Clan: '', BadMap: false
    })
  }
  const advances = counts.Advance
  assert(records.every(r => ['Advance','VerifyChecksum','SetCommandSource'].includes(r.name)))
  assert(advances >= beats && advances <= beats + 98 && advances === stream.advances[1], 'Advance coverage')
  const recorded = reports.map(r => {
    const lag = r.priorAdvances - r.beat
    assert(r.source === 0 && lag >= 0 && lag <= 128 && (r.beat || lag === 0), 'Unexpected recorded report')
    return event(r.beat, r.digest)
  })
  return { advances, reports: compare(checks.map((digest, i) => event(i * 50, digest)), recorded, 50) }
}

export function playback(stdout, armies, advances) {
  const marks = lines(stdout).filter(line => /^\s*\[headless\]\s*(?:loaded in|GAME-ENDED\b|beats\s*=|VERDICT\b)/i.test(line))
  assert.equal(marks.length, 3, 'Unexpected replay summary or game-ended event')
  assert.match(marks[0], /^\[headless\] loaded in \d+(?:\.\d+)?s: \d+ armies, focus -1$/)
  assert(marks[0].endsWith(' ' + armies + ' armies, focus -1'), 'Wrong focus or army count')
  const summary = /^\[headless\] beats=(\d+) last-beat=(\d+) game-over=True desync-reports=0 digests=(\d+) load=\d+(?:\.\d+)?s play=\d+(?:\.\d+)?s$/.exec(marks[1])
  assert(summary, 'Invalid replay summary')
  const beats = Number(summary[1])
  assert.equal(beats, advances + 3, 'Unexpected forced-stop tail')
  assert.equal(Number(summary[2]), beats - 1)
  assert.equal(Number(summary[3]), Math.ceil(beats / 50))
  assert.equal(marks[2], '[headless] VERDICT ended=False mismatches=0 crash=False')
  return beats
}

function checkLog(logs, test) {
  const warnings = []
  for (const text of logs) {
    for (const line of lines(text)) {
      assert(!/^(?:\s*\[[^\]]+\])*\s*\[?(?:fatal|error|exception|desync(?!-reports\b)|mismatch|timed out|setup fail(?:ed|ure))\b/i.test(line) &&
        !/\b(?:errors?|desync-reports|mismatches)\s*[:=]\s*[1-9]\d*\b|\b[1-9]\d*\s+(?:errors?|desyncs?)\b|\b(?:crash|timeout)=True\b/i.test(line),
      'Runtime error or desync')
      if (/^warning:/i.test(line)) warnings.push(line)
    }
  }
  const preference = warnings.filter(line => line.includes('GetPreference')).length
  const callback = warnings.filter(line => line.includes('AddUnitCallback')).length
  const unknown = warnings.filter(line =>
    !/GetPreference|AddUnitCallback|AppData directory|Installed\.Prefs|Blueprints\.lua - Preferences|PROPS NUM = 0|Unable to generate rally point markers/.test(line))
  return { total: warnings.length, preference, callback, unknown: unknown.length,
    expectedFaults: preference === 1 && callback === Number(['wall', 'mobile1'].includes(test)) && !unknown.length }
}

// The trial owns five physical files. Reject competing installed paths before projecting
// those identities onto the manifest accepted by the ordinary provider access checker.
export function trialAccess(trace, context, base, inputs) {
  const files = context.manifest.files.filter(f => f.path !== 'init.lua')
  const aliases = new Map()
  const reserved = new Set()
  for (const [relative, sha256] of Object.entries(inputs)) {
    if (relative === 'match.lua') continue
    assert(/^(?:init\.lua|map\/creationlab(?:\.scmap|_(?:scenario|save|script)\.lua))$/.test(relative))
    const path = relative.replace(/^map\//, 'content/maps/creationlab/')
    const name = join(context.root, path).toLowerCase()
    aliases.set(join(base, relative).toLowerCase(), name)
    reserved.add(name)
    files.push({ path, sha256, source: 'trial' })
  }
  assert.equal(aliases.size, 5)
  const projected = lines(trace).map(line => {
    const split = line.indexOf(' ')
    const name = line.slice(split + 1).toLowerCase()
    assert(!reserved.has(name.replaceAll('/', '\\')), 'Unexpected installed file shadowed a private input')
    return aliases.has(name) ? line.slice(0, split + 1) + aliases.get(name) : line
  })
  assert(projected.every(Boolean), 'Blank access record')
  const manifest = { files, scenarios: [{ scenarioFile }] }
  return auditAccess(projected.join('\n'), { ...context, manifest, map })
}

export function inspect({ root, out, manifest }, row) {
  const { test } = row
  const base = join(out, 'cases', test)
  const get = path => readFileSync(join(base, path), 'utf8')
  const seats = players(test)
  const stop = Number(row.last_beat)
  const beats = stop + 1
  const identity = JSON.parse(get('identity.json'))
  assert.equal(identity.test, test)
  assert.equal(identity.limit, stop)
  const result = JSON.parse(get('result/result.json'))
  assert.equal(result.ended, false)
  assert.equal(result.error, '')
  assert.equal(result.map, map)
  assert.equal(result.stoppedBy, '--stop-beat')
  assert.equal(result.lastBeat, stop)
  assert.equal(result.beats, beats)
  assert.deepEqual(result.players, seats.map(({ faction, ...seat }) => seat))
  const replay = join(base, 'result/game.scfareplay')
  const checks = samples(get('server/digests.txt'), beats, 50)
  const states = samples(get('server/states.txt'), beats, 1)
  const stream = recording(readFileSync(replay), identity.replaySha256, seats, beats, checks)
  const replayBeats = playback(get('headless/stdout.txt'), seats.length, stream.advances)
  const readChecks = samples(get('headless/digests.txt'), replayBeats, 50)
  const readStates = samples(get('headless/states.txt'), replayBeats, 1)
  const { registrations } = auditRegistry(get('order.txt'))
  const access = trialAccess(get('trace.txt'), { root, replay, toolDir: join(out, 'tools'),
    local: join(base, 'headless/local'), manifest }, base, identity.inputs)
  const server = get('result/server.log')
  const reader = get('reader.log')
  const warnings = {
    source: checkLog([server, get('server/stdout.txt'), get('server/stderr.txt')], test),
    replay: checkLog([reader, get('headless/stdout.txt'), get('headless/stderr.txt')], test)
  }
  const live = observations(server, stop)
  const playbackLog = observations(reader, stop)
  const reference = tables.samples[test]
  assert.equal(reference.length, beats)
  assert.equal(Number(row.live_checks), checks.length)
  for (const [beat, r] of reference.entries()) {
    assert.equal(r.beat, String(beat))
    assert.equal(r.native === '-', beat % 50 !== 0)
  }
  const self = {
    checks: compare(checks, readChecks.slice(0, checks.length), 50),
    states: compare(states, readStates.slice(0, beats)),
    events: compare(live.records, playbackLog.records)
  }
  const stock = {
    checks: compare(reference.filter(r => r.native !== '-').map(r => r.native), checks, 50),
    states: compare(reference.map(r => r.state), states),
    events: behavior(test, live.records)
  }
  const tail = { replayBeats, extraStates: replayBeats - beats, extraChecks: readChecks.length - checks.length,
    serverEvents: live.shutdown, replayEvents: playbackLog.shutdown }
  return { test, registrations, access, warnings, stream, tail, self, stock }
}
