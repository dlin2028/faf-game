import assert from 'node:assert/strict'
import { join } from 'node:path'
import test from 'node:test'
import { plan } from '../tools/combat.mjs'
import { assess, combatAccess, compareCombat, health, packets, playback, publicFrames,
  referenceCase, warnings } from '../tools/combat-evidence.mjs'
import { sha256 } from '../tools/files.mjs'
import { inputList, prop } from '../tools/runtime.mjs'

const cases = plan()
const near = cases.find(t => t.id === 'near1')
const reference = referenceCase(near)

function exercise(trial, facts) {
  return {
    states: facts.states, checks: facts.checks, stream: { reports: { first: null } },
    ordinary: structuredClone(facts), focused: { checks: [...facts.checks], hp: [...facts.hp] },
    observed: trial.attack ? structuredClone(facts) : null
  }
}

test('all eleven pinned cases compare to the reference arm, including both shots', () => {
  assert.equal(cases.length, 11)
  assert.equal(cases.filter(t => t.attack).length, 7)
  for (const trial of cases) {
    const expected = referenceCase(trial)
    assert.equal(sha256(trial.match), trial.pin[trial.id + '.match.lua'])
    assert.equal(sha256(trial.script), trial.pin[trial.name + '_script.lua'])
    assert.equal(trial.players[2].OwnerID, '0')
    assert.equal(Object.keys(trial.options).length, 34)
    const result = assess(trial, expected, exercise(trial, expected))
    assert.equal(result.status, 0)
    assert.equal(result.projectiles.length, trial.attack ? 2 : 0)
    assert.equal(result.frames.length, trial.attack ? 12 : 0)
    assert.equal(result.differences.states.matched, 111)
    assert.equal(result.differences.checks.matched, 3)
  }
  assert.equal(reference.hp[110], 11274)
})

test('recorded reports, independent replay, and instrumented playback have separate verdicts', () => {
  const run = exercise(near, reference)
  run.ordinary.views.push('tail')
  run.ordinary.entries.push(['tail'])
  run.observed.states.push('tail')
  run.focused.checks.push('tail')
  assert.equal(assess(near, reference, run).status, 0)
  run.stream.reports.first = { index: 100, expected: reference.checks[2], actual: null }
  assert.equal(assess(near, reference, run).status, 2)
  for (const [source, lane, offset, difference] of [
    ['ordinary', 'states', 110, 'states'], ['ordinary', 'checks', 1, 'checks'],
    ['focused', 'checks', 2, 'healthChecks'], ['observed', 'checks', 0, 'observedChecks'],
    ['observed', 'states', 0, 'observedStates'], ['observed', 'views', 110, 'views'],
    ['observed', 'entries', 109, 'entries']
  ]) {
    const data = exercise(near, reference)
    data[source][lane][offset] = lane === 'entries' ? [] : 'changed'
    const result = assess(near, reference, data)
    assert.equal(result.status, 1)
    assert(result.self[difference].first)
  }
})

test('changes to a shot and its public frame differ even if checks and HP match', () => {
  const data = exercise(near, reference)
  for (const replay of [data.ordinary, data.observed]) {
    const rows = replay.entries[32]
    const i = rows.findIndex(r => r.startsWith('e 10000001 '))
    rows[i] = 'e 10000001 0000000000000000'
  }
  data.observed.frames[6].x += 2 ** -17
  const { status, differences } = assess(near, reference, data)
  assert.equal(status, 2)
  assert.equal(differences.entries.first.beat, 32)
  assert.equal(differences.entries.first.actual, 'e 10000001 0000000000000000')
  assert.equal(differences.shots.first.created, 32)
  assert.equal(differences.frames.first.tick, 33)
  assert.equal(differences.hp.first, null)
  assert.equal(differences.checks.first, null)
  assert.equal(differences.losses.first, null)
})

test('deletion does not substitute for an impact or the per-beat HP series', () => {
  const candidate = structuredClone(reference)
  candidate.hp[36] = 12000
  const result = compareCombat(near, reference, candidate)
  assert.equal(result.differences.hp.first.index, 36)
  assert.equal(result.differences.losses.first.actual.beat, 37)
  assert.equal(result.projectiles[0].deleted, 36)
  assert.equal(result.projectiles[0].loss.beat, 37)
  assert.equal(result.finalHp, 11274)
  assert.equal(result.differences.states.first, null)
  assert.throws(() => compareCombat(near, reference, { ...candidate, hp: candidate.hp.slice(1) }))
})

test('frames preserve binary32 precision and require the exact sequence of projected entities', () => {
  const line = 'info: T11FRAME 33 first 10000001 127.531937 17.3960247 124.437019 1 0 0 0 0'
  assert.equal(publicFrames(line)[0].x, Math.fround(127.531937))
  for (const invalid of [line.replace('33', '111'), line.replace('17.3960247', 'Inf'),
    line.replace('124.437019', '1e99'), line + ' 0', line.slice(0, -2)]) {
    assert.throws(() => publicFrames(invalid))
  }
  for (const change of [
    r => r.frames.pop(), r => r.frames.reverse(), r => { r.frames[6].entity = '10000002' },
    r => { r.frames[7].tick++ }, r => { r.entries[32] = [] }, r => { r.entries[46] = [] }
  ]) {
    const data = structuredClone(reference)
    change(data)
    assert.throws(() => compareCombat(near, reference, data))
  }
  assert.throws(() => compareCombat(cases[0], referenceCase(cases[0]), { ...reference, frames: [] }))
})

test('each view must have all entries in lane order at the stated beat', () => {
  const views = reference.views.slice(0, 2).map((view, i) => i + ' ' + view).join('\n')
  const rows = reference.entries.slice(0, 2).flatMap((entries, i) => entries.map(e => i + ' ' + e))
  const entries = rows.join('\n')
  assert.deepEqual(packets(views, entries, 2).entries, reference.entries.slice(0, 2))
  assert.throws(() => packets(views.replace('\n1 ', '\n0 '), entries, 2))
  for (const bad of [rows.slice(1).join('\n'), rows.reverse().join('\n'), entries.replace('0 c', '0 e'),
    entries.replace('0 c', '0 x'), entries.replace('1 e', '2 e'), entries + '\n' + rows[0]]) {
    assert.throws(() => packets(views, bad, 2))
  }
})

test('health requires the right focus, positions, command source, and live target', () => {
  const header = { format: 'scfa-bot-obs', version: 3, replay: 'local', army: 1, sources: [0], every: 1 }
  const rows = reference.hp.map((hp, beat) => ({
    beat, tick: beat, cmds: [],
    own: [[0x100000, near.target, ...(beat < 15 ? [208,16,128] : near.position), hp, 12000, 1, 0, 0]],
    contacts: beat < 15 ? [] : [[0x30000000, near.shooter, 'icon', 'land', 128,16,120,28,12000,12000,0]]
  }))
  const parse = data => health(data.map(r => JSON.stringify(r)).join('\n'), near, 'local', 111)
  const valid = [header, ...rows, { end: true, cmds: [] }]
  assert.deepEqual(parse(valid), reference.hp)
  for (const change of [
    r => { r[0].army = 0 }, r => { r[0].sources = [] }, r => r.splice(2, 1),
    r => { r[17].beat-- }, r => { r[17].own = [] }, r => { r[17].own[0][5] = 0 },
    r => { r[17].own[0][4]++ }, r => { r[17].contacts[0][4]++ }, r => { r[17].contacts[0][8]-- },
    r => { r[111].cmds = [1] }, r => { r[111].own[0][1] = 'unknown' }
  ]) {
    const data = structuredClone(valid)
    change(data)
    assert.throws(() => parse(data))
  }
})

test('a stopped replay requires a clean verdict and no additional Lua faults', () => {
  const summary = [
    '[headless] loaded in 2.0s: 2 armies, focus -1',
    '[headless] beats=123 last-beat=122 game-over=True desync-reports=0 digests=3 load=2.0s play=0.3s',
    '[headless] VERDICT ended=False mismatches=0 crash=False'
  ].join('\n')
  assert.equal(playback(summary, -1, 120), 123)
  for (const extra of [summary.replace('ended=False', 'ended=True'), summary.replace('crash=False', 'crash=True'),
    summary.replace('focus -1', 'focus 1'), summary.replace('desync-reports=0', 'desync-reports=1'),
    summary.slice(0,-2), summary + '\n[headless] GAME-ENDED']) {
    assert.throws(() => playback(extra, -1, 120))
  }
  const preference = "warning: Fault in file /lua/SessionInit.lua : attempt to call global `GetPreference' (a nil value)"
  assert.equal(warnings(preference).preference, 1)
  for (const error of [preference, 'warning: Fault in file /maps/test.lua', 'error: setup', 'desync-reports=1']) {
    assert.throws(() => warnings(preference + '\n' + error))
  }
})

test('private mounts need positive map, orders, and both commander reads',
  { skip: process.platform !== 'win32' }, () => {
    const trial = cases.find(t => t.id === 'attack2')
    const root = 'c:\\installed'
    const toolDir = 'c:\\tools'
    const base = 'c:\\test'
    const local = join(base, 'local')
    const replay = join(base, 'result', 'game.scfareplay')
    const files = inputList().filter(f => f.source === 'faf')
    const operations = files.map(f => 'read ' + join(root, f.path, 'test'))
    files.push({ path: 'init.lua' }, { path: 'content/' + prop })
    operations.push('open ' + replay, 'read ' + join(toolDir, 'scfa-lua.nx2/manifest.txt'),
      'map ' + join(local, 'scfa-re/scfa-1234567812345678/scfa.nx2/lua/test.lua'),
      'map ' + join(base, 'init.lua'), 'open ' + join(root, 'content', prop))
    for (const unit of [trial.shooter, trial.target]) {
      const path = 'content/units/' + unit + '/' + unit + '_lod0.scm'
      files.push({ path, source: 'models' })
      operations.push('read ' + join(root, path))
    }
    for (const suffix of ['.scmap', '_save.lua', '_script.lua']) {
      operations.push('map ' + join(base, 'mount', trial.stem + suffix))
    }
    const trace = operations.join('\n')
    const audit = text => combatAccess(text, { root, toolDir, manifest: { files } }, trial, replay, base, local)
    assert.equal(audit(trace).models, 2)
    for (const target of ['uel0001_lod0.scm', 'ual0001_lod0.scm', '_script.lua', '.scmap']) {
      const stat = operations.map(row => row.endsWith(target) ? row.replace(/^\w+ /, 'stat ') : row)
      assert.throws(() => audit(stat.join('\n')))
    }
    assert.throws(() => audit(trace.replaceAll(join(base, 'mount'), join(root, 'content'))))
    assert.throws(() => audit(trace + '\nopen ' + join(root, 'init.lua')))
    assert.throws(() => audit(trace + '\nread c:\\outside\\unexpected.scm'))
  })
