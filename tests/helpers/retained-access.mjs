import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { auditAccess } from '../../tools/access.mjs'

const { options, trace, generation } = JSON.parse(readFileSync(0, 'utf8'))
const expected = auditAccess(trace, options)
const reports = []
const listed = '\nlisted /effects/' + 'a'.repeat(113) + '.bp'
const count = Math.ceil(512 * 1024 / listed.length)
const operations = { ...expected.operations, listed: count }

function retainedHeap() {
  auditAccess(trace, options)
  global.gc()
  return process.memoryUsage().heapUsed
}

function retain(i) {
  const id = i.toString(16).padStart(16, '0')
  const input = trace.replace(generation, id) + listed.repeat(count)
  const report = auditAccess(input, options)
  assert.deepEqual(report, { ...expected, generation: id, operations })
  reports.push(report)
}

const start = retainedHeap()
for (let i = 0; i < 32; i++) retain(i)
const growth = retainedHeap() - start
assert.equal(new Set(reports.map(r => r.generation)).size, 32)
assert(growth < 6 * 1024 * 1024, 'Retained ' + growth + ' bytes for 32 small reports')
console.log(growth)
