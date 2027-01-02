import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'

const rows = (name, trial = 'T788') =>
  table(new URL('../spec/reference/fixtures/' + trial + '/' + name + '.tsv', import.meta.url))
const jobs = familyCases('eggRest').map(t => generate(t).job).filter(j => j.id.includes('xrl0005'))
const pin = 'ea3f45076a09f772b5335263b6bf126d3f652f417e29a736cc63603fe392ef14'

test('T788 records the last XRL0005 report again while keeping the original gap', () => {
  const prior = rows('arms', 'T736')
  const current = rows('arms')
  assert.equal(jobs.length, 2)
  assert.deepEqual(current.map(a => a.id), jobs.map(j => j.id))
  const proof = rows('proof')
  assert.equal(proof.length, 4)
  const reports = rows('reports')
  assert.equal(reports.length, 68)
  assert.equal(reports.filter(t => t.match === 'yes').length, 67)
  for (const job of jobs) {
    const old = prior.find(a => a.id === job.id)
    const fresh = current.find(a => a.id === job.id)
    assert.equal(old.script, job.digest)
    assert.equal(fresh.script, job.digest)
    assert.notEqual(fresh.replay, old.replay)
    assert.notEqual(fresh.manifest, old.manifest)
    assert.equal(old.missing, job.probe ? '800' : '-')
    assert.equal(fresh.missing, '-')
    const proofOf = n => proof.find(r => r.id === job.id && +r.edition === n)
    for (const field of ['header', 'writerState', 'writerChecks', 'readerEvents', 'run', 'runner']) {
      assert.match(proofOf(788)[field], /^[a-f0-9]{64}$/)
      assert.equal(proofOf(788)[field], proofOf(736)[field])
    }
    for (const n of [736, 788]) {
      const arm = n === 788 ? fresh : old
      const r = reports.filter(r => +r.edition === n && r.id === job.id)
      assert.deepEqual([+arm.cap, +arm.states, +arm.entries, +arm.common], [800, 801, 26077, 2633])
      assert.equal(+arm.computed, 17)
      assert.equal(r.length, 17)
      const p = proofOf(n)
      assert.deepEqual([p.source, p.owners, p.teams, p.orders], ['0', '0,0', '2,3', '0'])
      const stored = r.filter(row => row.stored !== '-')
      assert.equal(stored.length, +arm.stored)
      assert.equal(stored.map(t => t.beat + '@' + t.priorAdvances).join(','), arm.beatAtAdvance)
      for (const [i, row] of r.entries()) {
        assert.equal(+row.beat, i * 50)
        assert.match(row.computed, /^[0-9a-f]{32}$/)
        if (job.probe && n === 736 && i === 16) {
          assert.deepEqual([row.priorAdvances, row.match, row.stored], ['-', 'missing', '-'])
          continue
        }
        assert.equal(row.source, '0')
        assert.equal(row.stored, row.computed)
        assert(+row.priorAdvances >= +row.beat && +row.priorAdvances <= +p.advances)
      }
      if (n === 788) assert.equal(+r.at(-1).priorAdvances, job.probe ? 805 : 804)
    }
  }
  for (let beat = 0; beat <= 800; beat += 50) {
    assert.equal(new Set(reports.filter(r => +r.beat === beat).map(t => t.computed)).size, 1)
  }
})

test('T788 separates ordered marker differences from simulation and from tails', () => {
  const compared = rows('comparisons').filter(t => t.phase === 'core')
  assert(compared.every(t => t.lSHA256 === t.rSHA256 && t.lRows === t.rRows &&
    t.equalPrefix === t.lRows && t.firstUnequalRow === '-'))
  const probe = kind => compared.find(r => r.left === '736p' && r.right === '788p' && r.kind === kind)
  assert.deepEqual(['body', 'points', 'control', 'events'].map(k => +probe(k).lRows), [6972, 14741, 2161, 32765])
  const readings = rows('readers')
  const history = rows('history')
  const tails = rows('shutdown')
  assert.equal(readings.length, 2)
  assert.equal(history.length, 12)
  assert.equal(tails.length, 8)
  for (const job of jobs) {
    const r = readings.find(t => t.id === job.id)
    const old = rows('readers', 'T736').find(t => t.id === job.id)
    const arm = rows('arms').find(t => t.id === job.id)
    assert.equal(r.pin, pin)
    for (const k of ['id', 'manifest', 'replay', 'script', 'events', 'entries', 'states', 'stored']) assert.equal(r[k], arm[k])
    assert.deepEqual([+r.live, +r.native, +r.strict, +r.checks, +r.stored, r.unresolved], [1, 0, 0, 17, 17, '1,2'])
    assert.deepEqual([+r.ordered, +r.unequal, +r.factoryRows], job.probe ? [0, 1623, 2594] : [1, 0, 2592])
    assert.equal(r.eventsSHA256, old.eventsSHA256)
    const files = history.filter(t => t.id === job.id)
    assert.deepEqual(files.map(t => t.file), ['state.txt','checks.txt','views.txt','entries.txt','order.txt','events.tsv'])
    assert(files.every(t => +t.equalPrefix >= +t.throughCap && (t.first === '-' || +t.first > job.cap)))
    assert.equal(files.at(-1).newDigest, r.eventsSHA256)
    assert.equal(files.at(-1).oldDigest, old.eventsSHA256)
    for (const t of tails.filter(t => t.id === job.id)) {
      assert.equal(t.first, ['entries','views'].includes(t.stream) ? (job.probe ? '815' : '821') : '-')
    }
  }
})
