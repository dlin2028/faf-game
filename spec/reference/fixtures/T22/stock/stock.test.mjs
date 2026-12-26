import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { records } from '../../../audit.mjs'

const read = path=>records(readFileSync(new URL(path+'.tsv',import.meta.url),'utf8'),path)
const byName = rows=>new Map(rows.map(r=>[r.scenario.toUpperCase(),r]))
const changed = byName(read('../../T20/timing'))
const variants = [
  ['reflect','sim7','60004f12021408daace6c0e335b5db3ff061032493f96e397213e2ce02c813f7'],
  ['reach','sim8','11dffd2d4c0686285d8950ab8b9772dc9ec4070e8c83309b4c022be64acd9f43']
]
for (const [name,version,hash] of variants) {
  const baseline = byName(read('../../T25/sim-'+version.slice(3)).filter(r=>r.fixture==='T02'))
  for (const arm of ['isolated','full']) test(name+' '+arm+' matches the correct recordings and construction window',()=>{
    const rows = read(name+'-'+arm)
    assert.equal(rows.length,54)
    assert.equal(baseline.size,54)
    assert.equal(changed.size,11)
    assert.deepEqual(new Set(rows.map(r=>r.scenario)),new Set(baseline.keys()))
    const reflection = name==='reflect'
    const early = new Set(reflection?['SCMP_039','X1MP_011']:[])
    let exact = 0
    let beats = 0
    for (const row of rows) {
      const key = row.scenario
      const old = baseline.get(key)
      const timing = changed.get(key)
      assert.equal(row.group,timing?'changed':'control')
      assert.equal(row.model_sha256,hash)
      assert.equal(row.replay_sha256,old.replay_sha256)
      for (const k of ['first_state','different_states','first_check']) assert.equal(row[version+'_'+k],old[k])
      assert.deepEqual([row.exit,row.native_mismatches,row.first_check],['0','0','-'])
      assert.equal(row.timing_equal,early.has(key)?'no':'yes')
      const empty = key==='SCMP_007'
      for (const kind of ['generated','reference']) assert.equal(+row[kind+'_creations'],empty?0:2)
      for (const what of ['unit','projectile']) {
        const ref = row['first_reference_'+what]
        if (timing) assert.equal(ref,timing['reference_'+what])
        if (empty) assert.equal(ref,'-')
        else assert.ok(+ref>=50 && +ref<=75)
        assert.equal(row['first_generated_'+what],early.has(key)?String(+ref-1):ref)
      }
      for (const lane of ['state','view']) {
        const first = row['first_'+lane]
        const count = +row['different_'+lane+'s']
        assert.equal(first==='-',count===0)
        if (count) assert.ok(+first>=0 && count>0 && +first+count<=76)
      }
      assert.equal(+row.different_entries===0,row.first_view==='-')
      if (arm==='isolated') {
        assert.equal(row.first_view,row.first_state)
        assert.equal(row.first_state,early.has(key)?row.first_generated_unit:'-')
      }
      if (row.first_state==='-') exact++
      beats+=+row.different_states
    }
    const expected = arm==='isolated' ? (reflection?[52,27]:[54,0]) : (reflection?[18,512]:[19,487])
    assert.deepEqual([exact,beats],expected)
  })
}
