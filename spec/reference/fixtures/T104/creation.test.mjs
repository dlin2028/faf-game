import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import test from 'node:test'
import {records} from '../../audit.mjs'

const url = file => new URL(file,import.meta.url)
const table = name => records(readFileSync(url(name+'.tsv'),'utf8'),name)
const plan = table('plan'), pairs = table('results'), queries = table('a29-model-queries')
const passes = table('passes'), runs = table('readers')
const one = list => { assert.equal(list.length,1); return list[0] }

test('nine A29 errors give seven creation queries on three actors, held family last', () => {
  const errors = table('../T100/requests'), actors = table('../T06/actors')
  const limits = table('../../model-limits')
  assert.deepEqual(plan.map(r=>r.group),['3','1','2','4','5','6','7'])
  assert.deepEqual(plan.map(r=>r.stage),['first','first','first','held','held','held','held'])
  assert.equal(plan.reduce((total,r)=>total+Number(r.calls),0),9)
  for (const [i,r] of plan.entries()) {
    const actual = one(errors.filter(e=>e.group===r.group))
    for (const k of ['unit','model','api','arg','rule','kind','selector','calls']) assert.equal(r[k],actual[k],k)
    const actor = one(actors.filter(t=>t.model===r.model))
    assert.deepEqual([actor.test,actor.seq,actor.unit],[r.test,r.seq,r.unit])
    assert.equal(one(limits.filter(t=>t.vpath===r.model)).bone_count,r.bound)
    assert.equal(r.order,String(i+1))
    assert.equal(r.unit==='xea0306',r.stage==='held')
    assert.deepEqual([r.probe_api,r.probe_arg,r.probe_rule,r.probe_kind],
      ['cfunc_EntityIsValidBoneL','2','test','string'])
  }
})

test('each new name has a unique in-range slot and no earlier incompatible measurement', () => {
  const dirs = readdirSync(url('../')).filter(n=>/^T\d+$/.test(n)&&+n.slice(1)<100)
  const sources = dirs.flatMap(d=>readdirSync(url('../'+d+'/'))
    .filter(n=>n.endsWith('model-queries.tsv')).map(n=>'../'+d+'/'+n.slice(0,-4)))
  assert.equal(sources.length,41)
  const earlier = sources.flatMap(table).filter(q=>q.kind==='string')
  assert.equal(queries.length,7)
  assert.equal(pairs.length,7)
  assert.deepEqual(pairs.map(r=>+r.reference_index),[26,32,38,111,112,104,94])
  for (const [i,p] of plan.entries()) {
    const r = pairs[i], q = queries[i]
    for (const k of ['order','test','seq','unit','selector','reference','sim32']) assert.equal(p[k],r[k],k)
    assert.deepEqual([r.reference,r.sim32,r.sim32_index],['hit','miss','-'])
    assert.deepEqual([q.model,q.api,q.arg,q.rule,q.kind,q.selector,q.index,q.status,q.tests],
      [p.model,p.probe_api,p.probe_arg,p.probe_rule,p.probe_kind,p.selector,r.reference_index,r.reference,r.test])
    assert.ok(Number.isInteger(+q.index)&&+q.index>=0&&+q.index<+p.bound)
    const other = [...earlier,...queries.slice(0,i)].filter(e=>e.model===q.model)
    assert.ok(!other.some(e=>e.selector===q.selector || (e.status==='hit' && e.index===q.index)))
  }
})

test('all eight reads retain ordered controls, positive reads and earlier stream identities', () => {
  const limits = table('controls'), observed = table('observed-controls')
  const reads = table('reads'), streams = table('../T80/streams')
  const earlier = [...table('../T79/short-readers').filter(r=>r.provider==='reference'),
    ...table('../T85/lookup-readers').filter(r=>r.provider==='sim-32')]
  assert.deepEqual(runs.map(r=>+r.order),[1,2,3,4,5,6,7,8])
  assert.equal(passes.length,8)
  assert.equal(observed.length,10)
  assert.equal(reads.length,20)
  for (const [i,r] of runs.entries()) {
    const p = passes[i]
    for (const k of ['order','test','provider','role','exit','warnings','mismatches']) assert.equal(r[k],p[k],k)
    const profile = one(streams.filter(s=>s.profile===p.profile))
    const old = one(earlier.filter(s=>s.test===r.test&&s.provider===r.provider&&s.role===r.role))
    assert.equal(+profile.states,+p.live + +p.later)
    assert.deepEqual([r.registry_sha256,r.states_sha256,r.checks_sha256],
      [profile.registry_sha256,profile.states_sha256,profile.checks_sha256])
    assert.deepEqual([r.registry_sha256,r.states_sha256,r.checks_sha256,r.notice_order_sha256],
      [old.registry_sha256,old.states_sha256,old.digests_sha256,old.notice_order_sha256])
    for (const k of ['live','later','checks','reports']) assert.equal(p[k],old[k])
    assert.equal(r.events,p.probes)
    assert.equal(+r.calls>0,r.role==='observed')
    const group = observed.filter(t=>t.order===r.order)
    const wanted = limits.filter(t=>t.test===p.test)
    assert.equal(group.length,p.role==='observed'?wanted.length:0)
    for (const t of wanted) {
      const read = one(reads.filter(s=>s.order===r.order&&s.model===t.model))
      assert.equal(read.origin,t.selector==='Floatation'?'units.nx2':r.provider==='reference'?'units.scd':'sim-32')
      assert.equal(read.count,'1')
      if (p.role==='plain') continue
      const call = one(group.filter(s=>s.unit===t.unit&&s.selector===t.selector))
      assert.deepEqual([call.index,call.status],[t.index,t.status])
      assert.equal(+call.count,t.selector==='Floatation'&&p.test==='final1'?2:1)
    }
  }
})
