import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { syrtis132Pins } from '../tools/neroxis-field.mjs'

const path = name => new URL('../spec/reference/fixtures/' + name, import.meta.url)
const text = file => readFileSync(path('T757/' + file), 'utf8').replaceAll('\r\n', '\n')
const trials = table(path('T757/trials.tsv'))
const rows = file => table(path('T757/' + file + '.tsv'))
const roles = ['host', 'guest']
const hex = /^[a-f0-9]{64}$/
const word = s => {
  assert.match(s, /^[a-f0-9]{8}$/)
  const value = Buffer.from(s, 'hex').readFloatBE()
  assert(Number.isFinite(value))
  return value
}
const vector = s => s.split(' ').map(word)
const unique = (list, key) => new Set(list.map(row => row[key])).size
const pick = (list, id) => list.filter(r => r.id === id)

test('T757 excludes the failed pilot and keeps the short exit control separate', () => {
  const pilot = JSON.parse(text('pilot.json'))
  assert.equal(pilot.qualified, false)
  for (const key of ['host', 'guest', 'commands', 'observation']) assert.match(pilot[key], hex)
  for (const r of rows('recordings')) assert(![pilot.host, pilot.guest].includes(r.sha256))
  const source = table(path('T746/recordings.tsv')).find(r => r.id === 'm51' && r.writer === 'host')
  assert.deepEqual([pilot.control.source, pilot.control.score, pilot.control.exit], [source.sha256, true, 0])
  assert.equal(hash('sha256', text('replay.steps')), '7259892ccfbc14afe8803248842fedf2eb38d9f2f7ad0107b861d6a399f5310d')
  assert.equal(hash('sha256', text('observe.lua')), 'f83cfc0a16918f681d34351197af942d69b2c109d3e8d41f1b921be1182f2855')
})

test('T757 binds each Player role to the actual provider, scripts and two native recordings', () => {
  const files = rows('recordings')
  const live = rows('desktop')
  const inputs = table(path('T746/inputs.tsv'))
  const exe = inputs.find(r => r.input === 'main_x64.exe').required_sha256
  assert.equal(inputs.find(r => r.input === 'manifest.json').required_sha256, syrtis132Pins.player)
  assert.deepEqual(trials.map(r => [r.id, r.player, r.logged]), [
    ['m03', 'host', 'true'], ['m02', 'guest', 'true'], ['m51', 'host', 'false'], ['m52', 'guest', 'false'],
  ])
  assert.equal(unique(trials, 'seed'), 4)
  assert.equal(unique(files, 'sha256'), 8)
  assert.equal(live.length, 8)
  for (const { id, player, logged, liveBytes, commandsSha256, end, advances } of trials) {
    assert.match(commandsSha256, hex)
    assert.equal(+liveBytes > 0, logged === 'true')
    assert(+end > 0 && +end < 6000 && +advances >= +end && +advances <= +end + 98)
    const pair = pick(files, id)
    assert.deepEqual(pair.map(r => r.writer), roles)
    for (const r of pair) {
      assert.equal(r.executable, exe)
      assert.equal(r.bind, '127.0.0.1')
      for (const key of ['sha256', 'headerSha256', 'init']) assert.match(r[key], hex)
      const run = live.find(s => s.id === id && s.seat === r.writer)
      assert.equal(run.build, player === run.seat ? 'player' : 'original')
      const script = text('live.steps')
        .replace('{delay}', run.build === 'player' ? '10500' : '8600')
        .replace('{camera}', run.seat === 'host' ? '516,36.921875,557' : '530,36.953125,557')
      assert.equal(hash('sha256', script), run.script)
      assert.deepEqual([run.score, +run.exit], ['true', 0])
      for (const key of ['log', 'launch']) assert.match(run[key], hex)
    }
  }
})

test('T757 tracks both moves, closing distance, health decreases and result order by army', () => {
  const moves = rows('moves')
  const samples = rows('samples')
  const damage = rows('timeline')
  const events = rows('events')
  assert.equal(moves.length, 8)
  for (const trial of trials) {
    const result = pick(events, trial.id)
    assert.deepEqual(result.map(r => +r.index), [0, 1])
    assert.deepEqual(result.map(r => +r.army).sort(), [1, 2])
    assert(+result[0].beat <= +result[1].beat && +result[1].beat <= +trial.end)
    assert.deepEqual(pick(moves, trial.id).map(m => +m.source).sort(), [0, 1])
    for (const r of pick(moves, trial.id)) {
      assert.equal(+r.entity, +r.source << 20)
      const target = vector(r.xyz)
      const distance = ([x, , z]) => Math.hypot(x - target[0], z - target[2])
      assert(distance([+r.source ? 530 : 516, 0, 557]) <= 3)
      const points = pick(samples, r.id).filter(t => t.source === r.source)
      const point = name => points.find(t => t.event === name)
      assert.equal(+point('start').tick, +r.move - 12)
      assert.equal(+point('first').tick, +r.first)
      assert.equal(+point('closest').tick, +r.closest)
      assert.equal(+point('hit').tick, +r.damage)
      assert(+r.move < +r.first && +r.first < +r.damage)
      assert(distance(vector(point('closest').xyz)) < distance(vector(point('start').xyz)))
      for (const p of points) {
        assert.equal(vector(p.xyz).length, 3)
        assert(Math.abs(Math.hypot(...vector(p.wxyz)) - 1) < 0.0001)
      }
      const drops = pick(damage, r.id).filter(t => t.source === r.source)
      assert.equal(drops.length, +r.reductions)
      assert.deepEqual([drops[0].tick, drops[0].next], [r.damage, point('hit').health])
      assert(drops.every((t, i) => word(t.previous) > word(t.next) && (!i || +t.tick > +drops[i - 1].tick)))
      const army = result.find(t => +t.army === +r.source + 1)
      if (army.result === 'defeat -10') {
        assert.equal(point('loss').tick, r.loss)
        assert.equal(word(point('loss').health), 0)
        assert(+r.loss > +r.damage && +r.loss <= +army.beat && +r.absent > +r.loss)
      } else {
        assert.equal(army.result, 'victory 10')
        assert.equal(r.loss, '-')
      }
    }
  }
})

test('T757 checks the complete scheduled reports and three pairs of readers per writer', () => {
  const orders = rows('moves')
  const allChecks = rows('checks')
  const clean = rows('readers')
  const installed = rows('installed')
  const files = rows('recordings')
  const exe = table(path('T746/inputs.tsv')).find(r => r.input === 'headless_x64.exe').required_sha256
  assert.equal(clean.length, 16)
  assert.equal(installed.length, 16)
  const streams = ['state', 'reports', 'sync', 'lanes', 'registry']
  for (const t of trials) {
    const reports = pick(allChecks, t.id)
    assert.equal(reports.length, Math.floor(+t.end / 50) + 1)
    assert.equal(reports.length, +t.checks)
    for (const [i, row] of reports.entries()) {
      assert.equal(+row.beat, 50 * i)
      assert.match(row.digest, /^[a-f0-9]{32}$/)
      for (const seat of roles) {
        const n = +row[seat]
        assert(n >= +row.beat && n < +row.beat + 128 && n < +t.advances)
      }
    }
    const digest = hash('sha256', reports.map(r => r.beat + ' ' + r.digest + '\r\n').join(''))
    const prev = pick(clean, t.id)
    assert.equal(prev.length, +t.readers)
    assert.equal(unique(prev, 'trace'), 1)
    for (const role of roles) {
      const source = pick(files, t.id).find(r => r.writer === role)
      const captures = prev.filter(a => a.writer === role)
      const reads = pick(installed, t.id).filter(r => r.writer === role)
      assert.deepEqual(captures.map(a => a.profile), ['original', 'player'])
      assert.deepEqual(reads.map(r => r.reader), ['player', 'independent'])
      for (const a of captures) {
        assert.deepEqual([a.reader, a.pre, a.post, +a.observed], [exe, source.sha256, source.sha256, 2 * (+t.end + 1)])
        assert.deepEqual([+a.errors, +a.desync], [0, 0])
        assert.match(a.trace, hex)
      }
      for (const r of reads) {
        assert.deepEqual([r.role, r.recording, r.commands, r.manifest],
          [t.player, source.sha256, t.commandsSha256, syrtis132Pins[r.reader]])
        assert.deepEqual([+r.orders, +r.end], [2, +t.end])
        assert.deepEqual([r.move, r.move2], pick(orders, t.id).map(m => m.move))
      }
      for (const r of [...captures, ...reads]) {
        assert.deepEqual([+r.states, +r.checks, r.reports], [+t.end + 3, +t.checks, digest])
        for (const key of streams) {
          assert.match(r[key], hex)
          assert.equal(r[key], prev[0][key])
        }
      }
    }
  }
})

test('T757 both observers on each live desktop saw both results in order, then game end', () => {
  const notices = rows('observers')
  const events = rows('events')
  assert.equal(notices.length, 48)
  for (const { id } of trials) for (const seat of roles) for (const name of ['North', 'South']) {
    const seen = pick(notices, id).filter(r => r.seat === seat && r.observer === name)
    assert.deepEqual(seen.map(r => [r.type, r.army, r.result]), [
      ...pick(events, id).map(r => ['GameResult', r.army, r.result]), ['GameEnded', '-', '-'],
    ])
    assert(+seen[0].line < +seen[1].line && +seen[1].line < +seen[2].line)
  }
})
