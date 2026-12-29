import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'

const read=file=>table(new URL('../spec/reference/fixtures/T419/'+file+'.tsv',import.meta.url))
const input=['podPilot','podOwners','podReplacement'].flatMap(familyCases)
const options=input.find(o=>o.owner==='xeb0104'&&o.probe&&!o.loss)

test('T419 regenerates all ten owner jobs with signed parent paths and no direct child orders',()=>{
  const pins=read('pins')
  assert.equal(input.length,10)
  for(const o of input){
    const {job:j,script}=generate(o)
    assert.equal(j.digest,pins.find(p=>p.id===o.id).scriptSHA256)
    assert(!j.spawns.some(([id])=>id===j.child))
    assert.equal(j.worker,j.owner.startsWith('xeb')?'uel0105':j.owner)
    assert.match(script,/IssueRepair\(\{worker\},target\)/)
    assert.doesNotMatch(script,/Issue\w+\(\{(pod|victim)\}/)
    if(!o.probe)assert.doesNotMatch(script,/GetBoneDirection|GetFocusUnit|OnTransport/)
    if(j.child==='uea0003')assert.equal(j.paths[j.child].key,'uea0001')
    if(j.child==='uea0001')assert.deepEqual([j.item,j.paths[j.owner].sockets],['LeftPod',[20]])
    if(j.child==='xea3204')assert.deepEqual(j.paths[j.child].chain.at(-1).path,[0,2,4,7])
    for(const [id,p] of Object.entries(j.paths)){
      if(!o.probe)continue
      const rows=read('bindings').filter(r=>r.actor===id&&r.id===o.id)
      for(const point of p.chain){
        const r=rows.find(r=>+r.slot===point.slot)
        assert.equal(point.local,r.restXYZ_WXYZ)
        assert.equal(p.scaleBits,r.scaleBits)
        assert.deepEqual(point.path.map(n=>+rows.find(a=>+a.slot===n).parent),[-1,...point.path.slice(0,-1)])
      }
    }
  }
  for(const change of [{owner:'uea0001'},{owner:'uel0001',loss:true},{probe:1},{field:'slope'}])
    assert.throws(()=>generate({...options,...change}))
})

test('T419 separates commander interruption, station continuation and the reused entity ID',()=>{
  const readings=read('children')
  assert.equal(readings.length,7)
  assert(readings.every(r=>r.directOrders==='0'&&r.matched==='1'&&+r.gainTicks>0))
  const interrupted=readings.filter(r=>r.interrupted==='1')
  assert.deepEqual(interrupted.map(r=>[r.child,r.sockets]),[['uea0003','19'],['uea0001','20']])
  const auto=readings.filter(r=>r.child==='xea3204'&&!r.id.includes('replace'))
  assert.deepEqual(auto.map(r=>+r.gapGainTicks),[40,40,40])
  assert.deepEqual(auto.map(r=>+r.soleGapGains),[40,0,0])
  const loss=readings.filter(r=>r.id.includes('replace'))
  assert.deepEqual(loss.map(r=>[r.entity,r.life,r.first,r.last,r.replacement]),
    [['4','1','7','109','0'],['4','2','362','898','1']])
  const visits=read('visits')
  assert.equal(visits.length,14)
  assert(visits.every(r=>+r.firstBodyXYZ===+r.firstTick+1&&r.firstBodyXYZ===r.firstRootXYZ))
})

// A short independent stream exercises attribution without relying on an installed engine.
function example({loss=false,missing=false,wrongOwner=false,wrongFocus=false,idle=false,stay=false}={}){
  const job={...generate({...options,loss}).job,start:8,clear:11,resume:14,cap:21}
  if(loss)job.hit=12
  const rows=[]
  let t=5
  const emit=(...v)=>rows.push({tick:String(t),marker:v.join('|')})
  job.spawns.forEach(([id,x,z],i)=>emit('spawn',i+1,id,1,x,16,z))
  function unit(id,key,attached,working){
    emit('unit',id,key,attached?(wrongOwner?3:1):id,working?(wrongFocus?3:2):-1,
      working,false,working?0.5:0,25,50,attached,attached?'Land':'Air')
    emit('pose',id,96,18,96,1,0,0,0)
    for(const {slot} of job.paths[key].chain)emit('point',id,slot,96,18,96,0,0,1)
  }
  for(;t<20;t++){
    const present=!missing&&!(loss&&t>=12&&t<15)
    const work=t===9||t===10||t>=15&&t<=17
    const hp=t<8||t>=18?2500:idle?2150:t<11?2150+50*(t-8):t<15?2250:2300+100*(t-15)
    if(t===8)emit('damage',2,2150)
    if(t===8||t===14)emit('repair',3,2)
    if(t===11)emit('clear',3)
    if(loss&&t===12){emit('hit',4,7,'Normal',100,50);emit('killed',4)}
    if(loss&&t===13)emit('gone',4)
    if([5,7,8,11,13,19].includes(t))emit('site',2,hp,+present,present?4:-1)
    emit('frame',2,hp,+present,600,5000,0,1)
    unit(1,job.owner,false,false)
    unit(3,job.worker,false,false)
    if(present)unit(4,job.child,!work&&(!stay||t<9)&&(!loss||t!==11),work)
  }
  emit('end')
  return {job,rows}
}

test('T419 requires the child, owner association, target focus and positive health change',()=>{
  for(const opts of [{},{missing:true},{wrongOwner:true},{idle:true},{wrongFocus:true},{stay:true}]){
    const {job,rows}=example(opts)
    const events=compareEvents(job,rows,rows)
    const states=activation({job,events})
    const repair=states.find(r=>r.mechanic==='repair')
    assert.equal(repair.state,!Object.keys(opts).length||opts.stay?'matched':'unobserved')
    if(opts.stay)assert.equal(states.find(r=>r.scope==='same pod returned after repair').state,'unobserved')
    const ordinary=rows.filter(r=>!/^(frame|unit|pose|point)\|/.test(r.marker))
    assert.equal(commonDifference(job,ordinary,rows),null)
  }
})

test('T419 splits a reused ID only after a confirmed loss and checks signed point context',()=>{
  const {job,rows}=example({loss:true})
  const i=rows.findIndex(r=>r.tick==='15'&&r.marker.startsWith('point|4|7|'))
  const other=rows.with(i,{tick:'15',marker:rows[i].marker.replace(/0\|1$/,'-0|1')})
  const events=compareEvents(job,rows,other)
  assert.deepEqual(events.pods.reference.loss.replacedBy,{entity:'4',life:2,first:15})
  assert.equal(events.pods.reference.children[0].returned,null)
  assert.deepEqual([events.first.field,events.first.path,events.first.input.focus],['forwardY',[0,2,4,7],'2'])
  const unconfirmed=rows.filter(r=>!r.marker.startsWith('gone|'))
  const unknown=compareEvents(job,unconfirmed,unconfirmed).pods.reference
  assert.equal(unknown.loss.replacedBy,null)
  assert.equal(unknown.children[0].returned,null)
  assert.throws(()=>compareEvents(job,rows,rows.toSpliced(i,1)))
})
