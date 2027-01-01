import assert from 'node:assert/strict'
import test from 'node:test'
import { matchSeed } from '../tools/differential/actor-lab.mjs'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { table } from '../tools/differential/tables.mjs'
import { commonEvents } from '../tools/differential/observations.mjs'
import { commonDifference,compareEvents } from '../tools/differential/compare.mjs'

const rows=name=>table(new URL('../spec/reference/fixtures/T642/'+name+'.tsv',import.meta.url))
const [ordinary,probe]=familyCases('shore').map(c=>generate(c).job)
function unpack(word){
  if(['-','true','false','nan'].includes(word))return word
  assert.match(word,/^[\da-f]{8}$/)
  const value=Buffer.from(word,'hex').readFloatBE()
  assert(Number.isFinite(value))
  return value
}
function event({kind,tick,args,bits}){
  const words=args==='-'?[]:args.split(',')
  if(bits!=='-')words.push(...bits.split(' ').map(unpack))
  return {tick,marker:[kind,...words].join('|')}
}
const observed=rows('observations'),trace=observed.map(event)
const clean=commonEvents(probe,trace)

test('T642 keeps the generated shore distinct from the synthetic beach',()=>{
  assert.deepEqual([trace.length,clean.length],[1935,239])
  assert.equal(commonDifference(probe,clean,trace),null)
  assert.equal(compareEvents(ordinary,clean,clean).different,0)
  const refs=rows('reference')
  for(const [i,job]of [ordinary,probe].entries()){
    const r=refs[i]
    assert.deepEqual([job.id,job.digest,job.cap,job.field,matchSeed(job.id)],
      [r.id,r.scriptSHA256,252,'syrtis',9821])
    assert.deepEqual([+r.state,+r.views,+r.checks,+r.stored,+r.entries,+r.markers],
      [253,253,6,6,11118,i?1935:239])
    const arms=rows('arms').filter(a=>a.id===job.id)
    for(const [k,arm]of arms.entries()){
      assert.deepEqual([arm.scriptSHA256,arm.replaySHA256],[r.scriptSHA256,r.replaySHA256])
      assert.equal(arm.eventsSHA256===r.eventsSHA256,k===1||!i)
      assert.deepEqual(['live','stateUnequal','viewsUnequal','entriesUnequal','checksUnequal',
        'actualEntries','native','strict'].map(key=>+arm[key]),
        k?[1,0,0,0,0,11118,0,0]:[0,7,7,24,0,11120,0,0])
    }
  }
  assert.throws(()=>generate({...familyCases('shore')[0],field:'beach'}))
  assert.throws(()=>generate({...familyCases('rear')[0],field:'syrtis'}))
  const {different,rear}=compareEvents(probe,trace,trace)
  assert.deepEqual([different,rear.shots.length,rear.bodies.length],[0,8,119])
  assert(rear.bodies.some(t=>t.tick===178&&t.layer==='Water'))
  assert.deepEqual(rows('contacts').map(t=>+t.tick),[208,195,192,215,247,241,233,248])
})

test('T642 replays the earlier marker sequence including the extra flight tick',()=>{
  const earlier=rows('earlier'),delayed=rows('projectile')
  const moves=new Map(earlier.map(r=>[+r.aligned,r]))
  const third=new Map(delayed.map(r=>[+r.ordinal,r]))
  const common=observed.filter(t=>!(t.args.split(',')[0]==='3'&&
    ['flight','goal','impact','contact','lost'].includes(t.kind)))
  assert.deepEqual([earlier.length,delayed.length,common.length],[117,15,1922])
  assert.deepEqual(['point','birth','muzzle'].map(k=>earlier.filter(t=>t.kind===k).length),[115,1,1])
  let next=0
  const prior=Array.from({length:common.length+third.size},(_,i)=>{
    if(third.has(i+1))return event(third.get(i+1))
    const t=common[next++],change=moves.get(+t.ordinal)
    if(change)assert.deepEqual([+change.ordinal,change.kind,change.tick],[i+1,t.kind,t.tick])
    return event(change?{...t,bits:change.bits}:t)
  })
  const {different,first}=compareEvents(probe,trace,prior)
  assert.deepEqual([different,first.stage,first.field,first.tick,first.row,first.slot],
    [1234,'point','x',179,474,7])
  assert.deepEqual(delayed.filter(t=>['impact','contact','lost'].includes(t.kind)).map(t=>+t.tick),
    [193,193,194])
  const shot=rows('launch').find(t=>t.n==='3')
  assert.deepEqual([shot.selector,shot.slot,shot.tick,shot.frame,shot.sim125Mismatch],
    ['Muzzle_Back','44','187','42500004','1'])
  assert.equal(observed[+shot.shot-1].bits,shot.birthXYZ_WXYZ+' '+shot.velocityAtReturn)
})

test('T642 preserves goal associations at each flight tick including nonfinite readings',()=>{
  const rowsByTick=new Map()
  for(const p of rows('stages').filter(t=>t.n==='0')){
    const key=p.tick+'/'+p.observedXYZForward.split(' ').slice(0,3).join(' ')
    const matches=rowsByTick.get(key)??[]
    matches.push(p.slot)
    rowsByTick.set(key,matches)
  }
  const flight=rows('flight')
  assert.equal(flight.length,127)
  for(const r of flight){
    const observation=observed[+r.ord]
    assert.deepEqual([observation.kind,observation.tick,observation.args,observation.bits],
      ['goal',r.tick,r.n,r.goalXYZ])
    const matches=rowsByTick.get(r.tick+'/'+r.goalXYZ)??[]
    assert.deepEqual(matches,r.matchingShipSlot==='-'?[]:[r.matchingShipSlot])
  }
  assert.deepEqual(['12','44','-'].map(slot=>flight.filter(t=>t.matchingShipSlot===slot).length),
    [76,12,39])
  assert.deepEqual(flight.filter(t=>t.goalXYZ==='nan nan nan').map(t=>[t.n,t.tick]),
    [['5','234'],['5','235']])
  const zero=trace.with(1643,{tick:'234',marker:'goal|5|0|0|0'})
  assert.equal(compareEvents(probe,trace,zero).first.stage,'goal')
})
