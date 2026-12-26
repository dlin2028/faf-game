import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

export function read(root, file) {
  const [header, ...body] = readFileSync(join(root,file+'.tsv'),'utf8').trimEnd().split(/\r?\n/)
  const keys = header.split('\t')
  return body.map(line => {
    const cells = line.split('\t')
    assert.equal(cells.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,cells[i]]))
  })
}

const sum = (rows,key) => rows.reduce((n,row)=>n+Number(row[key]),0)
const get = (rows,id,arm) => {
  const selected = rows.filter(r=>r.id===id && r.provider===arm)
  assert.equal(selected.length,1)
  return selected[0]
}

export function history(root) {
  const data = name => read(root,name)
  const only = data('T29/only'), except = data('T29/except')
  const later = data('T25/sim-28').filter(row=>row.fixture==='T02')
  for (const table of [only, except, later]) {
    assert.equal(table.length,54)
    assert.equal(new Set(table.map(r=>r.replay_sha256)).size,54)
  }
  let matching = 0, changed = 0, empty = 0, bothMatch = 0
  for (const row of only) {
    const converse = except.find(r=>r.replay_sha256===row.replay_sha256)
    const full = later.find(r=>r.replay_sha256===row.replay_sha256)
    assert.equal(converse.scenario,row.scenario)
    assert.equal(full.scenario,row.scenario.toLowerCase())
    const reads = Number(row.parents)+Number(row.children)
    assert.deepEqual([row.arm,converse.arm],['only','except'])
    assert.deepEqual([row.parents,row.children],[converse.parents,converse.children])
    for (const arm of [row,converse]) {
      assert.deepEqual([arm.exit,arm.mismatches,arm.first_check,arm.check_vs_full],['0','0','-','-'])
      assert.equal(arm.first_view,arm.first_state)
      assert.equal(arm.different_views,arm.different_states)
    }
    assert.deepEqual([full.exit,full.native_mismatches,full.live_beats,full.live_checks,
      full.registry,full.map_read], ['0','0','76','2','true','true'])
    assert.equal(+row.override_reads,reads)
    assert.equal(+converse.override_reads,reads)
    const differing = +row.different_states
    if (differing) {
      assert.ok(+row.parents>0 && +row.children>0 && +row.changed_entries>0)
      assert.equal(row.first_lanes,'e2')
      changed++
    } else {
      assert.deepEqual([row.first_state,row.changed_entries],['-','0'])
      if (reads) matching++
      else empty++
      if (+row.parents && +row.children) bothMatch++
    }
    assert.equal(row.first_vs_full,'-')
    assert.equal(row.different_vs_full,'0')
    assert.equal(converse.different_states,'0')
    assert.equal(converse.changed_entries,'0')
    assert.equal(converse.first_vs_full,row.first_state)
    assert.equal(converse.different_vs_full,row.different_states)
    assert.equal(full.first_state,row.first_state)
    assert.equal(full.different_states,row.different_states)
    assert.deepEqual([full.missing_states,full.missing_checks,full.different_checks],['0','0','0'])
  }
  const children = data('T08/children')
  const products = data('T28/products')
  for (const family of ['d','o']) {
    const [parent,...members] = products.filter(p=>p.family===family)
    const source = parent.blueprint.replace('_prop.bp','_lod0.scm')
    const slots = children.filter(r=>r.model===source)
    assert.equal(slots.length,sum(members,'expected_split_count'))
    assert.deepEqual(slots.map(r=>+r.index),slots.map((_,i)=>i+1))
    for (const m of members) {
      assert.equal(slots.filter(r=>r.spawned_blueprint===m.blueprint).length,+m.expected_split_count)
    }
  }

  const comparisons = data('T28/comparison'), readers = data('T28/readers')
  const trials = data('T28/trials'), activity = data('T28/activity')
  assert.deepEqual([trials.length,comparisons.length,readers.length],[20,100,100])
  const interaction = {}, controls = {}
  for (const arm of ['empty','group','child','both']) {
    const rows = trials.map(t=>get(comparisons,t.id,arm))
    for (const r of rows) {
      const run = get(readers,r.id,arm)
      assert.equal(r.same_requests,'true')
      assert.equal(r.same_play,String(r.samples==='0'))
      assert.equal(+r.checks,+run.native_mismatches)
      for (const key of ['states','checks','views','entries']) assert.equal(run[key],run['observed_'+key])
      if (run.active==='false' || arm==='empty') assert.equal(r.exact,'true')
      if (arm==='group') {
        const trial = trials.find(t=>t.id===r.id)
        const kind = trial.stage==='early' ? 'early' : trial.action
        const bucket = controls[kind] ??= [0,0,0,0]
        bucket[0]++
        if (+r.states) bucket[1]++
        if (+r.checks) bucket[2]++
        if (+r.samples) bucket[3]++
      }
    }
    const affected = rows.filter(r=>r.same_play==='false')
    assert.ok(affected.every(r=>trials.some(t=>t.id===r.id && t.stage!=='early' && t.action==='split')))
    interaction[arm] = {
      active:trials.filter(t=>get(readers,t.id,arm).active==='true').length,
      states:rows.filter(r=>+r.states).length,
      checks:rows.filter(r=>+r.checks).length,
      play:affected.length,
    }
  }
  const delayed = trials.filter(t=>t.stage!=='early' && t.action==='split').map(t=>{
    const a = get(activity,t.id,'reference'), b = get(activity,t.id,'group')
    const c = get(activity,t.id,'child'), d = get(activity,t.id,'both')
    const omit = ({provider,...rest})=>rest
    assert.deepEqual(omit(a),omit(c))
    assert.deepEqual(omit(b),omit(d))
    for (const key of ['requests','remaining','reclaimed_mass','reclaimed_energy']) assert.equal(a[key],b[key])
    return [t.id,t.stage,...[a,b].flatMap(r=>[r.first_moving,+r.first_reclaim,+r.first_credit,
      +r.first_empty,+r.last_credit]),+b.last_credit-a.last_credit]
  })
  return {opening:{changed,matching,bothMatch,empty,parents:sum(only,'parents'),children:sum(only,'children'),
    states:sum(later,'live_beats'),differences:sum(only,'different_states'),
    checks:sum(later,'live_checks'),entries:sum(only,'changed_entries')},interaction,controls,delayed}
}
