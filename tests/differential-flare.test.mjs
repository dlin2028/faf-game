import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import test from 'node:test'
import {table} from '../tools/differential/tables.mjs'
import {generate,familyCases} from '../tools/differential/cases.mjs'
import {compareEvents} from '../tools/differential/compare.mjs'
import {activation,family} from '../tools/differential/report.mjs'
import {inspectFlare,flareContrasts} from '../tools/differential/flare-observations.mjs'

const rows=s=>table(new URL('../spec/reference/fixtures/T659/'+s+'.tsv',import.meta.url))
const traceHash=list=>hash('sha256','tick\tmarker\n'+list.map(t=>t.tick+'\t'+t.marker+'\n').join(''))
const sum=(rows,key)=>rows.reduce((n,r)=>n+Number(r[key]),0)

const jobs=familyCases('flare').map(c=>generate(c).job)
const streams=new Map(jobs.map(job=>[job.id,new Map()]))
function mark(id,event,tick,tag,...values){
  const target=streams.get(id)
  assert(!target.has(+event))
  target.set(+event,{tick:String(tick),marker:[tag,...values].join('|')})
}
for(const {id,event,tick,operation,arguments:args}of rows('common'))
  mark(id,event,tick,operation,...(args==='-'?[]:args.split('|')))
for(const [table,tag] of Object.entries({bodies:'pose',clocks:'clock',trajectories:'point',diversions:'divert'})){
  for(const {id,firstEvent,firstTick,lastTick,eventStep,...p}of rows(table)){
    for(let t=+firstTick;t<=+lastTick;t++)
      mark(id,+firstEvent+(t-firstTick)*eventStep,t,tag,...Object.values(p))
  }
}
for(const [table,tag] of Object.entries({bindings:'bind',launches:'launch',impacts:'impact',losses:'lost',projectiles:null})){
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

test('T659 reconstructs every timing, transform and projectile on the three missile paths',()=>{
  assert.deepEqual([jobs.length,paired.length,new Set(jobs.map(family)).size],[12,6,6])
  const refs=rows('reference')
  const trials=jobs.map(replay)
  flareContrasts(trials,paired)
  const totals=['points','clocks','follow','unavailable'].map(k=>trials.reduce((n,t)=>n+t.events.flare[k],0))
  assert.deepEqual(totals,[5129,4014,742,47])
  const activities=rows('activities')
  const observed=[]
  for(const {job,events,exercises}of trials){
    const r=refs.find(t=>t.id===job.id)
    assert.deepEqual([job.digest,traceHash(trace(job)),events.reference,events.different],
      [r.scriptSHA256,r.eventsSHA256,+r.markers,0])
    const q=events.flare
    assert.deepEqual([q.stocked,q.damage,q.remaining],[315,job.defended?0:6000,job.defended?9000:3000])
    assert.deepEqual(activation({job,events},false),[])
    if(!job.probe){
      assert.deepEqual(exercises,[])
      continue
    }
    const [missile,flare]=q.shots
    observed.push([job.launcher,missile.tick,flare?.tick??0,q.redirected??0,missile.impact?.tick??0,missile.lost])
    for(const e of exercises)assert.equal(e.state,'matched')
    assert.deepEqual(exercises.map(e=>[e.id,e.mechanic,e.stage,e.rows,e.control??'-']),
      activities.filter(v=>v.id===job.id).map(v=>[v.unit,v.mechanic,v.stage,+v.rows,v.control]))
  }
  assert.deepEqual(observed,[
    ['uab2108',372,0,0,497,498],['uab2108',372,476,478,0,490],
    ['xsb2108',366,0,0,466,467],['xsb2108',366,444,447,0,461],
    ['ueb2108',376,0,0,485,486],['ueb2108',376,464,471,0,483]
  ])
  const old=rowsForPrevious()
  const covered=new Set(activities.map(t=>t.unit+'/'+t.mechanic))
  assert.equal(covered.size,12)
  assert.equal([...covered].filter(t=>old.has(t)).length,9)
})

function rowsForPrevious(){
  const list=table(new URL('../spec/reference/fixtures/T641/operations.tsv',import.meta.url))
  return new Set(list.flatMap(t=>t.untested.split(',').map(k=>t.id+'/'+k)))
}

test('T659 checks every stored report, installed receipt and separate post-cap streams',()=>{
  const refs=rows('reference'),installed=rows('installed'),checks=rows('checks')
  assert.deepEqual(installed.map(r=>r.id),jobs.map(t=>t.id))
  assert.deepEqual(['state','checks','views','entries','stored','markers','viewsExtra','entriesExtra'].map(k=>sum(installed,k)),
    [6732,144,6732,183252,144,12949,83,83])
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

test('T659 requires both neutral arms, records a missed prevention and rejects wrong inputs',()=>{
  const trials=jobs.slice(0,4).map(replay)
  const guarded=trials[3]
  const claim=()=>guarded.exercises.find(e=>e.id==='uab4201'&&e.mechanic==='special')
  flareContrasts(trials.slice(2),paired)
  assert(!claim())
  flareContrasts(trials,paired.slice(1))
  assert(!claim())
  const {job}=guarded,original=trace(job)
  const missing=original.findIndex(t=>t.marker.startsWith('point|1048577|launch|1|'))
  assert(missing>=0)
  assert.throws(()=>inspectFlare(job,original.toSpliced(missing,1)))
  for(const [prefix,column,field]of [
    ['point|1048577|launch|1|',4,'x'],
    ['stock|1048577|1|',2,'ammo'],
    ['launch|1|2|',5,'target'],
    ['birth|1048577|',4,'y'],
    ['finish|3|',4,'health']
  ]){
    const changed=structuredClone(original)
    const item=changed.find(t=>t.marker.startsWith(prefix))
    const p=item.marker.split('|')
    p[column]=String(Number(p[column])+1)
    item.marker=p.join('|')
    const e=compareEvents(job,original,changed)
    assert.deepEqual([e.different,e.first.field],[1,field])
    if(prefix.startsWith('point'))assert.equal(e.first.slot,1)
    else assert.throws(()=>inspectFlare(job,changed))
    if(prefix.startsWith('finish'))guarded.events=e
  }
  flareContrasts(trials,paired)
  assert.equal(claim().state,'different')
})
