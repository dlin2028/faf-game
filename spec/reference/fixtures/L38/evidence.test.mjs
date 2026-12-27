import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {records} from '../../audit.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const {inputs, recording, trace, sharedControls, helpers, liveFailures} = JSON.parse(read('observation.json'))
const logs = records(read('logs.tsv'))
const reports = records(read('reports.tsv'))
const trials = Array.from({length:10}, (_, i) => 'd' + String(i + 1).padStart(3, '0'))
const sha256 = /^[a-f0-9]{64}$/

test('the method and diagnostic inputs reproduce both launch and shield variants', () => {
  const digest = text => createHash('sha256').update(text.replaceAll('\r\n', '\n')).digest('hex')
  const sandbox = read('alert.lua')
  const idle = read('relay_alert_script.lua')
  assert.equal(digest(read('method.md')), inputs.method)
  assert.equal(digest(read('relay_alert_scenario.lua')), inputs.descriptor)
  assert.equal(digest(sandbox), inputs.sandboxLaunch)
  assert.equal(digest(sandbox.replace("Victory = 'sandbox'", "Victory = 'demoralization'")), inputs.defaultLaunch)
  assert.equal(digest(idle), inputs.idleScript)
  assert.equal(digest(idle.replace('local createShield = false', 'local createShield = true')), inputs.shieldScript)
})

function samples(shield, focus) {
  let energy = 0
  return Array.from({length:651}, (_, tick) => {
    const active = shield && tick >= 100 && tick < 500
    const actor = active ? 'ueb4202|Land|72.5|16|128.5|1|200' : '-|-|-|-|-|-|-'
    const income = tick < 2 ? 0 : tick === 3 ? 3902 : 2
    const draw = shield && tick > 100 && tick <= 500 ? 20 : 0
    energy = Math.min(4000, Math.max(0, energy + income - draw))
    const mass = tick < 2 ? 0 : tick === 2 ? 0.100000001 : 650
    const economy = [energy, income, draw, draw, mass, 0].join('|')
    const line = [tick, focus, 'uel0001', 0, actor, economy].join('|') + '\n'
    return {tick, actor, energy, mass, economy, line}
  })
}

test('the full sample sequence reproduces each digest with omissions confined to the two rejects', () => {
  const expected = trials.flatMap((id, i) => {
    const roles = i < 4 ? ['D08'] : i < 6 ? ['ordinary'] : ['playback', 'helper']
    return roles.map(role => [id, role, i >= 3 && i % 2 ? 'shield' : 'idle', i >= 6 ? trials[i - 4] : '-'])
  })
  assert.deepEqual(logs.map(r => [r.trial, r.role, r.condition, r.source]), expected)
  assert.equal(new Set(logs.map(r => r.log_sha256)).size, logs.length)
  for (const r of logs) {
    const live = r.source === '-'
    const stopped = r.trial === 'd001'
    const rejected = stopped || r.trial === 'd002'
    const focus = live ? 1 : -1
    const rows = samples(r.condition === 'shield', focus)
      .filter(({tick}) => !(rejected && tick === 1) && (!stopped || tick <= 84))
    assert.equal(r.focus, String(focus))
    assert.equal(r.samples, String(rows.length))
    assert.equal(r.done, stopped ? '0' : '1')
    assert.equal(r.exit, stopped ? '-1' : '0')
    assert.equal(r.exit_tick, stopped || r.role === 'helper' ? '-' : live ? '700' : '675')
    assert.match(r.log_sha256, sha256)
    assert.equal(r.samples_sha256, createHash('sha256').update(rows.map(s => s.line).join('')).digest('hex'))
  }
})

test('the actor and economy change one tick apart and the shield store stays empty through removal', () => {
  const idle = samples(false, 1)
  const shield = samples(true, 1)
  const difference = key => shield.filter((s, i) => s[key] !== idle[i][key]).map(s => s.tick)
  const range = (start, end) => Array.from({length:end - start + 1}, (_, i) => start + i)
  assert.deepEqual(difference('actor'), range(100, 499))
  assert.deepEqual(difference('economy'), range(101, 650))
  assert.deepEqual(difference('mass'), [])
  assert(idle.slice(99).every(s => s.energy === 4000))
  assert.deepEqual(shield.filter(s => !s.energy).map(s => s.tick), [0, 1, ...range(323, 500)])
  assert.deepEqual([99, 100, 101, 322, 501, 650].map(t => shield[t].energy), [4000, 4000, 3982, 4, 2, 300])
})

test('the host alert is distinct from menu failures, fallback attempts and preparation icons', () => {
  const short = '/game/resource-panel/alert-energy-panel_bmp.dds'
  const host = records(read('../L30/textures.tsv')).filter(r => r.load === short)
  assert.deepEqual(host.map(r => [r.lookup, r.live_host, r.live_guest]), [['/textures/ui/uef' + short, '1', '0']])
  const {rest, selected, over, selectedOver, paths, families} = helpers
  const icons = rest + selected + over + selectedOver
  assert.deepEqual([rest, selected, over, selectedOver], [614, 614, 614, 614])
  assert.equal(paths, families * 4)
  for (const role of JSON.parse(read('../L32/observation.json')).roles) {
    assert.equal(helpers.sequence, role.sequence)
    assert.deepEqual([families, paths, helpers.repeatedPaths, helpers.maxMultiplicity, icons],
      [role.helper.stems, role.helper.paths, role.helper.repeatedPaths, role.helper.max, role.helper.failed])
  }
  assert.equal(helpers.queueTick, 708)
  assert.match(liveFailures, sha256)
  for (const r of logs) {
    assert.deepEqual([r.alert_hits, r.pairs, r.unpaired, r.mismatches], ['0','0','0','0'])
    const shield = r.condition === 'shield'
    const counts = r.role === 'helper' ? [7, 0, 0, icons, paths, 0, icons]
      : r.role === 'playback' ? [7, 1, 0, 0, 0, shield ? 2 + 2 + 3 : 0, 0]
      : [8, 2, 20, 15 + 5 * 8, 20, shield ? 2 + 2 + 3 + 3 : 0, 0]
    assert.deepEqual([r.warnings, r.tracebacks, r.lookups, r.failures, r.paths, r.fallbacks, r.followups], counts.map(String))
  }
})

test('only the accepted D08 traces supply access totals and shared positive controls', () => {
  const {init, ...pins} = inputs
  assert.deepEqual(Object.keys(init), trials)
  assert.equal(new Set(Object.values(init)).size, 10)
  for (const pin of [...Object.values(init), ...Object.values(pins)]) assert.match(pin, sha256)
  assert(read('method.md').includes(inputs.observer))
  assert.notEqual(inputs.defaultLaunch, inputs.sandboxLaunch)
  assert.notEqual(inputs.idleScript, inputs.shieldScript)
  assert.deepEqual(Object.keys(trace), trials.slice(0, 4))
  for (const [id, t] of Object.entries(trace)) {
    assert.match(t.sha256, sha256)
    assert.match(t.generated, sha256)
    assert.equal(t.inputs, 1 + 181 + 6)
    assert.equal(t.partial, id === 'd001')
    assert.equal(t.afterReceipt, !t.partial)
    if (id === 'd001' || id === 'd002') {
      assert.equal(t.lines, undefined)
      continue
    }
    assert.equal(t.lines, t.stat + t.open + t.read + t.map + t.list + t.listed)
    assert.equal(t.data, t.open + t.read + t.map)
    assert.deepEqual([t.lines, t.data], id === 'd003' ? [30349, 12278] : [30426, 12318])
    assert.deepEqual([t.unassigned, t.alerts], [0, 0])
  }
  const mapped = [1, 0, 0, 1]
  assert.deepEqual(sharedControls, {
    init:[0, 0, 0, 1], launch:mapped, terrain:[1, 1, 0, 0], descriptor:mapped, save:mapped, script:mapped,
    panel:[2, 0, 0, 1], mass:[2, 0, 0, 1]
  })
})

test('source zero reports fit the recorded bytes and differ by condition from beat 100 onward', () => {
  const settings = JSON.parse(read('../T01/settings.json'))
  const victory = settings.options.find(o => o.key === 'Victory')
  assert.equal(settings.revision, 3840)
  assert.equal(victory.default, 'demoralization')
  assert(victory.values.includes('sandbox'))
  const {sha256:files, header, headerBytes, advances, bytes} = recording
  assert.match(header, sha256)
  assert.deepEqual(Object.keys(files), trials.slice(0, 6))
  for (const digest of Object.values(files)) assert.match(digest, sha256)
  assert.equal(new Set(Object.values(files)).size, 3)
  assert.equal(files.d002, files.d003)
  assert.equal(files.d003, files.d005)
  assert.equal(files.d004, files.d006)
  assert.deepEqual([headerBytes, advances, bytes, reports.length], [1682, 707, 7006, 15])
  assert.equal(recording.reports, reports.length)
  const selection = 4, resume = 3, customName = 23, advance = 7, report = 23
  let offset = headerBytes + selection
  for (const [i, r] of reports.entries()) {
    const beat = String(i * 50)
    assert.deepEqual([r.offset, r.source, r.prior_advances, r.reported_beat], [String(offset), '0', beat, beat])
    for (const value of [r.idle, r.shield]) assert.match(value, /^[a-f0-9]{32}$/)
    assert.equal(r.idle === r.shield, i < 2)
    offset += report + (i === 0 ? resume + customName : 0)
    offset += advance * (i === reports.length - 1 ? advances - i * 50 : 50)
  }
  assert.equal(offset, bytes)
})
