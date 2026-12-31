import test from 'node:test'
import assert from 'node:assert/strict'
import { familyCases,generate,table } from '../tools/differential/cases.mjs'
import { commonDifference,compareEvents } from '../tools/differential/compare.mjs'
import { inspectBoarding } from '../tools/differential/boarding-observations.mjs'
import { activation } from '../tools/differential/report.mjs'
import { decimal } from './screened-decimal.mjs'

const read=name=>table(new URL('../spec/reference/fixtures/T612/'+name+'.tsv',import.meta.url))
function pair(name,prefix){
  const jobs=familyCases(name).map(c=>generate(c).job)
  const rows=read(prefix+'observations').map(({ordinal,tick,kind,args,bits},i)=>{
    assert.equal(+ordinal,i+1)
    const fields=args==='-'?[]:args.split(',')
    const data=bits==='-'?[]:bits.split(' ').map(v=>v==='absent'?v:decimal(v))
    fields.splice(kind==='pose'?3:fields.length,0,...data)
    return {tick,marker:[kind,...fields].join('|')}
  })
  const ordinary=rows.filter(r=>/^(spawn|load|attach|detach|unload|move|cargo|end)\b/.test(r.marker))
  return {job:jobs[1],rows,clean:jobs[0],ordinary}
}
const ride=pair('boardingContact',''),approach=pair('boardingApproach','approach-')
const change=(rows,n,field,value)=>rows.with(n-1,{...rows[n-1],
  marker:rows[n-1].marker.split('|').with(field,value).join('|')})
const words=values=>values.map(v=>{
  const b=Buffer.allocUnsafe(4)
  b.writeFloatBE(+v)
  return b.toString('hex')
}).join(' ')

test('T612 reproduces all four scripts and marker digests and gates exercises on neutral pairs',()=>{
  for(const [p,expected] of [[ride,[9,3268,292,1,1,11,0,22,11,0]],[approach,[43,6459,552,12,0,50,84,100,50,9]]]){
    const {clean,ordinary,job,rows}=p
    const base=compareEvents(clean,ordinary,ordinary)
    assert.deepEqual(activation({job:clean,events:base},true),[])
    assert.equal(commonDifference(clean,ordinary,rows),null)
    const events=compareEvents(job,rows,rows)
    const t=events.boardingContact.reference
    assert.deepEqual([ordinary.length,rows.length,t.samples,t.attached,t.detached,t.contacts.Land,
      t.contacts.Seabed??0,t.reads,t.treads,t.overlap.length],expected)
    assert.deepEqual(t,events.boardingContact.candidate)
    assert.equal(events.different,0)
    assert.deepEqual(activation({job,events}),[])
    const items=activation({job,events},true)
    assert.equal(items.filter(e=>e.stage==='point').length,9)
    assert(items.every(e=>e.state==='matched'&&e.id==='url0001'))
    assert.deepEqual(items.slice(-4).map(e=>e.stage),['collision','read','tread','clock'])
  }
})

test('T612 ride separates owner-local collision from world reads and the four-second tread',()=>{
  const {job,rows}=ride
  const n=rows.findIndex(r=>r.marker.startsWith('collision|'))+1
  for(const [offset,index,field] of [[0,4,'localY'],[1,4,'y'],[3,9,'life']]){
    const events=compareEvents(job,rows,change(rows,n+offset,index,'99'))
    const d=events.first
    assert.deepEqual([d.tick,d.entity,d.id,d.selector,d.slot,d.field],[280,'2','url0001','Right_Footprint',23,field])
    assert.deepEqual(d.chain,[0,3,12,16,23])
    assert.deepEqual([d.input.call,d.input.transport.group,d.input.transport.held,d.input.walk.group],
      ['contact',240,true,241])
    assert.deepEqual(activation({job,events},true).filter(e=>e.different).map(e=>e.stage),[d.stage])
  }
})

test('T612 recovers all 145 local callbacks and both watches at the preceding detector tick',()=>{
  const contacts=read('contacts'),overlap=read('overlap')
  let n=0,k=0
  for(const {job,rows} of [ride,approach]){
    const {summary,describe}=inspectBoarding(job,rows,rows)
    const side=summary.reference
    assert.equal(side.localExact,side.contacts.Land+(side.contacts.Seabed??0))
    assert.equal(side.worldExact,side.reads)
    for(const [i,row] of rows.entries())if(row.marker.startsWith('collision|')){
      const {input:t,slot}=describe(i),c=contacts[n++]
      assert.deepEqual([t.tick,t.rider,t.serial,t.layer,t.order.join('+'),slot,t.reads,t.life??0],
        [+c.tick,c.rider,+c.n,c.layer,c.key,+c.slot,+c.reads,4*(+c.treads)])
      assert.equal(words(t.recovered),c.hitXYZ)
      assert.equal(words(t.feet[slot]),c.worldXYZ_forward)
    }
    for(const t of side.overlap)for(const slot of [20,23]){
      const c=overlap[k++],w=t.watch[slot]
      assert.deepEqual([t.tick,t.detectorTick,t.rider,t.serial,t.order.join('+'),slot,t.walk.frame,t.transport.frame],
        [+c.tick,+c.detectorTick,c.rider,+c.n,c.key,+c.slot,+c.walk,+c.fold])
      assert.deepEqual([words(w.before),words(w.after),+w.falling],[c.before,c.after,+c.edge])
    }
  }
  assert.deepEqual([n,k],[145,18])
})

test('T612 moving overlap retains rider, plane, seat and fractional walk, including the transition poll',()=>{
  const {job,rows}=approach
  const events=compareEvents(job,rows,change(rows,3235,4,'0'))
  const d=events.first,t=d.input
  assert.deepEqual([d.tick,d.entity,t.plane,t.beam.slot,d.slot,d.field],[91,'8','7',46,23,'y'])
  assert.deepEqual([t.call,t.moving,t.walk.frame,t.transport.frame],['tick','false',17.5399112701416,3])
  assert.equal(events.points['url0001/23'].different,1)
  assert.equal(events.points['url0001/20'].different,0)
  assert.equal(events.alignedStages.collision.different,0)
  assert.equal(events.boardingContact.poseFieldsOnly,true)
  const beam=compareEvents(job,rows,change(rows,2787,3,'42')).first
  assert.deepEqual([beam.id,beam.entity,beam.input.rider,beam.slot,beam.field],['ura0104','7','8',46,'slot'])
})

test('T612 keeps changed layer, motion and cargo fields separate from body geometry',()=>{
  const {job,rows}=ride
  for(const [index,value,field] of [[11,'Seabed','layer'],[12,'true','moving'],[13,'1','cargo']]){
    const events=compareEvents(job,rows,change(rows,3,index,value))
    assert.equal(events.first.field,field)
    assert.equal(events.boardingContact.poseFieldsOnly,false)
  }
})

test('T612 missing and extra callbacks do not shift later observations on other lanes',()=>{
  const {job,rows}=approach
  const shift=(row,n)=>({...row,marker:row.marker.replace(
    /^(pose|clock|point|collision|read|tread)\|(\d+)/,(_,s,i)=>s+'|'+(+i+n))})
  // Remove the first complete Land callback or insert a second one.
  for(const n of [-1,1]){
    const extra=n===1?rows.slice(25,40).map(row=>shift(row,1)):[]
    const altered=[...rows.slice(0,n===1?40:25),...extra,...rows.slice(40).map(row=>shift(row,n))]
    const events=compareEvents(job,rows,altered),stages=events.alignedStages
    assert(events.different>1000)
    const kind=n===1?'extra':'missing'
    assert.deepEqual([stages.collision[kind],stages.read[kind],stages.tread[kind],stages.point[kind]],[1,2,1,9])
    assert.equal(stages.point.changed,0)
    const first=events.boardingContact.first.collision
    assert.deepEqual([first.reason,first.entity,first.tick,first.slot],[kind,'2',15,23])
  }
})

test('T612 rejects a stale schedule, altered reference or orphaned serial',()=>{
  const {job,rows}=ride
  assert.throws(()=>generate({...familyCases('boardingApproach')[1],approach:false}))
  assert.throws(()=>compareEvents({...job,carrier:'uea0104'},rows,rows))
  assert.throws(()=>compareEvents(job,change(rows,4,1,'2'),rows),/reference marker/)
  assert.throws(()=>compareEvents(job,rows,change(rows,3,3,'1')),/sample owner/)
  assert.throws(()=>compareEvents(job,rows,change(rows,4,1,'2')),/detached observation/)
})
