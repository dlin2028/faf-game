import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { syrtisKind } from '../tools/differential/actor-lab.mjs'
import { inspectVision, visionActors } from '../tools/differential/vision.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { table } from '../tools/differential/tables.mjs'

const panels = () => familyCases('structureVision').map(generate)
const ledger = table(new URL('../spec/reference/fixtures/T787/operations.tsv', import.meta.url))

test('T802 selects the forty previously unmeasured non-factory structures on Syrtis', () => {
  const [ordinary, observed] = panels()
  const list = visionActors(observed.job.id)
  assert.equal(list.length, 40)
  assert.deepEqual(list.map(a => a.id), [...new Set(list.map(a => a.id))].sort())
  assert.deepEqual([10, 14, 20].map(n => list.filter(a => a.radius === n).length), [16, 5, 19])
  for (const [i, r] of list.entries()) {
    assert(ledger.find(t => t.id === r.id).untested.split(',').includes('intel'))
    assert.deepEqual([r.tick, r.removed], [20 + i * 36, 38 + i * 36])
  }
  for (const [i, { job, script }] of [ordinary, observed].entries()) {
    assert.equal(job.id, i ? 'vision-802-p' : 'vision-802-a')
    assert.deepEqual([syrtisKind(job.id), job.field, job.cap], ['vision', 'syrtis', 1500])
    assert.equal(visionActors(job.id), list)
    assert(script.includes('local locations={334,340,350}'))
    assert(script.includes('if n<=40 and tick==nextAt then'))
    assert.equal(script.includes('GetBlip(1)'), job.probe)
    assert(script.includes('local names={' + list.map(a => "'" + a.id + "'").join(',') + '}'))
    assert.throws(() => generate({ ...familyCases('structureVision')[i], probe: !i }))
  }
  assert.throws(() => syrtisKind('vision-802-z'))
  assert.throws(() => visionActors('vision-999-a'))
  assert.throws(() => generate({ ...familyCases('structureVision')[0], field: 'flat' }))
})

// A synthetic contact schedule exercises the parser. Its timing carries no measurement credit.
function scene() {
  const { job } = panels()[1]
  const rows = [], actors = visionActors(job.id)
  const add = (tick, ...args) => rows.push({ tick: String(tick), marker: args.join('|') })
  for (let i = 1; i <= 3; i++) add(5, 'target', i, 80 + i, 'uel0103', 'Land')
  let index = -1, entity = -1
  for (let tick = 5; tick < 1499; tick++) {
    if (tick === actors[index + 1]?.tick) {
      entity = 50
      ++index
      add(tick, 'observe', entity, index + 1, actors[index].id, 'Land')
    }
    const a = actors[index]
    if (tick === a?.removed) add(tick, 'remove', entity, index + 1)
    if (a && tick < a.removed) add(tick, 'observer', entity, true, a.radius, 328, 37, 342, 1, 0, 0, 0)
    for (const [i, x] of [334, 340, 350].entries()) {
      const visible = Boolean(a && tick > a.tick && tick < a.removed + 2 && i === 0)
      add(tick, 'sight', entity, i + 1, 81 + i, visible, visible, false, x, 37, 342, 1, 0, 0, 0)
    }
  }
  add(1499, 'end')
  return { job, rows }
}

test('T802 requires ordered poses, neutral probing, contact, a clear interval and the declared radius', () => {
  const { job, rows } = scene()
  const events = compareEvents(job, rows, rows)
  assert.deepEqual(activation({ job, events }, false), [])
  const matches = activation({ job, events }, true)
  assert.equal(matches.length, 40)
  assert(matches.every(r => r.mechanic === 'intel' && r.state === 'matched' && r.scope.endsWith('6, 12 and 22')))
  function change(tick, start, from, to) {
    const i = rows.findIndex(t => +t.tick === tick && t.marker.startsWith(start))
    assert(i >= 0 && rows[i].marker.includes(from))
    return rows.with(i, { tick: String(tick), marker: rows[i].marker.replace(from, to) })
  }
  for (const changed of [
    change(20, 'observe|', 'uab1102', 'uab1103'),
    change(21, 'sight|50|1|', '|81|', '|82|'),
    change(25, 'observer|', '|328|', '|NaN|'),
    rows.toSpliced(7, 1), [...rows, rows.at(-1)],
  ]) assert.throws(() => inspectVision(job, changed))
  for (const changed of [
    change(21, 'observer|', '|true|10|', '|true|4|'),
    rows.map(r => +r.tick < 56 && r.marker.startsWith('sight|50|1|')
      ? { ...r, marker: r.marker.replace('|true|true|', '|true|false|') } : r),
  ]) {
    const bad = inspectVision(job, changed).summary.windows.filter(w => !w.exercised)
    assert.deepEqual(bad.map(w => w.id), ['uab1102'])
  }
  const early = change(19, 'sight|-1|1|', '|false|false|', '|true|true|')
  assert(inspectVision(job, early).summary.windows.every(w => w.preexisting && !w.exercised))
  const missing = change(21, 'sight|50|1|', '|true|true|', '|true|false|')
  const compared = compareEvents(job, rows, missing)
  const diff = activation({ job, events: compared }, true).filter(r => r.state === 'different')
  assert.deepEqual(diff.map(t => [t.id, t.different, t.first.tick]), [['uab1102', 1, 21]])
})
