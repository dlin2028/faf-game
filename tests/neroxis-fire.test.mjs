import assert from 'node:assert/strict'
import test from 'node:test'
import { measureFiring } from '../tools/neroxis-fire.mjs'

function example(mode, player, blast = true) {
  const hold = mode === 'hold'
  const count = hold ? 2 : mode === 'restore' ? 3 : 0
  const changes = ['ReturnFire', 'HoldFire', 'HoldGround'].slice(0, count).map((value, i) => ({
    key: 'SetFireState', value, priorAdvances: 3 + i * 3, source: 1 - player, entity: (1 - player) << 20,
  }))
  const game = {
    producer: 'syrtis-' + mode, end: 23, role: player ? 'guest' : 'host', changes, order: null,
    moves: [{ source: player, entity: player << 20, position: [100, 0, 100], priorAdvances: 14 }],
  }
  const poses = [], calls = []
  const state = (t, i) => i === player ? 2 : [2, 0, 1, 2][changes.filter(c => c.priorAdvances < t).length]
  for (let tick = 1; tick <= 24; tick++) {
    for (const source of [0, 1]) {
      const id = source << 20
      const unit = source === 0 ? 'uel0001' : 'url0001'
      const x = source === player ? tick < 15 ? 60 : 100 : 120
      const protectedSeat = hold && source === player
      const hp = protectedSeat ? tick >= 21 && blast ? 50 : 100 : tick >= 21 ? 0 : tick >= 18 ? 90 : 100
      poses.push([tick, id, unit, x, 0, 100, 1, 0, 0, 0, hp, hp ? 0 : 1].join('|'))
      if (tick === 1) calls.push([tick, 'watch', id, source + 1, source ? 22 : 26].join('|'))
      if (hp) calls.push([tick, 'state', id, state(tick, source)].join('|'))
      if (tick === 17 && (!hold || source === player)) {
        const selector = source ? 'Turret_Muzzle_02' : 'Right_Arm_Muzzle'
        calls.push([tick, 'call', id, 1, source + 1, selector, 2, x, 1, 100, 1, 0, 0].join('|'))
        calls.push([tick, 'birth', id, 1, 75 + source, x, 1, 100, 1, 0, 0, 0, 0, 0, 0].join('|'))
      }
      if (tick === 20 && !protectedSeat) calls.push([tick, 'death', id, state(tick, source), x, 0, 100].join('|'))
    }
  }
  return [game, poses, calls]
}

test('T766 counts only normal pre-death births and preserves signed launch values', () => {
  for (const player of [0, 1]) for (const mode of ['approach', 'hold', 'restore']) {
    const [game, poses, calls] = example(mode, player)
    const { tracks, cutoff, digest } = measureFiring(game, poses, calls)
    assert.equal(cutoff, 20)
    const regular = { shots: 1, first: 17, damage: 18 }
    assert.deepEqual(tracks[player].beforeDeath, regular)
    assert.deepEqual(tracks[1 - player].beforeDeath, mode === 'hold'
      ? { shots: 0, first: null, damage: null } : regular)
    assert.deepEqual(tracks[1 - player].transitions.slice(1).map(t => t.offset), game.changes.map(() => 1))
    const signed = calls.map(s => s.includes('|birth|') ? s.slice(0, -1) + '-0' : s)
    const next = measureFiring(game, poses, signed)
    assert.notEqual(next.digest, digest)
    assert(Object.is(next.tracks[player].calls[0].birth.velocity[2], -0))
  }
  const noBlast = measureFiring(...example('hold', 0, false))
  assert.equal(noBlast.tracks[0].motion.hit, null)
})

test('T766 rejects missing state, early damage, a held shot and false projectile attribution', () => {
  const [game, poses, calls] = example('hold', 0)
  const check = (trace, body = poses) => assert.throws(() => measureFiring(game, body, trace))
  for (const kind of ['watch', 'call', 'birth', 'state', 'death']) {
    const i = calls.findIndex(s => s.split('|')[1] === kind)
    check(calls.toSpliced(i, 1))
    check(calls.toSpliced(i, 0, calls[i]))
  }
  check(calls, poses.with(34, poses[34].replace(/\|100\|0$/, '|98|0')))
  check(calls.map(s => s.replace('Right_Arm_Muzzle', 'Turret_Muzzle_02')))
  check(calls.map(s => s.replace('17|birth|0|1|75', '17|birth|0|3|75')))
  check(calls.map(s => s.startsWith('17|birth|') ? '17|empty|0|1' : s))
  check(calls.map(s => s.replace('17|state|1048576|1', '17|state|1048576|2')))
  check(calls.map(s => s.replace('17|call|0|1|1', '17|call|0|1|6')))
  check(calls.map(s => s.replace('|75|100|', '|75|0.1|')))
  const i = calls.indexOf('17|state|1048576|1')
  assert(i > 0)
  check(calls.toSpliced(i + 1, 0, '17|call|1048576|1|2|Turret_Muzzle_02|1|120|1|100|1|0|0',
    '17|birth|1048576|1|76|120|1|100|1|0|0|0|0|0|0'))
  assert.throws(() => measureFiring({ ...game, changes: game.changes.slice(0, 1) }, poses, calls))
  assert.throws(() => measureFiring({ ...game, producer: 'syrtis-restore' }, poses, calls))
})
