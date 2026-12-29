import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { planInjury } from '../tools/differential/injury-plan.mjs'
import { describeInjury, injuryFacts } from '../tools/differential/injury-observations.mjs'
import { activation } from '../tools/differential/report.mjs'

const read = path=>table(new URL('../spec/'+path+'.tsv',import.meta.url))
const rows = path=>read('reference/fixtures/'+path)
const parts = name=>Array.from('abcde',l=>rows('T334/injury3840'+l+'-'+name)).flat()
const manifest='076d9bb9af6f88573ce1ebe215ee3f794887d0e31209f86e551a97f48054d2b1'

// Retain the eligible model/scale groups used to select these paths.
// All other IDs must still be classified by the actual eligibility rules.
function initialAudit() {
  const causes=rows('T334/priorities').map(r=>({
    ...r,group:r.model+'@'+r.scale+'#'+r.slot,slot:+r.slot,
    operations:r.operations==='-'?[]:r.operations.split(','),read:r.observedModel==='1'
  }))
  const units=read('v2/attachments/roster').map(({id,model,scaleBits,rule})=>({
    id,model,scale:scaleBits,structuralGroups:causes.filter(r=>r.id===id).map(r=>r.group),
    blocked:model==='-'?['unresolved model']:rule==='placeholder'?['conditional model']:[]
  }))
  return {units,causes}
}

test('T334 regenerates all 56 scripts in fixed order across batch boundaries',()=>{
  const audit=initialAudit()
  const {cases,selection}=planInjury(audit,manifest,3840)
  assert.equal(selection.decisions.length,675)
  assert.deepEqual([selection.groups,selection.scheduled,selection.remaining,selection.deferred],[28,219,0,456])
  const chosen=selection.decisions.filter(d=>d.actor)
  assert.equal(new Set(chosen.map(a=>a.id)).size,219)
  assert.deepEqual([0,1,2,3].map(p=>chosen.filter(d=>d.priority===p).length),[21,33,46,119])
  for(const c of audit.causes.filter(c=>c.selected==='1')) {
    const d=chosen.find(d=>d.id===c.id)
    assert.deepEqual([d.actor.route.at(-1),d.ancestor,d.priority],[c.slot,c.group,+c.priority])
  }
  const partial=[[0,2],[2,7],[9,7],[16,6],[22,6]].flatMap(([offset,batches])=>{
    const part=planInjury(audit,manifest,3840,{offset,batches})
    assert.equal(part.selection.remaining,219-part.selection.scheduled)
    return part.cases
  })
  assert.deepEqual(partial,cases)
  const pins=parts('pins')
  assert.equal(new Set(pins.map(p=>p.manifestSHA256)).size,56)
  const duplicate=[...Map.groupBy(pins,p=>p.nativeSHA256).values()].filter(a=>a.length>1)
  assert.equal(duplicate.length,3)
  for(const pair of duplicate) {
    assert.equal(pair.length,2)
    assert.equal(pair[0].job.slice(0,-1),pair[1].job.slice(0,-1))
    assert.notEqual(pair[0].scriptSHA256,pair[1].scriptSHA256)
  }
  assert.deepEqual(cases.map(o=>[o.id,generate(o).job.digest]),pins.map(p=>[p.job,p.scriptSHA256]))
  assert.deepEqual(cases,planInjury(audit,manifest,3840).cases)
  const other=planInjury(audit,manifest,3841).cases
  assert.notDeepEqual(other[0].actors,cases[0].actors)
  assert.deepEqual(other.flatMap(c=>c.actors.map(a=>a.id)).sort(),cases.flatMap(c=>c.actors.map(a=>a.id)).sort())
})

test('T334 rejects broken roster joins and invalid windows',()=>{
  const audit=initialAudit()
  for(const s of [0,-1,1.2,NaN,2**32])assert.throws(()=>planInjury(audit,manifest,s))
  for(const options of [{offset:-1},{offset:28},{batches:0},{batches:0.1}])
    assert.throws(()=>planInjury(audit,manifest,3840,options))
  assert.throws(()=>planInjury(audit,'short',3840))
  assert.throws(()=>planInjury({...audit,units:audit.units.slice(1)},manifest,3840))
  assert.throws(()=>planInjury({...audit,causes:audit.causes.concat(audit.causes[0])},manifest,3840))
  const duplicate=structuredClone(audit)
  const groups=duplicate.units.find(u=>u.structuralGroups.length).structuralGroups
  groups.push(groups[0])
  assert.throws(()=>planInjury(duplicate,manifest,3840))
  for(const bad of [{model:'-'},{scale:'-'},{slot:-2}]) {
    const causes=audit.causes.map(c=>({...c,...bad}))
    assert.throws(()=>planInjury({...audit,causes},manifest,3840))
  }
})

test('T333 retains the pilot scripts and rejects malformed inputs',()=>{
  const base=familyCases('injury')
  assert.deepEqual(base.map(c=>[c.id,generate(c).job.digest]),rows('T333/pins').map(p=>[p.id,p.scriptSHA]))
  const actor=base[0].actors[0]
  for(const bad of [{field:'slope'},{cap:40},{stride:-1},{start:5},{actors:[]},{actors:[actor,actor]},
    {actors:Array(9).fill(actor)},...[
      {id:'a|b'},{route:[1,2]},{route:[0,3,3]},{route:[0,3,2]},{route:[0,1.1]},{route:[0,-1]},{selector:''}
    ].map(r=>({actors:[{...actor,...r}]}))])
    assert.throws(()=>generate({...base[0],...bad}))
})

test('T334 records distinct destruction, wreck and site outcomes',()=>{
  const a=parts('outcomes')
  assert.equal(a.length,219)
  assert(a.every(r=>r.nonlethal==='true' && r.injured==='true' && r.killed==='true' &&
    r.initialShortfall==='false' && +r.goneTick>=+r.killedTick))
  assert.deepEqual(a.filter(r=>+r.siteReclaimables===0).map(r=>r.id),['xrl0302'])
  assert.equal(a.filter(r=>+r.siteUnits>0).length,5)
  const direct=rows('T334/readers')
  assert.equal(direct.length,21)
  assert(direct.every(r=>+r.tick<+r.firstHit))
  const points=rows('T334/points')
  assert(points.every(r=>+r.readsReference && +r.readsCandidate))
  assert.deepEqual([points.length,points.filter(r=>r.firstTick==='5').length,
    points.filter(r=>+r.firstTick>5).length],[272,99,26])
  const sum=k=>points.reduce((s,r)=>s+Number(r[k]),0)
  assert.deepEqual([sum('samples'),sum('different')],[20886,8066])
})

function sample(probe=false) {
  const actors=[{id:'uab1101',route:[0]}]
  const {job}=generate({id:probe?'injury-mini-p':'injury-mini-a',kind:'injury',
    actors,field:'flat',probe,start:6,span:2,stride:0,cap:12})
  const items=[]
  const emit=(tick,...markers)=>items.push(...markers.map(marker=>({tick:String(tick),marker})))
  const observe=(t,hp,dead)=>{
    if(probe)emit(t,'status|10|'+hp+'|1|'+dead,
      'pose|10|64|16|84|1|0|0|0|-|-|-','point|10|0|64|16|84|0|0|1')
  }
  emit(5,'spawn|10|uab1101|1|64|16|84|100')
  observe(5,100,false)
  emit(6,'hit|10|injure|8|Normal|60|100')
  if(probe)emit(6,'stage|10|OnDamage','read|10|xyz|-1|64|16|84','read|10|position|0|64|16|84')
  emit(6,'result|10|injure|40|false|false')
  observe(6,40,false)
  emit(7,'follow|10|injure|40|false|false')
  observe(7,40,false)
  emit(8,'hit|10|lethal|8|Normal|41|40')
  if(probe)emit(8,'stage|10|OnDamage','stage|10|OnKilled')
  emit(8,'result|10|lethal|0|true|false')
  observe(8,0,true)
  if(probe)emit(9,'stage|10|CreateWreckage','stage|10|OnDestroy')
  emit(9,'follow|10|lethal|-|true|true','gone|10')
  emit(10,'site|10|1|1')
  emit(11,'end')
  return {job,items}
}

test('T333 validates hit amounts, HP, timing, disappearance and census separately',()=>{
  const {job,items}=sample()
  const events=compareEvents(job,items,items)
  const [a]=events.injury
  assert(a.nonlethal && a.injured && a.killed && a.removed)
  assert.equal(a.wreckCallback,null)
  assert.deepEqual(a.site,{tick:10,units:1,reclaimables:1})
  const bad=(i,marker)=>items.with(i,{...items[i],marker})
  for (const broken of [bad(0,'spawn|10|uab1101|1|64|16|84|Infinity'),
    bad(1,'hit|10|injure|8|Normal|59|100'),bad(4,'hit|10|lethal|9|Normal|41|40'),
    bad(6,'follow|10|lethal|0|false|true'),bad(8,'site|10|1|-1'),
    items.filter(r=>!r.marker.startsWith('follow|'))])
    assert.throws(()=>compareEvents(job,broken,broken))
  const altered=compareEvents(job,items,bad(2,'result|10|injure|42|false|false'))
  assert.equal(altered.first.field,'health')
  assert.deepEqual(activation({job,events:altered}).filter(r=>r.state==='different')
    .map(r=>[r.id,r.stage]),[['uab1101','injure']])
  const unchanged=items.map(r=>({...r,marker:r.marker.replace('injure|40|','injure|100|')}))
  assert(!injuryFacts(job,unchanged)[0].injured)
  const skipped=items.slice(0,4).concat({tick:'8',marker:'skip|10|lethal'},items.slice(6))
  const skippedEvents=compareEvents(job,skipped,skipped)
  assert(!skippedEvents.injury[0].killed)
  assert.equal(activation({job,events:skippedEvents}).find(x=>x.stage==='lethal').state,'unobserved')
})

test('T333 separates instrumented position calls from probes and tracks signed selectors',()=>{
  const {job,items}=sample(true)
  const trace=describeInjury(job,items)
  const observations=items.map((r,i)=>trace(i))
  const index=items.findIndex(r=>r.marker.startsWith('read|'))
  assert.deepEqual([observations[index].selector,observations[index].slot],['-1',undefined])
  assert.equal(observations[index+1].slot,0)
  const pos=items[index+1]
  const wrong=items.with(index+1,{...pos,marker:pos.marker.replace('|16|','|15|')})
  const events=compareEvents(job,items,wrong)
  assert.equal(events.injury[0].reads,2)
  assert.equal(events.injury[0].onDamage,2)
  assert(events.injury[0].wreckCallback)
  assert.equal(events.first.field,'y')
  assert.equal(events.first.input.method,'position')
  assert.deepEqual([events.first.entity,events.first.id,events.first.slot],['10','uab1101',0])
  assert.equal(events.first.input.phase,'injure')
  assert.equal(events.points['uab1101/0'].different,0)
  assert.equal(events.effects['10/read'].different,1)
  assert.equal(activation({job,events}).find(r=>r.stage==='read').state,'different')
})
