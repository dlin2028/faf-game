import assert from 'node:assert/strict'
import test from 'node:test'
import { auditRegistry } from '../tools/access.mjs'
import { inputList, readTable } from '../tools/runtime.mjs'
import { behavior, compare, observations, playback, samples, trialAccess } from '../tools/construction-evidence.mjs'

test('sample lanes require complete consecutive schedules with no surplus', () => {
  const digest = 'ABCDEF0123456789'.repeat(2)
  const rows = '0 ' + digest + '\r\n50 ' + digest
  assert.deepEqual(samples(rows, 51, 50), [digest.toLowerCase(), digest.toLowerCase()])
  for (const bad of ['', rows.slice(1), rows.slice(0, -1), rows.replace('50 ', '0 '),
    rows.replace('50 ', '49 '), rows.replace('50 ', '\n50 '), rows + '\n100 ' + digest]) {
    assert.throws(() => samples(bad, 51, 50))
  }
  assert.throws(() => samples('0 ' + digest, 1, 1))
  assert.throws(() => samples('0 ' + digest.slice(0, 16), 2, 1))
  assert.deepEqual(compare(['a','b'], ['a'], 50).first, { index: 50, expected: 'b', actual: null })
  assert.deepEqual(compare(['a'], ['a','c']).first, { index: 1, expected: null, actual: 'c' })
})

test('stopped playback needs an explicit clean verdict and the whole replay tail', () => {
  const summary = [
    '[headless] loaded in 1.0s: 4 armies, focus -1',
    '[headless] beats=105 last-beat=104 game-over=True desync-reports=0 digests=3 load=1.0s play=1.0s',
    '[headless] VERDICT ended=False mismatches=0 crash=False'
  ].join('\n')
  assert.equal(playback(summary, 4, 102), 105)
  for (const bad of ['', summary + '\n' + summary, summary.replace('ended=False','ended=True'),
    summary.replace('mismatches=0','mismatches=1'), summary.replace('focus -1','focus 0'),
    summary.replace('digests=3','digests=2'), summary + '\n[headless] GAME-ENDED beat 90']) {
    assert.throws(() => playback(bad, 4, 102))
  }
  assert.throws(() => playback(summary, 4, 101))
})

test('exclude only post-stop flow and reject empty logs or resumption', () => {
  const data = 'info: LAB|flow|90|1|0|0|-1|-1|0|0'
  const tail = data.replace('|90|','|91|')
  const log = data + '\n' + tail
  assert.deepEqual(observations(log, 90), { records: ['flow|90|1|0|0|-1|-1|0|0'], shutdown: 1 })
  for (const bad of ['', 'info: no output', tail, log + '\n' + data]) assert.throws(() => observations(bad, 90))
})

test('active orders require every eligibility, progress, usage and completion observation', () => {
  const lookup = name => readTable('fixtures/T06/' + name).filter(r => r.test === 'scout')
  const issues = lookup('orders').map(r => ['issue', 5, r.slot, r.creator, r.target, true, true].join('|'))
  const flow = lookup('flow').map(r => ['flow', r.tick, r.slot, r.targets, r.others,
    r.fraction === '-' ? -1 : r.fraction, r.hp === '-' ? -1 : r.hp, r.mass_usage, r.energy_usage].join('|'))
  const rows = issues.concat(flow)
  const result = behavior('scout', rows)
  assert.equal(result.sequence.first, null)
  assert.equal(result.timing.first, null)
  assert.equal(result.completed, 4)
  assert.deepEqual(result.firstFull, ['37','37','36','52'])
  const changed = rows.map(row => row.startsWith('flow|37|1|') ? row.replace('|1|0|1|', '|1|0|0.999|') : row)
  assert(behavior('scout', changed).timing.first)
  assert(behavior('scout', rows.slice(1)).byKind.issue.first)
  assert(behavior('scout', rows.slice(0, -1)).byKind.flow.first)
  assert(behavior('final1', ['menu|0|uel0001|Land|0|']).byKind.menu.first)
})

test('registry rejects an empty, truncated or corrupted ordinal list', () => {
  const rows = readTable('fixtures/T02/registry').map(r => r.ordinal + ' ' + r.identifier)
  assert.equal(auditRegistry(rows.join('\n')).registrations, 5334)
  for (const bad of ['', rows.slice(0, -1).join('\n'), rows.join('\n') + '\n0 unknown']) {
    assert.throws(() => auditRegistry(bad))
  }
})

test('private paths require exact physical evidence before projecting synthetic mounts',
  { skip: process.platform !== 'win32' }, () => {
    const root = 'c:\\installed'
    const base = 'c:\\cases\\final1'
    const replay = base + '\\result\\game.scfareplay'
    const toolDir = 'c:\\tools'
    const local = base + '\\local'
    const prop = 'content/props/defaultwreckage/defaultwreckage_prop.bp'
    const files = inputList().filter(f => f.source === 'faf')
    const rows = files.map(f => 'read ' + root + '\\' + f.path.replace('/', '\\') + '\\sample')
    files.push({ path: 'init.lua' }, { path: prop }, { path: 'content/body.scm', source: 'models' })
    const inputs = { 'init.lua': 'x', 'map/creationlab.scmap': 'x', 'map/creationlab_save.lua': 'x',
      'map/creationlab_script.lua': 'x', 'map/creationlab_scenario.lua': 'x' }
    rows.push('map ' + base + '\\init.lua', 'open ' + replay, 'read ' + toolDir + '\\scfa-lua.nx2\\manifest.txt',
      'map ' + local + '\\scfa-re\\scfa-1234567812345678\\scfa.nx2\\lua\\siminit.lua',
      'open ' + root + '\\' + prop.replaceAll('/', '\\'), 'map ' + root + '\\content\\body.scm',
      'map ' + base + '\\map\\creationlab.scmap', 'map ' + base + '\\map\\creationlab_save.lua',
      'map ' + base + '\\map\\creationlab_script.lua')
    const audit = trace => trialAccess(trace, { root, replay, toolDir, local, manifest: { files } }, base, inputs)
    const trace = rows.join('\n')
    assert.equal(audit(trace).models, 1)
    for (const bad of ['', trace.replace(base + '\\init.lua', root + '\\init.lua'),
      trace.replace('\\lua.nx2\\', '\\lua.nx2x\\'), rows.slice(0, -1).join('\n'),
      trace + '\nmap ' + root + '\\content\\maps\\creationlab\\creationlab.scmap',
      trace + '\nread c:\\other\\file', trace.replace('\\map\\creationlab.scmap', '\\map\\..\\map\\creationlab.scmap')]) {
      assert.throws(() => audit(bad))
    }
  })
