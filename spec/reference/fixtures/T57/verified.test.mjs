import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../T33/revision.mjs'
import edition from '../../../forms/sim-29/edition.json' with {type:'json'}

const table = name => read(import.meta.url, name)
const targets = table('a30-targets')
const runs = table('../T06/runs')
const initial = table('a30-controls')
const verified = table('verified')
const coverage = table('verified-coverage')
const identity = r => [r.test,r.model,r.selector]
const controls = ['final1','final2','final3','final4']

function check(rows, tests) {
  assert.equal(rows.length, 9)
  assert.deepEqual(rows.map(identity), targets.map(identity))
  assert.deepEqual(tests.map(r=>r.control),controls)
  for (const [i,r] of rows.entries()) {
    const source = runs.find(x=>x.test===r.test)
    assert.equal(r.case, 'A30')
    assert.equal(r.verified_slot, targets[i].index)
    assert.equal(r.manifest_sha256, edition.manifest_sha256)
    assert.equal(r.recording_sha256, source.replay_sha256)
    const before = initial.find(t=>t.test===r.test && t.provider==='sim-26' && t.observer==='true')
    const ref = initial.find(t=>t.test===r.test && t.provider==='reference' && t.observer==='true')
    assert.deepEqual([before.validity,ref.validity], ['false','true'])
    assert.deepEqual([r.clean_reads,r.observer_reads,r.registry,r.ended],['1','1','5334','False'])
    assert.deepEqual([r.states,r.checks,r.reports], [ref.states,ref.checks,ref.reports])
    assert.equal(+r.warnings, +source.reader_warnings + Number(r.mismatches))
    assert.equal(+ref.warnings, +source.reader_warnings + 1)
    assert.equal(+r.warnings+1,+before.warnings)
    const control = tests.find(t=>t.control===r.test)
    assert.equal(+control.new_names, rows.filter(t=>t.test===r.test).length)
    assert.deepEqual([control.checked_states,control.altered_states,control.first_state,control.last_state],
      ['61','56','5','60'])
    assert.deepEqual([control.changed_checks,control.first_check],['1','50'])
    assert.deepEqual([r.first_state_vs_reference,r.first_check_vs_reference],[control.first_state,control.first_check])
    const absent = r.test==='final3'
    assert.deepEqual([control.reported_beats,control.missing_beats,control.native_mismatches,r.reports],
      absent ? ['0','50','0','1'] : ['0,50','-','1','2'])
    assert.deepEqual([r.clean_status,r.observer_status,r.mismatches],Array(3).fill(control.native_mismatches))
  }
}

test('sim-29 binds nine names, preserving all four measured disagreements',()=>check(verified,coverage))
for (const [name, mutate] of [
  ['missing slot',(r)=>r.pop()],
  ['different slot',(r)=>r[2].verified_slot='18'],
  ['different input',(r)=>r[3].recording_sha256=r[0].recording_sha256],
  ['missing file read',(r)=>r[5].clean_reads='0'],
  ['false agreement',(r,c)=>c[2].changed_checks='0'],
  ['invented report',(r,c)=>c[2].missing_beats='-'],
  ['hidden observer mismatch',(r)=>r[0].observer_status='0'],
]) {
  test('sim-29 marker control rejects ' + name,()=>{
    const [r,c]=structuredClone([verified,coverage])
    mutate(r,c)
    assert.throws(()=>check(r,c),assert.AssertionError)
  })
}
