import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'

const rows = name => table(new URL('../spec/reference/fixtures/T762/' + name + '.tsv', import.meta.url))
const games = rows('games')
const writers = rows('writers')
const readers = rows('readers')
const keys = rows('keys')
const checks = rows('checks')
const roles = ['host', 'guest']
const forGame = (list, id) => list.filter(r => r.id === id)

test('T762 records a Stop from each original seat and keeps the frame-only control negative', () => {
  assert.equal(keys.length, 12)
  assert.deepEqual(games.map(g => [g.id, g.player, g.view, g.move, g.stop]), [
    ['m01', 'host', 'view', '137', '139'],
    ['m03', 'guest', 'view', '137', '142'],
    ['m02', 'host', 'frame', '136', '-'],
  ])
  assert.equal(new Set(games.map(g => g.seed)).size, 3)
  for (const g of games) {
    const side = roles.indexOf(g.player)
    assert.equal(g.peer, roles[1 - side])
    assert.equal(+g.entity, side << 20)
    assert.equal(+g.moveId, side << 24)
    assert(+g.moveOffset > 0)
    assert.match(g.xyz, /^[0-9a-f]{8}( [0-9a-f]{8}){2}$/)
    assert.match(g.commands, /^[0-9a-f]{64}$/)
    const posted = forGame(keys, g.id)
    assert.deepEqual(posted.map(t => [+t.code, +t.message, +t.scan]),
      [[188, 256, 51], [188, 257, 51], [83, 256, 31], [83, 257, 31]])
    assert(posted.every((r, i) => r.view === g.view && r.peer === g.peer && +r.ms > (i ? +posted[i - 1].ms : 0)))
    if (g.view === 'view') {
      assert.equal(+g.stopEntity, (1 - side) << 20)
      assert.equal(+g.stopId, (1 - side) << 24)
      assert(+g.stopOffset > +g.moveOffset && +g.stop < +g.finish)
    } else {
      assert.deepEqual([g.stop, g.stopId, g.stopOffset, g.stopEntity], ['-', '-', '-', '-'])
    }
  }
})

test('T762 preserves all report pairs, both original recordings and the four readings per game', () => {
  assert.equal(writers.length, 6)
  assert.equal(readers.length, 12)
  assert.equal(checks.length, 27)
  assert.equal(new Set(writers.map(w => w.sha256)).size, 6)
  for (const g of games) {
    assert.deepEqual([g.revision, g.finish, g.defeat, g.victory, g.end, g.checks],
      ['3840', '277', '353', '405', '435', '9'])
    const schedule = forGame(checks, g.id)
    assert.equal(schedule.length, +g.checks)
    for (const [i, row] of schedule.entries()) {
      assert.equal(+row.beat, 50 * i)
      assert.match(row.digest, /^[0-9a-f]{32}$/)
      for (const role of roles) assert(+row[role] >= +row.beat && +row[role] <= +g.advances)
    }
    const set = forGame(readers, g.id)
    assert.equal(set.length, 4)
    for (const role of roles) {
      const w = writers.find(w => w.id === g.id && w.role === role)
      const peer = role === g.peer
      assert.deepEqual([w.app, w.bind, w.traces], peer ? ['x86', '0.0.0.0', '0'] : ['player', '127.0.0.1', '1'])
      assert.deepEqual([w.results, w.ends, w.score, w.warnings, w.errors, w.forced, w.exit],
        ['2', '1', '1', '7', '0', 'false', '0'])
      for (const profile of ['original', 'player']) {
        const r = set.find(t => t.writer === role && t.profile === profile)
        assert.equal(r.input, w.sha256)
        assert.equal(+r.live, +g.end + 1)
        assert.deepEqual([r.later, r.checks, r.warnings, r.traces, r.errors, r.desync], ['2', g.checks, '7', '1', '0', '0'])
        assert.match(r.access, /^[0-9a-f]{64}$/)
        for (const k of ['state', 'ticks', 'lanes', 'sync', 'registry']) {
          assert.match(r[k], /^[0-9a-f]{64}$/)
          assert.equal(r[k], set[0][k])
        }
      }
    }
  }
})
