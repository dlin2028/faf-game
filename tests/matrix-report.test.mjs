import assert from 'node:assert/strict'
import test from 'node:test'
import { load, validate } from '../spec/reference/fixtures/T66/validate.mjs'

const data = load()
const row = (table,label)=>table.find(r=>r.test===label)
test('T66 checks both rejected attempts separately from the full standalone run',()=>{
  assert.deepEqual(validate(data),{cases:265,slots:550,states:44140,checks:1010})
  assert.equal(data.runs[0].match_sha256,data.runs[1].match_sha256)
  assert.notEqual(data.runs[0].limit,data.runs[1].limit)
})

test('fourteen single-choice changes differ from the default state sequence',()=>{
  const settings = data.runs.filter(r=>r.test.startsWith('matrix-s'))
  const different = settings.filter(r=>r.states_sha256!==data.runs[0].states_sha256)
  assert.equal(settings.length,208)
  assert.equal(different.length,14)
  assert.deepEqual(different.map(r=>r.override),[
    ...Array(9).fill('UnitCap'),'PrebuiltUnits','TeamSpawn','TeamSpawn','TeamSpawn','TeamLock'
  ])
})

test('shutdown, warning and cache totals agree with the final report',()=>{
  const sum = key=>data.runs.reduce((n,r)=>n+Number(r[key]),0)
  assert.deepEqual([sum('advances'),sum('extra_states'),sum('extra_checks')],[46432,3087,0])
  const lags = data.reports.map(r=>r.prior_advances-r.beat)
  assert.equal(Math.max(...lags),14)
  assert.equal(lags.filter(n=>n===0).length,347)
  for (const [i,r] of data.runs.entries()) {
    const counts = r.field==='A12' ? ['1','0','16'] : ['16','8','171']
    for (const m of data.markers.slice(i*2,i*2+2)) {
      assert.deepEqual([m.expansion,m.large_expansion,m.rally],counts)
      assert.deepEqual([m.preference_faults,m.otherWarning,m.warnings,m.rally_warnings],['1','6','7','0'])
    }
  }
})

const changes = {
  'lost first pilot':d=>d.attempts.splice(0,6),
  'later verdict credited to the first pilot':d=>row(d.attempts,'matrix-s12-1').passed='true',
  'unstarted reader credited to the first full batch':d=>row(d.attempts,'matrix-s21-1').reader_status='0',
  'native refusal on the typed flag':d=>row(d.runs,'matrix-s12-1').reader_status='1',
  'missing playback of instant assist':d=>row(d.runs,'matrix-s21-1').reader_status='-',
  'changed recording from the failed pilot':d=>row(d.attempts,'matrix-s12-1').recording_sha256=d.runs[0].recording_sha256,
  'missing second diagnostic':d=>row(d.runs,'matrix-s21-1').header_issues='FafInstantAssist',
  'missing ordinary header rejection':d=>row(d.runs,'matrix-s12-1').header_diagnostic='-',
  'undeclared flag':d=>d.runs[0].flag='1',
  'wrong manifest':d=>d.meta.manifestSha256=d.runs[0].recording_sha256,
  'changed native tool':d=>d.meta.tools[0].sha256=d.meta.tools[1].sha256,
  'different input order':d=>d.runs.reverse(),
  'wrong player count':d=>row(d.runs,'matrix-n8').slots='7',
  'wrong selected field':d=>row(d.runs,'matrix-n1').field='A12',
  'wrong seed':d=>d.runs[0].seed='4165',
  'different option type':d=>row(d.runs,'matrix-s12-1').wire_value_json='true',
  'missing sandbox':d=>row(d.runs,'matrix-n1').override='-',
  'opponent changed':d=>d.runs.at(-1).opponents='easy,adaptive',
  'wrong first faction':d=>d.runs.at(-1).factions='4,1',
  'wrong roster order':d=>d.runs[0].order='ARMY_2,ARMY_1',
  'wrong match identity':d=>d.runs[0].match_sha256=d.runs.at(-1).match_sha256,
  'missing final AI state':d=>d.runs[1].states--,
  'extra shutdown row credited as live':d=>d.runs[0].extra_states--,
  'wrong shutdown checks':d=>d.runs[1].extra_checks++,
  'lost startup comparison':d=>d.reports.shift(),
  'late zero report':d=>d.reports[0].prior_advances='1',
  'late scheduled check':d=>d.reports[3].prior_advances='178',
  'wrong check length':d=>d.reports.at(-1).digest='-',
  'report from a different case':d=>d.reports[2].test='matrix-base',
  'missing commander read':d=>d.access[1].commanders='-',
  'different registry':d=>d.access.at(-1).registry--,
  'different AI archetype':d=>d.markers[1].archetypes='-',
  'wrong cache status':d=>d.markers[0].rally_cache='unknown',
  'hidden warning':d=>d.markers[0].warnings--,
  'hidden failure':d=>d.meta.summary.failures.push('matrix-base')
}
for (const [cause,change] of Object.entries(changes)) {
  test('T66 rejects '+cause,()=>{
    const altered = structuredClone(data)
    change(altered)
    assert.throws(()=>validate(altered),assert.AssertionError)
  })
}
