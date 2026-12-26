import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { records } from '../../audit.mjs'

const read = path=>records(readFileSync(new URL(path+'.tsv',import.meta.url),'utf8'),path)
const access=read('../T02/access')
const children=read('../T08/children')
const observed=read('../T25/sim-9').filter(row=>row.fixture==='T02')
const parents=new Set(children.map(r=>r.model))

for (const variant of ['only','except']) test('tree model isolation, '+variant,()=>{
  const data=read(variant)
  const lookup=new Map(data.map(r=>[r.scenario,r]))
  assert.equal(lookup.size,54)
  assert.equal(data.length,54)
  assert.equal(observed.length,54)
  const isolated=variant==='only'
  let loaded=0,changed=0
  for (const source of observed) {
    const id=source.scenario.toUpperCase()
    const row=lookup.get(id)
    const used=new Set(access.filter(r=>r.data_on==='*'||r.data_on.split(',').includes(id)).map(r=>r.vpath))
    const trees=[...parents].filter(p=>used.has(p))
    const outputs=new Set(children.filter(r=>trees.includes(r.model))
      .map(r=>r.spawned_blueprint.replace('_prop.bp','_lod0.scm')).filter(p=>used.has(p)))
    assert.equal(row.replay_sha256,source.replay_sha256)
    assert.deepEqual([+row.parents,+row.children,+row.override_reads],[trees.length,outputs.size,trees.length+outputs.size])
    if (+row.override_reads) loaded++
    assert.deepEqual([row.arm,row.exit,row.mismatches,row.first_check,row.check_vs_full],[variant,'0','0','-','-'])
    const original=isolated ? [source.first_state,source.different_states] : ['-','0']
    const full=isolated ? ['-','0'] : [source.first_state,source.different_states]
    assert.deepEqual([row.first_state,row.different_states],original,id)
    assert.deepEqual([row.first_vs_full,row.different_vs_full],full,id)
    assert.deepEqual([row.first_view,row.different_views],original,id)
    if (row.first_state==='-') assert.deepEqual([row.first_lanes,row.changed_entries],['-','0'])
    else {
      changed++
      assert.ok(+row.parents>0)
      assert.equal(row.first_lanes,'e2')
      assert.ok(+row.changed_entries>=+row.different_views)
    }
  }
  const sum=k=>data.reduce((n,r)=>n+(+r[k]),0)
  assert.deepEqual([loaded,sum('parents'),sum('children')],[42,267,380])
  assert.deepEqual([changed,sum('different_states'),sum('changed_entries')],isolated?[35,486,107033]:[0,0,0])
})
