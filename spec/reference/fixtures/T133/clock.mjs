import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const begin = 14200
const end = 14449
const samples = (end - begin + 1) * 2
const cutoff = 14400

function lines(raw) {
  const rows = raw.split(/\r?\n/)
  assert.equal(rows.pop(), '', 'partial row')
  return rows
}

export function clock(raw) {
  const rows = lines(raw)
  assert.equal(rows.shift(), '# scfa load trace 2')
  const loads = []
  const collections = []
  const dispatches = []
  for (const row of rows) {
    if (row.startsWith('D ')) {
      assert.match(row, /^D \d+ \d+ \d+\.\d \d+ \d+$/)
      dispatches.push(row)
      continue
    }
    if (row.startsWith('C ')) {
      assert.match(row, /^C \d+ \d+ \d+$/)
      collections.push(row)
      continue
    }
    assert.match(row, /^L \d+ \d+ \d+ \d+ \d+ \d+$/)
    const [index, beat, tick] = row.split(' ').slice(1, 4).map(Number)
    assert.equal(index, 10 * loads.length, 'load index')
    assert.equal(beat, index + 1, 'load beat')
    const last = loads.at(-1)
    if (last) {
      assert.ok(tick >= last.tick && tick <= last.tick + 10, 'load tick')
    } else {
      assert.equal(tick, 1, 'first tick')
    }
    loads.push({ index, beat, tick })
  }
  assert.equal(loads.length, 1446)
  const anchors = loads.filter(l => l.beat >= begin - 9 && l.beat <= end + 10)
  for (const { beat, tick } of anchors) assert.equal(tick, beat, 'clock window')
  assert.deepEqual(anchors.filter(l => l.beat >= cutoff - 9 && l.beat <= cutoff + 1), [
    { index: 14390, beat: 14391, tick: 14391 },
    { index: 14400, beat: 14401, tick: 14401 }
  ])
  return { anchors, loads: loads.length, collections: collections.length, dispatches: dispatches.length }
}

export function markers(log, role) {
  assert.ok(['O', 'S', 'M'].includes(role))
  const rows = lines(log).filter(row => row.includes('T133|'))
  assert.equal(rows.length, role === 'O' ? 0 : samples, 'clock size')
  const result = []
  for (const [i, row] of rows.entries()) {
    const fields = /^info: T133\|([AZ])\|(\d{5})\|([1-8])\|(0|-?[1-9]\d*)\|([a-z]{3}0001)\|(skip|false)$/.exec(row)
    assert.ok(fields, 'marker format')
    const [, phase, time, army, id, unit, outcome] = fields
    const tick = Number(time)
    assert.equal(tick, begin + Math.floor(i / 2), 'marker tick')
    assert.equal(phase, i % 2 ? 'Z' : 'A', 'marker phase')
    assert.equal(outcome, role === 'S' ? 'skip' : 'false')
    const receiver = { army, id, unit }
    if (phase === 'Z') assert.deepEqual(receiver, result.at(-1).receiver, 'marker unit')
    result.push({ tick, phase, receiver })
  }
  return result
}

export function interval(before, after) {
  if (!before && !after) return { lower: null, upper: null, relation: 'unobserved' }
  const lower = before?.tick ?? null
  const upper = after?.tick ?? null
  const byCheck = upper !== null && upper <= cutoff
  const later = lower !== null && lower > cutoff
  return { lower, upper, relation: byCheck ? 'by check' : later ? 'later' : 'open' }
}

const header = 'model\tblueprint\tapi\targ\trule\tkind\tselector\tindex\tstatus'
const target = /^uaa0203_lod0\.scm\tuaa0203\tcfunc_(CreateAttachedEmitter|UnitWeaponCreateProjectile)L\t2\textended\tstring\tTurret_Muzzle0([1-4])\t(-|7|8|9|10)\t(hit|error)$/

function requireMarker(row, expected) {
  assert.ok(expected, 'extra marker')
  const { phase, tick, receiver: { unit } } = expected
  assert.equal(row, [
    unit + '_lod0.scm', unit, 'cfunc_EntityIsValidBoneL', '2', 'test',
    'string', 'T133_' + phase + '_' + tick, '-', 'miss'
  ].join('\t'), 'native marker')
}

export function projection(raw, reference, log, role) {
  assert.ok(Buffer.isBuffer(raw))
  const expected = markers(log, role)
  const inserted = role === 'M' ? expected : []
  const positions = []
  const requests = []
  const hash = createHash('sha256')
  let start = 0
  let retain = 0
  let bytes = 0
  let ordinal = 0
  while (start < raw.length) {
    const lf = raw.indexOf(10, start)
    assert.ok(lf >= 0, 'partial selector')
    const row = raw.toString('latin1', start, raw[lf - 1] === 13 ? lf - 1 : lf)
    if (!ordinal) assert.equal(row, header)
    if (row.includes('T133_')) {
      const marker = inserted[positions.length]
      requireMarker(row, marker)
      hash.update(raw.subarray(retain, start))
      bytes += start - retain
      retain = lf + 1
      positions.push({ tick: marker.tick, phase: marker.phase, ordinal })
    } else if (row.includes('Turret_Muzzle0')) {
      const match = target.exec(row)
      if (match) {
        const [, method, muzzle, slot, status] = match
        const i = positions.length
        requests.push({
          method, muzzle: Number(muzzle), slot, status,
          ordinal, original: ordinal - i,
          ...interval(inserted[i - 1], inserted[i])
        })
      }
    }
    start = lf + 1
    ordinal++
  }
  hash.update(raw.subarray(retain))
  bytes += raw.length - retain
  assert.equal(positions.length, inserted.length, 'native marker count')
  assert.equal(ordinal - 1 - positions.length, Number(reference.rows), 'selector count')
  assert.equal(bytes, Number(reference.bytes), 'selector bytes')
  assert.equal(hash.digest('hex'), reference.sha256, 'selector content')
  return { positions, requests }
}
