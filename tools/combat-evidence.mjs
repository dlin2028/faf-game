import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { auditAccess, auditRegistry } from './access.mjs'
import { compare, samples } from './construction-evidence.mjs'
import { readReplay, scrKeys } from './replay.mjs'
import { readTable } from './runtime.mjs'
import { sha256 } from './files.mjs'
import { sequence } from '../spec/reference/audit.mjs'
import duel from '../spec/reference/scenario-duel.json' with { type: 'json' }

const beats = 111
const fixes = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'
const lines = text => text.replace(/\r?\n$/, '').split(/\r?\n/)

export function recording(bytes, identity, trial, checks) {
  const scenario = {
    name: 'Station ' + trial.action, description: duel.description, type: 'skirmish', preview: '',
    map_version: duel.release, starts: true, size: { 1: duel.cells[0], 2: duel.cells[1] },
    map: trial.stem + '.scmap', save: trial.stem + '_save.lua', script: trial.stem + '_script.lua',
    reclaim: { 1: 0, 2: 0 }, norushradius: duel.noRushRadius,
    Configurations: { standard: { teams: { 1: { name: 'FFA', armies: { 1: 'ARMY_1', 2: 'ARMY_2' } } }, customprops: {} } },
    Options: { ...trial.options, ScfaSimFixes: fixes }
  }
  const expected = { version: 3840, size: identity.bytes, sha256: identity.sha256, seed: 4165,
    terrain: scenario.map, mods: {}, scenario, cheats: 0,
    sources: [{ id: 0, name: 'server', timeoutBudget: -1 }] }
  const { header, stream, container, reports, records, counts, issues } = readReplay(bytes,
    { profile: 'advance-eof', diagnostic: true, expected })
  assert.equal(container.encoding, 'raw')
  const { size, reclaim, Configurations } = header.scenario
  const { teams } = Configurations.standard
  assert.deepEqual(scrKeys(teams), [1])
  for (const pair of [size, reclaim, teams[1].armies]) assert.deepEqual(scrKeys(pair).sort(), [1, 2])
  assert.equal(header.armies.length, 2)
  for (const [id, army] of header.armies.entries()) {
    assert.equal(army.id, id)
    assert.deepEqual(army.sources, [0])
    assert.deepEqual({ ...army.setup }, { ...trial.players[id + 1], ArmyName: 'ARMY_' + (id + 1) })
  }
  assert.deepEqual(issues, header.offsets.army.map(({ setup }) =>
    ({ code: 'UNSUPPORTED', offset: setup, message: 'invalid or duplicate human OwnerID' })))
  assert.deepEqual(stream.selected, [0])
  assert.equal(records[0].name, 'SetCommandSource')
  assert(records.every(r => ['Advance', 'SetCommandSource', 'VerifyChecksum'].includes(r.name)))
  const advances = counts.Advance
  assert(advances >= beats && advances === stream.advances[1], 'Advance coverage')
  const recorded = new Map()
  for (const r of reports) {
    const lag = r.priorAdvances - r.beat
    // A report at the current beat can be ignored by native playback. Compare
    // its actual bytes to the live server anyway and preserve that distinction.
    assert(r.source === 0 && (lag === 0 || (r.beat > 0 && r.insideWindow)), 'Invalid VerifyChecksum')
    assert(r.beat >= 0 && r.beat < beats && r.beat % 50 === 0 && !recorded.has(r.beat), 'Unexpected VerifyChecksum')
    recorded.set(r.beat, r.digest)
  }
  const coverage = compare(checks, checks.map((_, i) => recorded.get(i * 50)), 50)
  coverage.actual = recorded.size
  return { advances, reports: { ...coverage, recorded: reports.map(({ beat, digest, priorAdvances, insideWindow }) =>
    ({ beat, digest, priorAdvances, insideWindow })) } }
}

// One packet per beat. A missing entry must not shift the comparison of later beats.
export function packets(viewText, entryText, count) {
  const views = lines(viewText).map((line, i) => {
    const match = /^(\d+) ((?:\d+ ){6}(?:[0-9a-f]{16} ){6}[0-9a-f]{16})$/.exec(line)
    assert.equal(match?.[1], String(i), 'Invalid view at beat ' + i)
    return match[2]
  })
  assert.equal(views.length, count, 'Incomplete view stream')
  const entries = views.map(() => [])
  let last = 0
  for (const line of lines(entryText)) {
    const match = /^(0|[1-9]\d*) ([cuend] [a-f0-9]{8} [a-f0-9]{16})$/.exec(line)
    assert(match && +match[1] >= last && +match[1] < count, 'Invalid packet entry')
    last = Number(match[1])
    entries[last].push(match[2])
  }
  for (const [i, view] of views.entries()) {
    const counts = view.split(' ').slice(0, 6).map(Number)
    const lanes = entries[i].map(line => line[0]).join('')
    assert.equal(counts.reduce((sum, value) => sum + value, 0), lanes.length, 'Entry count at beat ' + i)
    assert.equal(counts[5], 0, 'Unrecognized packet lane')
    assert.equal(lanes, [...'cuend'].map((c, j) => c.repeat(counts[j])).join(''), 'View/entry count at beat ' + i)
  }
  return { views, entries }
}

export function health(text, trial, replay, count) {
  const rows = lines(text).map(line => JSON.parse(line))
  assert.deepEqual(rows.shift(), { format: 'scfa-bot-obs', version: 3, replay, army: 1, sources: [0], every: 1 })
  assert.deepEqual(rows.pop(), { end: true, cmds: [] })
  assert.equal(rows.length, count)
  assert(count >= beats, 'Incomplete health coverage')
  let shooterHp
  return rows.slice(0, beats).map(({ beat, tick, own, contacts, cmds }, i) => {
    assert.equal(beat, i)
    assert.equal(tick, i)
    assert.deepEqual(cmds, [])
    assert.equal(own.length, 1, 'Missing target at beat ' + beat)
    const [entity, unit, x, y, z, hp, max, fraction] = own[0]
    assert.equal(entity, 0x00100000)
    assert.equal(unit, trial.target)
    assert.equal(max, 12000)
    assert.equal(fraction, 1)
    assert(Number.isFinite(hp) && hp > 0 && hp <= max, 'Invalid target HP at beat ' + beat)
    assert.deepEqual([x,y,z], i < 15 ? [208,16,128] : trial.position, 'Target moved at beat ' + beat)
    if (i < 15) assert.deepEqual(contacts, [])
    else {
      assert.equal(contacts.length, 1)
      const [contact, shooter,,, sx, sy, sz,, current, full] = contacts[0]
      assert.equal(contact, 0x30000000)
      assert.equal(shooter, trial.shooter)
      assert.deepEqual([sx,sy,sz], [128,16,120], 'Shooter moved at beat ' + beat)
      shooterHp ??= full
      assert(Number.isFinite(full) && full > 0 && full === shooterHp, 'Invalid shooter HP at beat ' + beat)
      assert.equal(current, full)
    }
    return hp
  })
}

const fields = ['x','y','z','qw','qx','qy','qz','heading_rad']
function frame(tick, phase, entity, values) {
  assert(/^(0|[1-9]\d*)$/.test(tick) && +tick < beats && values.length === fields.length, 'Invalid frame')
  const result = { tick: Number(tick), phase, entity }
  for (const [i, value] of values.entries()) {
    assert.match(value, /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i)
    const f = Math.fround(Number(value))
    assert(Number.isFinite(f))
    result[fields[i]] = f
  }
  return result
}

export function publicFrames(log) {
  const rows = lines(log).filter(line => line.includes('T11FRAME'))
  return rows.map(line => {
    assert(line.startsWith('info: T11FRAME '))
    const [tick, phase, entity, ...values] = line.slice('info: T11FRAME '.length).split(' ')
    return frame(tick, phase, entity, values)
  })
}

function losses(hp) {
  return hp.flatMap((after, beat) => after < hp[beat - 1] ? [{ beat, before: hp[beat - 1], after }] : [])
}

function shots({ entries, frames, hp }, attack) {
  const hits = losses(hp)
  return ['10000001','10000002'].flatMap((entity, i) => {
    const events = entries.flatMap((rows, beat) => rows.filter(row => row.split(' ')[1] === entity)
      .map(row => ({ beat, lane: row[0], digest: row.split(' ')[2] })))
    if (!attack) {
      assert.equal(events.length, 0, 'Unexpected projectile in hold control')
      return []
    }
    const [create, update] = events
    const deletion = events.at(-1)
    assert(create?.lane === 'c' && update?.lane === 'e' && deletion?.lane === 'd', 'Incomplete projectile ' + entity)
    const [a, b] = frames.filter(r => r.entity === entity)
    assert(a?.phase === 'first' && b?.phase === 'second' && b.tick === a.tick + 1, 'Missing projectile frame ' + entity)
    return [{ entity, created: create.beat, createDigest: create.digest, updateDigest: update.digest,
      firstTick: a.tick, deleted: deletion.beat, loss: hits[i] ?? null }]
  })
}

export function referenceCase(trial) {
  const rows = name => readTable('fixtures/' + trial.fixture + '/' + name)
    .filter(r => r.id === trial.id && (!r.arm || r.arm === 'reference'))
  const live = rows('samples')
  sequence(live, beats - 1)
  const states = live.map(r => r.state)
  const checks = live.filter(r => r.native !== '-').map(r => r.native)
  assert.deepEqual(rows('checks').map(r => [r.beat, r.reference]), checks.map((v, i) => [String(i * 50), v]))
  const hp = live.map(r => Number(r.target_hp))
  const frames = rows('frames').map(r => frame(r.tick, r.phase, r.entity, fields.map(k => r[k])))
  assert.equal(frames.length, trial.attack ? 12 : 0)
  const result = rows('results')[0]
  assert.equal(losses(hp).map(r => r.beat).join(',') || '-', result.ref_loss_beats)
  assert.equal(String(hp.at(-1)), result.ref_hp_110)
  const { views, entries } = packets(live.map(r => r.beat + ' ' + r.view).join('\n'),
    rows('entries').map(r => [r.beat, r.lane, r.entity, r.digest].join(' ')).join('\n'), beats)
  const expected = { states, checks, hp, frames, views, entries }
  const projectiles = rows('shots').map(r => ({
    entity: r.entity, created: +r.created_beat, createDigest: r.create_digest, updateDigest: r.update_digest,
    firstTick: +r.first_sample_tick, deleted: +r.deleted_beat,
    loss: { beat: +r.loss_beat, before: +r.hp_before, after: +r.hp_after }
  }))
  assert.deepEqual(shots(expected, trial.attack), projectiles)
  return expected
}

function compareRows(expected, actual, field) {
  let matched = 0
  let first = null
  for (let i = 0; i < Math.max(expected.length, actual.length); ++i) {
    if (isDeepStrictEqual(expected[i], actual[i])) matched++
    else first ??= { [field]: expected[i]?.[field] ?? actual[i]?.[field],
      expected: expected[i] ?? null, actual: actual[i] ?? null }
  }
  return { expected: expected.length, actual: actual.length, matched, first }
}

export function comparePackets(expected, actual) {
  const views = compare(expected.views, actual.views)
  const entries = compare(expected.entries.map(rows => rows.join('\n')), actual.entries.map(rows => rows.join('\n')))
  if (entries.first) {
    const beat = entries.first.index
    const first = compare(expected.entries[beat] ?? [], actual.entries[beat] ?? []).first
    entries.first = { beat, ...first }
  }
  return { views, entries }
}

export function compareCombat(trial, expected, actual) {
  assert.equal(actual.hp.length, beats)
  assert.deepEqual(actual.frames.map(r => [r.phase,r.entity]), expected.frames.map(r => [r.phase,r.entity]),
    'Missing or out-of-order entity observation')
  const projectiles = shots(actual, trial.attack)
  const hits = losses(actual.hp)
  const differences = {
    states: compare(expected.states, actual.states), checks: compare(expected.checks, actual.checks, 50),
    ...comparePackets(expected, actual), hp: compare(expected.hp, actual.hp),
    losses: compareRows(losses(expected.hp), hits, 'beat'), shots: compareRows(shots(expected, trial.attack), projectiles, 'created'),
    frames: compareRows(expected.frames, actual.frames, 'tick')
  }
  return { differences, hits, finalHp: actual.hp.at(-1), projectiles, frames: actual.frames }
}

// Map only the five exact private paths onto the installation names expected
// by auditAccess. An installed alternative at any of those names is a failure.
export function combatAccess(trace, { root, toolDir, manifest }, trial, replay, base, local) {
  const map = trial.stem + '.scmap'
  const files = manifest.files.filter(f => f.path !== 'init.lua')
  const aliases = new Map()
  for (const path of ['init.lua', map, trial.stem + '_script.lua', trial.stem + '_scenario.lua', trial.stem + '_save.lua']) {
    const installed = path === 'init.lua' ? path : 'content' + path
    const physical = path === 'init.lua' ? path : 'mount' + path
    aliases.set(join(base, physical).toLowerCase(), join(root, installed).toLowerCase())
    files.push({ path: installed, source: 'trial' })
  }
  const reserved = new Set(aliases.values())
  const commanders = new Set([trial.shooter, trial.target].map(id =>
    join(root, 'content/units', id, id + '_lod0.scm').toLowerCase()))
  const projected = lines(trace).map(line => {
    const i = line.indexOf(' ')
    const op = line.slice(0, i)
    const path = line.slice(i + 1).toLowerCase().replaceAll('/', '\\')
    assert(line && !reserved.has(path), 'Invalid or shadowed private access')
    if (['map','open','read'].includes(op)) commanders.delete(path)
    return aliases.has(path) ? op + ' ' + aliases.get(path) : line
  })
  assert.equal(commanders.size, 0, 'Missing commander read')
  return auditAccess(projected.join('\n'), { root, toolDir, replay, local, map,
    manifest: { files, scenarios: [{ scenarioFile: trial.options.ScenarioFile }] } })
}

export function warnings(log) {
  let total = 0
  let preference = 0
  for (const line of lines(log)) {
    assert(!/^(?:\s*\[[^\]]+\])*\s*\[?(?:fatal|error|exception|desync(?!-reports\b)|mismatch|timed out)\b/i.test(line) &&
      !/\b(?:errors?|desync-reports|mismatches)\s*[:=]\s*[1-9]\d*\b|\b[1-9]\d*\s+(?:errors?|desyncs?)\b|\b(?:crash|timeout)=True\b/i.test(line),
    'Runtime error or desync')
    if (!/^\s*warning:/i.test(line)) continue
    total++
    if (/^warning: Fault in file \/lua\/SessionInit\.lua .*attempt to call global .GetPreference' \(a nil value\)$/.test(line)) preference++
    else assert(/^warning: (?:could not determine the user's AppData directory|Can't read lua file ".*[\\/]Installed\.Prefs"|unable to read Installed\.Prefs; using empty initial prefs|Blueprints\.lua - Preferences file is not found\. Skipping pre game data\.| PROPS NUM = 0)$/.test(line),
      'Unexpected native warning')
  }
  assert.equal(preference, 1, 'Unexpected preference warning count')
  return { total, preference }
}

export function playback(stdout, focus, advances) {
  const marks = lines(stdout).filter(line => /^\s*\[headless\]\s*(?:loaded in|GAME-ENDED\b|beats\s*=|VERDICT\b)/i.test(line))
  assert.equal(marks.length, 3, 'Unexpected replay summary or game-ended event')
  const load = /^\[headless\] loaded in \d+(?:\.\d+)?s: 2 armies, focus (-1|1)$/.exec(marks[0])
  assert.equal(load?.[1], String(focus), 'Wrong army focus')
  const summary = /^\[headless\] beats=(\d+) last-beat=(\d+) game-over=True desync-reports=0 digests=(\d+) load=\d+(?:\.\d+)?s play=\d+(?:\.\d+)?s$/.exec(marks[1])
  assert(summary, 'Invalid replay summary')
  const count = advances + 3
  assert.deepEqual(summary.slice(1).map(Number), [count, count - 1, Math.ceil(count / 50)])
  assert.equal(marks[2], '[headless] VERDICT ended=False mismatches=0 crash=False')
  return count
}

function reader(context, trial, { base, replay, stream }, name) {
  const cwd = join(base, name)
  const get = path => readFileSync(join(cwd, path), 'utf8')
  const focused = name === 'health'
  const stdout = get('stdout.txt')
  const count = playback(stdout, focused ? 1 : -1, stream.advances)
  const order = get('order.txt')
  assert.equal(sha256(order), trial.pin.registry)
  const registration = auditRegistry(order)
  const log = get('reader.log')
  const summary = {
    ...registration, access: combatAccess(get('trace.txt'), context, trial, replay,
      name === 'frames' ? join(base, 'observed') : base, join(cwd, 'local')),
    warnings: warnings([log, stdout, get('stderr.txt')].join('\n')),
    extraStates: count - beats, extraChecks: Math.ceil(count / 50) - 3
  }
  const result = { summary, states: samples(get('states.txt'), count, 1), checks: samples(get('checks.txt'), count, 50) }
  if (focused) {
    const line = lines(stdout).filter(line => line.startsWith('[headless] bot-obs:'))
    assert.equal(line.length, 1)
    assert(line[0].startsWith('[headless] bot-obs: army 1, ' + count + ' samples,') &&
      line[0].endsWith(', 0 commands recorded, 0 written, 0 decode errors'), 'Invalid health observation')
    result.hp = health(get('health.jsonl'), trial, replay, count)
  } else {
    const line = lines(stdout).filter(line => line.startsWith('[headless] view-packets:'))
    assert.equal(line.length, 1)
    const match = /^\[headless\] view-packets: army 0, (\d+) beats written /.exec(line[0])
    assert(match && Number(match[1]) >= beats, 'Invalid view coverage')
    Object.assign(result, packets(get('views.txt'), get('entries.txt'), Number(match[1])))
    summary.extraViews = result.views.length - beats
    summary.extraEntries = result.entries.slice(beats).flat().length
  }
  result.frames = publicFrames(log)
  if (name !== 'frames') assert.equal(result.frames.length, 0)
  return result
}

export function inspect(context, trial, capture) {
  const { base, recording, stream } = capture
  const get = path => readFileSync(join(base, path), 'utf8')
  const result = JSON.parse(get('result/result.json'))
  assert.equal(result.map, trial.stem + '.scmap')
  assert.equal(result.name, 'Station ' + trial.action)
  assert.equal(result.beats, beats)
  assert.equal(result.lastBeat, beats - 1)
  assert.equal(result.ended, false)
  assert.equal(result.stoppedBy, '--stop-beat')
  assert.equal(result.error, '')
  assert.deepEqual(result.players, [1,2].map(army => ({ army, name: 'Seat' + army, team: army + 1, human: true, result: '' })))
  const server = warnings(['result/server.log','server/stdout.txt','server/stderr.txt'].map(get).join('\n'))
  const states = samples(get('server/states.txt'), beats, 1)
  const checks = samples(get('server/checks.txt'), beats, 50)
  const ordinary = reader(context, trial, capture, 'reader')
  const focused = reader(context, trial, capture, 'health')
  const readers = { server, reader: ordinary.summary, health: focused.summary }
  const observed = trial.attack ? reader(context, trial, capture, 'frames') : null
  if (observed) readers.frames = observed.summary
  return { id: trial.id, recording, stream, readers,
    ...assess(trial, referenceCase(trial), { states, checks, stream, ordinary, focused, observed }) }
}

// A replay may drain different numbers of packets after the forced stop.
// Keep those counts in the reader summaries, and compare exactly the live prefix.
export function assess(trial, expected, { states, checks, stream, ordinary, focused, observed }) {
  const live = replay => ({
    states: replay.states.slice(0, beats), checks: replay.checks.slice(0, 3),
    views: replay.views.slice(0, beats), entries: replay.entries.slice(0, beats)
  })
  const baseline = live(ordinary)
  const self = {
    states: compare(states, baseline.states), checks: compare(checks, baseline.checks, 50),
    healthChecks: compare(checks, focused.checks.slice(0, 3), 50)
  }
  if (trial.attack) {
    const measurement = live(observed)
    self.observedStates = compare(baseline.states, measurement.states)
    self.observedChecks = compare(baseline.checks, measurement.checks, 50)
    Object.assign(self, comparePackets(baseline, measurement))
  }
  const comparison = compareCombat(trial, expected, { ...baseline, states, checks, hp: focused.hp, frames: observed?.frames ?? [] })
  const changed = lanes => Object.values(lanes).some(lane => lane.first)
  const status = changed(self) ? 1 : stream.reports.first || changed(comparison.differences) ? 2 : 0
  return { self, ...comparison, status }
}
