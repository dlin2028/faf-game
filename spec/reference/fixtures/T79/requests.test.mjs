import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const table = name => records(readFileSync(new URL(name+'.tsv',import.meta.url),'utf8'),name)
const sha = rows => createHash('sha256').update(rows.map(r=>r.join('\t')+'\n').join('')).digest('hex')
const requests = table('requests')
const order = table('error-order')
const actors = table('actors')
const [summary] = table('observed')

test('native calls distinguish errors from validity misses and invalid operations',()=>{
  const counts = table('statuses')
  assert.deepEqual([summary.rows,summary.ordinary_misses],['9448174','2716'])
  assert.equal(summary.statuses_sha256,'2eb5d80fcf950d9f2b625084f734215c9349d3808eaefc09daf93947103fdc19')
  assert.equal(summary.errors_sha256,'64cdb6d83e0ffe114e042e3954eb91cc88ec09f68b5894a66768e1dd5d1e9a40')
  const values = Object.fromEntries(counts.map(r=>[r.status,+r.count]))
  assert.equal(Object.keys(values).length,counts.length)
  assert.ok(Object.values(values).every(n=>Number.isInteger(n)&&n>0))
  assert.equal(Object.values(values).reduce((a,b)=>a+b,0),+summary.rows)
  assert.equal(sha(counts.map(r=>[r.status,r.count])),summary.statuses_sha256)
  assert.equal(values.error,+summary.errors)
  assert.equal(values.miss,+summary.ordinary_misses)
  assert.equal(values.invalid??0,+summary.invalid)
  assert.deepEqual(table('unresolved'),[])
  assert.deepEqual([summary.errors,summary.invalid,summary.unresolved],['60','0','0'])
})

test('each failed native call has one warning with the same method, actor hint and selector',()=>{
  const warnings = table('warnings')
  const count = new Map()
  const sequence = []
  assert.equal(order.length,+summary.errors)
  for (const [i,r] of order.entries()){
    assert.equal(r.ordinal,String(i+1))
    const item = requests[+r.group-1]
    const warning = warnings.find(w=>+w.first<=i+1&&i+1<=+w.last)
    assert.equal(item.group,r.group)
    assert.deepEqual([item.selector,item.api,item.log_actor],
      [warning.selector,'cfunc_'+warning.method+'L',warning.log_actor])
    assert.ok([item.log_actor,item.reported].every(token=>token==='-'||token===item.unit))
    assert.deepEqual([item.arg,item.rule,item.kind,item.status],['2','extended','string','error'])
    count.set(r.group,(count.get(r.group)??0)+1)
    sequence.push([item.model.split('/').at(-1),item.reported,item.api,item.arg,item.rule,item.kind,item.selector,'-',item.status])
  }
  assert.deepEqual([...count],requests.map(r=>[r.group,+r.calls]))
  assert.equal(sha(sequence),summary.errors_sha256)
})

test('each requested model has a unique T06 registration and positive reads on all three readers',()=>{
  const owners = table('../T06/actors')
  const limits = table('../../model-limits')
  const access = table('../T06/access')
  const runs = table('../T06/runs')
  const reads = table('reads')
  assert.equal(actors.length,5)
  assert.equal(requests.length,5)
  assert.deepEqual([...new Set(requests.map(r=>r.model))],actors.map(r=>r.model))
  assert.equal(reads.length,3*actors.length)
  for(const {unit,model,test,bound,recording_sha256} of actors){
    assert.equal(model,'/units/'+unit+'/'+unit+'_lod0.scm')
    assert.deepEqual(owners.filter(r=>r.model.endsWith('/'+unit+'_lod0.scm')).map(r=>[r.unit,r.model,r.test]),[[unit,model,test]])
    assert.deepEqual(limits.filter(r=>r.vpath===model).map(r=>[r.provider,r.bone_count]),[['units.scd',bound]])
    assert.deepEqual(access.filter(r=>r.vpath===model&&r.operations.split(',').includes('read'))
      .map(r=>[r.provider,r.data_on]),[['units.scd',test]])
    assert.equal(runs.find(r=>r.test===test).replay_sha256,recording_sha256)
    const positive = reads.filter(r=>r.model===model)
    assert.deepEqual(positive.map(r=>r.role),['reader','plain','observer'])
    assert.ok(positive.every(r=>r.source==='sim-30'&&r.reads===(unit==='xsl0303'?'2':'1')))
    for(const row of requests.filter(r=>r.model===model)){
      assert.deepEqual([row.unit,row.control],[unit,test])
    }
  }
})

test('all five requests need a new control after checking the forty earlier query tables',()=>{
  const list = path => readdirSync(new URL(path,import.meta.url)).sort()
  const studies = list('../').filter(n=>/^T\d+$/.test(n)&&+n.slice(1)<79)
  const earlier = studies.flatMap(s=>list('../'+s+'/').filter(n=>n.endsWith('model-queries.tsv'))
    .map(n=>'../'+s+'/'+n.slice(0,-4)))
  assert.equal(earlier.length,40)
  const sameName = earlier.flatMap(file=>table(file).filter(r=>
    r.kind==='string'&&requests.some(q=>q.selector===r.selector)))
  assert.equal(sameName.length,7)
  assert.deepEqual([...new Set(sameName.map(r=>r.model.split('/')[2]))],['uea0104','ura0107','xaa0305'])
  for (const q of requests){
    assert.ok(!sameName.some(r=>q.model===r.model&&q.selector===r.selector))
    assert.equal(q.measurement,'new')
  }
  assert.deepEqual(table('prior'),[])
})
