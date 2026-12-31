import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { hash } from 'node:crypto'
import { table } from '../tools/differential/tables.mjs'

const fixture=p=>new URL('../spec/reference/fixtures/'+p,import.meta.url)
const rows=p=>table(fixture(p+'.tsv'))
const json=p=>JSON.parse(readFileSync(fixture(p+'.json'),'utf8'))
const pin=json('T606/sim-119').pin
const generated=new Map(table(new URL('../spec/forms/sim-119/results.tsv',import.meta.url)).map(t=>[t.path,t.sha256]))

for(const [set,legs,diagnostics] of [
  ['T610',2,['base','exhaust','battery','both','moving']],
  ['T611',2,['base','static','both','moving']],
  ['T612',4,['base','ends','legs','full']]
]){
  test(set+' uses paired native recordings with verified reads and isolated interventions',()=>{
    const refs=rows(set+'/reference')
    if(legs===4)refs.push(...rows(set+'/approach-reference'))
    assert.equal(refs.length,legs)
    const all=rows(set+'/arms'),loads=rows(set+'/loads')
    assert.equal(all.length,legs*diagnostics.length)
    for(const r of refs){
      const cases=all.filter(t=>t.id===r.id)
      assert.deepEqual(cases.map(t=>t.arm),diagnostics)
      for(const t of cases){
        assert.deepEqual([t.replay,t.script,t.manifest,t.candidate],[r.replaySHA256,r.scriptSHA256,r.manifestSHA256,pin])
        assert.deepEqual([t.states,t.checks,t.stored,t.views,t.entries,t.markers],
          [r.state,r.checks,r.stored,r.views,r.entries,r.markers])
        assert.deepEqual([t.live,t.neutral,t.native],['1','1','0'])
        assert.equal(t.events===r.eventsSHA256,+t.unequal===0)
        if(t.id.endsWith('-a') || t===cases.at(-1))assert.equal(t.unequal,'0')
        const accesses=loads.filter(q=>q.arm===t.arm&&q.id===t.id)
        assert(accesses.length)
        assert.equal(new Set(accesses.map(a=>a.path)).size,accesses.length)
        let corrected=0
        for(const a of accesses){
          assert(+a.reads>0)
          assert(generated.has(a.path))
          if(a.provider==='diagnostic'){
            assert.notEqual(a.sha256,generated.get(a.path))
            corrected++
          }else{
            assert.equal(a.provider,'content')
            assert.equal(a.sha256,generated.get(a.path))
          }
        }
        assert.equal(t.layer==='-',t.arm==='base')
        assert.equal(corrected===0,t.arm==='base')
      }
    }
  })
}

test('The land cases isolate both actors and distinguish rest corrections from moving controls',()=>{
  const counters=(set,stage)=>rows(set+'/aligned').filter(t=>t.stage===stage).map(t=>[+t.count,+t.unequal])
  assert.deepEqual(rows('T610/arms').filter(t=>t.id.endsWith('-p')).map(t=>+t.unequal),[35,23,12,0,0])
  assert.deepEqual(rows('T611/arms').filter(t=>t.id.endsWith('-p')).map(t=>+t.unequal),[2353,1948,1948,0])
  for(const [set,expected]of [['T610',[55,152,10,163,5]],['T611',[38,74,14,141,140]]]){
    for(const [i,stage]of ['selected','parent','named','draw','requestOnly'].entries()){
      const values=counters(set,stage)
      assert.equal(values.at(-1)[0],expected[i])
      assert.equal(values.at(-1)[1],0)
      if(i<3)assert(values[0][1]>0)
      else assert(values.every(([count,n])=>count===expected[i]&&n===0))
    }
  }
  assert.deepEqual(counters('T611','poll'),[[3828,2318],[3828,1921],[3828,1921],[3828,0]])
})

test('T612 separates callback changes from serial shifts and isolates parent channels',()=>{
  const records=rows('T612/aligned')
  for(const [id,expected]of [['foot-612-ride-p2',[11,10,3,2,11,10]],['foot-612-approach-p',[134,142,0,8,50,54]]]){
    for(const arm of ['base','ends','legs','full']){
      const data=records.filter(t=>t.id===id&&t.arm===arm)
      const contact=data.find(t=>t.stage==='collision'),tread=data.find(t=>t.stage==='tread')
      const read=data.find(t=>t.stage==='read')
      assert.equal(+read.reference,+tread.reference*2)
      assert.equal(+read.candidate,+tread.candidate*2)
      if(arm==='base'||arm==='ends'){
        assert.deepEqual([+contact.reference,+contact.candidate,+contact.missing,+contact.extra,+tread.reference,+tread.candidate],expected)
      } else assert(data.every(t=>t.reference===t.candidate&&+t.unequal===0))
    }
  }
  const watches=rows('T612/crossings')
  for(const arm of ['base','ends','legs','full']){
    const list=watches.filter(t=>t.arm===arm)
    assert.equal(list.length,18)
    assert(list.every(t=>+t.detector+1===+t.tick&&t.refCrossing==='0'))
    const changed=list.filter(t=>t.candidateCrossing==='1')
    if(arm==='base'||arm==='ends'){
      assert.equal(changed.length,8)
      assert.equal(changed.filter(t=>t.layer==='Land').length,4)
      assert(changed.some(t=>t.rider==='8'&&t.slot==='23'&&t.detector==='90'))
    }else assert(list.every(t=>t.referenceBefore===t.candidateBefore&&t.referenceAfter===t.candidateAfter))
  }
})
