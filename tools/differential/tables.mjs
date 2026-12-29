import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

export const lines = path => readFileSync(path, 'utf8').trimEnd().split(/\r?\n/)

export function table(path) {
  const [header, ...rows] = lines(path)
  const keys = header.split('\t')
  assert.equal(new Set(keys).size, keys.length)
  return rows.map(row => {
    const fields = row.split('\t')
    assert.equal(fields.length, keys.length, path)
    return Object.fromEntries(keys.map((k, i) => [k, fields[i]]))
  })
}
