import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { table } from '../tools/differential/tables.mjs'

const path=p=>new URL('../spec/reference/fixtures/'+p+'.tsv',import.meta.url)
const rows=p=>table(path(p))
const pin=JSON.parse(readFileSync(new URL('../spec/forms/sim-119/edition.json',import.meta.url),'utf8')).manifest_sha256
const prior=new Map(rows('T606/recordings').map(r=>[r.id,r]))
const roles=[...rows('T608/roles'),...rows('T609/roles')]

for(const [set,key,totals] of [
  ['T608','existing',[24,20824,440,235760,102689,164,1628]],
  ['T609','reference',[2,722,16,24018,24380,18,522]]
]){
  test(set+' confirms every helper trial on sim-119 with both scripts and no strict credit',()=>{
    const trials=rows(set+'/installed')
    const original=new Map(rows(set+'/'+key).map(r=>[r.id,r]))
    assert.equal(original.size,totals[0])
    assert.equal(new Set(trials.map(r=>r.id)).size,original.size)
    const fields=['state','checks','entries','markers','viewTail','entryTail']
    assert.deepEqual([trials.length,...fields.map(k=>trials.reduce((s,t)=>s+Number(t[k]),0))],totals)
    for(const t of trials){
      const r=original.get(t.id)
      assert.equal(t.candidate,pin)
      assert.deepEqual([t.manifest,t.replay,t.script],[r.manifestSHA256,r.replaySHA256,r.scriptSHA256])
      assert.deepEqual([t.state,t.views,t.checks,t.stored,t.entries,t.markers],
        [r.states??r.state,r.views??r.states,r.checks,r.checks,r.entries,r.markers])
      assert.deepEqual([t.live,t.ordered,t.native,t.neutral,t.strict],['1','1','0','1','0'])
      assert(+t.viewTail>0||+t.entryTail>0)
      const matched=roles.filter(e=>e.case===t.id)
      if(set==='T608'){
        const saved=prior.get(t.id)
        assert.deepEqual([saved.scriptSHA256,saved.replaySHA256],[t.script,t.replay])
        assert.equal(matched.length,1)
        assert.equal(matched[0].actor,r.actor)
      }else{
        assert(!prior.has(t.id))
        assert.equal(t.eventsSHA256,r.eventsSHA256)
        const from=prior.get(r.origin)
        assert.equal(from.markers,r.neutral)
        assert.equal(prior.get(r.origin).states,t.state)
        assert.deepEqual(matched.map(m=>[m.actor,m.mechanic,+m.rows]),[
          ['zxa0003','pod-anchor',352],['ura0001o','build-bot',40],
          ['ura0002o','build-bot',52],['ura0003o','build-bot',40]
        ])
      }
    }
  })
}

test('Nine additional IDs are observed in one role each, preserving the earlier coverage',()=>{
  const actors=rows('T606/operations'),byId=new Map(actors.map(r=>[r.id,r]))
  const seen=actors.filter(a=>a.matched!=='-').map(a=>a.id)
  const gaps=rows('T608/access')
  assert.equal(byId.size,675)
  assert.equal(seen.length,600)
  assert.equal(gaps.length,75)
  assert.deepEqual(new Set(gaps.map(r=>r.id)),new Set(actors.filter(r=>r.matched==='-').map(r=>r.id)))
  const additions=new Set(roles.map(r=>r.actor))
  assert.equal(additions.size,9)
  assert.equal(roles.length,32)
  for(const id of additions){
    assert.equal(byId.get(id).matched,'-')
    const used=roles.filter(t=>t.actor===id)
    assert.equal(new Set(used.map(t=>t.mechanic)).size,1)
    assert(used.some(t=>t.case.endsWith('-a'))&&used.some(t=>t.case.endsWith('-p')))
  }
  assert.equal(new Set([...seen,...additions]).size,609)
  for(const route of rows('T608/routes')){
    const r=roles.find(row=>row.case===route.id)
    assert.deepEqual([r.actor,r.mechanic,r.rows],[route.beacon,'beacon','851'])
    assert.deepEqual([route.first,route.last,route.nativeFirst,route.nativeLast],['101','951','101','950'])
    assert.equal(route.entity,route.selected)
  }
  for(const change of rows('T608/deploy')){
    const r=roles.find(row=>row.case===change.id)
    assert.deepEqual([r.actor,r.mechanic,r.rows],['xrb2308','replacement','1'])
    assert.deepEqual([change.entry,change.oldLiveRows,change.current,change.firstLive,change.handoff],
      ['xrb2308','0','xrb2309','5','6'])
  }
})
