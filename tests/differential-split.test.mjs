import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import test from 'node:test'
import {table} from '../tools/differential/tables.mjs'
import {generate,familyCases} from '../tools/differential/cases.mjs'
import {compareEvents} from '../tools/differential/compare.mjs'
import {activation,family} from '../tools/differential/report.mjs'
import {inspectSplit,splitContrasts} from '../tools/differential/split-observations.mjs'

const rows=s=>table(new URL('../spec/reference/fixtures/T661/'+s+'.tsv',import.meta.url))
const traceHash=list=>hash('sha256','tick\tmarker\n'+list.map(t=>t.tick+'\t'+t.marker+'\n').join(''))
const sum=(rows,key)=>rows.reduce((n,r)=>n+Number(r[key]),0)

const jobs=familyCases('split').map(c=>generate(c).job)
const streams=new Map(jobs.map(job=>[job.id,new Map()]))
function mark(id,event,tick,tag,...values){
  const target=streams.get(id)
  assert(!target.has(+event))
  target.set(+event,{tick:String(tick),marker:[tag,...values].join('|')})
}
for(const {id,event,tick,operation,arguments:args}of rows('common'))
  mark(id,event,tick,operation,...(args==='-'?[]:args.split('|')))
for(const [table,tag] of Object.entries({bodies:'pose',clocks:'clock',trajectories:'point',beams:'beam',steering:'steering',sliders:'slide'})){
  for(const {id,firstEvent,firstTick,lastTick,eventStep,...p}of rows(table)){
    for(let t=+firstTick;t<=+lastTick;t++)
      mark(id,+firstEvent+(t-firstTick)*eventStep,t,tag,...Object.values(p))
  }
}
for(const [table,tag] of Object.entries({bindings:'bind',launches:'launch',impacts:'impact',losses:'lost',projectiles:null,
  children:'child',splits:'split',damage:'damage',killed:'killed',interceptions:'intercept',
  empty:'empty',requests:'request',hits:'hit'})){
  for(const {id,event,tick,stage,...p}of rows(table))
    mark(id,event,tick,tag??stage,...Object.values(p))
}
const trace=job=>{
  const list=streams.get(job.id)
  return Array.from({length:list.size},(_,i)=>list.get(i+1))
}
const paired=jobs.filter(t=>t.probe).map(t=>({ordinary:jobs.find(o=>!o.probe&&family(o)===family(t)).id,probe:t.id,sameLiveBehavior:true}))
const replay=job=>{
  const original=trace(job)
  const events=compareEvents(job,original,original)
  return {job,events,live:true,exercises:activation({job,events},true)}
}

test('T661 keeps the kill debris distinct from the three split missiles',()=>{
  const trials=jobs.map(replay)
  splitContrasts(trials,paired)
  assert.deepEqual([jobs.length,new Set(jobs.map(family)).size],[6,3])
  const activities=rows('activities')
  assert.equal(new Set(activities.map(r=>r.unit+'/'+r.mechanic)).size,9)
  for(const {job,events,exercises}of trials){
    const ref=rows('reference').find(t=>t.id===job.id)
    assert.deepEqual([job.digest,traceHash(trace(job)),events.reference,events.different],
      [ref.scriptSHA256,ref.eventsSHA256,+ref.markers,0])
    const q=events.split
    assert.deepEqual([q.stocked,q.consumed,q.remaining],[315,372,job.guard==='open'?3000:8167])
    assert.deepEqual(activation({job,events},false),[])
    assert.deepEqual(exercises.map(e=>[e.id,e.mechanic,e.stage,e.rows,e.control??'-',e.state]),
      activities.filter(r=>r.id===job.id).map(r=>[r.unit,r.mechanic,r.stage,+r.rows,r.control,r.state]))
    if(!job.probe)continue
    assert.equal(q.launches[0].tick,371)
    if(job.guard==='open'){
      assert.deepEqual([q.shots[0].impact.tick,q.damage,q.children.length],[492,6000,0])
      continue
    }
    const beam=job.guard==='beam'
    assert.deepEqual(q.children.map(t=>[t.index,t.hp,t.split]),[[1,0,false],[2,1,true],[3,1,true],[4,1,true]])
    const child=q.children.map(o=>q.shots.find(r=>r.id===o.id))
    for(const c of child)assert.deepEqual(c.after,c.birth)
    assert.deepEqual(q.intercepts.map(o=>o.tick),beam?[465,483]:[470,485])
    assert.deepEqual(q.injured.map(o=>o.details),[['1','Normal','1'],['1','Normal','1']])
    assert.deepEqual(q.killed.map(o=>o.details),[['Normal','1','0'],['Normal','1','0']])
    assert.deepEqual(q.launches.slice(1).map(o=>o.tick),[465,483])
    assert.deepEqual(q.intercepts.map(o=>o.object),[q.shots[0].id,child[2].id])
    assert.deepEqual(q.effects,[{tick:beam?496:494,lost:833}])
    const protection=exercises.find(e=>e.stage==='intercept')
    assert.deepEqual([protection.state,protection.saved,protection.damage],['matched',5167,833])
  }
  assert.deepEqual(['points','samples','steering','beam','sliders'].map(k=>
    trials.reduce((n,t)=>n+t.events.split[k],0)),[5005,504,508,239,227])
})

test('T661 preserves beam timing, recoil, child steering and the native playbacks',()=>{
  const beam=rows('beams')
  const first=beam[0]
  assert.deepEqual([first.firstTick,first.enabled,first.w,first.x,first.endX],['5','false','1','0','0'])
  const active=rows('sliders').filter(t=>t.active==='1'&&t.stage==='tick')
  assert(active.every(t=>t.returnSpeed==='0.69444447755813599'))
  assert.deepEqual([+active[0].firstTick,+active.at(-1).lastTick],[466,502])
  for(const row of rows('children').filter(t=>t.ordinal==='2')){
    const path=rows('steering').filter(t=>t.id===row.id&&t.projectile===row.projectile&&t.stage==='flight')
    const at=offset=>path.find(r=>+r.firstTick<=+row.tick+offset&&+r.lastTick>=+row.tick+offset)
    assert.deepEqual([1,2,10,12].map(t=>+at(t).maxZigZag),[1,10,9,8])
    assert.equal(at(10).frequency,'0.90000003576278687')
  }
  const refs=rows('reference'),installed=rows('installed'),checks=rows('checks')
  assert.deepEqual(installed.map(r=>r.id),jobs.map(t=>t.id))
  assert.deepEqual(['state','checks','views','entries','stored','markers','viewsExtra','entriesExtra'].map(k=>sum(installed,k)),
    [3366,72,3366,95098,72,10120,42,42])
  for(const row of installed){
    const ref=refs.find(r=>r.id===row.id)
    assert.equal(row.pin,'832e30dfcf3e6ce76fde1ba3d60f16dd550addc0ac8aa0364283f5167365cd87')
    assert.deepEqual([row.replay,row.script,row.events,row.manifest],[ref.replaySHA256,ref.scriptSHA256,ref.eventsSHA256,ref.manifestSHA256])
    assert.deepEqual([row.native,row.live,row.ordered,row.strict,row.unresolved],['0','1','1','0','1,2'])
    assert.deepEqual([row.stateExtra,row.checksExtra],['0','0'])
    assert(+row.viewsFirst>560&&+row.entriesFirst>560)
    const data=checks.filter(r=>r.id===row.id)
    assert.deepEqual(data.map(r=>+r.beat),Array.from({length:12},(_,i)=>i*50))
    assert(data.every(r=>r.stored===r.computed))
    for(const k of ['state','checks','views','entries','stored','markers'])assert.equal(row[k],ref[k])
  }
})

test('T661 localizes incorrect child positions and withholds unpaired or failed protection',()=>{
  const trials=jobs.map(replay)
  const row=trials.find(r=>r.job.probe&&r.job.guard==='beam')
  const original=trace(row.job)
  splitContrasts(trials,paired.filter(t=>t.probe!==trials[1].job.id))
  assert(!row.exercises.some(e=>e.stage==='intercept'))
  const child=original.findIndex(t=>t.marker.startsWith('child|'))
  assert(child>0)
  assert.throws(()=>inspectSplit(row.job,original.toSpliced(child,1)))
  for(const [prefix,offset,field] of [
    ['hit|1|1|',4,'recipient'],
    ['point|1|launch|1|',5,'y'],
    ['assigned|1048577|269484034|',3,'x'],
    ['impact|1048577|269484034|',4,'recipient'],
    ['finish|3|',4,'health']
  ]){
    const changed=structuredClone(original)
    const event=changed.find(t=>t.marker.startsWith(prefix))
    const values=event.marker.split('|')
    values[offset]=String(Number(values[offset])+1)
    event.marker=values.join('|')
    const events=compareEvents(row.job,original,changed)
    assert.deepEqual([events.different,events.first.field],[1,field])
    if(prefix.startsWith('assigned')){
      const weapon=activation({job:row.job,events},true).find(t=>t.id==='urb2108'&&t.mechanic==='weapons')
      assert.equal(weapon.state,'different')
    }
    if(prefix.startsWith('finish'))row.events=events
  }
  splitContrasts(trials,paired)
  assert.equal(row.exercises.find(e=>e.stage==='intercept').state,'different')
})
