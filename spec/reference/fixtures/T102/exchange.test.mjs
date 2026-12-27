import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {records} from '../../audit.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const rows = path => records(read(path+'.tsv'), path)
const hash = data => createHash('sha256').update(data).digest('hex')
const a16 = path => rows(path).filter(row => row.case === 'A16')
const [old] = a16('../T51/controls')
const [ordinary] = a16('../T86/fresh')
const [sync] = a16('../T86/outcome')
const pins = JSON.parse(read('../../../paint/d11/edition.json'))
const recordings = rows('recordings')
const readers = rows('readers')
const roles = rows('roles')

test('two local writers passed on their own readers before reciprocal playback', () => {
  assert.deepEqual(roles.map(r => [r.order,r.role,r.writer,r.consumer].join(' ')), [
    '1 P-server P P', '2 P-reader P P', '3 I-server I I',
    '4 I-reader I I', '5 P-on-I P I', '6 I-on-P I P',
  ])
  const earlier = a16('../T86/fresh-warnings')
  for (const r of roles) {
    const role = r.role.endsWith('-server') ? 'server' : 'reader'
    const baseline = earlier.find(t => t.role === role)
    assert.equal(r.earlier_warnings, baseline.total)
    assert.equal(r.preferences, baseline.preferences)
    assert.equal(r.other_warnings, '7')
    assert.equal(+r.preferences + +r.other_warnings - r.earlier_warnings, role === 'server' ? 3 : 1)
    assert.deepEqual([r.live_states,r.live_checks,r.winner_team,r.builds,r.end,r.strict],
      [ordinary.live_states,ordinary.live_checks,ordinary.winner,ordinary.built,ordinary.last,ordinary.verdict])
  }
})

function verifyPositions(writer, values) {
  const key = writer.writer
  assert.equal(values.length, +writer.reports)
  assert.equal(writer.reports, writer.covered)
  assert.equal(writer.reports, old.live_checks)
  let last = -1
  const gaps = values.map((row,i) => {
    const pos = +row[key], beat = i*50
    assert.equal(row.beat, String(beat))
    assert.equal(String(pos), row[key])
    assert.ok(Number.isInteger(pos) && pos >= last && pos < +writer.advances)
    assert.ok(beat <= pos && pos <= beat+127)
    last = pos
    return pos - beat
  })
  assert.equal(gaps[0], 0)
  assert.equal(gaps.filter(n => n === 0).length, +writer.same_beat)
  return Math.max(...gaps)
}

test('both recording sizes and all report positions agree with their own writer', () => {
  const reports = rows('reports')
  assert.deepEqual(recordings.map(r => r.writer), ['P','I'])
  assert.equal(new Set(recordings.map(r => r.recording_sha256)).size, 2)
  for (const [i, row] of recordings.entries()) {
    assert.equal(row.manifest_sha256, i ? pins.independent_manifest_sha256 : pins.manifest_sha256)
    assert.equal(row.match_sha256, old.match_sha256)
    assert.equal(row.match_sha256, ordinary.match_sha256)
    assert.equal(row.states_sha256, old.live_states_sha256)
    assert.equal(row.checks_sha256, old.live_checks_sha256)
    assert.equal(+row.advances, +ordinary.live_states + +row.extra_advances)
    assert.ok(+row.extra_advances >= 0 && +row.extra_advances <= 98)
    // Shared header, single source selection, Advances and VerifyChecksums.
    assert.equal(+row.bytes, 2002 + 4 + 7*row.advances + 23*row.reports)
    assert.equal(verifyPositions(row, reports), [14,85][i])
    const shifted = reports.map(r => ({...r}))
    shifted[1][row.writer] = '49'
    assert.throws(() => verifyPositions(row, shifted))
    assert.throws(() => verifyPositions(row, reports.slice(0,-1)))
  }
})

test('both shutdown states, the order of registrations and final results survive each read', () => {
  const registry = hash(rows('../T02/registry').map(r => r.ordinal+' '+r.identifier+'\r\n').join(''))
  const armies = a16('../T86/armies')
  assert.deepEqual(armies.map(r => [r.army,r.result,r.beat]), [['1','victory 10','4093'],['2','defeat -10','4041']])
  assert.deepEqual(readers.map(r => r.role), ['P-reader','I-reader','P-on-I','I-on-P'])
  for (const r of readers) {
    const {writer} = roles.find(t => t.role === r.role)
    assert.equal(r.recording_sha256, recordings.find(t => t.writer === writer).recording_sha256)
    assert.equal(r.registry_sha256, registry)
    assert.equal(r.registrations, old.registry)
    assert.equal(r.states_sha256, old.reader_states_sha256)
    assert.equal(r.checks_sha256, old.reader_checks_sha256)
    assert.equal(+r.reader_states, +ordinary.live_states + 2)
    assert.equal(r.reader_checks, ordinary.live_checks)
    assert.deepEqual([r.victory,r.defeat], armies.map(a => a.beat))
    for (const key of ['frames','sync_bytes','dump_bytes','dump_sha256','lanes_bytes','lanes_sha256']) {
      assert.equal(r[key], sync[key], key)
    }
    assert.equal(r.models, old.models)
    assert.deepEqual([+r.content,+r.read,+r.map,+r.open,+r.stat,+r.list,+r.listed],
      [61,249,9665,2,r.role === 'I-reader' ? 9395 : 9394,20,4786])
  }
})
