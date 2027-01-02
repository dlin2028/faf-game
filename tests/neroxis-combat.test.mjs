import assert from 'node:assert/strict'
import test from 'node:test'
import { measureCombat } from '../tools/neroxis-combat.mjs'

const pair = {
  producer: 'syrtis-combat', order: null, end: 19,
  moves: [
    { source: 1, entity: 1048576, priorAdvances: 13, position: [530, 37, 557] },
    { source: 0, entity: 0, priorAdvances: 14, position: [516, 37, 557] },
  ],
}

function markers() {
  const lines = []
  for (let tick = 1; tick <= 20; tick++) {
    for (const source of [0, 1]) {
      const x = source ? (tick > 13 ? 530 : 536) : (tick > 14 ? 516 : 510)
      const hp = tick < 16 ? 100 : tick >= 18 && !source ? 0 : 80
      const unit = source ? 'url0001' : 'uel0001'
      const fields = !source && tick >= 19 ? ['absent'] : [unit, x, 37, 557, 0.5, -0.5, 0.5, 0.5, hp, hp ? 0 : 1]
      lines.push([tick, source << 20, ...fields].join('|'))
    }
  }
  return lines
}

test('T757 separates command time, first motion, damage, death, disappearance and last script tick', () => {
  const { rows, tracks: [a, b], digest } = measureCombat(pair, markers())
  assert.equal(rows, 40)
  assert.deepEqual([a.move, a.first.tick, a.closest.tick, a.hit.tick, a.loss.tick, a.absent, a.losses],
    [14, 15, 15, 16, 18, 19, 2])
  assert.deepEqual([b.move, b.first.tick, b.hit.tick, b.loss, b.absent, b.losses], [13, 14, 16, null, null, 1])
  assert.deepEqual(a.hit.wxyz, [0.5, -0.5, 0.5, 0.5])
  const reversed = markers().map(line => line.replace('|0.5|-0.5|0.5|0.5|', '|-0.5|0.5|0.5|0.5|'))
  assert.notEqual(measureCombat(pair, reversed).digest, digest)
})

test('T757 requires continuous typed samples from both seats and measured combat', () => {
  const lines = markers()
  const bad = rows => assert.throws(() => measureCombat(pair, rows))
  bad(lines.slice(0, -1))
  bad(lines.with(0, '1|0|absent'))
  bad(lines.with(20, lines[21]))
  bad(lines.with(2, lines[0]))
  bad(lines.with(0, lines[0].replace('|37|', '|NaN|')))
  bad(lines.with(0, lines[0].replace('|37|', '|0.1|')))
  bad(lines.with(6, lines[6].replace('|510|', '|509|')))
  bad(lines.with(36, lines[36] + '|0'))
  bad(lines.with(36, lines[36].replace('absent', 'uel0001|516|37|557|1|0|0|0|0|1'))
    .with(34, '18|0|absent'))
  bad(lines.map(s => s.replace('|516|', '|510|')))
  bad(lines.map(s => s.includes('url0001') ? s.replace('|80|0', '|100|0') : s))
  bad(lines.map(s => s.replace(/\|0\|1$/, '|75|0')))
  assert.throws(() => measureCombat({ ...pair, order: { source: 0 } }, lines))
})
