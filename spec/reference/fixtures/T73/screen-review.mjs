import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const [access,recordings] = process.argv.slice(2).map(path =>
  JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,'')))
assert.equal(access.length,54)
assert.equal(recordings.length,54)
assert.equal(new Set(access.map(r=>r.label)).size,54)

const sum = counts => Object.values(counts).reduce((a,b)=>a+b,0)
const count = (row,op) => row.changes.filter(k=>k.op===op).length
const table = access.map((a,i) => {
  const r = recordings[i]
  assert(/^A(?:0[1-9]|[1-4]\d|5[0-4])$/.test(r.label) && a.label === r.label)
  assert.equal(r.firstUpdateDifference,null)
  assert.deepEqual(r.updates,[r.seats,r.seats])
  assert.deepEqual(r.tailUpdates,[0,0])
  assert.deepEqual(r.frames,[r.lastBeat+3,r.lastBeat+3])
  assert.equal(r.t73.late,0)
  assert.equal(r.t73.reports,r.checks)
  assert.deepEqual(a.localized,[10,10])
  assert(a.changes.every(k=>k.before && k.after && (
    (k.op === 'read' && k.type.endsWith('-scm')) || (k.op === 'stat' && k.type.endsWith('-bp')))))
  assert.equal(a.ordered.read.distinct,null)
  for (const key of ['open','list','listed']) assert.equal(a.ordered[key].first,null)
  return {
    field:r.label, end:r.lastBeat, updates:r.seats, frames:r.frames[0],
    ordinary:r.t71.reports, late:r.t71.late, maxDelay:r.t71.maxDelay,
    missing:r.t71.missing.join(',') || '-', extra:r.t71.extra.join(',') || '-', gated:r.t73.reports,
    rows71:sum(a.before), rows73:sum(a.after),
    readDelta:a.after.read-a.before.read, statDelta:a.after.stat-a.before.stat,
    readKeysChanged:count(a,'read'), statKeysChanged:count(a,'stat'),
    firstRow:a.first, firstWithoutStats:a.firstWithoutStats, firstEqualCounts:a.firstWithEqualCounts,
    firstUniqueMap:a.ordered.map.distinct, firstUniqueStat:a.ordered.stat.distinct,
  }
})
console.log(Object.keys(table[0]).join('\t'))
for (const row of table) console.log(Object.values(row).join('\t'))
