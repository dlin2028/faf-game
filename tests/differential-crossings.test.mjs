import test from 'node:test'
import assert from 'node:assert/strict'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents, commonDifference } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { terrain } from '../tools/differential/actor-lab.mjs'
import { sha256 } from '../tools/files.mjs'

const fixtures = name => table(new URL('../spec/reference/fixtures/T347/'+name+'.tsv',import.meta.url))
const pilots = familyCases('crossings').map(generate)
const jobs = pilots.map(p=>p.job)

test('T347 preserves the six independent script pins and exact control routes',()=>{
  const pins=fixtures('pins'), observed=fixtures('observed')
  assert.equal(pilots.length,6)
  for(const [i,{job,script}] of pilots.entries()) {
    assert.deepEqual([job.id,job.digest],[pins[i].job,pins[i].scriptSHA256])
    assert.equal((script.match(/IssueClearCommands/g)??[]).length,12)
    assert.equal((script.match(/IssueStop/g)??[]).length,4)
    assert.equal(script.includes('sample(u0'),job.probe)
    assert.equal(script.includes('OnAnimCollision'),job.probe)
    if(job.probe)assert.match(script,/return original\(self,unpack\(arg\)\)/)
    for(const a of job.actors) {
      const row=observed.find(r=>r.test===job.subject && r.id===a.id)
      assert.equal(a.route.length*(job.cap-6),+row.point)
      assert.deepEqual(a.route,[...new Set(a.slots.flatMap(s=>s.chain))])
    }
  }
  assert.equal(observed.filter(r=>r.test==='shore' && r.layers==='Land').length,4)
  assert.equal(observed.reduce((v,r)=>v+(+r.contacts),0),449)
  assert.throws(()=>generate({...familyCases('crossings')[0],field:'slope'}))
})

// Synthetic trajectories exercise judge branches. The reference script
// pins and measured outcomes above are checked separately.
function sample(job,{wet=false,still=false}={}) {
  const rows=[]
  const mark=(tick,...v)=>rows.push({tick:String(tick),marker:v.join('|')})
  const actors=job.actors
  for(const [i,a] of actors.entries())mark(5,'spawn',i+1,a.id,a.x,16,a.z)
  for(let t=5;t<job.cap-1;t++) {
    if(job.probe)for(const [i,a] of actors.entries()) {
      const n=i+1
      const [move,replace,stop]=a.orders.map(o=>o[0])
      const first=!still && t>move, second=first && t>replace
      const water=first && !second && wet
      const x=first && a.role==='foot'?55:a.x, z=first ? (second ? a.orders[1][3] : water?150:a.z+2) : a.z
      const y=job.field==='slope' && x>48 ? 16.875 : water ? 12 : 16
      mark(t,'body',n,x,y,z,second?0:1,0,second?1:0,0,first && t<=stop,water?'Water':'Land',water?4:y,y)
      mark(t,'clock',n,'-','-','-')
      mark(t,'bounds',n,x,y,z,x+1,y+1,z+1)
      for(const s of a.route)mark(t,'point',n,s,x,y,z,0,0,1)
      if(a.role==='foot' && t===15)mark(t,'contact',n,'OnAnimCollision',a.slots[0].name,0,-1,0)
    }
    for(const [i,a] of actors.entries())for(const [tick,op,x,z] of a.orders) {
      if(tick!==t)continue
      mark(t,'clear',i+1)
      if(op==='stop')mark(t,op,i+1)
      else mark(t,op,i+1,x,job.field==='slope'?x===112?22:18.5:z>=144?12:16,z)
    }
  }
  mark(job.cap-1,'end')
  return rows
}

test('T347 validates paired stages and rejects a missing site, slot or script tick',()=>{
  const [job,probe]=jobs
  const a=sample(job), p=sample(probe)
  assert.equal(commonDifference(job,a,p),null)
  const plain=compareEvents(job,a,a)
  assert(activation({job,events:plain}).every(r=>r.mechanic==='command'))
  for(const part of ['clear|2','move|2','point|1|3|','bounds|3','body|1']) {
    const i=p.findIndex(r=>r.marker.startsWith(part))
    assert(i>=0)
    assert.throws(()=>compareEvents(probe,p.toSpliced(i,1),p))
  }
  assert.throws(()=>compareEvents(job,a.with(4,{...a[4],tick:'11'}),a))
  assert.throws(()=>compareEvents(job,a.with(5,{...a[5],marker:'move|1|112|0|40'}),a))
})

test('T347 keeps first unequal parent and a missing contact local to their actor',()=>{
  const job=jobs[3], rows=sample(job)
  const i=rows.findIndex(r=>r.tick==='14' && r.marker.startsWith('point|1|3|'))
  const actual=rows.with(i,{...rows[i],marker:rows[i].marker.replace('|55|','|54|')})
    .filter(r=>!r.marker.startsWith('contact|2|'))
  const events=compareEvents(job,rows,actual)
  assert.equal(events.first.field,'x')
  const [a,b]=events.crossings
  assert.deepEqual(a.paths[0].first,{tick:14,slot:3,field:'x'})
  assert.equal(a.paths[1].first,null)
  assert.equal(b.events['OnAnimCollision/Left_Footfall'].first.field,'presence')
  assert.equal(b.events.body.different,0)
  assert.equal(events.alignedStages.body.different,0)
  assert.equal(events.alignedStages.contact.missing,1)
  assert.equal(events.alignedStages.point.changed,1)
  assert(events.byStage.body.different>0)
  assert.equal(events.points['ual0401/19'].different,0)
  assert.equal(a.reference.boundary,'climb')
  assert.equal(a.reference.stop,'stopped')
  assert.equal(a.reference.turn,156)
  const items=activation({job,events})
  assert(items.some(r=>r.id==='ual0401' && r.stage==='contact' && r.state==='different'))
  assert(items.some(r=>r.id==='xsl0202' && r.stage==='contact' && r.state==='matched'))
})

test('T347 keeps stationary and dry approaches separate from wet layer changes',()=>{
  const job=jobs[5], dry=sample(job), wet=sample(job,{wet:true}), idle=sample(job,{still:true})
  for(const rows of [dry,idle]) {
    const events=compareEvents(job,rows,rows)
    const items=activation({job,events})
    assert(items.filter(r=>r.mechanic==='terrain').every(r=>r.state==='unobserved'))
    if(rows===idle)assert(items.filter(r=>r.mechanic==='movement').every(r=>r.state==='unobserved'))
    assert.equal(events.crossings[0].reference.boundary,rows===idle?'no-progress':'approach')
  }
  const events=compareEvents(job,dry,wet)
  assert.equal(events.crossings[0].candidate.crossed,13)
  assert.equal(events.crossings[0].candidate.returned,156)
  assert(activation({job,events}).some(r=>r.mechanic==='terrain' && r.state==='different'))
})

const beachFixture = name => table(new URL('../spec/reference/fixtures/T348/'+name+'.tsv',import.meta.url))

test('T348 preserves the original lab outside its height samples and both beach script pins',()=>{
  const [pin]=beachFixture('field'), data=terrain('beach'), flat=terrain('flat')
  assert.equal(sha256(data),pin.sha256)
  assert.equal(data.length,+pin.bytes)
  assert.deepEqual(data.subarray(0,50),flat.subarray(0,50))
  const end=50+257*257*2
  assert.deepEqual(data.subarray(end),flat.subarray(end))
  for(const x of [0,64,104,144,184,256])
    for(const [z,y] of [[127,16],[128,16],[129,15.75],[144,12],[156,9],[176,4],[256,4]])
      assert.equal(data.readUInt16LE(50+2*(z*257+x))/128,y)
  const pins=beachFixture('pins')
  for(const [i,c] of familyCases('beach').entries()) {
    const {job}=generate(c)
    assert.deepEqual([job.id,job.digest],[pins[i].job,pins[i].scriptSHA256])
    assert.equal(job.cap,365)
    for(const [j,a] of job.actors.entries()) {
      assert.deepEqual(a.slots,jobs[5].actors[j].slots)
      assert.deepEqual(a.orders,[[12,'move',a.x,156],[180,'replace',a.x,120],[325,'stop']])
    }
  }
})

test('T348 separates a missing callback from matching sampled layer and depth transitions',()=>{
  const job=generate(familyCases('beach')[1]).job
  const wet=sample(job,{wet:true})
  const events=[...wet,
    {tick:'12',marker:'change|1|OnLayerChange|Water|Land'},
    {tick:'180',marker:'change|1|OnLayerChange|Land|Water'},
  ].sort((a,b)=>a.tick-b.tick)
  const compared=compareEvents(job,events,wet)
  assert.equal(compared.alignedStages.body.different,0)
  assert.equal(compared.alignedStages.change.missing,2)
  const {reference,candidate}=compared.crossings[0]
  assert.deepEqual(reference.layerCallbacks.map(c=>c.tick),[12,180])
  assert.deepEqual(reference.layerChanges.map(c=>c.tick),[13,181])
  assert.deepEqual(reference.depthChanges,[{tick:13,wet:true},{tick:181,wet:false}])
  assert.deepEqual(candidate.layerCallbacks,[])
  assert.deepEqual([candidate.crossed,candidate.returned],[13,181])
  const items=activation({job,events:compared})
  assert(items.some(r=>r.id==='xel0209' && r.scope==='OnLayerChange' && r.state==='different'))
  const partial=wet.map(r=>+r.tick>180 && r.marker.startsWith('body|1|') ?
    {...r,marker:r.marker.replace('|Land|16|16','|Water|9|12')} : r)
  const partialScore=compareEvents(job,partial,partial)
  assert.equal(partialScore.crossings[0].reference.returned,null)
  assert(activation({job,events:partialScore}).some(r=>r.id==='xel0209' &&
    r.scope==='returned to dry land' && r.state==='unobserved'))
})

test('T348 depth, body layer and callback ticks remain independently observable',()=>{
  const transitions=beachFixture('transitions')
  assert.equal(transitions.length,8)
  for(const [id,rows] of Map.groupBy(transitions,r=>r.id)) {
    assert.deepEqual(rows.map(r=>[r.oldLayer,r.newLayer]),[['Land','Water'],['Water','Land']])
    for(const r of rows) {
      assert.equal(+r.firstTogether,Math.max(+r.firstDepth,+r.firstSample))
      assert.equal(+r.firstSample,+r.callback+1)
      assert.equal(+r.terrain<+r.surface,r.newLayer==='Water')
    }
    if(['uel0105','url0105'].includes(id)) {
      const r=rows[1]
      assert.deepEqual([r.callback,r.firstSample,r.firstDepth],['260','261','262'])
    }
  }
})
