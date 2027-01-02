import assert from 'node:assert/strict'
import test from 'node:test'
import { combatFiles, checkFiringPaths, checkMixedCombat } from './helpers/mixed-combat.mjs'

const data = combatFiles('T764')
const games = data.read('games')

test('T764 binds the single approach to the issuing seat and all eight installed reads', () => {
  assert.deepEqual(games.map(g => [g.id, g.player, g.mode, g.move, g.end]), [
    ['m01', 'host', 'syrtis-approach', '143', '5531'],
    ['m03', 'guest', 'syrtis-approach', '143', '5535'],
  ])
  checkMixedCombat(data, games)
  for (const g of games) {
    for (const w of data.rows('writers', g)) assert.equal(+w.imageLoads, w.role === g.player ? 2 : 0)
    for (const result of data.rows('outcomes', g)) {
      assert.equal(result.result, 'defeat -10')
      assert.equal(+result.beat, +g.end - 30)
    }
  }
})

test('T764 separates both automatic gun paths from movement, first damage and death', () => {
  assert.equal(data.read('launches').length, 488)
  assert.equal(data.read('samples').length, 18)
  for (const g of games) {
    checkFiringPaths(data, g)
    const first = g.id === 'm01' ? 4261 : 4267
    for (const t of data.rows('tracks', g)) {
      assert.deepEqual([+t.changes, +t.calls, +t.shots, +t.firstBirth, +t.received, +t.firstDamageDealt],
        [0, 122, 122, first, first + 7, first + 7])
      assert.deepEqual([+t.death, +t.cutoff, +t.loss], [first + 1214, first + 1214, first + 1215])
      assert.equal(+t.states, +t.loss - 1)
      assert.equal(t.first, t.move === '-' ? '-' : '152')
      const poses = data.rows('samples', g).filter(p => p.source === t.source)
      const losing = poses.find(p => p.name === 'loss')
      assert.deepEqual([losing.tick, losing.health, losing.dead], [t.loss, '00000000', 'true'])
      if (t.move === '-') assert.equal(poses.find(p => p.name === 'furthest').xyz, poses[0].xyz)
    }
  }
})
