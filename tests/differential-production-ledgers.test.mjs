import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'

const fixture = name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const sum = (rows,key)=>rows.reduce((n,r)=>n+Number(r[key]),0)
const before = '63c8109f91e9b61eec0f06379ff4eaa72f8c203d948d3d27a6ff9974e260e054'
const groups=[
  ['T560',['strategic','strategicExtended'],{base:[12,8392],silo:[6,0]}],
  ['T563',['generation'],{base:[10,5880],activeb:[10,1708],fullb:[10,0]}],
  ['T566',['wreck'],{base:[2,793],owners:[2,118],motion:[2,40],props:[2,0]}]
]

for(const [group,families,expected] of groups) {
  test(group+' keeps the same recordings and isolates the changed observations',()=>{
    const jobs=families.flatMap(name=>familyCases(name)).map(o=>generate(o).job)
    const trials=fixture(group+'/trials')
    const stages=fixture(group+'/stages')
    const files=fixture(group+'/files')
    const base=new Map(trials.filter(r=>r.profile==='base').map(r=>[r.id,r]))
    assert.deepEqual([...base.keys()].sort(),jobs.map(j=>j.id).sort())
    assert.deepEqual([...new Set(trials.map(r=>r.profile))],Object.keys(expected))
    for(const [profile,[count,different]] of Object.entries(expected)){
      const runs=trials.filter(t=>t.profile===profile)
      const selected=files.filter(r=>(r.profile??'silo')===profile)
      const layer=profile==='base'?'-':selected[0].layer
      assert(selected.every(row=>row.layer===layer))
      assert.equal(runs.length,count)
      assert.equal(new Set(runs.map(t=>t.id)).size,count)
      assert.equal(sum(runs,'changed'),different)
      for(const t of runs){
        const old=base.get(t.id)
        const job=jobs.find(j=>j.id===t.id)
        const events=stages.filter(r=>r.id===t.id && r.profile===profile)
        assert.deepEqual([t.pin,t.layer,t.script],[before,layer,job.digest])
        assert.deepEqual([+t.cap,+t.states,+t.checks,+t.received],[job.cap,job.cap+1,Math.floor(job.cap/50)+1,+t.checks])
        assert.deepEqual([t.live,t.neutral,t.strict],['true','true','false'])
        assert.equal(+t.statesAfter + +t.checksAfter,0)
        assert(+t.viewsAfter + +t.entriesAfter>0)
        for(const key of ['manifest','replay','views','entries','events','referenceEvents'])
          assert.equal(t[key],old[key],t.id+' '+key)
        assert.equal(sum(events,'rows'),+t.events)
        assert.equal(sum(events,'different'),+t.changed)
        assert.equal(t.referenceEvents===t.installedEvents,+t.changed===0)
        for(const e of events.filter(r=>+r.different)){
          assert(job.probe)
          assert(e.stage==='point'||(group==='T566'&&e.stage==='wreck-point'))
        }
      }
    }
  })
}

test('the 12 ordinary and 12 observed runs retain separate shutdown accounting',()=>{
  const all=groups.flatMap(([group])=>fixture(group+'/trials').filter(t=>t.profile==='base'))
  assert.equal(all.length,24)
  assert.deepEqual(['states','checks','entries','events','changed','viewsAfter','entriesAfter'].map(k=>sum(all,k)),
    [34804,718,220242,196758,15065,163,2119])
})
