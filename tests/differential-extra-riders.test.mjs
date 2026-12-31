import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { checkFaultPair, checkFaultSource, checkFaultLog } from '../tools/differential/fault-replay.mjs'
import { table } from './helpers/weapon-models.mjs'

const data = file => table('T540/' + file)
const plan = JSON.parse(readFileSync(new URL('../spec/reference/fixtures/T540/plan.json',import.meta.url)))
const trials = data('trials')
const group = run => trials.filter(t => t.run === run)
const sum = (rows,fields) => fields.split(' ').map(k => rows.reduce((n,r) => n + Number(r[k]),0))
const find = (rows,id) => rows.find(r => r.id === id)

test('T540 reproduces all nine ordinary and observed rider pairs from their scout counts', () => {
  const pairs = data('paired'), summary = data('summary'), native = data('native'), cuts = data('through-cap')
  assert.deepEqual([summary.length,pairs.length,native.length,trials.length],[9,9,18,42])
  assert.deepEqual(summary.filter(t => t.scope === 'extra').map(t => t.groups),['338','337'])
  assert.deepEqual(summary.slice(0,7).map(t => t.groups),['433','339','337','338','335','407,409','406,409'])
  const jobs = new Set()
  for (const p of pairs) {
    const [,seed,unit,n] = p.id.split('-')
    const spec = find(plan,unit), row = find(summary,p.id+'-p'), cut = find(cuts,p.id)
    assert.equal(seed,'422')
    assert.deepEqual([+cut.states,+cut.checks,+cut.views,cut.differences],[501,11,501,'-'])
    assert.equal(row.entries,cut.entries)
    assert.equal(row.periodicExact,row.periodicTotal)
    assert.equal(row.consumerExact,row.consumerTotal)
    const cases = familyCases('cargo'+unit.toUpperCase()+n)
    assert.deepEqual(cases.map(c => c.probe),[false,true])
    for (const input of cases) {
      const {job,script} = generate(input), id = job.id, arm = find(native,id)
      const fault = unit === 'xrl0302' ? 3 : 1
      assert(!jobs.has(id))
      jobs.add(id)
      assert.deepEqual([job.unit,job.size,job.carrier,job.field,job.at,job.cap,job.prelude],
        [unit,spec.class,'ura0104','flat',250,500,+n])
      assert.deepEqual(job.route,spec.route)
      assert.deepEqual(job.clips.map(c => c.group),spec.actions.map(c => +c.group))
      assert.deepEqual([+arm.writerFaults,+arm.readerFaults,+arm.changedStates,+arm.changedChecks,+arm.wrong,
        +arm.distinct,+arm.lastReport],[fault,fault,0,0,0,11,500])
      const digest = hash('sha256',script)
      assert.equal(arm.scriptSHA256,digest)
      const runs = trials.filter(t => t.id === id)
      assert.equal(runs.length,fault === 3 ? 5 : 2)
      for (const t of runs) {
        assert.deepEqual([t.scriptSHA256,t.replaySHA256,t.manifestSHA256],
          [digest,arm.nativeSHA256,job.probe ? p.probeSHA256 : p.ordinarySHA256])
        assert.equal(t.group,row.groups.split(',')[0])
        assert.deepEqual([+t.live,+t.stored,+t.strict,+t.native,+t.randomDiff],[1,11,0,0,0])
      }
    }
  }
  for (const spec of plan) assert.throws(() => familyCases('cargo'+spec.id.toUpperCase()+'9'))
  assert.equal(jobs.size,18)
})

test('T540 recovers seven measured discrepancies without changing a live state or random draw', () => {
  const hashes = data('event-hashes'), visits = data('visits'), tails = data('tails')
  assert.equal(hashes.length,trials.length)
  assert.equal(tails.length,2*trials.length)
  assert.deepEqual(sum(group('base'),'ordered markerDiff timerDiff'),[9,2652,0])
  assert.deepEqual(sum(group('full'),'states checks views entries markers ordered markerDiff'),
    [8016,176,8016,73138,35626,16,0])
  assert.deepEqual(sum(hashes.filter(h => h.run === 'base'),'controls points reads'),[2650,2,0])
  for (const t of trials) {
    const selected = r => r.id === t.id && r.run === t.run
    const h = hashes.find(selected)
    assert.equal(h.reference,find(visits,t.id).eventsSHA256)
    assert.equal(h.reference === h.observed,+t.ordered === 1)
    assert.equal(+h.controls + +h.points + +h.reads,+t.markerDiff)
    assert.deepEqual(tails.filter(selected).map(r => r.stream).sort(),['entries','views'])
    assert(tails.filter(selected).every(r => +r.first > 500 && +r.different > 0))
    if (+t.markerDiff) {
      const first = data('first').find(selected)
      assert.deepEqual([first.tick,first.stage],[t.firstMarker,t.stage])
      assert.notEqual(first.reference,first.candidate)
    }
  }
})

test('T540 isolates rest, fold and walking contributions to XRL0302 at their first affected ticks', () => {
  const rows = ['hold','rest','fold','both','walk'].map(name => group(name)[1])
  assert.deepEqual(rows.map(t => [t.firstMarker,t.slot,+t.markerDiff,+t.timerDiff]),[
    ['5','3',3621,2], ['16','1',3481,2], ['5','3',1532,0], ['16','1',108,0], ['-','-',0,0],
  ])
  const reads = data('first').filter(t => t.stage === 'read')
  assert.deepEqual(reads.map(t => [t.run,+t.tick]),[['hold',268],['hold',275],['rest',268],['rest',275]])
  assert.deepEqual(sum(group('walk'),'states checks entries markers ordered'),[1002,22,9666,5536,2])
})

test('T540 confines the activation fault to the original two jobs and verified source fingerprints', () => {
  const rows = group('hold'), cases = rows.map(job => ({job}))
  checkFaultPair(cases)
  assert.throws(() => checkFaultPair(cases.slice(1)),/T540 pair only/)
  assert.throws(() => checkFaultPair(cases.toReversed()),/T540 pair only/)
  assert.throws(() => checkFaultPair([cases[0],{job:group('base')[1]}]),/T540 pair only/)
  const traces = data('fault-portable'), bounds = data('fault-markers'), measured = data('fault-candidate')
  assert.equal(measured.length,10)
  for (const row of rows) {
    const {id,manifestSHA256} = row
    const logs = traces.filter(r => r.id === id)
    assert.deepEqual(logs.map(r => r.role),['writer','reader'])
    const expected = {faults:3,startupWarnings:1}
    checkFaultSource(id,{sha256:manifestSHA256},expected)
    assert.throws(() => checkFaultSource(id,{sha256:row.replaySHA256},expected),/source changed/)
    assert.throws(() => checkFaultSource(id,{sha256:manifestSHA256},{...expected,faults:1}))
    assert.throws(() => checkFaultLog(id,[],[]),/fault count/)
    const lines = ['SessionInit.lua GetPreference','Fault running lua script: Game object has been discarded']
    assert.throws(() => checkFaultLog(id,lines,lines),/changed activation fault/)
    const marks = bounds.filter(t => t.id === id)
    for (const r of logs) {
      assert.deepEqual([r.precedingMarker,r.followingMarker],marks.map(m => m.tick+'/'+m.role))
      assert.deepEqual([r.precedingOrdinal,r.followingOrdinal],marks.map(m => m.ordinal))
      assert.equal(r.eventsSHA256,find(data('visits'),id).eventsSHA256)
      for (const event of measured.filter(t => t.id === id)) {
        assert.deepEqual([event.fingerprint,event.ordinal,event.before,event.after],
          [r.normalizedTraceSHA256,r.precedingOrdinal,...marks.map(m => m.tick+'|'+m.role)])
      }
    }
  }
})
