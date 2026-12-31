import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'

const read=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const floats=words=>words.split(' ').map(word=>Buffer.from(word,'hex').readFloatBE())
const power=familyCases('generation').map(o=>generate(o).job)
const wreck=familyCases('wreck').map(o=>generate(o).job)
const arms=read('T562/arms')
const effective=arms.filter(r=>r.scope==='effective')
const requests=read('T562/requests')
const results=read('T564/results')

test('T562 and T564 regenerate the measured scripts, routes and inclusive caps',()=>{
  for(const [jobs,pins,cap] of [[power,effective,250],[wreck,read('T564/native'),240]]){
    assert.equal(jobs.length,pins.length)
    for(const job of jobs){
      assert.deepEqual([job.field,job.seed,job.cap],['flat',9821,cap])
      assert.equal(job.digest,pins.find(r=>r.id===job.id).scriptSHA256)
    }
  }
  const bindings=read('T562/bindings')
  const sites=power.filter(j=>j.probe).flatMap(j=>j.sites)
  // Numeric polls need no name. The request trace exercises named resolution.
  assert.deepEqual(sites.flatMap(u=>u.path.map(p=>[u.key,u.scaleBits,p.slot,p.parent])),
    bindings.filter(r=>+r.polls).map(r=>[r.unit,r.scale,+r.slot,+r.parent]))
  assert.deepEqual(wreck[1].actors.flatMap(a=>a.route.map(slot=>[a.id,slot])),
    read('T564/unit-controls').map(r=>[r.unit,+r.slot]))
  assert.throws(()=>generate({...familyCases('generation')[0],prefix:'xab'}))
  assert.throws(()=>generate({...familyCases('wreck')[1],stride:1}))
})

test('T562 corrects the URB creation lookup without polling lights or changing the ordinary arm',()=>{
  const [a,p]=arms.filter(r=>r.scope==='diagnostic')
  const fixed=effective.find(r=>r.id===p.id)
  assert.equal(effective.find(r=>r.id===a.id).scriptSHA256,a.scriptSHA256)
  assert.notEqual(fixed.scriptSHA256,p.scriptSHA256)
  assert.deepEqual([+p.unresolved,+fixed.unresolved,fixed.points-p.points],[36,0,36])
  const lights=read('T562/lighting')
  assert.equal(lights.length,36)
  assert.deepEqual(requests.filter(r=>r.selector.startsWith('BlinkyLight')).map(r=>[r.selector,r.slot,r.observedXYZForward]),
    lights.map(r=>[r.selector,r.effective,r.observedXYZForward]))
  const site=power.find(j=>j.id===p.id).sites.find(u=>u.key==='urb1301')
  assert.deepEqual(site.path.map(p=>p.slot),[0,37,38,39,40])
  for(const r of lights)assert.equal(site.names.find(n=>n.name===r.selector).slot,+r.effective)
})

// Reconstruct comparator inputs, not native recordings. Bank amounts and
// injury census/status fields are synthetic controls.
function timeline(){
  const ordinary=[],rows=[]
  function probe(t,...values){rows.push({tick:String(t),marker:values.join('|')})}
  function common(...args){probe(...args); ordinary.push(rows.at(-1))}
  return {ordinary,rows,probe,common}
}

function change(rows,tick,prefix,index,value){
  const i=rows.findIndex(r=>+r.tick===tick&&r.marker.startsWith(prefix))
  assert(i>=0,prefix)
  return rows.with(i,{...rows[i],marker:rows[i].marker.split('|').with(index,value).join('|')})
}

const byTime=name=>Map.groupBy(read('T562/'+name),r=>r.unit+'/'+r.tick)
const poses=byTime('poses'),angles=byTime('angles'),controls=byTime('control-events')
const transitions=read('T562/status-transitions')
function production(job){
  const {ordinary,rows,probe,common}=timeline()
  const last=new Map()
  for(const [i,u] of job.sites.entries())common(5,'spawn',i+1,u.key,u.x,16,104)
  for(let t=5;t<=248;t++){
    const bank=when=>{for(const kind of ['ENERGY','MASS'])common(t,'balance',when,kind,0,0,0,0,0)}
    bank('before')
    if([12,32,125,180].includes(t)){
      if(t!==125)common(t,'adjust','ENERGY',0,t===32?20000:0,0)
      common(t,'adjust','MASS',0,t===32?2000:0,0)
      bank('after')
    }else if([40,110].includes(t)&&job.prefix!=='xab'){
      common(t,'toggle',4,t===40)
      bank('after')
    }
    for(const [i,u] of job.sites.entries()){
      const id=i+1,key=u.key+'/'+t
      const calls=controls.get(key)?.slice()??[]
      for(const r of requests.filter(r=>r.unit===u.key&&+r.tick===t)){
        probe(t,'request',id,r.operation,r.argument,r.selector,r.slot)
        probe(t,'point',id,r.slot,r.operation,...floats(r.observedXYZForward))
        if(['CreateRotator','CreateSlider'].includes(r.operation))probe(t,'control',id,calls.shift().arguments)
      }
      for(const c of calls)probe(t,c.kind,id,c.arguments)
      const s=transitions.findLast(r=>r.unit===u.key&&+r.tick<=t)
      common(t,'status',id,s.layer,s.fraction,s.consumed,s.energy,s.mass,s.upkeep,s.toggle)
      probe(t,'pose',id,u.x,16,104,1,0,0,0)
      for(const p of poses.get(key)??[])if(p.reason==='poll')last.set(id+'/'+p.slot,floats(p.observedXYZForward))
      for(const {slot} of u.path)probe(t,'point',id,slot,'poll',...last.get(id+'/'+slot))
      for(const r of angles.get(key)??[])probe(t,'angle',id,r.slot,r.index,...floats(r.measuredDegrees))
    }
  }
  common(249,'end')
  return {ordinary,rows}
}

test('T562 distinguishes requested controls and lights from polls, balances and automatic restarts',()=>{
  for(const job of power.filter(j=>j.probe)){
    const {ordinary,rows}=production(job)
    const pin=effective.find(r=>r.id===job.id)
    assert.equal(commonDifference(job,ordinary,rows),null)
    const events=compareEvents(job,rows,rows)
    assert.deepEqual([rows.length,events.byStage.point.rows,events.byStage.angle.rows],
      [+pin.markers,+pin.points,+pin.angles])
    assert.deepEqual(activation({job,events}),[])
    const points=activation({job,events},true).filter(r=>r.stage==='point')
    const direct=requests.filter(r=>r.unit.startsWith(job.prefix))
    assert.deepEqual(events.generation.reference.direct,
      Object.fromEntries([...Map.groupBy(direct,r=>r.unit+'/'+r.slot)].map(([k,v])=>[k,v.length])))
    assert.equal(points.length,Object.keys(events.generation.reference.direct).length)
    if(job.prefix==='urb'){
      assert.equal(events.points['urb1301/6'].rows,1)
      assert.equal(events.generation.reference.direct['urb1201/1'],undefined)
      assert.throws(()=>compareEvents(job,rows,change(rows,5,'request|3|CreateAttachedEmitter|string|BlinkyLight01|',5,-1)))
    }
    if(job.prefix!=='ueb')continue
    assert.deepEqual(events.generation.reference.sliders,[3,5,6,4])
    const moved=compareEvents(job,rows,change(rows,5,'point|1|3|CreateSlider|',4,0)).first
    assert.deepEqual([moved.id,moved.slot,moved.field,moved.input.parent,moved.input.operation],['ueb1101',3,'x',2,'CreateSlider'])
    const bank=change(rows,125,'balance|after|MASS|',3,1)
    const delta=compareEvents(job,rows,bank).first
    assert.deepEqual([delta.tick,delta.field,delta.input.resource],[125,'stored','MASS'])
    assert.equal(commonDifference(job,ordinary,bank).field,'stored')
    assert.throws(()=>compareEvents(job,rows,rows.filter(r=>!(r.tick==='111'&&r.marker==='callback|4|OnProductionUnpaused'))))
  }
})

function destruction(){
  const {ordinary,rows,probe,common}=timeline()
  const damage=read('T564/damage')
  const poses=Map.groupBy(read('T564/poses'),r=>r.unit+'/'+r.tick)
  const clocks=read('T564/phases')
  const trace=read('T564/transfers').concat(read('T564/wrecks').map(r=>({...r,operation:'wreck-point',
    values:[r.entity,r.reason,r.slot,...floats(r.observedXYZForward)].join('|')}))).sort((a,b)=>a.marker-b.marker)
  for(const [i,r] of results.entries())common(5,'spawn',r.owner,r.unit,1,64+40*i,16,84,damage.find(d=>d.owner===r.owner).initialHP)
  for(let t=5;t<=238;t++){
    for(const r of trace.filter(r=>+r.tick===t)){
      probe(t,r.operation,r.owner,r.values)
      if(r.operation==='factory'&&r.values.startsWith('CreateWreckage|'))probe(t,'stage',r.owner,'CreateWreckage')
    }
    for(const {owner,unit,gone,lethal} of results){
      for(const d of damage.filter(d=>d.owner===owner)){
        if(t===+d.tick){
          common(t,'hit',owner,d.event,d.source,d.type,d.amount,d.initialHP)
          common(t,'result',owner,d.event,d.HP,d.dead,d.destroyed)
        }
        if(t===+d.tick+1)common(t,'follow',owner,d.event,d.nextHP,d.nextDead,d.nextDestroyed)
      }
      if(t===+gone)common(t,'gone',owner)
      if(t<+gone){
        const points=poses.get(unit+'/'+t)
        const c=clocks.find(r=>r.unit===unit&&+r.tick===t)
        const clock=c?[...floats(c.secondsBits),c.rate,...floats(c.durationBits)]:['-','-','-']
        probe(t,'status',owner,t<+lethal?1:0,1,t>=+lethal)
        probe(t,'pose',owner,...floats(points[0].bodyXYZWXYZ),...clock)
        for(const p of points)probe(t,'point',owner,p.slot,...floats(p.observedXYZForward))
      }
      if(t===238)common(t,'site',owner,0,1)
    }
  }
  common(239,'end')
  return {ordinary,rows}
}

test('T564 separates accepted transfers, owner poses, prop emissions and deferred reads',()=>{
  const [ordinaryJob,job]=wreck
  const {ordinary,rows}=destruction()
  assert.equal(commonDifference(job,ordinary,rows),null)
  assert.deepEqual(compareEvents(ordinaryJob,ordinary,ordinary).wreck.reference,[])
  const events=compareEvents(job,rows,rows)
  assert.deepEqual(events.wreck.reference,results.map(r=>({entity:r.owner,id:r.unit,tick:+r.copy,prop:r.prop,
    accepted:true,emitters:r.emitterSlots==='-'?[]:r.emitterSlots.split(',').map(Number)})))
  assert.deepEqual([events.byStage.point.rows,events.byStage['wreck-point'].rows],[1057,80])
  assert.deepEqual(activation({job,events},true).filter(r=>r.stage==='debris').map(r=>[r.id,r.rows]),[['urb1201',2],['xsb1101',1]])
  const refused=compareEvents(job,rows,change(rows,63,'copied|1|',3,false))
  assert.equal(refused.wreck.candidate[0].accepted,false)
  assert.equal(refused.first.field,'accepted')
  for(const [tick,target,phase,role] of [[63,'1','before','unit'],[63,'804257793','emission','prop'],[65,'804257793','follow2','prop']]){
    const altered=change(rows,tick,'wreck-point|1|'+target+'|'+phase+'|1|',6,0)
    const delta=compareEvents(job,rows,altered).first
    assert.deepEqual([delta.id,delta.slot,delta.field,delta.input],['urb1201',1,'y',{transfer:63,role,phase}])
  }
  assert.throws(()=>compareEvents(job,rows,rows.filter(r=>r.marker!=='stage|1|CreateWreckage')))
  assert.throws(()=>compareEvents(job,rows,change(rows,63,'stage|1|CreateWreckage',1,2)))
  assert.throws(()=>compareEvents(job,rows,change(rows,63,'returned|1|CreateWreckageProp|',3,'804257792')))
  assert.throws(()=>compareEvents(job,rows,rows.filter(r=>!r.marker.startsWith('wreck-body|4|804257795|follow2|'))))
})
