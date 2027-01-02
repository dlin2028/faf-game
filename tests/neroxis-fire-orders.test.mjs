import assert from 'node:assert/strict'
import test from 'node:test'
import { combatFiles, checkFiringPaths, checkMixedCombat } from './helpers/mixed-combat.mjs'

const data = combatFiles('T766')
const idle = combatFiles('T764')
const games = data.read('games')
const firstShots = { m01: 4261, m03: 4267, m02: 4266, m04: 4267 }
const roles = ['host', 'guest']

test('T766 ties key delivery to the peer commander and each change in fire state', () => {
  assert.deepEqual(games.map(g => [g.id, g.player, g.mode, g.move, g.end]), [
    ['m01', 'host', 'syrtis-hold', '143', '5583'],
    ['m03', 'guest', 'syrtis-hold', '143', '5711'],
    ['m02', 'host', 'syrtis-restore', '144', '5535'],
    ['m04', 'guest', 'syrtis-restore', '143', '5535'],
  ])
  checkMixedCombat(data, games)
  assert.equal(data.read('keys').length, 28)
  assert.equal(data.read('actions').length, 10)
  for (const g of games) {
    const source = roles.indexOf(g.peer)
    const actions = data.rows('actions', g)
    const keys = data.rows('keys', g)
    const hold = g.mode === 'syrtis-hold'
    const expected = [['ReturnFire', 0], ['HoldFire', 1], ['HoldGround', 2]].slice(0, hold ? 2 : 3)
    assert.deepEqual(actions.map(a => [a.value, +a.state]), expected)
    assert.equal(keys.length, 2 * (actions.length + 1))
    for (const [i, k] of keys.entries()) {
      assert.equal(k.peer, g.peer)
      assert.deepEqual([+k.key, +k.message, +k.scan], [i < 2 ? 188 : 219, 256 + i % 2, i < 2 ? 51 : 26])
      if (i) assert(+k.ms > +keys[i - 1].ms)
    }
    const tracks = data.rows('tracks', g)
    assert.equal(+tracks[source].changes, actions.length)
    assert.equal(+tracks[1 - source].changes, 0)
    for (const [i, a] of actions.entries()) {
      assert.equal(a.key, 'SetFireState')
      assert.deepEqual([+a.n, +a.source, +a.entity], [i + 1, source, source << 20])
      assert(+a.offset > (i ? +actions[i - 1].offset : 0))
      assert(+a.priorAdvances > (i ? +actions[i - 1].priorAdvances : 0))
      assert.deepEqual([+a.tick, +a.delta], [+a.priorAdvances + 1, 1])
      assert(+a.tick < +tracks[1 - source].firstBirth)
    }
  }
})

test('T766 measures the effect of holding and restoring fire against each T764 idle control', () => {
  for (const g of games) {
    checkFiringPaths(data, g)
    const hold = g.mode === 'syrtis-hold'
    const control = idle.read('games').find(r => r.player === g.player)
    assert.equal(g.xyz, control.xyz)
    const tracks = data.rows('tracks', g)
    const source = roles.indexOf(g.peer)
    const peer = tracks[source]
    const player = tracks[1 - source]
    const baseline = idle.rows('tracks', control)
    const outcomes = data.rows('outcomes', g)
    for (const t of tracks) {
      const actor = +t.source
      const suppressed = hold && actor === source
      const shots = suppressed ? 0 : g.id === 'm03' ? 134 : +baseline[actor].shots
      if (shots && hold) assert.equal(t.firstBirth, baseline[actor].firstBirth)
      if (shots) assert.equal(+t.firstBirth, firstShots[g.id])
      assert.equal(+t.calls, shots)
      assert.equal(+t.shots, shots)
      const other = tracks[1 - actor]
      if (suppressed) {
        assert.equal(t.firstBirth, '-')
        assert.equal(t.firstDamageDealt, '-')
        assert(t.received !== '-' && +t.received < +t.cutoff)
        assert(other.received === '-' || +other.received >= +t.cutoff)
      } else {
        assert.equal(+t.firstDamageDealt, +t.firstBirth + 7)
        assert.equal(t.firstDamageDealt, other.received)
      }
      const result = outcomes.find(o => +o.army === actor + 1)
      assert.equal(result.result, hold && actor !== source ? 'victory 10' : 'defeat -10')
      if (result.result === 'defeat -10') {
        assert.equal(t.death, t.cutoff)
        assert.equal(+t.loss, +t.death + 1)
        assert.equal(+t.states, +t.death)
      }
    }
    assert.equal(+peer.changes, hold ? 2 : 3)
    assert.equal(player.cutoff, peer.cutoff)
    if (hold) {
      assert.equal(player.death, '-')
      assert.equal(+player.received, +peer.death + 1)
    } else assert.equal(peer.firstBirth, player.firstBirth)
    assert.equal(Math.max(...outcomes.map(r => +r.beat)), +g.end - 30)
    for (const shot of data.rows('launches', g)) {
      assert.equal(shot.state, '2')
      assert(+shot.tick < +peer.cutoff)
    }
  }
})
