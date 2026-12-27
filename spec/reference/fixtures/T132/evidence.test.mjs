import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const sha = text => createHash('sha256').update(text).digest('hex')
const sum = (rows, key) => rows.reduce((n, r) => n + Number(r[key]), 0)
const values = (r, fields) => fields.split(' ').map(k => r[k])
const numbers = (r, fields) => values(r, fields).map(Number)
function table(name) {
  const rows = read(name + '.tsv').trimEnd().split('\n')
  const header = rows.shift().split('\t')
  return rows.map(row => {
    const fields = row.split('\t')
    assert.equal(fields.length, header.length)
    return Object.fromEntries(header.map((k, i) => [k, fields[i]]))
  })
}

const attempts = table('attempts')
const stages = table('stages')
const cases = table('cases')
const readers = table('readers')
const second = readers.filter(r => r.attempt === '2')
const targets = table('targets')
const metadata = table('metadata')
const arms = ['O', 'T', 'S', 'C', 'N', 'F']
const pilot = ['EE02-00', 'R-00']
const held = ['EE02-S', 'R-S', 'EE16-00', 'U-00']
const rowsFor = (rows, code) => rows.filter(r => r.case === code)
const index = (name, key = 'label') => new Map(table('../T128/' + name).map(r => [r[key], r]))
const runs = index('runs')
const histories = index('histories', 'history')
const tails = index('tails')
const reports = index('reports')
const access = index('access')
const observed = table('../T129/calls').filter(r => r.role === 'fixed')
const controls = table('../T129/histories').filter(r => r.recording === 'source')
const placements = table('../T129/events').filter(r =>
  r.role === 'fixed' && r.type === 'T1EnergyProduction' && r.method === 'placement' &&
  r.builder === 'present' && r.returned === 'two')
const historyHash = (rows, stride) => sha(rows.map((value, i) => i * stride + ' ' + value + '\r\n').join(''))

test('Two seals preserve the first refusal and the fresh second schedule', () => {
  assert.deepEqual(attempts.map(r => r.planSha256), [
    '152eaa68d7b575faedbee2743ab271648bea81df1e046536505329ca8a85ba03',
    '054247f9e966ce47610972a1ccf975def199b966ba0a32410a5310dccb46ebb4'
  ])
  assert.deepEqual(attempts.map(r => r.protocolSha256), ['method.md', 'default.md'].map(f => sha(read(f))))
  assert.deepEqual(attempts.map(r => numbers(r, 'planned launched admitted refused unopened inputFiles plannedMutations independentRefusals scoredCases')),
    [[36, 5, 4, 1, 31, 25, 28, 50, 0], [36, 36, 36, 0, 0, 180, 44, 71, 6]])
  assert.deepEqual(cases.map(c => c.case), [...pilot, ...held])
  assert.deepEqual(cases.map(c => c.fixedTrial), [
    '05-EE02-00', '06-R-00', '08-EE02-S', '09-R-S', '11-EE16-00', '16-U-00'
  ])
  const order = [pilot, held].flatMap(group => arms.flatMap(arm => group.map(code => arm + '-' + code)))
  const schedule = arms.map(a => 'pilot-' + a).concat(arms.map(a => 'held-' + a))
  for (const attempt of attempts) {
    const first = attempt.attempt === '1'
    const subset = rows => rows.filter(r => r.attempt === attempt.attempt)
    assert.deepEqual(subset(readers).map(r => r.arm + '-' + r.case), order.slice(0, Number(attempt.launched)))
    assert.deepEqual(subset(stages).map(r => r.stage), schedule.slice(0, first ? 3 : 12))
    let remaining = 36
    for (const s of subset(stages)) {
      const refused = first && s.stage === 'pilot-S'
      const count = refused ? 1 : s.stage.startsWith('pilot-') ? 2 : 4
      remaining -= count
      assert.deepEqual(numbers(s, 'launched admitted remaining'), [count, refused ? 0 : count, remaining])
      assert.match(s.receiptSha256, /^[a-f0-9]{64}$/)
      if (first) assert.ok(read('default.md').includes(s.receiptSha256))
    }
  }
  assert.equal(stages.length, 15)
  assert.equal(sha(read('stages.tsv')), '17b7d23c49687f2a724acca363558b7a682d242c9a707c228fb8134f189dd253')
  assert.equal(readers.length, 41)
  assert.equal(second.length, 36)
  const failed = readers.filter(r => r.admission !== 'pass')
  assert.equal(failed.length, 1)
  const f = failed[0]
  assert.deepEqual(values(f, 'attempt case arm probe'), ['1', 'EE02-00', 'S', 'refused'])
  assert.deepEqual(numbers(f, 'exit endBeat states equalStates checks equalChecks registrations selections warnings stat'),
    [0, 31, 34, 0, 1, 1, 5334, 0, 18, 8981])
  assert.deepEqual(numbers(f, 'calls shapes passes misses buildWarnings nilFaults booleanFaults'), Array(7).fill(0))
  assert.equal(f.checksSha256, historyHash([histories.get(f.case).checks_0_to_200.split(',')[0]], 50))
})

test('All admitted histories, tails, checks and report deliveries agree with the recorded controls', () => {
  for (const c of cases) {
    const run = runs.get(c.case)
    const h = histories.get(run.history)
    const live = [run.state_0, ...h.states_1_to_233.split(',')]
    const tail = tails.get(c.case).states_from_234.split(',')
    const checks = h.checks_0_to_200.split(',')
    const recorded = reports.get(c.case)
    const fixed = controls.find(r => r.trial === c.case)
    assert.deepEqual([live.length, tail.length, checks.length], [234, Number(c.tail), 5])
    assert.equal(c.selections, run.ai)
    assert.deepEqual(values(c, 'advances priorAdvances recordingSha256'), values(recorded, 'advances prior replay_sha256'))
    assert.deepEqual(values(c, 'states tail recordingSha256'), values(fixed, 'readerStates tailStates recordingSha256'))
    assert.deepEqual([sha(live.join('\n')), sha(tail.join('\n'))], values(fixed, 'liveSha256 tailSha256'))
    assert.equal(Number(c.states), live.length + tail.length)
    assert.equal(Number(c.states), Number(c.advances) + 3)
    const expected = [historyHash([...live, ...tail], 1), historyHash(checks, 50)]
    const calls = observed.find(r => r.trial === c.fixedTrial)
    assert.equal(c.callsSha256, calls.callsSha256)
    assert.equal(Number(c.calls), numbers(calls, 'choices placements permissions').reduce((a, b) => a + b))
    const count = Number(c.targets)
    for (const r of rowsFor(readers, c.case).filter(x => x.admission === 'pass')) {
      const probe = arms.indexOf(r.arm) >= 2
      const handler = ['N', 'F'].includes(r.arm)
      const changes = r.arm === 'F' ? count : 0
      const pass = probe ? count : 0
      assert.deepEqual(values(r, 'statesSha256 checksSha256'), expected)
      assert.deepEqual(values(r, 'endBeat states equalStates'), ['-', c.states, c.states])
      assert.deepEqual(numbers(r, 'exit checks equalChecks registrations selections'), [0, 5, 5, 5334, 6])
      assert.deepEqual(numbers(r, 'calls after233'), [r.arm === 'O' ? 0 : Number(c.calls), 0])
      assert.deepEqual(numbers(r, 'warnings buildWarnings nilFaults booleanFaults'),
        [7 + 3 * count, Number(run.reader_build), count - changes, changes])
      assert.equal(r.probe, probe ? 'default' : '-')
      assert.equal(r.handoff, pass ? { S: 'original', C: 'plain', N: 'handler', F: 'handler' }[r.arm] : '-')
      assert.deepEqual(numbers(r, 'shapes passes misses'), [pass, pass, handler ? count : 0])
    }
  }
  assert.deepEqual(['states', 'checks', 'calls', 'shapes', 'passes', 'misses'].map(k => sum(second, k)),
    [8850, 180, 138470, 20, 20, 10])
  assert.equal(second.filter(r => r.probe === 'default').length, 24)
})

test('Each target has one numeric lookup per handler and a separate operand comparison', () => {
  assert.deepEqual(targets.map(r => numbers(r, 'army home tick call')),
    [[2, 2, 131, 2108], [6, 2, 131, 2108], [5, 5, 127, 2108], [5, 5, 127, 3051], [2, 2, 131, 3054]])
  for (const c of cases) {
    const rows = rowsFor(targets, c.case)
    const count = rows.length
    const matches = placements.filter(r => r.trial === c.fixedTrial)
    assert.deepEqual(rows.map(r => [r.army, r.tick, '1']), matches.map(r => values(r, 'army tick count')))
    assert.deepEqual(numbers(c, 'targets nKey3 nOther fKey3 fOther changedOperands'), [count, count, 0, count, 0, count])
    assert.equal(c.changedTypeReceipt, '1')
    assert.equal(count, Number(runs.get(c.case).reader_faults))
    assert.equal(c.result, count ? 'changed' : 'negative')
    assert.deepEqual(numbers(c, 'stateOrCheckDifferences normalizedEventDifferences'), [0, 0])
    for (const [i, r] of rows.entries()) {
      assert.equal(Number(r.ordinal), i + 1)
      assert.equal(r.unit, r.home === '5' ? 'ueb1101' : 'urb1101')
      assert.deepEqual(values(r, 'keyType key missOrdinal nReplyType fReplyType nOperand fOperand'),
        ['number', '3', '1', 'nil', 'boolean', 'nil', 'boolean'])
      const line = Number(r.tFaultLine)
      assert.equal(Number(r.plainFaultLine), line + 1 + 2 * (i + 1))
      assert.deepEqual(numbers(r, 'returnLine shapeLine passLine missLine faultLine'),
        [0, 1, 2, 3, 4].map(offset => line + 3 * i + offset))
    }
  }
  assert.equal(sum(cases, 'changedOperands'), 5)
  assert.deepEqual(cases.filter(c => c.result === 'negative').map(r => r.case), ['R-00', 'EE02-S'])
})

test('All varying metadata members stay present across the admitted readers', () => {
  const transitions = rows => rows.flatMap(r => arms.slice(1).filter((a, i) => r[a] !== r[arms[i]]))
  assert.equal(transitions(metadata).length, 13)
  assert.equal(transitions(metadata).filter(a => a === 'F').length, 3)
  assert.deepEqual(['source', 'fixed'].map(k => metadata.flatMap(r => arms.filter(a => r[a] !== r[k])).length), [31, 21])
  for (const c of cases) {
    const changes = rowsFor(metadata, c.case)
    assert.equal(Number(c.statChangesNF), transitions(changes).filter(a => a === 'F').length)
    for (const r of rowsFor(readers, c.case).filter(r => r.admission === 'pass')) {
      const key = r.attempt === '1' ? 'first' + r.arm : r.arm
      assert.ok(changes.every(row => ['1', '2'].includes(row[key])))
      const adjustment = sum(changes, key) - sum(changes, 'source')
      assert.equal(Number(r.stat), Number(access.get(c.case).stat) + adjustment)
    }
  }
})

test('Synthetic refusals remain distinct from valid contrary outcomes', () => {
  const rows = table('refusals')
  assert.equal(new Set(rows.map(r => r.test)).size, 77)
  for (const [key, count] of [['first', 50], ['second', 71]]) {
    assert.equal(rows.filter(r => r[key] === 'refused').length, count)
    assert.equal(rows.filter(r => r[key] === 'distinguished').length, 6)
  }
  for (const name of ['wrong visible default', 'stale attempt one probe', 'missing original after binding', 'handler on plain C']) {
    assert.equal(rows.find(r => r.test === name).second, 'refused')
  }
})
