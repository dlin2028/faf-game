import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { constants, copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { checkedFile, distinct, freshDirectory, hashFile, sha256 } from './files.mjs'
import { inspect, recording } from './combat-evidence.mjs'
import { samples } from './construction-evidence.mjs'
import { engineCommit, gameRevision, inputList, mountFile, prop, readTable, reference, validateScenarios } from './runtime.mjs'
import settings from '../spec/reference/fixtures/T01/settings.json' with { type: 'json' }

const defaults = Object.fromEntries(settings.options.map(item => [item.key, item.default]))
const tools = ['headless_x64.exe', 'server_x64.exe', 'scfa-lua.nx2']
const duel = 'content/maps/relay_plain.v0001/relay_plain'
const source = name => readFileSync(checkedFile(reference, 'fixtures/T11/' + name), 'utf8').replaceAll('\r\n', '\n')
const save = (file, data) => writeFileSync(file, data, { flag: 'wx' })
const report = (file, data) => save(file, JSON.stringify(data, null, 2) + '\n')
const directory = path => { mkdirSync(path); return path }

function lua(value) {
  if (typeof value !== 'object') return JSON.stringify(value)
  return '{' + Object.entries(value).map(([name, item]) =>
    '[' + (/^\d+$/.test(name) ? name : JSON.stringify(name)) + ']=' + lua(item)).join(',') + '}'
}

export function plan() {
  const trials = []
  for (const fixture of ['T11', 'T12']) {
    const table = label => readTable('fixtures/' + fixture + '/' + label)
    const pins = table('pins')
    distinct(pins, 'file')
    const pin = Object.fromEntries(pins.map(({ file, sha256 }) => [file, sha256]))
    for (const { id, shooter, target } of table('results')) {
      const action = id.slice(0, -1)
      const faction = Number(id.at(-1))
      const name = 'relay_station_' + action
      const stem = '/maps/' + name + '.v0001/' + name
      const position = ({ near: [128,16,135.5], short: [128,16,132], oblique: [134,16,134] })[action] ?? [128,16,136]
      const players = {}
      for (const i of [1, 2]) players[i] = {
        PlayerName: 'Seat' + i, Human: true, Civilian: false, OwnerID: '0', Faction: i === 1 ? faction : 1,
        Team: i + 1, StartSpot: i, Ready: true, PlayerColor: i, ArmyColor: i,
        MEAN: 1500, DEV: 500, PL: 1000, NG: 100, DIV: '', Country: '', Clan: '', BadMap: false
      }
      const options = { ...defaults, ScenarioFile: stem + '_scenario.lua' }
      const config = { GameMods: {}, Observers: {}, GameOptions: options, PlayerOptions: players }
      const match = 'MatchSeed=4165\nMatchConfig=' + lua(config) + '\n'
      const attack = action !== 'hold'
      const script = source('orders.lua').replace('local engage = false', 'local engage = ' + attack)
        .replace('{128, 16, 136}', '{' + position.join(', ') + '}')
      assert.equal(sha256(match), pin[id + '.match.lua'], id + ' match')
      assert.equal(sha256(script), pin[name + '_script.lua'], id + ' orders')
      trials.push({ id, fixture, shooter, target, faction, action, attack, name, stem, position,
        options, players, match, script, pin })
    }
  }
  assert.deepEqual(trials.map(t => t.id), ['hold1','hold2','hold3','hold4','attack1','attack2',
    'attack3','attack4','near1','short1','oblique1'])
  return trials
}

function observed(script) {
  const frames = source('frames.lua')
  assert.equal(sha256(frames), 'ea730029af3fa8ee71540cc5e4e916d10d226fc87a66d00f19c0d7b61a02f927')
  return frames + '\n' + script.replace('    shooter:SetFireState', "    pair('start', shooter, target)\n$&")
    .replace('        if engage then', "        pair('ordered', shooter, target)\n$&")
    .replace('IssueAttack({shooter}, target)', '$&\n            shots(shooter, target)')
}

function prepare(root, build, out, trials) {
  const init = readFileSync(checkedFile(root, 'init.lua'))
  assert.deepEqual(init, mountFile(), 'Unknown mount profile')
  const bytes = readFileSync(checkedFile(root, 'manifest.json'))
  const manifest = JSON.parse(bytes)
  const { files, engine, faf } = manifest
  assert.equal(engine, engineCommit)
  assert.equal(faf, gameRevision)
  validateScenarios(manifest.scenarios)
  distinct(files, 'path')
  const archives = inputList().filter(item => item.source === 'faf')
  const installed = new Map(files.map(item => [item.path, item]))
  assert.equal(files.filter(item => item.path.startsWith('packages/')).length, archives.length)
  assert.equal(installed.get('init.lua')?.sha256, sha256(init))
  for (const suffix of ['.scmap', '_scenario.lua', '_save.lua', '_script.lua']) {
    const path = duel + suffix
    const row = installed.get(path)
    assert.equal(row?.source, 'maps')
    assert.deepEqual(hashFile(checkedFile(root, path)), { bytes: row.bytes, sha256: row.sha256 })
  }
  const toolDir = directory(join(out, 'tools'))
  const builds = readTable('fixtures/L02/builds')
  const binaries = {}
  for (const name of tools) {
    const path = join(toolDir, name)
    copyFileSync(checkedFile(build, name), path, constants.COPYFILE_EXCL)
    binaries[name] = hashFile(path).sha256
    assert.equal(binaries[name], builds.find(r => r.program === name)?.sha256, name)
  }
  const models = {}
  for (const { pin, shooter, target, stem } of trials) {
    assert(!manifest.scenarios.some(s => s.scenarioFile.toLowerCase() === stem + '_scenario.lua'),
      'Private test map already registered')
    for (const { path, bytes, sha256 } of archives) {
      const row = installed.get(path)
      assert(row?.source === 'faf' && row.bytes === bytes && row.sha256 === sha256)
      assert.equal(sha256, pin[basename(path)])
    }
    assert.equal(installed.get('content/' + prop)?.sha256, pin[basename(prop)])
    for (const commander of [shooter, target]) {
      const model = installed.get('content/units/' + commander + '/' + commander + '_lod0.scm')
      assert.equal(model?.source, 'models')
      assert.match(model.sha256, /^[a-f0-9]{64}$/)
      models[commander] = model.sha256
    }
    for (const name of tools.slice(0, 2)) assert.equal(binaries[name], pin[name])
  }
  const identity = { node: process.version, engine, faf, manifestSha256: sha256(bytes), initSha256: sha256(init),
    binaries, declaredModels: models }
  report(join(out, 'profile.json'), identity)
  return { root, out, toolDir, manifest, identity }
}

function scenario(root, base, trial, diagnostic) {
  const { pin, stem, action, name, script } = trial
  const mount = directory(join(base, 'mount'))
  const input = suffix => readFileSync(checkedFile(root, duel + suffix))
  const descriptor = input('_scenario.lua').toString().replaceAll('relay_plain', name).replace('Relay Plain', 'Station ' + action)
  const files = { '.scmap': input('.scmap'), '_scenario.lua': descriptor, '_save.lua': input('_save.lua'),
    '_script.lua': diagnostic ? observed(script) : script }
  mkdirSync(dirname(join(mount, stem)), { recursive: true })
  const init = mountFile().toString().replaceAll('InitFileDir', () => JSON.stringify(root.replaceAll('\\', '/')))
    .replace(/^    .*"\/content".*$/m, '    { dir = InitFileDir .. "/mount", mountpoint = "/" },\n$&')
  const inputs = { 'init.lua': sha256(init) }
  save(join(base, 'init.lua'), init)
  for (const [suffix, bytes] of Object.entries(files)) {
    const path = 'mount' + stem + suffix
    inputs[path] = sha256(bytes)
    if (!diagnostic || suffix !== '_script.lua') assert.equal(inputs[path], pin[name + suffix], path)
    save(join(base, path), bytes)
  }
  return inputs
}

function run(binary, args, cwd, init) {
  const { SystemRoot, windir } = process.env
  const env = { SystemRoot, windir, USERPROFILE: directory(cwd), TEMP: cwd, TMP: cwd,
    LOCALAPPDATA: directory(join(cwd, 'local')), APPDATA: directory(join(cwd, 'app')),
    SCFA_ONLINE_VAULT: directory(join(cwd, 'vault')) }
  const command = [...args, '/init', init, '--digests', join(cwd, 'checks.txt'), '--state-digests', join(cwd, 'states.txt'),
    '/prefs', join(cwd, 'unused.prefs'), '/nosound', '/nosteam', '/notelemetry', '/nobugreport']
  const { status, signal, error, stdout, stderr } = spawnSync(binary, command, {
    cwd, env, windowsHide: true, stdio: ['ignore','pipe','pipe'], timeout: 120000, maxBuffer: 2 ** 25
  })
  report(join(cwd, 'process.json'), { binary, command, status, signal, error: error?.message })
  save(join(cwd, 'stdout.txt'), stdout ?? '')
  save(join(cwd, 'stderr.txt'), stderr ?? '')
  if (error) throw error
  assert.equal(signal, null)
  assert.equal(status, 0, 'Failed child in ' + cwd)
}

function capture({ root, out, toolDir }, trial) {
  const base = directory(join(out, trial.id))
  const init = join(base, 'init.lua')
  const match = join(base, 'match.lua')
  const result = join(base, 'result')
  const inputs = scenario(root, base, trial, false)
  save(match, trial.match)
  inputs['match.lua'] = trial.pin[trial.id + '.match.lua']
  if (trial.attack) {
    const extra = scenario(root, directory(join(base, 'observed')), trial, true)
    for (const [path, digest] of Object.entries(extra)) inputs['observed/' + path] = digest
  }
  function verify() {
    for (const [path, digest] of Object.entries(inputs)) assert.equal(hashFile(checkedFile(base, path)).sha256, digest)
  }
  verify()
  run(join(toolDir, 'server_x64.exe'), ['--match', match, '--out', result, '--speed', '10', '--stop-beat', '110'],
    join(base, 'server'), init)
  const replay = checkedFile(result, 'game.scfareplay')
  const identity = hashFile(replay)
  report(join(base, 'identity.json'), { inputs, recording: identity })
  const checks = samples(readFileSync(join(base, 'server/checks.txt'), 'utf8'), 111, 50)
  const stream = recording(readFileSync(replay), identity, trial, checks)
  function read(name) {
    verify()
    const cwd = join(base, name)
    const health = name === 'health'
    const args = ['--replay', replay, '--focus', health ? '1' : '-1', '--blueprint-order', join(cwd, 'order.txt'),
      '--disk-trace', join(cwd, 'trace.txt'), '/log', join(cwd, 'reader.log')]
    if (health) args.push('--bot-obs', join(cwd, 'health.jsonl'), '--bot-obs-every', '1')
    else args.push('--view-packets', '0', join(cwd, 'views.txt'), '--view-packets-entries', join(cwd, 'entries.txt'))
    assert.deepEqual(hashFile(replay), identity)
    run(join(toolDir, 'headless_x64.exe'), args, cwd, name === 'frames' ? join(base, 'observed/init.lua') : init)
    assert.deepEqual(hashFile(replay), identity)
  }
  read('reader')
  read('health')
  if (trial.attack) read('frames')
  verify()
  return { base, replay, inputs, stream, recording: identity }
}

function exercise(root, build, out) {
  assert.equal(process.versions.node.split('.')[0], '24')
  assert.equal(process.platform, 'win32')
  for (const path of [root, build, out]) assert(/^[a-z]:\\[\x20-\x7e]+$/i.test(path), 'Expected a local ASCII path')
  const trials = plan()
  const context = prepare(root, build, freshDirectory(out, [root, build]), trials)
  const { identity, toolDir } = context
  const results = []
  const failures = {}
  for (const trial of trials) {
    try {
      const captureData = capture(context, trial)
      const result = inspect(context, trial, captureData)
      assert.deepEqual(hashFile(captureData.replay), captureData.recording)
      results.push(result)
      const { id, differences, finalHp, hits, stream, status } = result
      const labels = Object.entries(differences).map(([key, value]) => key + '=' + value.matched + '/' + value.expected)
      console.log(id, 'status=' + status, ...labels, 'reports=' + stream.reports.matched + '/3',
        'lossBeats=' + (hits.map(h => h.beat).join(',') || '-'), 'hp110=' + finalHp)
    } catch (error) {
      failures[trial.id] = error.message
      console.error(trial.id, error.message)
    }
  }
  assert.equal(hashFile(join(root, 'manifest.json')).sha256, identity.manifestSha256)
  assert.equal(hashFile(join(root, 'init.lua')).sha256, identity.initSha256)
  for (const name of tools) assert.equal(hashFile(join(toolDir, name)).sha256, identity.binaries[name])
  const status = Object.keys(failures).length || results.some(r => r.status === 1) ? 1 : results.some(r => r.status === 2) ? 2 : 0
  report(join(out, 'comparison.json'), { identity, failures, results, status })
  return status
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const usage = 'node tools/combat.mjs INSTALLATION NATIVE_TOOLS_DIRECTORY NEW_RUN_DIRECTORY'
  if (args.length === 1 && args[0] === '--help') {
    console.log(usage + '\nUse a verified local installation. Package and model pins come from its manifest.' +
      '\nKeep the run directory private. See comparison.json for first differences and coverage.' +
      '\nExit 0 for a match, 2 for differences or incomplete reports, 1 for a failed trial.')
  } else {
    try {
      assert.equal(args.length, 3, usage)
      process.exitCode = exercise(...args.map(path => resolve(path)))
    } catch (error) {
      console.error(error.message)
      process.exitCode = 1
    }
  }
}
