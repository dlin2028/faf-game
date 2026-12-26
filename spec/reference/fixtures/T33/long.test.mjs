import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'
import { validateFresh } from './reports.mjs'

const read = name => records(readFileSync(new URL(name + '.tsv', import.meta.url), 'utf8'), name)
const fields = read('../../../atlas/catalog').map(r => r.case)
const input = {
  attempts: read('attempts'), cutoffs: read('cutoffs'), fresh: read('fresh'), warnings: read('fresh-warnings'),
}
const manifest = '4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7'
const sum = (rows, key) => rows.reduce((n, r) => n + Number(r[key]), 0)

function verify({ attempts, cutoffs, fresh, warnings }) {
  assert.equal(fields.length, 54)
  validateFresh(fresh, warnings, fields, 112000)
  assert.deepEqual(fresh.filter(r => r.verdict !== 'pass').map(r => [r.case, r.last, r.missing, r.extra]), [
    ['A13', '4043', '-', '4050'], ['A18', '3447', '-', '3450'],
    ['A46', '7803', '7800', '-'], ['A47', '7403', '7400', '-'],
  ])
  assert.deepEqual(['seats','live_states','live_checks','reports','covered','tail_states','tail_checks'].map(k => sum(fresh, k)),
    [277, 636440, 12754, 12754, 12752, 108, 0])
  assert.equal(fresh.flatMap(r => r.built.split(',')).reduce((n,v) => n + Number(v), 0), 88929)
  assert.ok(fresh.every(r => r.winner === '2'))
  for (const role of ['server', 'reader']) {
    const rows = warnings.filter(r => r.role === role)
    assert.deepEqual(['selector','missingMesh','checksum','aiFault','otherFault'].map(k => sum(rows, k)),
      [11027, 19601, 0, 96, 9])
  }

  const byField = id => fresh.find(r => r.case === id)
  const expected = [
    ['A29', 1, 28000, 900, 'server', 'timeout', 22031, 425, 1, 1],
    ['A29', 2, 28000, 3600, 'server', 'capped', 28001, 561],
    ['A29', 2, 28000, 3600, 'reader', 'no-result', 28004, 561],
    ['A29', 3, 56000, 7200, 'server', 'capped', 56001, 1121],
    ['A29', 3, 56000, 7200, 'reader', 'no-result', 56004, 1121],
    ['A29', 4, 112000, 16200, 'server', 'terminal', 58372, 1168],
    ['A29', 4, 112000, 16200, 'reader', 'terminal', 58374, 1168],
    ['A30', 1, 28000, 900, 'server', 'terminal', 24484, 490],
    ['A30', 1, 28000, 900, 'reader', 'timeout', 22922, 425, 0, 1],
    ['A30', 2, 28000, 3600, 'server', 'terminal', 24484, 490],
    ['A30', 2, 28000, 3600, 'reader', 'terminal', 24486, 490],
  ]
  assert.equal(attempts.length, expected.length)
  for (const [i, r] of attempts.entries()) {
    const [id, attempt, limit, allowance, role, result, states, checks, st = 0, ct = 0] = expected[i]
    const timeout = result === 'timeout'
    const end = byField(id)
    assert.deepEqual([r.case,+r.attempt,+r.limit,+r.allowance_s,r.stage,r.result,+r.states,+r.checks,
      +r.state_fragment,+r.check_fragment], [id,attempt,limit,allowance,role,result,states,checks,st,ct])
    assert.equal(r.process, timeout ? 'timeout' : 'normal')
    assert.ok(+r.elapsed_ms > 0 && Number.isSafeInteger(+r.elapsed_ms))
    assert.equal(+r.elapsed_ms >= 1000 * allowance, timeout)
    assert.equal(r.match_sha256, end.match_sha256)
    const extra = role === 'server' || timeout ? 0 : result === 'no-result' ? 3 : 2
    assert.deepEqual([+r.common_states,+r.common_checks,r.state_differences,r.check_differences,r.first_state,r.first_check],
      [states - extra,checks,'0','0','-','-'])
    if (timeout) assert.equal(r.replay_sha256, '-')
    else assert.match(r.replay_sha256, /^[a-f0-9]{64}$/)
    if (result === 'terminal') {
      assert.equal(+end.live_states, states - extra)
      assert.equal(+end.live_checks, checks)
      assert.equal(r.replay_sha256 === end.replay_sha256, attempt !== 1)
    }
  }
  assert.deepEqual(cutoffs.map(r => r.attempt), ['2', '3'])
  for (const c of cutoffs) {
    const pair = attempts.filter(r => r.case === 'A29' && r.attempt === c.attempt)
    assert.equal(c.case, 'A29')
    assert.equal(c.manifest_sha256, manifest)
    assert.equal(c.match_sha256, byField('A29').match_sha256)
    assert.notEqual(c.replay_sha256, byField('A29').replay_sha256)
    assert.ok(pair.every(r => r.replay_sha256 === c.replay_sha256))
    assert.deepEqual([c.server_end,c.reader_end,c.first_diagnostic,c.strict],
      ['stop-beat','no-result','wrong-reader-state-count','stopped'])
    assert.deepEqual([c.live_states,c.live_checks,c.tail_states,c.tail_checks,c.changed_states,c.changed_checks],
      [pair[0].states,pair[0].checks,'3','0','0','0'])
    assert.deepEqual([c.advances,+c.reports,c.covered,c.missing,c.extra],
      [pair[0].states,+c.live_checks - 1,c.reports,pair[0].limit,'-'])
  }
}

test('T33 counts one completed match per field, retaining every earlier attempt', () => verify(input))

for (const [label, change] of [
  ['hidden missing check', d => { d.fresh[45].missing = '-' }],
  ['two balanced omissions disguised by totals', d => {
    d.fresh[12].extra = '-'
    d.fresh[12].verdict = 'pass'
    d.fresh[12].reports = d.fresh[12].covered
    d.fresh[45].missing = '-'
    d.fresh[45].verdict = 'pass'
    d.fresh[45].reports = d.fresh[45].covered = d.fresh[45].live_checks
  }],
  ['discarded timeout', d => d.attempts.shift()],
  ['timeout promoted to clean exit', d => { d.attempts[8].process = 'normal' }],
  ['partial check counted as complete', d => { d.attempts[0].check_fragment = '0' }],
  ['changed command input', d => { d.attempts[4].match_sha256 = d.fresh[0].match_sha256 }],
  ['substituted final recording', d => { d.cutoffs[0].replay_sha256 = d.fresh[28].replay_sha256 }],
  ['cutoff promoted', d => { d.cutoffs[1].strict = 'pass' }],
  ['shutdown row counted as live', d => { d.attempts[6].common_states = d.attempts[6].states }],
  ['changed first state', d => { d.attempts[9].first_state = '1' }],
  ['missing field result', d => d.fresh.splice(7, 1)],
]) {
  test('T33 rejects ' + label, () => {
    const copy = structuredClone(input)
    change(copy)
    assert.throws(() => verify(copy), assert.AssertionError)
  })
}
