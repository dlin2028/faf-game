import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {records} from '../../audit.mjs'

const read = file => readFileSync(new URL(file,import.meta.url),'utf8')
const rows = file => records(read(file+'.tsv'),file)
const arms = rows('arms'), files = rows('../T85/ordinary-models')
const keys = files.map(r=>r.model.toLowerCase()+'-'+r.level)
const get = id => arms.find(r=>r.arm===id)
const names = r => r.sim32_files==='-' ? [] : r.sim32_files.split(',')
const recordings = rows('recordings')
const reports = rows('reports')
const earlier = rows('../T86/compare').find(r=>r.case==='A29')
const order = ['B','T','E','C','split1a','split1b','split2a','split2b','reverse']

test('the partition uses whole files, retaining both URA0104 levels', () => {
  assert.deepEqual(arms.map(r=>r.arm),order)
  assert.deepEqual(arms.map(r=>+r.order),order.map((_,i)=>i+1))
  assert.equal(keys.length,7)
  for (const r of files) assert.notEqual(r.sim31_sha256,r.sim32_sha256)
  assert.deepEqual(names(get('B')),[])
  assert.deepEqual(names(get('T')),keys)
  assert.deepEqual(names(get('C')),['uaa0310-0'])
  assert.deepEqual(names(get('split1a')),['uaa0203-0','ues0202-0','urs0201-0'])
  assert.deepEqual(names(get('split2a')),['uaa0203-0'])
  for (const [whole,left,right] of [
    ['T','C','E'], ['E','split1a','split1b'], ['split1a','split2a','split2b'], ['T','split2a','reverse']
  ]) {
    const a = names(get(left)), b = names(get(right))
    assert.ok(a.every(k=>!b.includes(k)))
    assert.deepEqual([...a,...b].sort(),names(get(whole)))
  }
  assert.equal(new Set(arms.map(r=>r.manifest_sha256)).size,arms.length)
  for (const [id,edition] of [['B',31],['T',32]]) {
    const pin = JSON.parse(read('../../../forms/sim-'+edition+'/edition.json'))
    assert.equal(get(id).manifest_sha256,pin.manifest_sha256)
  }
})

test('UAA0203 level zero alone switches the observed prefix in both directions', () => {
  assert.equal(earlier.first_state,'14400')
  assert.equal(earlier.first_state,earlier.first_check)
  const states = 14451 - +earlier.first_state
  const checks = 290 - +earlier.first_check/50
  for (const field of ['states_sha256','checks_sha256']) {
    assert.notEqual(get('B')[field],get('T')[field])
  }
  for (const r of arms) {
    const id = names(r).includes('uaa0203-0') ? 'T' : 'B'
    const parent = get(id)
    assert.equal(r.required, ['B','T','reverse'].includes(r.arm) ? id : '-')
    assert.equal(r.through_14400,id)
    assert.equal(r.through_14450,id)
    for (const key of ['B','T']) {
      const changed = key!==id
      assert.equal(+r['states_vs_'+key], changed?states:0)
      assert.equal(+r['checks_vs_'+key], changed?checks:0)
    }
    assert.equal(r.states_sha256,parent.states_sha256)
    assert.equal(r.checks_sha256,parent.checks_sha256)
  }
})

test('the nine stopped recordings each lack the final report despite two different live checks', () => {
  assert.deepEqual(recordings.map(r=>r.arm),order)
  assert.equal(new Set(recordings.map(r=>r.recording_sha256)).size,9)
  assert.equal(reports.length,289)
  for (const r of recordings) {
    assert.deepEqual([+r.advances,+r.reports,+r.missing],[14451,289,14450])
    const offsets = reports.map((p,i)=>{
      assert.equal(+p.beat,50*i)
      const prior = +p[r.arm]
      assert.ok(Number.isInteger(prior) && prior<+r.advances)
      if (i) assert.ok(prior>=+reports[i-1][r.arm])
      assert.ok(prior>=+p.beat && prior<=+p.beat+127)
      return prior-p.beat
    })
    assert.equal(offsets[0],0)
    assert.equal(+r.on_beat,offsets.filter(d=>!d).length)
    assert.equal(+r.max_delay,Math.max(...offsets))
    assert.equal(+r.bytes,111395)
    assert.equal(+r.selector,get(r.arm).through_14450==='B'?2:0)
    assert.deepEqual([+r.preferences,+r.discarded,+r.other_fault,+r.other_warning],[1,9,1,6])
  }
})
