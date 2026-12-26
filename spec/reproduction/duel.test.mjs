import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import {
  copyFileSync, existsSync, linkSync, mkdirSync, mkdtempDisposableSync, readFileSync,
  readdirSync, renameSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import * as desktop from './desktop.mjs'
import { duelManifest, encode, install, launchPlan, sessionLua } from './duel.mjs'

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const { options, ai } = JSON.parse(read('reference/fixtures/T01/settings.json'))
const rows = read('atlas/fields.tsv').trimEnd().split('\n').slice(1).map(line => line.split('\t'))
const base = desktop.catalog()
const manifest = duelManifest(base)
const digest = bytes => hash('sha256', bytes)
const json = value => JSON.stringify(value, null, 2) + '\n'
const scratch = () => mkdtempDisposableSync(resolve('private duel-'))
const relay = 'relay_plain'
const roster = 'human:1:1,rush:1:1'
const defaults = '02 01 01 01 02 08 02 01 01 02 03 01 01 01 01 01 01 01 02 01 01 01 01 01 01 01 01 11 11 01 06 05 01'.replaceAll(' ', '')

test('encode the fixed control, implicit seed and the exact 33 defaults', () => {
  assert.equal(encode(relay, roster, '173'), 's1010000017301110511' + defaults)
  assert.equal(encode(relay, roster), 's1010000000001110511' + defaults)
  assert.equal(encode(relay, roster, '16777215'), 's1011677721501110511' + defaults)
  assert.equal(options.length, 33)
  for (const [i, option] of options.entries()) {
    const index = Number(defaults.slice(i * 2, i * 2 + 2))
    assert.equal(index, option.index)
    assert.equal(option.values[index - 1], option.default)
  }
  assert.equal(options.find(o => o.key === 'Victory').default, 'demoralization')
  assert.equal(options.find(o => o.key === 'CheatsEnabled').default, 'false')
  assert.equal(options.find(o => o.key === 'AllowObservers').default, false)
})

test('pin the independent module and the new manifest without changing the base', () => {
  const path = 'content/field/session.lua'
  assert.equal(digest(json(base)), '064e36627c4e302c0c28b98a4c6db70bad08dca16dcfc03f1c3244dcefd13806')
  assert.equal(manifest.revision, 'reproduction-sim-24-duel-1')
  assert.equal(manifest.files.length, 6468)
  assert.deepEqual(manifest.files.filter(f => f.path !== path), base.files)
  assert.deepEqual(manifest.files.map(f => f.path), manifest.files.map(f => f.path).sort())
  assert.deepEqual(manifest.files.find(f => f.path === path), {
    path, bytes: 19892, sha256: 'ec8b39c5ae017ff9b0104ef4eac6d283ee3c243b5d4c1130f34eddee760b92d9',
    source: 'reproduction', reference: 'spec/reproduction/duel.md', revision: 'reproduction-sim-24-duel-1',
  })
  assert.equal(Buffer.byteLength(sessionLua), 19892)
  assert.equal(digest(sessionLua), 'ec8b39c5ae017ff9b0104ef4eac6d283ee3c243b5d4c1130f34eddee760b92d9')
  assert.equal(Buffer.byteLength(json(manifest)), 2014702)
  assert.equal(digest(json(manifest)), '262c9b7fbdc0508fc542ed97cbdaebf22d78debb5f0211155b9712d9f17f7bcf')
  assert(!sessionLua.includes('\r') && sessionLua.endsWith('\n'))
  assert.equal(sessionLua.match(/LaunchSinglePlayerSession\(/g).length, 1)
})

function luaItems(line) {
  const match = line.match(/\{([^{}]*)\},?$/)
  assert(match, 'Expected a flat Lua sequence')
  return JSON.parse('[' + match[1] + ']')
}

const bindings = [...sessionLua.matchAll(/^    \{code = "(\d\d)", path = "([^"]+)", map = "([^"]+)", armies = (.+)\},$/gm)]
  .map(([, id, scenario, map, names]) => ({ id, scenario, map, armies: luaItems(names) }))

test('bind every index, versioned path, terrain and declared army sequence to the encoded field', () => {
  assert.equal(rows.length, 61)
  assert.equal(bindings.length, 61)
  for (const [i, row] of rows.entries()) {
    const [index, , name, , capacity, order] = row
    const count = Number(capacity)
    const scenario = row[10]
    const id = String(i + 1).padStart(2, '0')
    assert.equal(Number(index), i + 1)
    assert.deepEqual(bindings[i], {
      id, scenario, map: '/maps/' + name + '.v0001/' + name + '.scmap',
      armies: order.split(',').map(n => 'ARMY_' + n),
    })
    assert.equal(bindings[i].armies.length, count)
    const full = 'human:2:2' + ',easy:4:3'.repeat(count - 1)
    assert.equal(encode(name, full, '1'), 's1' + id + '000000010122' + '0243'.repeat(count - 1) + defaults)
    assert.throws(() => encode(name, full + ',-'), /slots/)
  }
})

test('preserve closed seats, reversed labels, player position and exact role IDs', () => {
  const sparse = encode('relay_ember_terraces', 'human:1:2,-,adaptive:3:3,rush:4:3',
    '34177', 'UnitCap=250,Score=yes')
  assert.equal(sparse.slice(0, 28), 's103000341770112000004330543')
  assert.equal(sparse.slice(28), defaults.slice(0, 10) + '02' + defaults.slice(12, 36) + '01' + defaults.slice(38))
  const reversed = encode('evening_locks', 'easy:4:3,-,-,-,human:3:2,-,-,-',
    '10393', 'FogOfWar=none,Score=yes')
  assert.equal(reversed.slice(0, 44), 's15800010393' + '0243' + '0000'.repeat(3) + '0132' + '0000'.repeat(3))
  assert.equal(bindings[57].armies[4], 'ARMY_4')
  assert.equal(bindings[57].armies[0], 'ARMY_8')
  const full = 'easy:1:2,medium:2:3,tech:3:4,turtle:4:5,human:3:6,rush:1:7,random:2:8,adaptive:4:9'
  assert.equal(encode('evening_locks', full).slice(12, 44), '02120323073406450136051708280449')
  assert.equal(ai.length, 12)
  const names = luaItems(sessionLua.split('\n').find(line => line.startsWith('local personalities = ')))
  assert.deepEqual(names, ['', ...ai])
  for (const [i, role] of ai.entries()) {
    const code = encode(relay, role + ':4:9,human:1:2')
    assert.equal(code.slice(12, 20), String(i + 2).padStart(2, '0') + '490112')
  }
  assert.doesNotThrow(() => encode(relay, 'human:4:9,easy:1:1'))
  assert.doesNotThrow(() => encode('relay_ember_terraces', 'rush:1:2,human:2:2,rush:1:2,easy:1:3'))
})

test('preserve every typed value and refuse locked choices even at their defaults', () => {
  const allowed = ('Share UnitCap ShareUnitCap FogOfWar Victory GameSpeed CivilianAlliance RevealCivilians ' +
    'PrebuiltUnits NoRushOption Score ManualUnitShare FafInstantAssist TeamLock TeamShareOverflow ' +
    'CheatMult BuildMult TMLRandom LandExpansionsAllowed NavalExpansionsAllowed OmniCheat').split(' ')
  const lines = [...sessionLua.matchAll(/^    \{key = "(\w+)", initial = (\d+), editable = (\w+), values = (.+)\},$/gm)]
  assert.equal(lines.length, 33)
  let choices = 0
  for (const [i, { key, values, index }] of options.entries()) {
    const [, name, initial, editable, entries] = lines[i]
    assert.equal(name, key)
    assert.equal(Number(initial), index)
    assert.equal(editable, String(allowed.includes(key)))
    assert.deepEqual(luaItems(entries), values)
    for (const [j, value] of values.entries()) {
      choices++
      const change = () => encode(relay, roster, '173', key + '=' + value)
      if (!allowed.includes(key)) assert.throws(change, /rule/)
      else {
        const result = defaults.slice(0, 2 * i) + String(j + 1).padStart(2, '0') + defaults.slice(2 * i + 2)
        assert.equal(change().slice(20), result, key + '=' + value)
      }
    }
  }
  assert.equal(choices, 241)
  assert.equal(encode(relay, roster, '1', 'Score=yes,UnitCap=125'), encode(relay, roster, '1', 'UnitCap=125,Score=yes'))
})

test('refuse malformed fields, seats, player counts, seeds, rules and extra arguments', () => {
  for (const id of ['relay_Plain', '../relay_plain', 'relay_plain.v0001', '/map', 'relay_plain\n', '']) {
    assert.throws(() => encode(id, roster), /Unknown field/)
  }
  for (const data of [
    '', '-', 'human:1:2', 'human:1:1,-', 'human:1:1,human:2:2', 'rush:1:1,rush:2:2',
    'human:1:3,easy:4:3', 'human:1:1,easy:4:0', 'human:1:1,easy:0:1', 'human:5:2,easy:1:3',
    'human:1:2,easy:1:10', 'human:1:2,easy:01:3', 'human:1:1,:4:2', 'human:1:1,easy:4:2:oops',
    'human:1:1,Rush:1:1', 'human:1:1, rush:1:1', 'human:1:1,rush:١:1', 'human:1:1,rush:+1:1',
    'human:1:1,../rush:1:1', roster + ',', roster + '\n', 'human:1:1,constructor:1:1',
  ]) assert.throws(() => encode(relay, data), assert.AssertionError, data)
  for (const seed of ['', '0', '01', '+1', '-1', '16777216', '1.0', '1e1', ' 1', '1\n', '১', '1/seed', '999999999']) {
    assert.throws(() => encode(relay, roster, seed), /Invalid seed/)
  }
  for (const rule of [
    '', ',', 'Score=', 'Score=yes,', 'Score=Yes', 'score=yes', 'Score=yes,Score=no', 'Score==yes',
    'CheatsEnabled=false', 'AllowObservers=false', 'TeamSpawn=fixed', 'Victory=other', 'UnitCap=0250',
    'CheatMult=1', 'BuildMult=1.10', 'Score=yes, Score=no', 'Score=yes\n', 'Foo=x', '__proto__=yes',
    'ScenarioFile=/maps/other.lua', "Score=yes');LUA", '/con',
  ]) assert.throws(() => encode(relay, roster, '1', rule), /rule/)
  assert.throws(() => encode(relay, roster, undefined, 'Score=yes'))
  assert.throws(() => encode(relay, roster, '1', 'Score=yes', '/con'))
})

function fixture(root) {
  const path = name => join(root, name)
  const sources = ['generated', 'engine', 'packages'].map(path)
  for (const dir of [...sources, path('generated/content')]) mkdirSync(dir)
  const files = []
  function member(folder, name, source, target, bytes) {
    writeFileSync(join(folder, name), bytes, { flag: 'wx' })
    files.push({ path: target, bytes: bytes.length, sha256: digest(bytes), source, reference: name, revision: 'test' })
  }
  member(sources[0], 'init.lua', 'reproduction', 'init.lua', 'mount')
  member(sources[0], 'content/map', 'reproduction', 'content/map', 'map')
  member(sources[1], 'engine.txt', 'engine', 'bin/engine.txt', 'no binary')
  member(sources[2], 'rules.txt', 'faf', 'packages/rules.txt', 'no game')
  const original = { format: 1, revision: 'test', scenarios: base.scenarios, files }
  const derived = duelManifest(original)
  const tree = path('new tree')
  const build = (dest = tree) => install(original, ...sources, dest)
  return { path, tree, sources, original, derived, build }
}

test('stage only a new installation and preserve the previous manifest, files and user session', () => {
  using tmp = scratch()
  const { path, tree, sources, original, derived, build } = fixture(tmp.path)
  const old = path('base')
  const oldSummary = desktop.install(original, ...sources, old)
  assert.throws(() => desktop.verify(derived, old), /Missing file|File mismatch/)
  assert.throws(() => build(old), /Destination exists/)
  const before = readdirSync(tmp.path)
  const result = build()
  assert.equal(result.files, original.files.length + 1)
  assert.equal(result.sha256, digest(json(derived)))
  assert.equal(readFileSync(join(tree, 'content/field/session.lua'), 'utf8'), sessionLua)
  assert.equal(readFileSync(join(tree, 'manifest.json'), 'utf8'), json(derived))
  assert.deepEqual(desktop.verify(derived, tree, false), result)
  assert.deepEqual(desktop.verify(original, old), oldSummary)
  assert.deepEqual(readdirSync(path('generated/content')), ['map'])
  assert.deepEqual(readdirSync(tmp.path).sort(), [...before, 'new tree'].sort())
  assert.throws(() => build(), /Destination exists/)
  assert.throws(() => launchPlan(derived, 'control', tree, old), /Destination exists/)
  assert.deepEqual(desktop.verify(original, old), oldSummary)
  const moved = path('relocated')
  renameSync(tree, moved)
  writeFileSync(join(moved, 'bin/scfa_diag.log'), 'log')
  mkdirSync(join(moved, 'bin/replay_keyframes'))
  assert.deepEqual(desktop.verify(derived, moved), { ...result, diagnostic: true })
  assert.throws(() => desktop.verify(derived, moved, false), /Unexpected/)
  writeFileSync(join(moved, 'bin/replay_keyframes/.entry'), 'unexpected')
  assert.throws(() => desktop.verify(derived, moved), /not empty/)
})

test('refuse redirection, alias, source or module changes and never publish an invalid tree', () => {
  using tmp = scratch()
  const { path, tree, sources, derived, build } = fixture(tmp.path)
  symlinkSync(sources[0], path('alias'), 'junction')
  for (const dir of sources) assert.throws(() => build(join(dir, 'tree')), /Overlapping/)
  assert.throws(() => build(path('alias/tree')), /plain directory/)
  assert.throws(() => build(path('hidden:stream')), /Invalid path/)
  assert.throws(() => build(join(import.meta.dirname, 'tree')), /Overlapping/)
  const before = readdirSync(tmp.path)
  writeFileSync(path('generated/content/map'), 'MAP')
  assert.throws(() => build(), /File mismatch/)
  assert.deepEqual(readdirSync(tmp.path), before)
  writeFileSync(path('generated/content/map'), 'map')
  build()
  const file = join(tree, 'content/field/session.lua')
  writeFileSync(file, sessionLua.replace('West', 'East'))
  assert.throws(() => desktop.verify(derived, tree), /File mismatch/)
  writeFileSync(file, sessionLua)
  linkSync(file, path('alternate'))
  assert.throws(() => desktop.verify(derived, tree), /plain file/)
})

function value(plan, key) {
  const index = plan.args.indexOf(key)
  assert(index >= 0 && index === plan.args.lastIndexOf(key), 'Expected one ' + key)
  return plan.args[index + 1]
}

test('only the fixed hidden control uses the finish inputs and ceiling', () => {
  using tmp = scratch()
  const { tree, path, build } = fixture(tmp.path)
  build()
  const before = readdirSync(tmp.path)
  const visible = launchPlan(manifest, 'play', tree, path('ordinary play'), relay, roster, '173')
  const control = launchPlan(manifest, 'control', tree, path('finish'))
  for (const plan of [visible, control]) {
    assert.equal(plan.exe, join(tree, 'bin/main_x64.exe'))
    assert.equal(plan.options.shell, false)
    assert.equal(plan.options.cwd, plan.session)
    assert.equal(plan.options.env.USERPROFILE, join(plan.session, 'profile'))
    assert.equal(plan.options.env.LOCALAPPDATA, join(plan.session, 'profile/AppData/Local'))
    assert.equal(value(plan, '/init'), join(tree, 'init.lua'))
    assert.equal(value(plan, '/profile'), 'West')
    assert.equal(value(plan, '/savereplay'), join(plan.session, 'game.scfareplay'))
    assert.equal(value(plan, '/con'), "LUA import('/field/session.lua').Start()")
    assert.equal(value(plan, '/fieldsetup'), 's1010000017301110511' + defaults)
    for (const arg of ['/map', '/faction', '/seed', '/replay', '/hostgame', '/joingame', '/gpgnet']) {
      assert(!plan.args.includes(arg))
    }
  }
  assert.equal(visible.options.windowsHide, false)
  assert.equal(visible.options.timeout, 0)
  assert.equal(visible.steps, undefined)
  assert(!visible.args.includes('/exitattick') && !visible.args.includes('/testinput'))
  assert.notEqual(value(control, '/prefs'), value(visible, '/prefs'))
  assert.equal(control.options.windowsHide, true)
  assert.equal(control.options.timeout, 600000)
  assert.equal(value(control, '/testinput'), path('finish/control.steps'))
  assert.equal(value(control, '/exitattick'), '650')
  assert.equal(digest(control.steps), '3e7ea26c3908c8b26d7ee7ad8693d999db205fe12bee461fa99f7e3140b1683d')
  const choices = ['evening_locks', 'easy:4:3,-,-,-,human:3:2,-,-,-']
  const implicit = launchPlan(manifest, 'play', tree, path('other'), ...choices)
  assert.equal(value(implicit, '/fieldsetup').slice(0, 12), 's15800000000')
  const explicit = launchPlan(manifest, 'play', tree, path('other'), ...choices, '10393', 'Score=yes')
  assert.equal(value(explicit, '/fieldsetup'), encode(...choices, '10393', 'Score=yes'))
  assert.throws(() => launchPlan(manifest, 'control', tree, path('bad'), 'train'), /no options/)
  assert.throws(() => launchPlan(manifest, 'play', tree, path('bad'), relay), /Expected/)
  assert.throws(() => launchPlan(manifest, 'host', tree, path('bad')), /Unknown/)
  assert.deepEqual(readdirSync(tmp.path), before)
})

test('watch and inspect reuse the original recording without a setup or a new writer', () => {
  using tmp = scratch()
  const { tree, path, build } = fixture(tmp.path)
  build()
  mkdirSync(path('existing'))
  const recording = path('existing/recorded game.scfareplay')
  writeFileSync(recording, 'test data')
  const before = readdirSync(tmp.path)
  for (const mode of ['watch', 'inspect']) {
    const plan = launchPlan(manifest, mode, tree, path(mode), recording)
    const hidden = mode === 'inspect'
    assert.equal(value(plan, hidden ? '--replay' : '/replay'), recording)
    assert.equal(plan.args.includes('/replaykeyframes'), hidden)
    assert.equal(plan.options.windowsHide, hidden)
    assert.equal(plan.options.timeout, hidden ? 600000 : 0)
    assert.equal(plan.options.cwd, path(mode))
    assert.equal(plan.input.sha256, digest('test data'))
    for (const arg of ['/map', '/faction', '/seed', '/con', '/fieldsetup', '/savereplay', '/testinput']) {
      assert(!plan.args.includes(arg))
    }
    assert.throws(() => launchPlan(manifest, mode, tree, path(mode), recording, 'extra'), /arguments/)
    assert.throws(() => launchPlan(manifest, mode, tree, path('existing'), recording), /Destination exists/)
    assert.throws(() => launchPlan(manifest, mode, tree, path(mode), join(tree, 'manifest.json')), /Overlapping/)
  }
  assert.equal(readFileSync(recording, 'utf8'), 'test data')
  assert.deepEqual(readdirSync(tmp.path), before)
})

test('relocate the handoff and reject edited settings, field order and automatic input', async () => {
  using tmp = scratch()
  const { tree, path, build } = fixture(tmp.path)
  build()
  const brief = file => path('brief/' + file)
  for (const file of ['reproduction/desktop.mjs', 'reproduction/duel.mjs', 'reference/fixtures/T01/settings.json',
    'reference/fixtures/L02/finish.steps', 'atlas/fields.tsv']) {
    mkdirSync(join(brief(file), '..'), { recursive: true })
    if (file.endsWith('.mjs')) copyFileSync(join(import.meta.dirname, '..', file), brief(file))
    else writeFileSync(brief(file), read(file).replaceAll('\n', '\r\n'))
  }
  const url = pathToFileURL(brief('reproduction/duel.mjs')).href
  const copy = await import(url)
  assert.equal(copy.sessionLua, sessionLua)
  const session = path('control')
  const plan = () => copy.launchPlan(manifest, 'control', tree, session)
  assert.equal(value(plan(), '/fieldsetup'), 's1010000017301110511' + defaults)
  writeFileSync(brief('reference/fixtures/L02/finish.steps'), 'other input\n')
  assert.throws(plan, /Changed handoff input.*finish.steps/)
  assert.equal(existsSync(session), false)
  const settings = 'reference/fixtures/T01/settings.json'
  writeFileSync(brief(settings), read(settings).replaceAll('demoralization', 'sandbox'))
  await assert.rejects(import(url + '?settings'), /Changed handoff input.*settings.json/)
  writeFileSync(brief(settings), read(settings))
  writeFileSync(brief('atlas/fields.tsv'), read('atlas/fields.tsv').replace('8,7,6,5,4,3,2,1', '1,2,3,4,5,6,7,8'))
  await assert.rejects(import(url + '?fields'), /Changed handoff input.*fields.tsv/)
})
