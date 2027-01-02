import assert from 'node:assert/strict'
import { hash } from 'node:crypto'

const horizontal = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])

function readSample(line, tick, source) {
  const [time, entity, unit, ...fields] = line.split('|')
  assert.equal(time, String(tick), 'Missing or reordered tick')
  assert.equal(entity, String(source << 20), 'Unexpected commander')
  if (unit === 'absent') {
    assert.equal(fields.length, 0)
    return null
  }
  assert.equal(unit, source === 0 ? 'uel0001' : 'url0001')
  assert.equal(fields.length, 9)
  const dead = fields.pop()
  assert.match(dead, /^[01]$/)
  const values = fields.map(field => {
    assert.match(field, /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i)
    const n = Number(field)
    assert(Number.isFinite(n) && Object.is(n, Math.fround(n)), 'Invalid binary32 measurement')
    return n
  })
  return { tick, xyz: values.slice(0, 3), wxyz: values.slice(3, 7), health: values[7], dead: dead === '1' }
}

function track(samples, { entity, position, priorAdvances: move }) {
  assert(Number.isSafeInteger(move) && move >= 13 && move < samples.length - 1)
  const start = samples[move - 12]
  assert(samples.slice(1, move + 1).every(Boolean), 'Missing commander before the order')
  assert(samples.slice(move - 12, move + 1).every(r => horizontal(r.xyz, start.xyz) === 0),
    'Ambiguous movement before the order')
  let first, hit, loss, absent
  let losses = 0
  let closest = start
  for (let tick = move + 1; tick < samples.length; tick++) {
    const row = samples[tick]
    if (!row) {
      absent ??= tick
      continue
    }
    assert(!absent, 'Commander reappeared')
    if (horizontal(row.xyz, start.xyz)) first ??= row
    if (horizontal(row.xyz, position) < horizontal(closest.xyz, position)) closest = row
    if (row.health < samples[tick - 1].health) {
      hit ??= row
      losses++
    }
    if (row.dead || row.health <= 0) loss ??= row
  }
  assert(first && closest !== start, 'No approach to the target')
  assert(hit && hit.tick > first.tick, 'No damage after movement')
  return { entity, move, start, first, closest, hit, losses, loss: loss ?? null, absent: absent ?? null }
}

// The caller supplies the text after "info: M757|" in encounter order.
export function measureCombat({ producer, moves, end, order }, lines) {
  assert.equal(producer, 'syrtis-combat')
  assert.equal(order, null)
  assert(Number.isSafeInteger(end) && end > 0 && end < 6000)
  assert.equal(lines.length, 2 * (end + 1), 'Incomplete combat observation')
  assert.equal(moves.length, 2)
  const tracks = [0, 1].map(source => {
    const move = moves.find(m => m.source === source)
    assert.equal(move?.entity, source << 20)
    const samples = [null]
    for (let tick = 1; tick <= end + 1; tick++) {
      samples.push(readSample(lines[2 * (tick - 1) + source], tick, source))
    }
    return track(samples, move)
  })
  assert(tracks.some(r => r.loss), 'No observed commander loss')
  return { tracks, rows: lines.length, digest: hash('sha256', lines.join('\n') + '\n') }
}
