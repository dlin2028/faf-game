import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { measureApproach, measureFireApproach } from './neroxis-combat.mjs'

const guns = [
  { weapon: '1', slot: '26', selector: 'Right_Arm_Muzzle' },
  { weapon: '2', slot: '22', selector: 'Turret_Muzzle_02' },
]
const changes = [
  { value: 'ReturnFire', state: '0' },
  { value: 'HoldFire', state: '1' },
  { value: 'HoldGround', state: '2' },
]

function numbers(fields, count) {
  assert.equal(fields.length, count)
  for (const v of fields) {
    assert.match(v, /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i)
    assert(Number.isFinite(+v) && Object.is(+v, Math.fround(+v)))
  }
  return fields.map(Number)
}

function createTrack(source, motion) {
  return {
    entity: source << 20, gun: guns[source], motion, watch: false, states: 0,
    transitions: [], calls: [], death: null,
  }
}

function observe(tracks, lines, end) {
  let previous = 0
  for (const line of lines) {
    const [time, type, id, ...fields] = line.split('|')
    const tick = Number(time)
    assert(Number.isSafeInteger(tick) && tick >= 1 && tick >= previous && tick <= end + 1 && time === String(tick))
    previous = tick
    const track = tracks.find(t => String(t.entity) === id)
    assert(track && !track.death, 'Missing or retired owner')
    const { gun, calls, transitions } = track
    if (type === 'watch') {
      assert(!track.watch && tick === 1)
      assert.deepEqual(fields, [gun.weapon, gun.slot])
      track.watch = true
      continue
    }
    assert(track.watch)
    if (type === 'state') {
      assert.equal(fields.length, 1)
      assert.match(fields[0], /^[012]$/)
      assert.equal(tick, ++track.states, 'Missing fire state')
      if (fields[0] !== transitions.at(-1)?.state) transitions.push({ tick, state: fields[0] })
      continue
    }
    const current = transitions.at(-1)
    assert(current && tick >= track.states && tick <= track.states + 1)
    const last = calls.at(-1)
    if (type === 'call') {
      assert(!last || last.returned, 'Missing projectile return')
      const [n, weapon, selector, state, ...values] = fields
      assert.equal(n, String(calls.length + 1))
      assert.equal(weapon, gun.weapon)
      assert.equal(selector, gun.selector)
      assert.equal(state, current.state)
      const pose = numbers(values, 6)
      calls.push({ tick, n, state, xyz: pose.slice(0, 3), forward: pose.slice(3) })
    } else if (type === 'birth' || type === 'empty') {
      assert(last && !last.returned && last.tick === tick && fields[0] === last.n)
      last.returned = true
      if (type === 'empty') {
        assert.equal(fields.length, 1)
        last.birth = null
      } else {
        const [, projectile, ...values] = fields
        assert.match(projectile, /^(0|[1-9]\d*)$/)
        assert(+projectile <= 0xffffffff)
        const p = numbers(values, 10)
        last.birth = { projectile, xyz: p.slice(0, 3), wxyz: p.slice(3, 7), velocity: p.slice(7) }
      }
    } else {
      assert.equal(type, 'death')
      const [state, ...values] = fields
      assert.equal(state, current.state)
      track.death = { tick, state, xyz: numbers(values, 3) }
    }
  }
}

function checkTransitions(track, commands, expected, first) {
  const { transitions, calls, motion, death, states } = track
  assert.equal(states, (motion.loss?.tick ?? motion.absent ?? first.end + 2) - 1)
  assert.equal(Boolean(death), Boolean(motion.loss), 'Inconsistent death marker')
  if (death) assert(death.tick <= motion.loss.tick && death.tick >= motion.loss.tick - 1)
  assert(calls.every(c => c.returned))
  assert.equal(commands.length, expected.length)
  assert.deepEqual(transitions.map(t => t.state), ['2', ...expected.map(t => t.state)])
  for (const [i, command] of commands.entries()) {
    const change = transitions[i + 1]
    assert.equal(command.entity, track.entity)
    assert.equal(command.source, track.entity >> 20)
    assert.equal(command.key, 'SetFireState')
    assert.equal(command.value, expected[i].value)
    assert(Number.isSafeInteger(command.priorAdvances) && command.priorAdvances > (i ? commands[i - 1].priorAdvances : 0))
    assert(command.priorAdvances < first.birth && change.tick < first.birth, 'Late fire command')
    change.offset = change.tick - command.priorAdvances
  }
}

// Lines contain just the payloads of M757 and F766, in observation order.
export function measureFiring(pair, poses, lines) {
  const { producer, end, role } = pair
  const baseline = producer === 'syrtis-approach'
  const hold = producer === 'syrtis-hold'
  const player = role === 'host' ? 0 : 1
  const result = (baseline ? measureApproach : measureFireApproach)(pair, poses)
  const tracks = result.tracks.map((motion, i) => createTrack(i, motion))
  observe(tracks, lines, end)
  const cutoff = Math.min(...tracks.flatMap(t => [t.death?.tick ?? Infinity, t.motion.loss?.tick ?? Infinity,
    t.motion.absent ?? Infinity]))
  assert(Number.isFinite(cutoff))
  const launches = tracks.map(t => t.calls.filter(c => c.birth && c.tick < cutoff))
  const first = Math.min(...launches.flatMap(list => list.map(c => c.tick)))
  assert(Number.isFinite(first) && first > tracks[player].motion.first.tick)
  checkTransitions(tracks[player], [], [], { birth: first, end })
  checkTransitions(tracks[1 - player], pair.changes ?? [], changes.slice(0, baseline ? 0 : hold ? 2 : 3), { birth: first, end })
  for (const [i, t] of tracks.entries()) {
    const shots = launches[i]
    const target = tracks[1 - i].motion
    const damage = target.hit && target.hit.tick < cutoff ? target.hit.tick : null
    if (hold && i !== player) {
      assert.equal(shots.length, 0, 'Held gun fired')
      assert.equal(damage, null, 'Damage before the death blast')
    } else {
      assert(shots.length > 0 && damage !== null && shots[0].tick <= damage, 'Missing combat before death')
    }
    t.beforeDeath = { shots: shots.length, first: shots[0]?.tick ?? null, damage }
  }
  return { cutoff, nearest: result.nearest, motion: result.digest, tracks,
    digest: hash('sha256', lines.join('\n') + '\n') }
}
