import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { table } from '../tools/differential/tables.mjs'
import { armBinding, operationProgress, panelEvidence, tabulate } from '../tools/differential/operation-progress.mjs'

const file = path => new URL('../spec/reference/fixtures/' + path + '.tsv', import.meta.url)
const arms = table(file('T787/arms'))
const exercises = table(file('T787/exercises'))

function edit(change, rebind = false) {
  const a = structuredClone(arms), e = structuredClone(exercises)
  change(a, e)
  if (rebind) for (const arm of a) {
    const related = e.filter(r => r.panel === arm.panel && r.id === arm.id)
    arm.binding = armBinding(arm, related)
  }
  return operationProgress(a, e)
}

test('T787 reproduces coverage from the thirteen panels without changing the T706 denominator', () => {
  const baseline = table(file('T706/operations'))
  const result = operationProgress()
  for (const name of ['operations', 'changes']) {
    assert.equal(tabulate(result[name]), readFileSync(file('T787/' + name), 'utf8').replaceAll('\r\n', '\n'))
  }
  const receipt = panelEvidence()
  assert.equal(receipt.length, 66)
  assert.equal(new Set(receipt.map(r => r.panel)).size, 13)
  assert.deepEqual(receipt.filter(r => !r.complete).map(r => r.panel + '/' + r.id), ['T736/industry-egg-736-xrl0005-p'])
  assert.deepEqual(result.totals, { untested: 3307, matched: 2726, different: 0, blocked: 100 })
  assert.deepEqual(result.observations, { measured: 218, extension: 6, incomplete: 4, unobserved: 4 })
  assert.equal(result.changes.length, 53)
  assert.equal(new Set(result.changes.map(r => r.id)).size, 37)
  assert(result.changes.every(r => r.prior === 'untested' && r.state === 'matched'))
  const enrolled = r => r.matched !== '-'
  assert.equal(baseline.filter(enrolled).length, 600)
  assert.equal(result.operations.filter(enrolled).length, 603)
  assert.equal(result.operations.length, 675)
  const fields = r => ['matched', 'different', 'untested', 'blocked'].flatMap(k => r[k] === '-' ? [] : r[k].split(',')).sort()
  for (const [i, r] of result.operations.entries()) {
    assert.equal(r.id, baseline[i].id)
    assert.deepEqual(fields(r), fields(baseline[i]))
  }
  const egg = result.changes.filter(r => r.id === 'xrl0005')
  assert(egg.length && egg.every(r => r.sources.split(',').every(s => s.startsWith('T788/'))))
})

test('T787 refuses a different installation, a skipped check, broken pairing or missing measurement', () => {
  for (const change of [
    a => { a[0].pin = '0'.repeat(64) },
    a => { a[0].id += '-other' },
    a => { a[0].role = 'probe' },
    a => { a[0].peer = a[3].id },
    a => { a[0].script = a[1].script },
    a => { a[0].neutral = '0' },
    a => { a.find(r => r.complete === '0').complete = '1' },
    a => a.pop(),
    a => a.push(a[0]),
    (_, e) => e.shift(),
    (_, e) => e.push(e[0]),
    (_, e) => { e[0].stage = 'control' },
    (_, e) => { e[0].mechanic = 'attachment' },
    (_, e) => { e[0].rows = '0' },
    (_, e) => { e[0].unequal = '1' },
    (_, e) => { e[1].seq = '1' },
    (_, e) => { e[0].rows = '1.5' }
  ]) assert.throws(() => edit(change, true), assert.AssertionError)
  for (const key of ['unit', 'scope', 'rows']) {
    assert.throws(() => edit((_, e) => { e[0][key] = key === 'unit' ? 'uab0202' : e[0][key] + '1' }), /Changed trial evidence/)
  }
})

test('T787 gives a measured difference priority over a repeated match and excludes empty controls', () => {
  const record = e => e.find(r => r.unit === 'drlk005' && r.mechanic === 'factory')
  const matched = edit((_, e) => Object.assign(record(e), { state: 'unobserved', rows: '0' }), true)
  const change = r => r.changes.find(c => c.id === 'drlk005' && c.mechanic === 'factory')
  assert.equal(change(matched).sources, 'T736/industry-egg-736-drlk005-p/1')
  const conflict = edit((_, e) => Object.assign(record(e), { state: 'different', unequal: '1' }), true)
  assert.equal(conflict.totals.different, 1)
  assert.equal(conflict.totals.matched, 2725)
  assert.equal(change(conflict).sources, 'T736/industry-egg-736-drlk005-a/1')
  assert.equal(change(conflict).state, 'different')
})
