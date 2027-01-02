import assert from 'node:assert/strict'
import { table } from '../../tools/differential/tables.mjs'

const fixture = path => table(new URL('../../spec/reference/fixtures/' + path + '.tsv', import.meta.url))
const digest = /^[0-9a-f]{64}$/
const roles = ['host', 'guest']

export function combatFiles(id) {
  const tables = new Map()
  const read = name => {
    if (!tables.has(name)) tables.set(name, fixture(id + '/' + name))
    return tables.get(name)
  }
  const rows = (name, g) => read(name).filter(r => r.id === g.id)
  return { read, rows }
}

export function checkMixedCombat(data, games) {
  const { read, rows } = data
  const pins = fixture('T688/inputs')
  const kits = fixture('T744/verification')
  const times = games.length * 2
  assert.equal(new Set(games.map(g => g.seed)).size, games.length)
  assert.equal(new Set(read('writers').map(r => r.sha256)).size, times)
  assert.equal(new Set(read('installed').map(r => r.receipt)).size, times)
  for (const [name, count] of [['writers', 2], ['readers', 4], ['signatures', 4], ['installed', 4], ['outcomes', 2]]) {
    assert.equal(read(name).length, count * games.length)
  }
  assert.equal(read('checks').length, games.reduce((n, g) => n + +g.checks, 0))
  for (const g of games) {
    const side = roles.indexOf(g.player)
    assert(side === 0 || side === 1)
    assert.equal(g.peer, roles[1 - side])
    assert.equal(g.revision, '3840')
    assert.equal(+g.entity, side << 20)
    assert.equal(+g.moveId, side << 24)
    assert(+g.offset > 0 && +g.move < +g.end)
    assert.match(g.commands, digest)
    assert.equal(+g.checks, 1 + Math.floor(+g.end / 50))
    assert(+g.end < 9000 && +g.end <= +g.advances && +g.advances <= +g.end + 98)
    const schedule = rows('checks', g)
    assert.equal(schedule.length, +g.checks)
    for (const [i, check] of schedule.entries()) {
      assert.equal(+check.beat, 50 * i)
      assert.match(check.digest, /^[0-9a-f]{32}$/)
      for (const role of roles) {
        assert(+check[role] >= +check.beat && +check[role] <= +g.advances)
        assert(+check[role] - +check.beat < 128)
      }
    }
    const outcomes = rows('outcomes', g)
    assert.deepEqual(outcomes.map(t => t.army).sort(), ['1', '2'])
    assert.deepEqual(outcomes.map(t => t.n), ['1', '2'])
    assert(outcomes.every(t => +t.beat <= +g.end))
    const clean = rows('readers', g)
    const probes = rows('signatures', g)
    for (const role of roles) {
      const w = rows('writers', g).find(t => t.role === role)
      const peer = g.peer === role
      const app = pins.find(p => peer ? p.scope === 'private' && p.input === 'ForgedAlliance.exe'
        : p.scope === 'Player' && p.input === 'main_x64.exe')
      assert.equal(w.pin, app.observed_sha256)
      assert.equal(w.pin, app.required_sha256)
      assert.deepEqual([w.app, w.bind, w.traces], peer ? ['x86', '0.0.0.0', '0'] : ['player', '127.0.0.1', '1'])
      assert.deepEqual([w.results, w.ends, w.score, w.forced, w.exit, w.errors, w.desync],
        ['2', '1', '1', 'false', '0', '0', '0'])
      for (const key of ['sha256', 'headerSha256', 'init']) assert.match(w[key], digest)
      for (const profile of ['original', 'player']) {
        const r = clean.find(t => t.profile === profile && t.writer === role)
        assert.equal(r.input, w.sha256)
        assert.deepEqual([+r.live, +r.later, r.checks, +r.errors, +r.desync], [+g.end + 1, 2, g.checks, 0, 0])
        for (const k of ['state', 'ticks', 'sync', 'lanes', 'registry']) {
          assert.match(r[k], digest)
          assert.equal(r[k], clean[0][k])
        }
        const p = probes.find(t => t.profile === profile && t.writer === role)
        assert.equal(+p.poses, +r.live * 2)
        for (const k of ['init', 'access', 'motion', 'fire']) assert.match(p[k], digest)
        for (const k of ['motion', 'fire']) assert.equal(p[k], probes[0][k])
        assert.equal(p.probe, '4a8f42dbd32936a41503041a76eea7c5f55b9a50ec85f5447f6cec858e931112')
      }
      const installed = rows('installed', g).filter(t => t.writer === role)
      assert.deepEqual(installed.map(r => r.reader), ['player', 'independent'])
      assert.equal(installed[0].receipt, installed[1].receipt)
      for (const r of installed) {
        assert.match(r.receipt, digest)
        assert.equal(r.manifest, kits.find(t => t.installation.toLowerCase() === 't744-' + r.reader).manifestSHA256)
        assert.deepEqual([r.role, r.orders, r.move, r.end, r.commands, r.recording, r.checks],
          [g.player, '1', g.move, g.end, g.commands, w.sha256, g.checks])
        assert.equal(+r.states, +g.end + 3)
        assert.equal(r.reports, clean[0].ticks)
        for (const k of ['state', 'lanes', 'registry', 'sync']) assert.equal(r[k], clean[0][k])
      }
    }
  }
}

export function checkFiringPaths(data, g) {
  const { rows } = data
  const tracks = rows('tracks', g)
  assert.deepEqual(tracks.map(t => t.source), ['0', '1'])
  for (const t of tracks) {
    const side = +t.source
    const player = roles[side] === g.player
    assert.equal(+t.entity, side << 20)
    assert.equal(t.move, player ? g.move : '-')
    if (player) assert(+t.first > +g.move && +t.first < +t.nearest)
    assert(+t.distance < 22 && +t.nearest < +t.cutoff)
    const deaths = rows('deaths', g).filter(r => r.source === t.source)
    assert.equal(deaths.length, t.death === '-' ? 0 : 1)
    if (deaths.length) {
      const d = deaths[0]
      const loss = rows('samples', g).find(r => r.source === t.source && r.name === 'loss')
      assert.deepEqual([d.tick, d.entity, +d.weapon, d.xyz], [t.death, t.entity, side ? 5 : 6, loss.xyz])
      assert.equal(+d.state, g.mode === 'syrtis-hold' && !player ? 1 : 2)
      assert.equal(+loss.tick, +d.tick + 1)
    }
    const calls = rows('launches', g).filter(l => l.source === t.source)
    assert.equal(calls.length, +t.calls)
    const live = calls.filter(c => +c.tick < +t.cutoff && c.projectile !== '-')
    assert.equal(live.length, +t.shots)
    assert.equal(live[0]?.tick ?? '-', t.firstBirth)
    for (const [i, c] of calls.entries()) {
      assert.deepEqual([c.weapon, c.slot, c.selector], side ? ['2', '22', 'Turret_Muzzle_02'] : ['1', '26', 'Right_Arm_Muzzle'])
      assert.equal(+c.n, i + 1)
      assert.match(c.forward, /^[0-9a-f]{8}( [0-9a-f]{8}){2}$/)
      if (c.projectile === '-') continue
      assert.equal(c.xyz, c.muzzle)
      assert.match(c.xyz, /^[0-9a-f]{8}( [0-9a-f]{8}){2}$/)
      assert.match(c.wxyz, /^[0-9a-f]{8}( [0-9a-f]{8}){3}$/)
      assert.match(c.velocity, /^[0-9a-f]{8}( [0-9a-f]{8}){2}$/)
    }
  }
}
