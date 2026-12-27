import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readReference } from './catalog.mjs'
import { tables, unique } from './tables.mjs'

// Accept only the observer's typed fields. Do not copy the surrounding private log.
export function capture(log) {
  const records = new Map()
  let fields, complete
  for (const line of log.split(/\r?\n/)) {
    if (!line.includes('BIND|')) continue
    const match = /^info: BIND\|([a-zA-Z0-9.]+)\|(string|number)\|([^|]*)\|$/.exec(line)
    assert(match && complete === undefined, 'Invalid or trailing attachment record')
    const [, key, type, value] = match
    if (type === 'number') assert.match(value, /^-?\d+$/)
    else if (key.endsWith('.Label')) assert.match(value, /^[\w. -]*$/)
    else if (!key.startsWith('clip.')) assert.match(value, /^[\w.-]+$/)
    if (key === 'unit') {
      fields = new Map()
      unique(records, value, fields, key)
    } else if (key === 'complete') {
      complete = Number(value)
    } else {
      unique(fields, key, type === 'number' ? Number(value) : value, key)
    }
  }
  assert.equal(complete, 675)
  const table = tables(readReference())
  const units = table('fixtures/T02/registry.tsv', 'ordinal class identifier').filter(r => r.class === 'unit')
  assert.deepEqual([...records.keys()], units.map(r => r.identifier))
  const targets = Map.groupBy(table('fixtures/T15/targets.tsv', 'test unit model order selector index prior'),
    row => row.unit)
  const cases = table('fixtures/T15/counts.tsv', 'test unit model count', 429)
  const result = []
  for (const [id, fields] of records) {
    function take(key) {
      const value = fields.get(key)
      assert(fields.delete(key), id + ' missing ' + key)
      return value
    }
    function group(prefix, pattern) {
      const keys = [...fields.keys()].filter(k => k.startsWith(prefix)).sort()
      return Object.fromEntries(keys.map(key => {
        const name = key.slice(prefix.length)
        assert.match(name, pattern)
        return [name, take(key)]
      }))
    }
    function list(key, get) {
      const n = take(key)
      assert(Number.isSafeInteger(n) && n >= 0)
      return Array.from({ length: n }, (_, i) => get(i + 1))
    }
    const weapons = list('weapons', i => {
      const w = 'weapon.' + i + '.'
      const Label = take(w + 'Label')
      const RackBones = list(w + 'racks', j => {
        const r = w + 'rack.' + j + '.'
        return { RackBone: take(r + 'RackBone'), MuzzleBones: list(r + 'muzzles', k => take(r + 'muzzle.' + k)) }
      })
      return { Label, ...group(w, /^TurretBone(Dual)?(Yaw|Pitch|Muzzle)$/), RackBones }
    })
    const targetBones = []
    for (let i = 1; fields.has('target.' + i); i++) targetBones.push(take('target.' + i))
    const build = group('build.', /^(Aim|Pitch|Yaw|BuildAttach)Bone$/)
    const display = group('display.', /^(BuildAttach|Missile)Bone$/)
    const animations = group('clip.', /^Animation[A-Za-z]+$/)
    for (const path of Object.values(animations)) assert.match(path, /^\/units\/[a-z0-9_-]+\/[a-z0-9_-]+\.sca$/i)
    assert.equal(fields.size, 0, id + ' unexpected field')
    result.push({ id, weapons, targetBones, build, display, animations })
  }
  const byId = new Map(result.map(r => [r.id, r]))
  for (const { unit, count } of cases) {
    const expected = (targets.get(unit) ?? []).map(r => r.selector)
    assert.equal(expected.length, Number(count))
    assert.deepEqual(byId.get(unit).targetBones, expected, unit)
  }
  return result
}

if (import.meta.main) {
  assert.equal(process.argv.length, 3, 'Supply the private server log')
  for (const row of capture(readFileSync(process.argv[2], 'utf8'))) console.log(JSON.stringify(row))
}
