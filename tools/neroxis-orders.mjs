import assert from 'node:assert/strict'
import { readLocalFile } from './replay.mjs'
import { compareSyrtisOrders } from './peer-control.mjs'

const sameGround = (a, b) => a[0] === b[0] && a[2] === b[2]
const distance = (a, b) => (a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2

function word(s) {
  assert.match(s, /^[0-9a-f]{8}$/)
  const x = Buffer.from(s, 'hex').readFloatBE()
  assert(Number.isFinite(x))
  return x
}

export function commanderTravel({ end, moves, order, scope }, rows) {
  const limit = rows.reduce((n, r) => Math.max(n, +r.last), 0)
  assert(Number.isSafeInteger(end) && end > 0 && order.priorAdvances < end)
  assert(limit === Math.min(435, end + 1), 'Incomplete script observation')
  assert(scope === 'one-seat' || scope === 'two-seat')
  assert.equal(moves.length, scope === 'one-seat' ? 1 : 2)
  assert.equal(new Set(moves.map(m => m.source)).size, moves.length)
  assert(moves.some(m => m.source === order.source))
  const results = []
  for (const source of [0, 1]) {
    const entity = source << 20
    const move = moves.find(m => m.source === source)
    const prior = move?.priorAdvances ?? moves[0].priorAdvances
    const finish = order.priorAdvances
    assert(Number.isSafeInteger(prior) && prior > 12 && prior < finish && Number.isSafeInteger(finish))
    const samples = [null]
    for (const row of rows.filter(r => +r.entity === entity)) {
      const last = +row.last
      assert.equal(+row.first, samples.length)
      assert(Number.isSafeInteger(last) && last >= samples.length && last <= limit)
      const missing = row.unit === 'absent'
      if (missing) assert.equal(row.xyzWxyz, '-')
      else assert.equal(row.unit, source === 0 ? 'uel0001' : 'url0001')
      const xyzWxyz = missing ? null : row.xyzWxyz.split(' ').map(word)
      if (xyzWxyz) assert.equal(xyzWxyz.length, 7)
      while (samples.length <= last) samples.push(xyzWxyz)
    }
    assert.equal(samples.length, limit + 1)
    assert(samples.slice(prior - 12, finish).every(Boolean), 'Missing commander during the order window')
    const start = samples[prior - 12]
    assert(samples.slice(prior - 12, prior + 1).every(p => sameGround(p, start)), 'Ambiguous pre-order motion')
    const first = samples.findIndex((p, t) => t > prior && t < finish && !sameGround(p, start))
    if (!move) {
      assert.equal(first, -1, 'Uncommanded displacement')
      continue
    }
    assert.equal(move.entity, entity)
    assert(first > prior && first < finish, 'No movement before the finish')
    const d = t => distance(samples[t], move.position)
    let closest = first
    for (let t = first + 1; t < finish; t++) if (d(t) <= d(closest)) closest = t
    assert(d(closest) < d(prior), 'Commander did not approach the ordered position')
    results.push({ entity, first, closest, initialSquared: d(prior), closestSquared: d(closest) })
  }
  assert.equal(results.length, moves.length)
  assert(rows.every(r => r.entity === '0' || r.entity === '1048576'))
  return results
}

if (import.meta.main) {
  const [host, guest, end, role, scope, ...extra] = process.argv.slice(2)
  if (!host || !guest || !/^[1-9]\d*$/.test(end) || !role || !scope || extra.length) {
    throw new Error('Use node tools/neroxis-orders.mjs HOST GUEST END_BEAT PLAYER_ROLE MOVE_SCOPE')
  }
  const pair = compareSyrtisOrders(readLocalFile(host), readLocalFile(guest), Number(end), role, scope)
  console.log(JSON.stringify(pair))
}
