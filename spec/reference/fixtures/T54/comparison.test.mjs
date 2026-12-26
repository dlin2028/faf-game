import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isDeepStrictEqual as equal} from 'node:util'

const read = name => readFileSync(new URL(name,import.meta.url),'utf8')
const csv = name => {
  const [header,...lines]=read(name).trimEnd().split(/\r?\n/)
  const keys=header.split('\t')
  assert.equal(keys.length,new Set(keys).size)
  return lines.map(l=>{
    const row=l.split('\t')
    assert.equal(row.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,row[i]]))
  })
}
const data=JSON.parse(read('results.json')).runs
const old=csv('../T28/observations.tsv')
const comparisons=csv('comparison.tsv')
const ids=['dsplit','dturn','osplit','oturn','dhold','ohold']
function timeline(rows){
  const times=new Map(rows.map(r=>[r[0],r.slice(1)]))
  assert(times.has(10))
  let held
  return Array.from({length:351},(_,i)=>held=times.get(10+i)??held)
}
const historical=(id,provider)=>old.filter(r=>r.id===id&&r.provider===provider).map(r=>Object.values(r).slice(2).map(Number))
const compare=(a,b)=>a.map((v,i)=>equal(v,b[i])?null:i+10).filter(t=>t!==null)
const creditTicks=rows=>rows.flatMap((r,i)=>i&&r[8]!==rows[i-1][8]?[i+10]:[])
function check(rows){
  assert.equal(rows.length,15)
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
  for(const c of rows){
    const [a,b]=['base','spaced'].map(arm=>data.find(r=>r.id===c.id&&r.arm===arm))
    assert(a&&b)
    for(const key of ['match','clean','observer','terrain','scenario','save','orders','stop'])assert.equal(a[key],b[key])
    assert.deepEqual(a.work.slice(0,5),b.work.slice(0,5))
    assert.equal(a.work[7],b.work[7])
    const [x,y]=[a,b].map(r=>timeline(r.rows))
    const differences=compare(x,y)
    assert.equal(c.pair_play,String(differences.length))
    assert.equal(c.first_play,String(differences[0]??'-'))
    for(const [key,seq,provider] of [['baseline_history_group',x,'group'],['baseline_history_source',x,'reference'],['alternative_history_source',y,'reference']]){
      const prior=historical(c.id,provider)
      assert.equal(c[key],prior.length?String(compare(seq,timeline(prior)).length):'-')
    }
    for(const [arm,seq,r] of [['base',x,a],['spaced',y,b]]){
      const ticks=creditTicks(seq)
      assert.equal(c['first_credit_'+arm],String(ticks[0]??'-'))
      assert.equal(c['last_credit_'+arm],String(ticks.at(-1)??'-'))
      assert.equal(c['move_ticks_'+arm],String(seq.filter(v=>v[6]).length))
      assert.equal(c['prequote_'+arm],String(r.work[5]))
      assert.equal(c['postquote_'+arm],String(r.work[6]))
    }
    for(const [field,first] of [['states','first_state'],['checks','first_check'],['views','first_view'],['entries','first_entry_beat']]){
      const changed=a[field][1]!==b[field][1]
      assert.equal(+c[field]>0,changed)
      if(changed){
        assert(Number.isInteger(+c[first])&&+c[first]>=0&&+c[first]<=360)
        if(field==='checks')assert.equal(+c[first]%50,0)
      } else assert.equal(c[first],'-')
    }
    assert.equal(c.first_entry_type,+c.entries?'e2':'-')
  }
}
test('T54 recomputes public timing and historical differences from observed changes',()=>check(comparisons))
test('T54 distinguishes the quiet split from the intact, single and absent controls',()=>{
  for(const id of ['droot','oroot','dsingle','osingle','absent','dquiet','oquiet']){
    const row=comparisons.find(r=>r.id===id)
    assert.equal(row.pair_play,'0')
    for(const field of ['states','checks','views','entries'])assert.equal(+row[field]>0,id.endsWith('quiet'))
    if(id.endsWith('quiet')){
      assert.equal(row.first_state,'100')
      assert.equal(row.first_check,'100')
      assert.equal(row.first_entry_beat,'100')
    }
  }
})
test('T54 separates seven longer gaps from the regression in the first oak case',()=>{
  const main=comparisons.filter(x=>ids.includes(x.id))
  assert.deepEqual(main.map(x=>x.id),ids)
  const sum=key=>main.reduce((s,r)=>s+ +r[key],0)
  assert.equal(sum('baseline_history_group'),0)
  assert.equal(sum('baseline_history_source'),128)
  assert.equal(sum('alternative_history_source'),136)
  const changed=data.filter(r=>r.arm==='spaced'&&ids.includes(r.id))
  assert.deepEqual(changed.map(r=>r.longStill),[0,0,0,0,2,5])
  for(const r of main){
    assert.equal(r.move_ticks_base,r.move_ticks_spaced)
    assert.equal(r.postquote_base,r.postquote_spaced)
    assert.equal(r.last_credit_spaced-r.last_credit_base,r.prequote_spaced-r.prequote_base)
  }
})
for(const [name,key] of [['historical outcome','alternative_history_source'],['callback total','prequote_base'],['pair coverage','pair_play'],['native agreement','states']]){
  test('T54 rejects a changed '+name,()=>{
    const broken=structuredClone(comparisons)
    broken[2][key]='0'
    assert.throws(()=>check(broken),assert.AssertionError)
  })
}
