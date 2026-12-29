import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'

const rows = path=>table(new URL('../spec/reference/fixtures/'+path+'.tsv',import.meta.url))
const jobs = family=>familyCases(family).map(o=>generate(o).job)

test('T328 and T330 reproduce the reviewed scripts and keep input identities distinct',()=>{
  for (const [key,trial] of [['power','T328'],['service','T330']]) {
    const pins=rows(trial+'/pins')
    assert.deepEqual(jobs(key).map(j=>[j.id,j.digest]),pins.map(p=>[p.id,p.scriptSHA256]))
    assert.equal(new Set(pins.map(p=>p.nativeRecordingSHA256)).size,4)
  }
  for (const restore of [0,39.5,70,'72'])
    assert.throws(()=>generate({...familyCases('power')[0],restore}))
  for(const extra of [{actor:'xsl0001'},{pauseAfter:5},{idleTicks:2},{start:5},{cap:90},{field:'slope'}])
    assert.throws(()=>generate({...familyCases('service')[0],...extra}))
})

test('T328 distinguishes absent power, a transient return and sustained recovery',()=>{
  const timeline=rows('T328/timeline').filter(r=>r.id==='power-72-p')
  assert.deepEqual([41,42,74,81,82,133].map(t=>{
    const s=timeline.find(r=>+r.tick===t)
    assert.equal(s.bit,'true')
    return [s.active,+s.delivered]
  }),[['false',1],['false',Math.fround(0.8)],['false',1],['true',1],['false',1],['true',1]])
  const events={byStage:{supply:{rows:294,different:1}},points:{}}
  const items=activation({job:jobs('power')[3],events})
  assert(items.some(r=>r.stage==='supply' && r.state==='different' && r.mechanic==='economy'))
  assert(items.some(r=>r.stage==='shield' && r.scope==='power interruption and recovery'))
})

test('T330 links the final ownership change to capture, separate from repair and reclaim',()=>{
  const transitions=rows('T330/transitions')
  for(const job of jobs('service').filter(j=>!j.probe)){
    const ref=transitions.filter(r=>r.id===job.id.slice(0,-1)+'p' && !/^(eco|work)\|/.test(r.marker))
      .map(({tick,marker})=>({tick,marker}))
    ref.push({tick:'399',marker:'end'})
    const events=compareEvents(job,ref,ref)
    assert.equal(events.different,0)
    assert.equal(events.sites['site/3'].rows,job.clear ? 4 : 3)
    const i=ref.length-2
    const wrong=ref.with(i,{tick:'398',marker:ref[i].marker.replace('|3|1|600','|3|2|600')})
    assert.throws(()=>compareEvents(job,wrong,wrong))
    const changed=compareEvents(job,ref,wrong)
    assert.equal(changed.first.field,'army')
    const act=activation({job,events:changed})
    assert.deepEqual(act.filter(r=>r.state==='different').map(r=>r.mechanic),['capture'])
    assert(!act.some(r=>r.mechanic==='interruption'))
    if(job.clear) assert.throws(()=>compareEvents(job,ref.filter(r=>!r.marker.startsWith('clear|')),ref))
  }
})

test('T330 validates engineer parent routes and preserves an alternative timing',()=>{
  const controls=table(new URL('../spec/v2/attachments/controls.tsv',import.meta.url))
  for(const actor of ['uel0105','url0105','xsl0105']){
    const opts={...familyCases('service')[3],actor,start:14,pauseAfter:17,idleTicks:27}
    const {job}=generate(opts)
    assert.deepEqual([job.clear,job.resume],[31,58])
    const model=controls.filter(r=>r.key===actor)
    const path=job.route.map(i=>model.find(c=>+c.slot===i))
    assert.deepEqual(path.map(c=>+c.parent),[-1,...job.route.slice(0,-1)])
    assert.equal(path.at(-1).selector,job.selector)
  }
})
