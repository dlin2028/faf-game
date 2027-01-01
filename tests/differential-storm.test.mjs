import assert from 'node:assert/strict'
import test from 'node:test'
import { matchSeed, syrtisLab } from '../tools/differential/actor-lab.mjs'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { table } from '../tools/differential/tables.mjs'
import { commonEvents } from '../tools/differential/observations.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'

function field(word) {
  if (!word.startsWith('~')) return word
  assert.match(word,/^~[\da-f]{8}$/)
  const value=Buffer.from(word.slice(1),'hex').readFloatBE()
  assert(Number.isFinite(value))
  return String(value)
}

function trial(set,family,options) {
  const rows=name=>table(new URL('../spec/reference/fixtures/T'+set+'/'+name+'.tsv',import.meta.url))
  const refs=rows('reference'),arms=rows('arms')
  const cases=familyCases(family).filter(t=>refs.some(r=>r.id===t.id))
  const [ordinary,probe]=cases.map(t=>generate(t).job)
  const trace=rows('observations').map(({ordinal,tick,kind,fields},i)=>{
    assert.equal(+ordinal,i+1)
    const args=fields==='_'?[]:fields.split(',').map(field)
    return {tick,marker:[kind,...args].join('|')}
  })
  const clean=commonEvents(probe,trace)
  const compare=events=>compareEvents(probe,trace,events)
  const result=compare(trace)
  const mutate=(stage,index,value,source=trace)=>{
    const copy=source.slice(),i=copy.findIndex(e=>e.marker.startsWith(stage+'|'))
    assert(i>=0)
    const tokens=copy[i].marker.split('|')
    assert(index<tokens.length)
    assert.notEqual(tokens[index],value)
    tokens[index]=value
    copy[i]={...copy[i],marker:tokens.join('|')}
    return copy
  }

  test('T'+set+' preserves script, seed and common event order',()=>{
    const {seed,field,cap,checks,entries,markers,unequal}=options
    assert.equal(cases.length,2)
    for(const [i,job]of [ordinary,probe].entries()){
      const ref=refs[i]
      assert.deepEqual([job.id,job.probe,job.digest,job.field,job.cap,matchSeed(job.id)],
        [ref.id,!!i,ref.scriptSHA256,field,cap,seed])
      assert.deepEqual(['seed','cap','state','checks','views','entries','stored','markers','common','extraFaults']
        .map(k=>+ref[k]),[seed,cap,cap+1,checks,cap+1,entries,checks,markers[i],markers[0],0])
      const attempts=arms.filter(t=>t.id===job.id)
      assert.deepEqual(attempts.map(r=>+r.unequal),unequal.map(n=>n*i))
      for(const row of attempts){
        assert.deepEqual([row.scriptSHA256,row.replaySHA256,row.live,row.native],
          [job.digest,ref.replaySHA256,'1','0'])
        assert.equal(row.eventsSHA256===ref.eventsSHA256,row.unequal==='0')
      }
    }
    assert.deepEqual([clean.length,trace.length],markers)
    assert.equal(commonDifference(probe,clean,trace),null)
    assert.equal(compareEvents(ordinary,clean,clean).different,0)
    assert.equal(result.different,0)
    assert.throws(()=>generate({...cases[1],probe:false}))
    assert.throws(()=>generate({...cases[0],id:cases[0].id+'-other'}))
    assert.notEqual(commonDifference(probe,clean.slice(1),trace),null)
    assert.throws(()=>compare(trace.slice(0,-1)),/missing end/)
    assert.throws(()=>compareEvents(probe,trace.slice(0,-1),trace))
  })

  test('T'+set+' identifies the first affected point and rejects a changed input',()=>{
    const prior=arms.find(r=>r.id===probe.id)
    const idx=Number(prior.row)-1,row=trace[idx]
    const words=row.marker.split('|')
    assert.equal(words[0],prior.stage)
    const x=family==='storm'?4:3
    words[x]=String(Number(words[x])+1)
    const changed=trace.with(idx,{...row,marker:words.join('|')})
    const {different,first}=compare(changed)
    assert.equal(different,1)
    assert.deepEqual([first.tick,first.stage,first.row,first.field,String(first.slot)],
      [+prior.tick,prior.stage,+prior.row,prior.field,prior.slot])
    assert(first.input)
    assert.throws(()=>compareEvents(probe,mutate(family==='storm'?'pick':'frame',
      2,'999'),trace))
  })

  return {result,trace,compare,mutate,probe,rows}
}

const creation=trial(636,'creationEffects',{seed:9821,field:'flat',cap:62,checks:2,
  entries:3082,markers:[163,1642],unequal:[158,151,88,77,0]})

test('T636 keeps every creation effect request, repeated frame and draw',()=>{
  const {result,mutate,compare}=creation
  const {calls,samples,hits,draws,attached,rotators}=result.creationEffects
  assert.deepEqual([calls.length,samples.length,hits.length,draws.length,attached,rotators],
    [89,112,64,543,6,16])
  assert.deepEqual([result.byStage.frame.rows,result.byStage.point.rows],[224,135])
  assert.equal(compare(mutate('attached',2,'missing')).first.stage,'attached')
})

for(const [set,seed,entries,markers,unequal]of [
  [637,9821,15596,3018,[451,386,451,194,257,0]],
  [638,9828,15744,3043,[448,384,448,195,253,0]]
]){
  const {result,trace,compare,mutate,probe}=trial(set,'storm',{
    seed,field:'syrtis',cap:220,checks:5,entries,markers:[432,markers],unequal})
  test('T'+set+' distinguishes destruction, replacement and beam activation',()=>{
    const second=set===638
    const {starts,muzzle,draws,creation}=result.storm
    assert.deepEqual([creation.tick,starts[0].tick,starts[0].enabled,starts.length,muzzle.length,
      draws.length,result.byStage.impact.rows,result.byStage.damage.rows],
      [second?68:69,second?69:70,'true',39,39,second?945:927,second?80:79,11])
    assert.equal(compare(mutate('start',4,'missing')).first.stage,'start')
    assert.equal(compare(mutate('exit',3,'0')).first.stage,'exit')
    assert.throws(()=>compareEvents(probe,trace.filter(e=>!e.marker.startsWith('start|')),trace))
  })
}

test('Replacement cases require a known id and explicit generated field',()=>{
  assert.throws(()=>syrtisLab('.',undefined,'storm-637-p'),/map directory/)
  assert.throws(()=>syrtisLab('.','.','storm-639-p'),/Unknown Syrtis diagnostic/)
  assert.throws(()=>matchSeed('storm-638-9821-p'),/Unregistered replacement/)
})
