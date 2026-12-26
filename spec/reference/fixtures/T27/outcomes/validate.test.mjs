import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { validate } from './validate.mjs'

const source = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n','\n')

function mutate(file, edit, repin = true) {
  const [heading, ...rows] = source(file).trimEnd().split('\n')
  const cols = heading.split('\t')
  const table = rows.map(row => row.split('\t'))
  edit(table, cols)
  const data = [heading, ...table.map(r => r.join('\t'))].join('\n') + '\n'
  const pins = JSON.parse(source('pins.json'))
  if (repin) pins[file] = createHash('sha256').update(data).digest('hex')
  return () => validate(name => name === 'pins.json' ? JSON.stringify(pins) : name === file ? data : source(name))
}

test('the complete record verifies with LF and CRLF', () => {
  const actual = validate()
  assert.deepEqual(validate(name => source(name).replaceAll('\n','\r\n')), actual)
  assert.equal(actual.cases, 14 + 33 * (actual.models - 1))
})
test('changed bytes fail the digest check', () => {
  assert.throws(mutate('models.tsv', rows => rows.reverse(), false), /models.tsv changed/)
})
test('a missing case fails even with an updated digest', () => {
  assert.throws(mutate('withheld.tsv', rows => rows.pop()), /coverage/)
})
test('a duplicate does not replace a required case', () => {
  assert.throws(mutate('shared.tsv', rows => { rows[0] = rows[1] }), /coverage/)
})
test('moving a private case into an open split fails', () => {
  assert.throws(mutate('withheld.tsv', rows => { rows[0][1] = 'shared' }), /mixed splits/)
})
test('impossible recovered and added counts fail', () => {
  for (const metric of ['states','checks','fields']) {
    assert.throws(mutate('shared.tsv', (rows,cols) => {
      rows.at(-1)[cols.indexOf('added_' + metric)] = '9999'
    }), /F\d /)
  }
})
test('a changed scheduled check interval fails', () => {
  assert.throws(mutate('shared.tsv', (rows,cols) => {
    rows[0][cols.indexOf('first_check')] = '49'
  }), /sim8 t09/)
})
test('the totals are independently recomputed', () => {
  assert.throws(mutate('summary.tsv', (rows,cols) => {
    rows[0][cols.indexOf('bad_states')] = '0'
  }), /trial totals disagree/)
})
test('candidate pairs count only common cases', () => {
  assert.throws(mutate('pairs.tsv', (rows,cols) => {
    rows[1][cols.indexOf('trials')] = '6'
  }), /Expected values/)
  assert.throws(mutate('pairs.tsv', (rows,cols) => {
    rows[0][cols.indexOf('fixed_fields')] = '99999'
  }), /pair counts exceed failures/)
})
