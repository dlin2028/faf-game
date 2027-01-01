import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { hash } from 'node:crypto'
import {
  copyFileSync, existsSync, linkSync, mkdirSync, mkdtempDisposableSync,
  readFileSync, readdirSync, renameSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { catalog, install, verify, launchPlan } from './desktop.mjs'

const scratch = () => mkdtempDisposableSync(resolve('private desktop test-'))
const digest = data => hash('sha256', data)
const encode = manifest => JSON.stringify(manifest, null, 2) + '\n'

test('recreate the exact installation manifest using the handoff tables alone', () => {
  const data = catalog()
  assert.equal(digest(encode(data)), '064e36627c4e302c0c28b98a4c6db70bad08dca16dcfc03f1c3244dcefd13806')
  assert.equal(data.files.length, 6467)
  assert.equal(data.files.reduce((sum, f) => sum + f.bytes, 0), 3463862790)
  assert.equal(data.files.find(f => f.path === 'bin/scfa-lua.nx2').bytes, 1011830)
  assert.equal(data.scenarios.length, 61)
  assert.deepEqual(data.scenarios[0], {
    id: 'relay_plain', title: 'Relay Plain', scenarioFile: '/maps/relay_plain.v0001/relay_plain_scenario.lua', slots: 2,
  })
})

function sample(root) {
  const path = (...parts) => join(root, ...parts)
  const sources = ['generated', 'bin files', 'faf data'].map(name => path(name))
  const [data, bin, faf] = sources
  for (const dir of [...sources, path('generated/content'), path('bin files/scfa')]) mkdirSync(dir)
  const files = []
  function add(source, dir, prefix, reference, text) {
    writeFileSync(join(dir, reference), text, { flag: 'wx' })
    files.push({ path: prefix + reference, bytes: text.length, sha256: digest(text), source, reference })
  }
  add('engine', bin, 'bin/', 'main_x64.exe', 'inert')
  add('engine', bin, 'bin/', 'scfa/data.txt', 'runtime')
  add('faf', faf, 'packages/', 'lua.nx2', 'package')
  add('reproduction', data, '', 'content/demo', 'art')
  add('reproduction', data, '', 'init.lua', 'mount')
  writeFileSync(path('bin files/skip'), 'unlisted')
  const manifest = { format: 1, files, scenarios: [{ id: 'relay_plain', scenarioFile: '/maps/plain.lua' }] }
  const tree = path('ready to play')
  const build = (out = tree) => install(manifest, ...sources, out)
  return { tree, path, manifest, build }
}

test('install only the declared files, check after relocation and allow only the used diagnostic log', () => {
  using temp = scratch()
  const { path, tree, build, manifest } = sample(temp.path)
  const before = readdirSync(temp.path)
  const built = build()
  assert.deepEqual(built, { sha256: digest(encode(manifest)), files: 5, bytes: 27, diagnostic: false })
  assert.equal(readFileSync(path('ready to play/manifest.json'), 'utf8'), encode(manifest))
  assert.deepEqual(readdirSync(join(tree, 'bin')).sort(), ['main_x64.exe', 'scfa'])
  assert.equal(readFileSync(join(tree, 'content/demo'), 'utf8'), 'art')
  assert.throws(() => build(), /Destination exists/)
  const moved = path('another location')
  renameSync(tree, moved)
  assert.deepEqual(verify(manifest, moved), built)
  writeFileSync(join(moved, 'bin/scfa_diag.log'), 'private')
  assert.throws(() => verify(manifest, moved, false), /Unexpected file/)
  assert.deepEqual(verify(manifest, moved), { ...built, diagnostic: true })
  assert.deepEqual(readdirSync(temp.path).sort(), [...before, 'another location'].sort())
})

test('reject input mutations, links and overlaps without publishing partial installations', () => {
  for (const [file, action, message] of [
    ['generated/init.lua', p => writeFileSync(p, 'other'), /File mismatch/],
    ['generated/content/foo', p => writeFileSync(p, 'extra'), /Unexpected file/],
    ['generated/content/demo', p => renameSync(p, p + '.missing'), /Unexpected file/],
    ['bin files/scfa/data.txt', p => writeFileSync(p, 'staging'), /File mismatch/],
    ['faf data/lua.nx2', p => writeFileSync(p, 'x'), /File mismatch/],
    ['bin files/main_x64.exe', p => linkSync(p, p + '.link'), /plain file/],
    ['generated/content/demo', p => linkSync(p, p + '.link'), /plain file/],
    ['bin files/scfa', p => { renameSync(p, p + '.old'); symlinkSync(p + '.old', p, 'junction') }, /plain directory/],
  ]) {
    using temp = scratch()
    const { path, tree, build } = sample(temp.path)
    action(path(file))
    const before = readdirSync(temp.path)
    assert.throws(() => build(), message)
    assert.equal(existsSync(tree), false)
    assert.deepEqual(readdirSync(temp.path), before)
  }
  using temp = scratch()
  const { path, build, tree } = sample(temp.path)
  symlinkSync(path('generated'), path('junction'), 'junction')
  for (const bad of ['generated/x', 'faf data/install', 'bin files/tree', 'bin files/../generated/new']) {
    assert.throws(() => build(path(bad)), /Overlapping/)
  }
  for (const bad of ['a:stream', 'NUL.txt', 'aux', 'CONOUT$', 'COM¹.log', 'name.', 'name ', 'file"']) {
    assert.throws(() => build(path(bad)), /Invalid path/)
  }
  assert.throws(() => build(path('junction') + '/../destination'), /plain directory/)
  assert.equal(existsSync(tree), false)
})

test('reject listed path aliases before reading or copying supplied files', () => {
  for (const name of ['../generated/init.lua', 'scfa/../main_x64.exe', 'made:up', '/file', 'sub//file', 'NUL']) {
    using temp = scratch()
    const { tree, build, manifest } = sample(temp.path)
    manifest.files[0].reference = name
    manifest.files[0].path = 'bin/' + name
    assert.throws(() => build(), /Invalid path/)
    assert.equal(existsSync(tree), false)
  }
})

test('only the empty replay directory is an ordinary post-use side effect', () => {
  using temp = scratch()
  const {build,tree,manifest}=sample(temp.path)
  const initial=build()
  const path=join(tree,'bin/replay_keyframes')
  mkdirSync(path)
  assert.throws(()=>verify(manifest,tree,false),/Unexpected file or directory/)
  assert.deepEqual(verify(manifest,tree),initial)
  writeFileSync(join(path,'.keep'),'')
  assert.throws(()=>verify(manifest,tree),/nonempty|not empty/)
})

test('verify against an independent inventory after tampering', () => {
  for (const [file, action, message] of [
    ['manifest.json', p => writeFileSync(p, '{}'), /File mismatch/],
    ['content/demo', p => writeFileSync(p, 'ART'), /File mismatch/],
    ['bin/main_x64.exe', p => writeFileSync(p, 'longer'), /File mismatch/],
    ['packages/lua.nx2', p => renameSync(p, p + '.other'), /Unexpected file/],
    ['init.lua', (p, t) => renameSync(p, join(t, '../absent')), /Missing file/],
    ['content/demo', (p, t) => renameSync(p, join(t, 'content/DEMO')), /Unexpected file/],
    ['bin/scfa_diag.log', p => mkdirSync(p), /plain file/],
    ['bin/scfa_diag.log', (p, t) => linkSync(join(t, 'content/demo'), p), /plain file/],
    ['bin/scfa', p => { renameSync(p, p + '.old'); symlinkSync(p + '.old', p, 'junction') }, /plain directory|Unexpected file/],
    ['Installed.Prefs', p => writeFileSync(p, 'override'), /Unexpected file/],
    ['content/scfa_diag.log', p => writeFileSync(p, 'outside bin'), /Unexpected file/],
    ['bin/replay_keyframes', p => writeFileSync(p,'file'), /plain directory/],
    ['bin/replay_keyframes', (p,t) => symlinkSync(join(t,'content'),p,'junction'), /plain directory/],
    ['bin/replay_keyframes', p => mkdirSync(join(p,'1'),{recursive:true}), /nonempty|not empty/],
    ['bin/Replay_Keyframes', p => mkdirSync(p), /Unexpected file/],
    ['bin/.new', p => writeFileSync(p,'scratch'), /Unexpected file/],
    ['content/empty', p => mkdirSync(p), /Unexpected file/],
  ]) {
    using temp = scratch()
    const { build, tree, manifest } = sample(temp.path)
    build()
    action(join(tree, file), tree)
    assert.throws(() => verify(manifest, tree), message)
  }
})

function argument(plan, flag) {
  const i = plan.args.indexOf(flag)
  assert(i >= 0, 'Missing flag ' + flag)
  assert.equal(plan.args.lastIndexOf(flag), i)
  return plan.args[i + 1]
}

test('use native argument vectors, fresh profiles and child-only folders for the direct game', () => {
  using temp = scratch()
  const { path, build, tree, manifest } = sample(temp.path)
  build()
  const session = path('local & private')
  const saved = process.env.SCFA_DESKTOP_TEST
  const local = process.env.LOCALAPPDATA
  try {
    process.env.SCFA_DESKTOP_TEST = 'not a launch option'
    const plan = launchPlan(manifest, 'play', tree, session)
    assert.equal(plan.exe, join(tree, 'bin/main_x64.exe'))
    assert.equal(plan.options.cwd, session)
    assert.equal(plan.options.shell, false)
    assert.equal(plan.options.windowsHide, false)
    assert.equal(plan.options.timeout, 0)
    assert.equal(argument(plan, '/map'), '/maps/plain.lua')
    assert.equal(argument(plan, '/faction'), '1')
    assert.equal(argument(plan, '/seed'), '173')
    assert.equal(argument(plan, '/init'), join(tree, 'init.lua'))
    assert.equal(argument(plan, '/profile'), 'West')
    assert.match(argument(plan, '/prefs'), /^Field-[0-9a-f-]+\.prefs$/)
    assert.equal(argument(plan, '/savereplay'), join(session, 'game.scfareplay'))
    assert.equal(argument(plan, '/cachedir'), join(session, 'cache'))
    assert.equal(argument(plan, '/log'), join(session, 'game.log'))
    assert.deepEqual(plan.args.slice(plan.args.indexOf('/windowed'), plan.args.indexOf('/windowed') + 3),
      ['/windowed', '1280', '800'])
    for (const s of ['/nosound', '/nomovie', '/nosteam', '/d3d12', '/notelemetry', '/nobugreport']) {
      assert(plan.args.includes(s))
    }
    for (const s of ['/con', '/replay', '/exitattick', '/testinput']) assert(!plan.args.includes(s))
    assert(!Object.hasOwn(plan.options.env, 'SCFA_DESKTOP_TEST'))
    for (const key of ['APPDATA', 'LOCALAPPDATA', 'USERPROFILE', 'TEMP', 'TMP', 'SCFA_ONLINE_VAULT', 'SCFA_SHADER_CACHE_DIR']) {
      assert(plan.directories.some(dir => plan.options.env[key] === join(session, dir)))
    }
    const profile = join(session, 'profile')
    assert.equal(plan.options.env.USERPROFILE, profile)
    assert.equal(plan.options.env.LOCALAPPDATA, join(profile, 'AppData', 'Local'))
    assert.equal(plan.options.env.APPDATA, join(profile, 'AppData', 'Roaming'))
    assert(plan.directories.some(dir => join(session, dir) === join(profile, 'Documents')))
    assert.equal(process.env.LOCALAPPDATA, local)
    assert.equal(process.env.SCFA_DESKTOP_TEST, 'not a launch option')
    assert.equal(existsSync(session), false)
    const next = launchPlan(catalog(), 'play', tree, path('next'), 'evening_locks', '4', '2147483647')
    assert.equal(argument(next, '/map'), '/maps/evening_locks.v0001/evening_locks_scenario.lua')
    assert.equal(argument(next, '/faction'), '4')
    assert.equal(argument(next, '/seed'), '2147483647')
    assert.notEqual(argument(next, '/prefs'), argument(plan, '/prefs'))
  } finally {
    if (saved === undefined) delete process.env.SCFA_DESKTOP_TEST
    else process.env.SCFA_DESKTOP_TEST = saved
  }
})

test('only the two pinned control inputs produce bounded diagnostic plans', () => {
  using temp = scratch()
  const { path, tree, build, manifest } = sample(temp.path)
  build()
  for (const [id, limit, pin] of [
    ['train', '1050', '82ae755713b6872cce0dcdb27dfb92266307d43f2c1486be82a47093a6feeeb7'],
    ['finish', '650', '3e7ea26c3908c8b26d7ee7ad8693d999db205fe12bee461fa99f7e3140b1683d'],
  ]) {
    const plan = launchPlan(manifest, 'control', tree, path(id), id)
    assert.equal(digest(plan.steps), pin)
    assert.equal(argument(plan, '/testinput'), path(id, 'control.steps'))
    assert.equal(argument(plan, '/exitattick'), limit)
    assert.equal(argument(plan, '/map'), '/maps/plain.lua')
    assert.equal(argument(plan, '/faction'), '1')
    assert.equal(argument(plan, '/seed'), '173')
    assert.equal(plan.options.cwd, plan.session)
    assert.equal(plan.options.timeout, 600000)
    assert.equal(plan.options.windowsHide, true)
    assert.equal(existsSync(path(id)), false)
  }
})

test('watch uses the viewer and inspect uses only the built-in reader on a literal recording path', () => {
  using temp = scratch()
  const { path, tree, build, manifest } = sample(temp.path)
  build()
  const recording = path('trusted & closed.scfareplay')
  writeFileSync(recording, 'opaque bytes')
  const watch = launchPlan(manifest, 'watch', tree, path('first'), recording)
  assert.equal(argument(watch, '/replay'), recording)
  assert.equal(watch.options.cwd, watch.session)
  assert.equal(watch.options.windowsHide, false)
  assert.equal(watch.options.timeout, 0)
  assert(!watch.args.includes('/replaykeyframes'))
  const inspect = launchPlan(manifest, 'inspect', tree, path('second'), recording)
  assert.deepEqual(inspect.args.slice(0, 3), ['/replaykeyframes', '--replay', recording])
  assert.equal(argument(inspect, '--focus'), '0')
  assert.equal(argument(inspect, '--bot-obs-every'), '1')
  assert.equal(inspect.options.cwd, inspect.session)
  assert.equal(inspect.options.windowsHide, true)
  assert.equal(inspect.options.timeout, 600000)
  for (const [key, file] of [
    ['--bot-obs', 'view.jsonl'], ['--disk-trace', 'access.txt'], ['--blueprint-order', 'ordinals.txt'],
    ['--state-digests', 'state.txt'], ['--digests', 'digests.txt'],
  ]) assert.equal(argument(inspect, key), path('second', file))
  for (const plan of [watch, inspect]) {
    assert.deepEqual(plan.input, { path: recording, sha256: digest('opaque bytes'), bytes: 12 })
    for (const key of ['/savereplay', '/map', '/seed', '/faction', '/testinput', '/exitattick', '/con']) {
      assert(!plan.args.includes(key))
    }
  }
  assert.equal(readFileSync(recording, 'utf8'), 'opaque bytes')
})

test('reject unsafe destinations, recordings, unknown fields, extra switches and malformed numbers', () => {
  using temp = scratch()
  const { tree, path, manifest, build } = sample(temp.path)
  build()
  const run = path('session')
  const play = (...args) => launchPlan(manifest, 'play', tree, run, ...args)
  for (const name of ['relay_plain ', 'RELAY_PLAIN', '../relay_plain', '/maps/plain.lua', '']) {
    assert.throws(() => play(name), /Unknown field/)
  }
  for (const faction of ['0', '5', '01', '1.0', '+1', '1 ', '١', '1\n']) {
    assert.throws(() => play('relay_plain', faction), /Invalid faction/)
  }
  for (const seed of ['0', '2147483648', '01', '1.0', '-1', ' 1', '1e2', '/con']) {
    assert.throws(() => play('relay_plain', '1', seed), /Invalid seed/)
  }
  assert.throws(() => play('relay_plain', '1', '1', '/con'), /number of launch/)
  assert.throws(() => launchPlan(manifest, 'control', tree, run, 'train.steps'), /Unknown control/)
  assert.throws(() => launchPlan(manifest, 'control', tree, run, 'finish', 'extra'), /number of launch/)
  assert.throws(() => launchPlan(manifest, 'watch', tree, run), /number of launch/)
  assert.throws(() => launchPlan(manifest, 'watch', tree, run, 'file', '/map'), /number of launch/)
  assert.throws(() => launchPlan(manifest, 'host', tree, run, 'field'), /Unknown launch mode/)
  assert.throws(() => launchPlan(manifest, 'play', tree, tree), /Destination exists/)
  assert.throws(() => launchPlan(manifest, 'play', tree, join(tree, 'session')), /Overlapping/)
  assert.throws(() => launchPlan(manifest, 'play', tree, join(import.meta.dirname, 'session')), /Overlapping/)
  const replay = path('game.scfareplay')
  writeFileSync(replay, 'data')
  writeFileSync(path('game.txt'), 'data')
  writeFileSync(path('empty.scfareplay'), '')
  mkdirSync(path('directory.scfareplay'))
  symlinkSync(tree, path('junction'), 'junction')
  for (const invalid of [path('missing.scfareplay'), path('game.txt'), path('empty.scfareplay'),
    path('directory.scfareplay'), replay + ':alias.scfareplay', path('junction/game.scfareplay'),
    'gpgnet://127.0.0.1/game.scfareplay', '\\\\host\\share\\game.scfareplay']) {
    assert.throws(() => launchPlan(manifest, 'inspect', tree, run, invalid))
  }
  linkSync(replay, path('clone.scfareplay'))
  assert.throws(() => launchPlan(manifest, 'watch', tree, run, replay), /plain file/)
  assert.equal(existsSync(run), false)
})

test('run a relocated CLI from a sibling with only the public handoff text inputs', () => {
  using temp = scratch()
  const { path, tree, build } = sample(temp.path)
  build()
  const stage = path('brief')
  for (const file of ['reproduction/desktop.mjs', 'reproduction/sim-24.tsv', 'reproduction/sim-30-changes.tsv', 'reproduction/sim-31-changes.tsv', 'reproduction/sim-32-changes.tsv',
    'reproduction/sim-33-additions.tsv', 'reproduction/sim-34-changes.tsv', 'reference/runtime-inputs.tsv',
    'atlas/fields.tsv', 'reference/fixtures/D07/train.steps']) {
    const dst = join(stage, file)
    mkdirSync(join(dst, '..'), { recursive: true })
    const src = join(import.meta.dirname, '..', file)
    if (file.endsWith('.mjs')) copyFileSync(src, dst)
    else writeFileSync(dst, readFileSync(src, 'utf8').replace(/\r?\n/g, '\r\n'))
  }
  const work = path('workspace')
  mkdirSync(work)
  const run = (...args) => spawnSync(process.execPath, ['../brief/reproduction/desktop.mjs', ...args],
    { cwd: work, encoding: 'utf8', windowsHide: true, timeout: 30000 })
  const refuse = (error, ...args) => {
    const result = run(...args)
    assert.equal(result.status, 1, result.stderr)
    assert.match(result.stderr, error)
    assert.equal(result.stdout, '')
    assert.deepEqual(readdirSync(work), [])
  }
  const relative = '../ready to play'
  refuse(/mismatch|Unexpected file|Missing file/, 'check', relative)
  refuse(/mismatch|Unexpected file|Missing file/, '--edition', 'sim-30', 'check', relative)
  refuse(/mismatch|Unexpected file|Missing file/, '--edition', 'sim-24', 'check', relative)
  refuse(/mismatch|Unexpected file|Missing file/, '--edition', 'sim-31', 'check', relative)
  refuse(/mismatch|Unexpected file|Missing file/, '--edition', 'sim-32', 'check', relative)
  refuse(/mismatch|Unexpected file|Missing file/, '--edition', 'sim-33', 'check', relative)
  refuse(/mismatch|Unexpected file|Missing file/, '--edition', 'sim-34', 'check', relative)
  refuse(/Unknown installation edition/, '--edition', 'sim-129', 'check', relative)
  writeFileSync(join(stage, 'reproduction/sim-32-changes.tsv'), 'tampered\n')
  refuse(/Changed handoff input.*sim-32-changes.tsv/, '--edition', 'sim-32', 'check', relative)
  refuse(/Expected a mode/, '--edition', 'sim-24', '--edition', 'sim-30', 'check', relative)
  writeFileSync(join(stage, 'reproduction/sim-31-changes.tsv'), 'tampered\n')
  refuse(/Changed handoff input.*sim-31-changes.tsv/, '--edition', 'sim-31', 'check', relative)
  refuse(/mismatch|Unexpected file|Missing file/, '--edition', 'sim-30', 'check', relative)
  writeFileSync(join(stage, 'reproduction/sim-30-changes.tsv'), 'tampered\n')
  refuse(/Changed handoff input.*sim-30-changes.tsv/, '--edition', 'sim-30', 'check', relative)
  refuse(/mismatch|Unexpected file|Missing file/, 'check', relative)
  refuse(/Expected just/, 'list', tree, '/extra')
  refuse(/Expected generated/, 'install', tree)
  refuse(/Unknown launch/, 'other', tree)
  refuse(/Unknown field/, 'play', relative, 'run', 'relay_unknown')
  refuse(/mismatch|Unexpected file|Missing file|Windows x64/, 'control', relative, 'run', 'train')
  writeFileSync(join(stage, 'reference/fixtures/D07/train.steps'), 'self-selected instructions\n')
  refuse(/Changed handoff input.*train.steps/, 'control', relative, 'run', 'train')
  writeFileSync(join(stage, 'reference/runtime-inputs.tsv'), 'invalid\n')
  refuse(/Changed handoff input.*runtime-inputs.tsv/, 'check', tree)
  copyFileSync(join(import.meta.dirname, '../reference/runtime-inputs.tsv'), join(stage, 'reference/runtime-inputs.tsv'))
  writeFileSync(join(stage, 'atlas/fields.tsv'), 'invalid\n')
  refuse(/Changed handoff input.*fields.tsv/, 'list', tree)
  writeFileSync(join(stage, 'reproduction/sim-24.tsv'), 'invalid\n')
  refuse(/Changed handoff input.*sim-24.tsv/, 'check', tree)
})
