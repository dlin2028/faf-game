import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash, hash, randomUUID } from 'node:crypto'
import {
  closeSync, constants, copyFileSync, fstatSync, lstatSync, mkdirSync, mkdtempDisposableSync,
  openSync, readFileSync, readdirSync, readSync, realpathSync, renameSync, writeFileSync, writeSync,
} from 'node:fs'
import { basename, dirname, join, parse, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const spec = resolve(fileURLToPath(new URL('../', import.meta.url)))
const revision = 'reproduction-sim-24'
const engine = '3478e1617c8d20e97d5ec1789c58b70ebf759406'
const expected = '064e36627c4e302c0c28b98a4c6db70bad08dca16dcfc03f1c3244dcefd13806'
const diagnostic = 'bin/scfa_diag.log'
const json = value => JSON.stringify(value, null, 2) + '\n'
const digest = bytes => hash('sha256', bytes)
const total = files => files.reduce((sum, f) => sum + f.bytes, 0)

function component(part) {
  const device = /^(con|prn|aux|nul|conin\$|conout\$|com[0-9¹²³]|lpt[0-9¹²³]) *(?:\.|$)/i
  assert(part && !/[. ]$|[\x00-\x1f<>:"/\\|?*]/.test(part) && !device.test(part),
    'Invalid path component ' + JSON.stringify(part))
}

function plain(path, kind) {
  const info = lstatSync(path)
  assert(kind === 'directory' ? info.isDirectory() : info.isFile() && info.nlink === 1,
    'Expected plain ' + kind + ' at ' + path)
  return info
}

function absent(path) {
  assert(!lstatSync(path, { throwIfNoEntry: false }), 'Destination exists ' + path)
}

// Walk the supplied spelling before resolving ".." so a junction cannot disappear.
function physical(value, kind = 'directory') {
  assert(typeof value === 'string' && value.length, 'Missing path')
  const { root } = parse(value)
  if (sep === '\\') assert(!root || /^[a-z]:[\\/]$/i.test(root), 'Expected local path')
  const parts = value.slice(root.length).split(sep === '\\' ? /[\\/]/ : '/')
  const leaf = kind === 'directory' ? null : parts.pop()
  let path = root || process.cwd()
  for (const part of parts) {
    if (part === '.') continue
    if (part !== '..') component(part)
    path = resolve(path, part)
    plain(path, 'directory')
  }
  if (leaf !== null) {
    component(leaf)
    if (kind === 'file') {
      path = join(path, leaf)
      plain(path, 'file')
    }
  }
  const actual = realpathSync.native(path)
  assert(actual.toLowerCase() === path.toLowerCase(), 'Path alias ' + path)
  if (kind !== 'new') return actual
  const destination = join(actual, leaf)
  absent(destination)
  return destination
}

function separate(...paths) {
  const roots = paths.map(path => path.toLowerCase() + sep)
  for (const [i, root] of roots.entries()) {
    assert(!roots.some((other, j) => i !== j && root.startsWith(other)), 'Overlapping paths')
  }
}

function pinned(name, sha256) {
  const file = physical(join(spec, name), 'file')
  const text = new TextDecoder('utf8', { fatal: true, ignoreBOM: true })
    .decode(readFileSync(file)).replaceAll('\r\n', '\n')
  assert.equal(digest(text), sha256, 'Changed handoff input ' + name)
  return text
}

function table(name, sha256) {
  const [header, ...lines] = pinned(name, sha256).split('\n')
  assert.equal(lines.pop(), '')
  const keys = header.split('\t')
  return lines.map(line => {
    const cells = line.split('\t')
    assert.equal(cells.length, keys.length, 'Malformed row in ' + name)
    return Object.fromEntries(keys.map((key, i) => [key, cells[i]]))
  })
}

function record(row, path, source, reference, version) {
  assert(/^[1-9]\d*$/.test(row.bytes) && /^[a-f0-9]{64}$/.test(row.sha256), 'Invalid file identity')
  return { path, bytes: Number(row.bytes), sha256: row.sha256, source, reference, revision: version }
}

function checkLayout(files) {
  const seen = new Set()
  for (const { path, source, reference } of files) {
    for (const part of path.split('/')) component(part)
    if (source === 'reproduction') {
      assert(path === 'init.lua' || path.startsWith('content/'), 'Invalid provider path')
    } else {
      assert(source === 'engine' || source === 'faf', 'Unknown runtime source')
      assert.equal(path, (source === 'engine' ? 'bin/' : 'packages/') + reference, 'Invalid runtime path')
    }
    const key = path.toLowerCase()
    assert(!seen.has(key), 'Duplicate installation path ' + path)
    seen.add(key)
  }
}

export function catalog() {
  const generated = table('reproduction/sim-24.tsv',
    '3348566ec5a6547598a1c8c9f3d0daaef1e79b22760414df63c8907af9b8fdf5')
  const runtime = table('reference/runtime-inputs.tsv',
    '8a2d6fec07f9a5cf35c7474ee1da33f4f5eea9e0d2bce13463d21ba284a3cd73')
  const fields = table('atlas/fields.tsv',
    '15a938195f598a1912784db25dbc0ead9542b696bb4c5a7ca92c9ede4b1c0876')
  const files = generated.map(r => record(r, r.path, 'reproduction', 'spec/reproduction/sim-24.tsv', revision))
  assert(files.length === 6276 && total(files) === 2664072457, 'Unexpected provider inventory')
  const names = new Set(files.map(f => f.path))
  const scenarios = fields.map(({ id, title, scenario, slots }) => {
    assert(names.has('content' + scenario), 'Missing scenario ' + id)
    return { id, title, scenarioFile: scenario, slots: Number(slots) }
  })
  assert(scenarios.length === 61 && new Set(scenarios.map(s => s.id)).size === 61, 'Invalid catalog')
  for (const row of runtime) {
    const { source, relative } = row
    const binary = source === 'engine'
    files.push(record(row, (binary ? 'bin/' : 'packages/') + relative, source, relative, binary ? engine : '3840'))
  }
  files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  assert(files.length === 6467 && total(files) === 3463862790, 'Unexpected installation size')
  checkLayout(files)
  const manifest = { format: 1, revision, engine, faf: 3840, scenarios, files }
  assert.equal(digest(json(manifest)), expected, 'Wrong installation manifest')
  return manifest
}

const chunk = Buffer.allocUnsafe(1024 * 1024)
function identity(path) {
  const { size } = plain(path, 'file')
  const input = openSync(path, 'r')
  const sha = createHash('sha256')
  let bytes = 0
  try {
    for (;;) {
      const n = readSync(input, chunk)
      if (!n) break
      sha.update(chunk.subarray(0, n))
      bytes += n
    }
  } finally {
    closeSync(input)
  }
  assert(bytes > 0 && bytes === size, 'Empty or changing file ' + path)
  return { bytes, sha256: sha.digest('hex') }
}

function match(path, entry) {
  const { bytes, sha256 } = identity(path)
  assert(bytes === entry.bytes && sha256 === entry.sha256, 'File mismatch ' + entry.path)
}

function inspect(root, entries, used) {
  const files = new Map(entries.map(f => [f.path, f]))
  const dirs = new Set()
  for (const file of files.keys()) {
    for (let i = file.indexOf('/'); i >= 0; i = file.indexOf('/', i + 1)) dirs.add(file.slice(0, i))
  }
  let log = false
  function visit(dir, prefix) {
    plain(dir, 'directory')
    for (const child of readdirSync(dir)) {
      const path = join(dir, child)
      const name = prefix + child
      if (dirs.has(name)) visit(path, name + '/')
      else if (used && name === 'bin/replay_keyframes') {
        plain(path,'directory')
        assert.equal(readdirSync(path).length,0,'Replay directory is not empty')
      } else if (used && name === diagnostic) {
        plain(path, 'file')
        log = true
      } else {
        const entry = files.get(name)
        assert(entry, 'Unexpected file or directory ' + name)
        match(path, entry)
        files.delete(name)
      }
    }
  }
  visit(root, '')
  assert(!files.size, 'Missing file ' + files.keys().next().value)
  return log
}

export function verify(manifest, directory, used = true) {
  const root = physical(directory)
  separate(spec, root)
  const text = json(manifest)
  const file = { path: 'manifest.json', bytes: Buffer.byteLength(text), sha256: digest(text) }
  const log = inspect(root, [...manifest.files, file], used)
  return { sha256: file.sha256, files: manifest.files.length, bytes: total(manifest.files), diagnostic: log }
}

export function install(manifest, generated, engineDir, packages, output) {
  checkLayout(manifest.files)
  const roots = { reproduction: physical(generated), engine: physical(engineDir), faf: physical(packages) }
  const target = physical(output, 'new')
  separate(spec, ...Object.values(roots), target)
  inspect(roots.reproduction, manifest.files.filter(f => f.source === 'reproduction'), false)
  using stage = mkdtempDisposableSync(join(dirname(target), '.install-'))
  const tree = join(stage.path, 'tree')
  mkdirSync(tree)
  const dirs = new Set()
  for (const entry of manifest.files) {
    const from = roots[entry.source]
    let source = join(from, entry.path)
    if (entry.source !== 'reproduction') {
      source = physical(join(from, entry.reference), 'file')
      assert(source === join(from, entry.reference), 'Input name differs ' + entry.reference)
      match(source, entry)
    }
    const file = join(tree, entry.path)
    const dir = dirname(file)
    if (!dirs.has(dir)) {
      mkdirSync(dir, { recursive: true })
      dirs.add(dir)
    }
    copyFileSync(source, file, constants.COPYFILE_EXCL)
  }
  writeFileSync(join(tree, 'manifest.json'), json(manifest), { flag: 'wx' })
  const summary = verify(manifest, tree, false)
  absent(target)
  renameSync(tree, target)
  return summary
}

const controls = new Map([
  ['train', ['D07/train.steps', '1050', '82ae755713b6872cce0dcdb27dfb92266307d43f2c1486be82a47093a6feeeb7']],
  ['finish', ['L02/finish.steps', '650', '3e7ea26c3908c8b26d7ee7ad8693d999db205fe12bee461fa99f7e3140b1683d']],
])

function environment(session) {
  const folders = {
    LOCALAPPDATA: 'profile/AppData/Local', APPDATA: 'profile/AppData/Roaming', USERPROFILE: 'profile', TEMP: 'temp', TMP: 'temp',
    SCFA_ONLINE_VAULT: 'vault', SCFA_SHADER_CACHE_DIR: 'shaders',
  }
  const env = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (!/^SCFA_/i.test(key) && !Object.hasOwn(folders, key.toUpperCase())) env[key] = value
  }
  for (const [key, dir] of Object.entries(folders)) env[key] = join(session, dir)
  return { env, directories: [...new Set([...Object.values(folders), 'cache', 'profile/Documents'])] }
}

export function launchPlan(manifest, mode, directory, output, ...values) {
  const live = mode === 'play' || mode === 'control'
  const hidden = mode === 'control' || mode === 'inspect'
  assert(live || mode === 'watch' || mode === 'inspect', 'Unknown launch mode')
  assert(mode === 'play' ? values.length <= 3 : values.length === 1, 'Wrong number of launch arguments')
  const tree = physical(directory)
  const session = physical(output, 'new')
  separate(tree, session, spec)
  const cwd = session
  const exe = join(tree, 'bin', 'main_x64.exe')
  const path = file => join(session, file)
  const prefs = 'Field-' + randomUUID() + '.prefs'
  const args = [
    '/init', join(tree, 'init.lua'), '/prefs', prefs, '/cachedir', path('cache'), '/log', path('game.log'),
    '/nosound', '/notelemetry', '/nobugreport', '/nosteam',
  ]
  if (mode !== 'inspect') args.push('/profile', 'West', '/windowed', '1280', '800', '/d3d12', '/nomovie')
  let steps, input
  const recording = path('game.scfareplay')
  if (live) {
    const [id = 'relay_plain', faction = '1', seed = '173'] = mode === 'play' ? values : []
    const field = manifest.scenarios.find(f => f.id === id)
    assert(field, 'Unknown field')
    assert(/^[1-4]$/.test(faction), 'Invalid faction')
    assert(/^[1-9][0-9]{0,9}$/.test(seed) && Number(seed) <= 2147483647, 'Invalid seed')
    args.push('/map', field.scenarioFile, '/faction', faction, '/seed', seed, '/savereplay', recording)
    if (mode === 'control') {
      const control = controls.get(values[0])
      assert(control, 'Unknown control')
      const [file, ceiling, sha256] = control
      steps = pinned('reference/fixtures/' + file, sha256)
      args.push('/testinput', path('control.steps'), '/exitattick', ceiling)
    }
  } else {
    const replay = physical(values[0], 'file')
    separate(tree, session, spec, replay)
    assert(basename(replay).endsWith('.scfareplay') && basename(replay) !== '.scfareplay', 'Invalid recording')
    input = { path: replay, ...identity(replay) }
    if (mode === 'watch') args.push('/replay', replay)
    else args.unshift('/replaykeyframes', '--replay', replay, '--focus', '0', '--bot-obs', path('view.jsonl'),
      '--bot-obs-every', '1', '--disk-trace', path('access.txt'), '--blueprint-order', path('ordinals.txt'),
      '--digests', path('digests.txt'), '--state-digests', path('state.txt'))
  }
  const { env, directories } = environment(session)
  return { mode, tree, session, recording, input, steps, directories, exe, args,
    options: { cwd, env, shell: false, windowsHide: hidden, timeout: hidden ? 600000 : 0 } }
}

function start({ session, exe, args, options }) {
  const logs = []
  try {
    if (options.windowsHide) {
      for (const name of ['stdout.txt', 'stderr.txt']) logs.push(openSync(join(session, name), 'wx'))
    }
    const stdio = logs.length ? ['ignore', ...logs] : 'inherit'
    return spawnSync(exe, args, { ...options, stdio })
  } finally {
    for (const fd of logs) closeSync(fd)
  }
}

export function waitForStart() {
  for (const fd of [0, 1]) {
    const info = fstatSync(fd)
    // Windows Node pipes report S_IFIFO even when isFIFO() returns false.
    assert((info.mode & constants.S_IFMT) === constants.S_IFIFO || info.isSocket(), 'Expected private launch pipes')
  }
  const ready = Buffer.from('READY\n')
  assert.equal(writeSync(1, ready), ready.length, 'Could not announce readiness')
  const token = Buffer.from('START\n')
  const reply = Buffer.alloc(token.length + 1)
  let size = 0
  for (;;) {
    const n = readSync(0, reply, size, reply.length - size, null)
    if (!n) break
    size += n
    assert(reply.subarray(0, size).equals(token.subarray(0, size)), 'Invalid launch acknowledgement')
  }
  assert.equal(size, token.length, 'Launch cancelled')
}

function launch(manifest, plan) {
  assert(process.platform === 'win32' && process.arch === 'x64', 'The desktop needs Windows x64')
  const { mode, tree, session, recording, input, steps, directories, exe, args, options } = plan
  const before = verify(manifest, tree)
  mkdirSync(session)
  const save = (file, text) => writeFileSync(join(session, file), text, { flag: 'wx' })
  const result = { status: null }
  try {
    for (const dir of directories) {
      const path = join(session, dir)
      mkdirSync(path, { recursive: true })
      plain(path, 'directory')
    }
    if (steps) save('control.steps', steps)
    if (input) match(input.path, input)
    save('request.json', json({
      before, mode, exe, args, cwd: options.cwd, hidden: options.windowsHide,
      timeout: options.timeout, input, steps: steps && digest(steps),
    }))
    if (mode === 'staged') waitForStart()
    const child = start(plan)
    result.status = child.status
    result.signal = child.signal
    if (child.error) result.error = child.error.message
    if (child.status !== 0 || child.error) process.exitCode = child.status || 1
    result.after = verify(manifest, tree)
    if (input) {
      result.input = identity(input.path)
      assert.equal(result.input.sha256, input.sha256, 'Recording changed during playback')
      absent(recording)
    } else if (child.status === 0 || lstatSync(recording, { throwIfNoEntry: false })) {
      result.recording = identity(recording)
    }
    if (child.error) throw child.error
    assert(child.status === 0, 'Native process failed with status ' + child.status)
  } catch (error) {
    result.failure = error.message
    throw error
  } finally {
    save('result.json', json(result))
  }
  return result
}

function main(mode, ...args) {
  const manifest = catalog()
  if (mode === 'install') {
    assert.equal(args.length, 4, 'Expected generated, engine, FAF and output folders')
    return install(manifest, ...args)
  }
  if (mode === 'list' || mode === 'check') {
    assert.equal(args.length, 1, 'Expected just the installed folder')
    const summary = verify(manifest, args[0])
    return mode === 'list' ? manifest.scenarios.map(({ id, title, slots }) => ({ id, title, slots })) : summary
  }
  return launch(manifest, launchPlan(manifest, mode, ...args))
}

export { launch, physical, pinned, separate, table }

if (import.meta.main) {
  try {
    process.stdout.write(json(main(...process.argv.slice(2))))
  } catch (error) {
    console.error(error.message)
    process.exitCode ||= 1
  }
}
