import { inspect } from './construction-evidence.mjs'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { constants, copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkedFile, distinct, hashFile, isWithin, sha256 } from './files.mjs'
import { engineCommit, gameRevision, inputList, mountFile, readTable, reference } from './runtime.mjs'

const terrainHash = 'c24808dd66bcfa4acd2e995470c341a4b8bb09722afc1bd3c97f2d40f2be2441'
const toolNames = ['headless_x64.exe','server_x64.exe','scfa-lua.nx2']
const scenarios = ['final1','final2','final3','final4','resource1','scout','scoutctrl',
  'wall','wallctrl','factory1','factoryctrl','mobile1','mobilectrl']
const save = (file, data) => writeFileSync(file, data, { flag: 'wx' })
const report = (file, data) => save(file, JSON.stringify(data, null, 2) + '\n')

function directory(path) {
  mkdirSync(path)
  return path
}

function prepare(build, root, out) {
  const init = readFileSync(checkedFile(root, 'init.lua'))
  assert.deepEqual(init, mountFile(), 'Unknown mount profile')
  const manifest = readFileSync(checkedFile(root, 'manifest.json'))
  const { files, engine, faf } = JSON.parse(manifest)
  assert.equal(engine, engineCommit)
  assert.equal(faf, gameRevision)
  distinct(files, 'path')
  const archives = inputList().filter(item => item.source === 'faf')
  assert.equal(files.filter(item => item.path.startsWith('packages/')).length, archives.length)
  for (const { path, sha256, bytes } of archives) {
    assert(files.some(f => f.path === path && f.sha256 === sha256 && f.bytes === bytes && f.source === 'faf'), path)
  }
  assert(files.some(f => f.path === 'init.lua' && f.sha256 === sha256(init)), 'Init identity differs')
  const toolDir = directory(join(out, 'tools'))
  const pins = readTable('fixtures/L02/builds')
  const tools = {}
  for (const name of toolNames) {
    const file = join(toolDir, name)
    copyFileSync(checkedFile(build, name), file, constants.COPYFILE_EXCL)
    const pin = pins.find(row => row.program === name)
    tools[name] = hashFile(file).sha256
    assert.equal(tools[name], pin?.sha256, 'Unapproved tool ' + name)
  }
  return { tools, engine, faf, manifestSha256: sha256(manifest), initSha256: sha256(init), node: process.version }
}

function run(executable, args, cwd) {
  const { SystemRoot, windir } = process.env
  const env = { SystemRoot, windir, USERPROFILE: directory(cwd), TEMP: cwd, TMP: cwd,
    LOCALAPPDATA: directory(join(cwd, 'local')), APPDATA: directory(join(cwd, 'app')),
    SCFA_ONLINE_VAULT: directory(join(cwd, 'vault')) }
  const result = spawnSync(executable, args, {
    cwd, env, windowsHide: true, stdio: ['ignore','pipe','pipe'], timeout: 120000, maxBuffer: 2 ** 25
  })
  const { status, signal, error } = result
  report(join(cwd, 'process.json'), { executable, args, status, signal, error: error?.message })
  save(join(cwd, 'stdout.txt'), result.stdout ?? '')
  save(join(cwd, 'stderr.txt'), result.stderr ?? '')
  if (error) throw error
  assert.equal(signal, null)
  assert.equal(status, 0, 'Failed child in ' + cwd)
}

function capture({ root, out }, { test, last_beat }) {
  const base = join(out, 'cases', test)
  const init = join(base, 'init.lua')
  const match = join(base, 'match.lua')
  const result = join(base, 'result')
  const recording = join(result, 'game.scfareplay')
  const template = mountFile().toString().replaceAll('InitFileDir', () => JSON.stringify(root.replaceAll('\\','/')))
  save(init, template.replace('path = {', 'path = {\n    { dir = InitFileDir .. "/map", mountpoint = "/maps/creationlab" },'))
  const inputs = {}
  for (const path of ['match.lua', 'init.lua', 'map/creationlab.scmap', 'map/creationlab_scenario.lua',
    'map/creationlab_script.lua', 'map/creationlab_save.lua']) {
    inputs[path] = hashFile(checkedFile(base, path)).sha256
  }
  assert.equal(inputs['map/creationlab.scmap'], terrainHash)
  function launch(name, args) {
    const cwd = join(base, name)
    run(join(out, 'tools', name + '_x64.exe'), [...args, '/init', init,
      '--digests', join(cwd, 'digests.txt'), '--state-digests', join(cwd, 'states.txt'),
      '/prefs', join(cwd, 'unused.prefs'), '/nosound', '/nosteam', '/notelemetry', '/nobugreport'], cwd)
  }
  launch('server', ['--match', match, '--out', result, '--speed', '10', '--stop-beat', last_beat])
  const replaySha256 = hashFile(checkedFile(result, 'game.scfareplay')).sha256
  report(join(base, 'identity.json'), { test, limit: Number(last_beat), inputs, replaySha256 })
  launch('headless', ['--replay', recording, '--focus', '-1', '--blueprint-order', join(base,'order.txt'),
    '--disk-trace', join(base, 'trace.txt'), '/log', join(base, 'reader.log')])
  assert.equal(hashFile(recording).sha256, replaySha256, 'Recording changed')
  for (const [path, digest] of Object.entries(inputs)) {
    assert.equal(hashFile(checkedFile(base, path)).sha256, digest, 'Changed input ' + path)
  }
}

function collect(root, build, out) {
  assert.equal(process.versions.node.split('.')[0], '24')
  assert.equal(process.platform, 'win32')
  for (const path of [root, build, out]) assert(/^[a-z]:\\[\x20-\x7e]+$/i.test(path), 'Use a local ASCII path')
  assert(!isWithin(root, out) && !isWithin(build, out), 'Separate tools, package and trial directories')
  const identity = prepare(build, root, directory(out))
  report(join(out, 'profile.json'), identity)
  const rows = readTable('fixtures/T06/runs').filter(row => row.test !== 'start1')
  assert.deepEqual(rows.map(row => row.test), scenarios)
  run(process.execPath, [join(reference, 'fixtures/T06/build-inputs.mjs'), join(out, 'cases')], join(out, 'generator'))
  const failures = {}
  for (const row of rows) {
    console.log('Running', row.test)
    try {
      capture({ root, out }, row)
    } catch (error) {
      failures[row.test] = error.message
      console.error(row.test, error.message)
    }
  }
  assert.equal(hashFile(join(root, 'manifest.json')).sha256, identity.manifestSha256)
  assert.equal(hashFile(join(root, 'init.lua')).sha256, identity.initSha256)
  for (const name of toolNames) assert.equal(hashFile(join(out, 'tools', name)).sha256, identity.tools[name])
  report(join(out, 'failures.json'), failures)
  return { identity, rows, failures }
}

function evaluate(root, out, { identity, rows, failures }) {
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json')))
  const results = []
  let status = Object.keys(failures).length ? 1 : 0
  for (const row of rows) {
    if (Object.hasOwn(failures, row.test)) continue
    try {
      const result = inspect({ root, out, manifest }, row)
      const { test, stream, stock, self, warnings } = result
      results.push(result)
      if (Object.values(self).some(lane => lane.first) || Object.values(warnings).some(log => !log.expectedFaults)) {
        status = 1
      } else if (stream.reports.first || stock.states.first || stock.checks.first ||
        stock.events.sequence.first || stock.events.timing?.first) {
        status ||= 2
      }
      const count = lane => lane.matched + '/' + lane.expected
      console.log(test, 'self states/checks/events', count(self.states), count(self.checks), count(self.events),
        'recorded reports', count(stream.reports), 'T06 states/checks/events',
        count(stock.states), count(stock.checks), count(stock.events.sequence))
    } catch (error) {
      failures[row.test] = error.message
      console.error(row.test, error.message)
      status = 1
    }
  }
  report(join(out, 'comparison.json'), { identity, results, failures, status })
  return status
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  if (args.length === 1 && args[0] === '--help') {
    console.log('node tools/construction.mjs INSTALLATION TOOL_DIRECTORY NEW_OUTPUT_DIRECTORY')
  } else {
    try {
      assert.equal(args.length, 3, 'Expected installation, tool directory and new output directory')
      const [root, build, out] = args.map(path => resolve(path))
      process.exitCode = evaluate(root, out, collect(root, build, out))
    } catch (error) {
      console.error(error.message)
      process.exitCode = 1
    }
  }
}
