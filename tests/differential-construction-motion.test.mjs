import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { table } from '../tools/differential/tables.mjs'
import { commonEvents } from '../tools/differential/observations.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'

const number=word=>word==='-'?word:Buffer.from(word,'hex').readFloatBE()
const vector=s=>s.split(' ').map(number)
function scenario(set,family,field,limit,checks,entries,markers){
  const rows=name=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
  const refs=rows('reference')
  const [ordinary,probe]=familyCases(family).map(c=>generate(c).job)
  const observed=rows('observations').map(({ordinal,tick,kind,args,bits},i)=>{
    assert.equal(+ordinal,i+1)
    const fields=args==='-'?[]:args.split(',')
    if(bits!=='-')fields.push(...vector(bits))
    return {tick,marker:[kind,...fields].join('|')}
  })
  const clean=commonEvents(probe,observed)
  const compare=events=>compareEvents(probe,observed,events)
  test(set+' binds ordinary and observed trials to the screened recordings',()=>{
    for(const [i,t] of [ordinary,probe].entries()){
      const r=refs[i]
      assert.deepEqual([t.id,t.field,t.digest,t.cap],[r.id,field,r.scriptSHA256,limit])
      assert.deepEqual([+r.state,+r.views,+r.checks,+r.stored,+r.entries,+r.common],
        [limit+1,limit+1,checks,checks,entries,markers[0]])
      assert.equal(+r.markers,markers[i])
    }
    assert.deepEqual([clean.length,observed.length],markers)
    assert.equal(commonDifference(probe,clean,observed),null)
    assert.equal(compareEvents(ordinary,clean,clean).different,0)
    assert.equal(compare(observed).different,0)
    const arms=rows('arms')
    assert.equal(arms.length,8)
    for(const r of arms){
      const ref=refs.find(t=>t.id===r.id)
      assert.deepEqual([r.scriptSHA256,r.replaySHA256,r.states,r.entries,r.stored],
        [ref.scriptSHA256,ref.replaySHA256,ref.state,ref.entries,ref.stored])
      assert.equal(r.eventsSHA256===ref.eventsSHA256,r.unequal==='0')
    }
  })
  const drop=stage=>{
    const key=observed.findIndex(r=>r.marker.startsWith(stage+'|'))
    assert(key>=0)
    const shortened=observed.filter((_,i)=>i!==key)
    assert.throws(()=>compareEvents(probe,shortened,shortened))
  }
  return {rows,observed,compare,drop}
}

const fold=scenario('T631','afloat','beach',300,7,6326,[232,5536])
const lift=scenario('T632','orbital','flat',110,3,1933,[211,4576])

function replaceXYZ(events,row,value){
  const source=events[row-1],fields=source.marker.split('|')
  const start=fields[0]==='binding'?5:3
  fields.splice(start,3,...vector(value).slice(0,3))
  events[row-1]={...source,marker:fields.join('|')}
}

test('T631 separates the arm, working socket and named effect read',()=>{
  const {observed,compare,rows,drop}=fold
  const {periodic,focused,bindings}=compare(observed).afloat
  assert.deepEqual([periodic,focused,bindings.length],[3528,205,3])
  const altered=observed.slice(),world=rows('world')
  for(const t of world){
    const {tick,marker}=observed[t.ordinal-1]
    const [stage,id,slot,...v]=marker.split('|')
    assert.deepEqual([stage,tick,id,slot],['point',t.tick,t.id,t.slot])
    assert.deepEqual(v.map(Number),vector(t.worldXYZ_WXYZ).slice(0,3).concat(vector(t.forwardXYZ)))
    if(t.sim122XYZ!=='-')replaceXYZ(altered,+t.ordinal,t.sim122XYZ)
  }
  const marks=rows('effects')
  for(const [i,t]of marks.entries()){
    const b=bindings[i]
    assert.deepEqual([b.ordinal,b.tick,b.entity,b.xyz],[+t.bindingOrdinal,+t.callbackTick,t.entity,vector(t.refBindingXYZ)])
    replaceXYZ(altered,b.ordinal,t.simBindingXYZ)
  }
  const {different,first,byStage}=compare(altered)
  assert.deepEqual([different,byStage.point.different,byStage.binding.different],[51,50,1])
  assert.deepEqual([first.tick,first.stage,first.row,first.field,first.slot,first.input.path],
    [104,'point',1795,'x',6,[0,6]])
  assert.deepEqual(rows('arms').filter(t=>t.id.endsWith('-p')).map(t=>[t.arm,+t.unequal,+t.native]),
    [['stable',51,0],['arm',36,0],['socket',15,0],['both',0,0]])
  const beams=rows('beams')
  assert.equal(beams.length,4)
  assert.equal(new Set(beams.map(t=>t.rows)).size,1)
  assert(beams.every(t=>t.calls==='3'&&t.emissions==='202'))
  for(const marker of ['layer','order','clock','point','work','effect','binding'])drop(marker)
})

test('T632 observes deployment, release and reverse traversal at the rotated launch socket',()=>{
  const {observed,compare,rows,drop}=lift
  const {carried,released,bindings}=compare(observed).orbital
  assert.deepEqual([carried,released,bindings.length],[51,156,3])
  const altered=observed.slice(),ticks=[]
  for(const t of rows('world')){
    const {tick,marker}=observed[t.ordinal-1]
    const [stage,id,slot,...v]=marker.split('|')
    assert.deepEqual([stage,tick,id,slot],['point',t.tick,t.id,t.slot])
    assert.deepEqual(v.map(Number),vector(t.world).slice(0,3).concat(vector(t.forward)))
    if(t.unequal==='0'||slot!=='5')continue
    assert.notEqual(id,'3')
    ticks.push(+tick)
    replaceXYZ(altered,+t.ordinal,t.sim123World)
  }
  assert.deepEqual(ticks.sort((a,b)=>a-b),[44,44,51,51,61,61,67,67])
  const {different,first}=compare(altered)
  assert.deepEqual([different,first.tick,first.row,first.field,first.entity,first.slot,first.input.path],
    [8,44,1269,'x','1',5,[0,4,5]])
  assert.deepEqual([first.input.heading,first.input.clock[0],first.input.attached],[-60,0.5,true])
  assert.deepEqual(rows('first').filter(t=>t.stream==='state').map(t=>+t.beat),[43,44,45,46,47,50,51])
  for(const s of ['rider','body','clock','point','sat','beam','read'])drop(s)
})

test('T632 isolates the checksum failure from earlier emitter differences',()=>{
  const {rows}=lift
  const sets=Map.groupBy(rows('arms'),r=>r.arm)
  for(const [arm,live,points,body,beam]of [
    ['stable',0,1553,7,35],['socket',1,1545,0,0],['effects',0,8,7,35],['both',1,0,0,0]
  ]){
    const [plain,probe]=sets.get(arm)
    for(const t of [plain,probe]){
      assert.deepEqual([+t.live,+t.native,+t.stateUnequal,+t.checksUnequal,+t.viewsUnequal,+t.entriesUnequal],
        [live,1-live,7*(1-live),1-live,7*(1-live),22*(1-live)])
    }
    assert.equal(+plain.unequal,0)
    assert.deepEqual([+probe.points,+probe.sat,+probe.beam,+probe.unequal],[points,body,beam,points+body+beam])
  }
  const focused=rows('effect-arms')
  assert.equal(focused.length,8)
  for(const r of focused){
    assert.deepEqual([r.calls,r.emissions,+r.unequal],['24','522',['stable','socket'].includes(r.arm)?18:0])
  }
  assert.equal(new Set(focused.map(r=>r.states)).size,2)
  for(const arm of sets.keys()){
    const pair=focused.filter(r=>r.arm===arm)
    assert.deepEqual(pair.map(t=>t.view),['lockstep','client'])
    assert.equal(pair[0].rows,pair[1].rows)
  }
})
