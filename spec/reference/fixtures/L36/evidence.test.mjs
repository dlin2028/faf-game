import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const table = file => records(readFileSync(new URL(file, import.meta.url), 'utf8'))
const rooms = table('rooms.tsv')
const pairs = table('../L39/pairs.tsv')
const reports = table('../L39/reports.tsv')

test('the first custom room stopped before both sets of launch and result events', () => {
  assert.deepEqual(rooms.map(r => r.article), ['a010', 'a011', 'a012'])
  for (const [i, r] of rooms.entries()) {
    assert.equal(r.waitFor, i ? 'GameFull' : 'EstablishedPeer')
    assert.deepEqual([+r.ready, +r.armies, +r.launches, +r.ends], i ? [1, 2, 2, 2] : [0, 0, 0, 0])
    assert.deepEqual([+r.options, +r.playerUpdates], [35, i ? 35 : 20])
    const transmitted = 5
    const idleLobbyFull = 3 * 2
    const clearsAndDisconnect = 2 + 1
    const launchThroughEnd = 6 * +r.ends
    assert.equal(+r.hostFrames + +r.guestFrames,
      transmitted + idleLobbyFull + clearsAndDisconnect + +r.options + +r.playerUpdates + launchThroughEnd)
    assert.equal(+r.guestFrames, i ? 11 : 5)
  }
  assert.deepEqual([rooms[0].moveAdded, rooms[0].moveReleased], ['-', '-'])
  assert(!pairs.some(p => p.article === rooms[0].article))
})

test('the move appears in the next reader update and each game has two copies of every report', () => {
  for (const r of rooms.slice(1)) {
    const p = pairs.find(p => p.article === r.article)
    assert.equal(+r.moveAdded, +p.move + 1)
    assert.equal(+r.moveReleased, +r.moveAdded + 37)
    assert(+r.moveReleased < +p.toggle)
    const checks = reports.filter(s => s.article === r.article)
    assert.deepEqual(checks.map(s => +s.beat), [0, 50, 100, 150, 200, 250, 300])
    assert.equal(+p.reports, checks.length * 2)
    for (const s of checks) {
      assert.equal(s.prior0, s.beat)
      const late = +s.beat >= (r.article === 'a011' ? 100 : 300)
      assert.equal(+s.prior1 - +s.beat, Number(late))
    }
  }
})
