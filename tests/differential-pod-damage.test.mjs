import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'

const read=(set,name)=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
const floats=words=>words.split(' ').map(word=>Buffer.from(word,'hex').readFloatBE())

// The damage callbacks, emitter samples and pod lifetimes are screened.
// Synthetic T419 frame values and routine poses preserve their marker order.
function sample(set,family,pair=0){
  const [control,job]=familyCases(family).slice(2*pair,2*pair+2).map(o=>generate(o).job)
  const rowsFor=name=>read(set,name).filter(r=>set!=='T589'||r.id===job.id)
  const phases=rowsFor('continuity')
  const trace=Map.groupBy(rowsFor('callbacks'),r=>+r.tick)
  const points=Map.groupBy(rowsFor('poses'),p=>p.callMarker)
  const rows=[],ordinary=[]
  let t=5
  const emit=(...v)=>rows.push({tick:String(t),marker:v.join('|')})
  function shared(...v){emit(...v);ordinary.push(rows.at(-1))}
  function unit(id,key,pod){
    emit('unit',id,key,pod?.parent??id,pod?.focus??-1,pod?.repairing??false,false,0,25,
      pod?.podHP??50,pod?.attached??false,pod?.layer??'Land')
    emit('pose',id,96,16,96,1,0,0,0)
    for(const {slot} of job.paths[key].chain)emit('point',id,slot,96,16,96,0,0,1)
  }
  job.spawns.forEach(([id,x,z],i)=>shared('spawn',i+1,id,1,x,16,z))
  for(;t<job.cap-1;t++){
    for(const {marker,event,arg} of trace.get(t)??[]){
      assert.equal(rows.length+1,+marker)
      if(['hit','prior','after','gone'].includes(event))shared(event,arg)
      else emit(event,arg)
      if(event!=='emitter')continue
      const route=points.get(marker),[p]=route
      emit('effect-body',p.victim,p.selected,...floats(p.observedBodyXYZ_WXYZ))
      for(const q of route)emit('effect-point',q.victim,q.selected,q.slot,...floats(q.observedXYZ_forward))
    }
    const pod=phases.find(r=>t<=+r.lastTick)
    const count=Number(pod.entity!=='-')
    const hp=t===+pod.lastTick?pod.finalTargetHP:pod.initialTargetHP
    if(t===80)shared('damage',2,2150)
    if(t===80||t===140)shared('repair',3,2)
    if(t===100)shared('clear',3)
    if([5,79,80,100,139,898].includes(t))shared('site',2,hp,count,count?pod.entity:-1)
    emit('frame',2,hp,count,600,5000,0,1)
    unit(1,job.owner)
    unit(3,job.worker)
    if(count)unit(pod.entity,job.child,pod)
  }
  shared('end')
  return {set,control,job,ordinary,rows}
}

test('T589 checks emitter multiplicities with the actual match seed',()=>{
  for(const [pair,r] of read('T589','groups').entries()){
    const {job,rows,ordinary}=sample('T589','podSeeds',pair)
    assert.deepEqual([job.id,job.matchSeed],[r.id,+r.seed])
    assert.equal(commonDifference(job,ordinary,rows),null)
    const {reference,points}=compareEvents(job,rows,rows).pods
    const calls=read('T589','calls').filter(c=>c.id===job.id)
    assert.deepEqual(reference.calls.map(c=>[c.tick,c.slot,c.route]),
      calls.map(c=>[+c.tick,+c.selected,c.path.split(',').map(Number)]))
    assert.equal(points['3/selected']?.rows??0,+r.direct3)
    assert.equal(points['3/ancestor']?.rows??0,+r.direct6)
    assert.equal(points['6/selected']?.rows??0,+r.direct6)
    const wrong={...job,matchSeed:pair===2?9822:9824}
    assert.throws(()=>compareEvents(wrong,rows,rows),/Emitter count at 112/)
    const call=calls.find(c=>c.tick==='112')
    const i=+call.marker-1,size=2+Number(call.points)
    const missing=rows.toSpliced(i,size)
    assert.throws(()=>compareEvents(job,missing,missing))
  }
})

const airborne=sample('T576','podAirborne')

test('T572, T575 and T576 keep five hits and the next lifetime separate on reused entity 4',()=>{
  for(const {set,control,job,ordinary,rows} of [sample('T572','podBands'),sample('T575','podRepeat'),airborne]){
    assert.deepEqual([control.digest,job.digest],read(set,'identities').map(r=>r.scriptSHA256))
    assert.equal(commonDifference(job,ordinary,rows),null)
    const clean=compareEvents(control,ordinary,ordinary).pods.reference
    const events=compareEvents(job,rows,rows)
    const {reference:f,points}=events.pods
    assert.deepEqual(clean.hits,f.hits)
    assert.deepEqual(f.hits.map(h=>[h.lifetime,h.tick,h.amount,h.before,h.health]),
      read(set,'damage').map(d=>[+(d.lifetime??1),+d.tick,+d.amount,+d.priorHP,d.afterHP]))
    assert.deepEqual(f.children.map(c=>[c.entity,c.life,c.first]),
      [['4',1,7],['4',2,366],['4',3,627],['4',4,887]].slice(0,1+f.hits.length/5))
    assert.deepEqual(f.calls.map(c=>[c.tick,c.slot,c.route]),read(set,'calls').map(r=>[+r.tick,+r.selected,r.path.split(',').map(Number)]))
    for(const r of read(set,'call-controls')){
      assert.equal(points[r.slot+'/selected']?.rows??0,+r.directCalls)
      assert.equal(points[r.slot+'/ancestor']?.rows??0,+r.ancestorCalls)
    }
  }
})

test('T577 distinguishes the parent at 373 from the actual emitter and the later direct requests',()=>{
  const {job,rows}=airborne
  const first=read('T577','first').filter(r=>r.id===job.id)
  assert.deepEqual(first.map(r=>r.slot),['1','5'])
  for(const r of first){
    const i=r.row-1
    const marker=rows[i].marker.split('|').with(4,0).join('|')
    const events=compareEvents(job,rows,rows.with(i,{...rows[i],marker}))
    const {tick,entity,id,slot,field,input}=events.first
    assert.deepEqual([tick,entity,id,slot,field],[373,'4','xea3204',+r.slot,'x'])
    assert.deepEqual(input,{tick,lifetime:2,selector:'5',route:[0,1,5],selected:r.reason==='selected',parent:slot===5?1:0})
    assert.deepEqual(activation({job,events}),[])
    const routes=activation({job,events},true).filter(a=>a.stage==='effect-point')
    assert.deepEqual(routes.filter(a=>a.state==='different').map(a=>a.scope),[r.reason+' slot '+slot])
    assert.equal(routes.find(a=>a.scope==='selected slot 1').state,'matched')
    assert.deepEqual(routes.filter(a=>a.state==='unobserved').map(a=>a.scope),
      ['selected slot 2','selected slot 3','ancestor slot 3','selected slot 6'])
  }
})

for(const [tick,fault] of [[375,'missing'],[113,'duplicate']]){
  test('The fixed emitter group at '+tick+' rejects a '+fault+' call',()=>{
    const {job,rows,set}=airborne
    const call=read(set,'calls').find(c=>+c.tick===tick)
    const i=call.marker-1,size=2+Number(call.points)
    const bad=fault==='duplicate'?rows.toSpliced(i,0,...rows.slice(i,i+size)):rows.toSpliced(i,size)
    assert.throws(()=>compareEvents(job,bad,bad),/Emitter count/)
    assert.equal(compareEvents(job,rows,bad).first.tick,tick)
  })
}

test('A reused numeric ID cannot admit callbacks outside the corresponding damage operation',()=>{
  const {job,rows}=airborne
  const i=rows.findIndex(r=>r.tick==='373'&&r.marker.startsWith('callback|'))
  const after=rows.findIndex(r=>r.tick==='373'&&r.marker.startsWith('after|'))
  const late=rows.toSpliced(i,1).toSpliced(after,0,rows[i])
  assert.throws(()=>compareEvents(job,late,late),/callback outside pod damage/)
})

test('The reference requires a complete five-hit sequence, one callback per hit and every route point',()=>{
  const {job,rows}=airborne
  const i=rows.findIndex(r=>r.tick==='633'&&r.marker.startsWith('callback|'))
  for(const bad of [rows.toSpliced(i,1),rows.toSpliced(i,0,rows[i]),
    rows.filter(r=>r.tick!=='634'||!r.marker.startsWith('hit|')),
    rows.filter(r=>r.tick!=='633'||!r.marker.startsWith('effect-point|4|5|1|'))])
    assert.throws(()=>compareEvents(job,bad,bad))
})
